// Import modules
const express = require("express");
const session = require("express-session");
const crypto = require("crypto");
const path = require("path");
const os = require("os");
const fsSync = require("fs");
const fs = require("fs/promises");
const { execFile } = require("child_process");
const { promisify } = require("util");
const cors = require("cors");
const sharp = require("sharp");
const multer = require("multer");
const { ZipArchive } = require("archiver");

const execFileAsync = promisify(execFile);

// Make express app
const app = express();

// Use global variables from .env file
require("dotenv").config();
const port = process.env.SERVER_PORT || process.env.HOST_PORT || 3000;
const IMGS_DIR = path.resolve(__dirname, "imgs");
const THUMB_CACHE_DIR = path.resolve(__dirname, ".cache");
const SHARES_FILE = path.resolve(__dirname, "shares.json");
const isProduction = process.env.NODE_ENV === "production";

app.set("trust proxy", 1);

// Use the static files in the client folder
app.use(express.static(path.join(__dirname, "..", "client"), { index: false }));
app.use(express.json());
app.use(cors());
app.use(session({
    secret: process.env.SESSION_SECRET || "dev-session-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
        maxAge: 1000 * 60 * 60 * 24 // expire in 24 Hrs
    }
}));
app.use("/imgs", requireAuth, express.static(IMGS_DIR));

// Dictionary for all media
let images = {};
let albums = [];
let shares = {};
let shareWriteQueue = Promise.resolve();
const imageVersions = new Map();
const videoDurations = new Map();
let ffmpegMissingLogged = false;
let ffprobeMissingLogged = false;

// Specify valid files (lowercase extensions)
const valid_img_files = [".jpg", ".jpeg", ".png"];
const valid_vid_files = [".mp4", ".mov"];
const valid_media_files = [...valid_img_files, ...valid_vid_files];
const VIDEO_MIME_TYPES = {
    ".mp4": "video/mp4",
    ".mov": "video/quicktime"
};

// Multer temp upload config (streams to OS temp dir to avoid buffering large files in RAM)
const upload = multer({
    dest: os.tmpdir(),
    limits: {
        fileSize: 500 * 1024 * 1024, // 500 MB per file
        files: 50
    }
});

function requireAuth(request, response, next) {
    if (!request.session || !request.session.isLoggedIn) {
        return response.status(401).json({ message: "Authentication required" });
    }
    next();
}

const SHARE_TOKEN_RE = /^[A-Za-z0-9_-]{16,128}$/;

async function loadShares() {
    try {
        const raw = await fs.readFile(SHARES_FILE, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            shares = parsed;
            pruneExpiredShares();
            return;
        }
    } catch (error) {
        if (!error || error.code !== "ENOENT") {
            console.error("Failed to load shares.json:", error);
        }
    }
    shares = {};
}

function saveShares() {
    const snapshot = JSON.stringify(shares, null, 2);
    shareWriteQueue = shareWriteQueue
        .catch(() => {})
        .then(async () => {
            const tmpPath = `${SHARES_FILE}.${process.pid}.${Date.now()}.tmp`;
            try {
                await fs.writeFile(tmpPath, snapshot, "utf8");
                await fs.rename(tmpPath, SHARES_FILE);
            } catch (error) {
                await fs.unlink(tmpPath).catch(() => {});
                console.error("Failed to save shares.json:", error);
            }
        });
    return shareWriteQueue;
}

function pruneExpiredShares() {
    const now = Date.now();
    let changed = false;
    for (const [token, entry] of Object.entries(shares)) {
        if (!entry || typeof entry.album !== "string" || (entry.expiresAt && now > entry.expiresAt)) {
            delete shares[token];
            changed = true;
        }
    }
    if (changed) {
        void saveShares();
    }
    return changed;
}

function resolveActiveShare(token) {
    if (typeof token !== "string" || !SHARE_TOKEN_RE.test(token)) return null;
    if (!Object.prototype.hasOwnProperty.call(shares, token)) return null;
    const entry = shares[token];
    if (!entry || typeof entry.album !== "string") return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
        delete shares[token];
        void saveShares();
        return null;
    }
    if (!images[entry.album]) return null;
    return entry;
}

function requireShareToken(request, response, next) {
    const entry = resolveActiveShare(request.params.token);
    if (!entry) {
        return response.status(404).json({ message: "Share link not found or expired." });
    }
    request.sharedAlbum = entry.album;
    request.shareEntry = entry;
    next();
}

function safeEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    const hashA = crypto.createHash("sha256").update(a).digest();
    const hashB = crypto.createHash("sha256").update(b).digest();
    return crypto.timingSafeEqual(hashA, hashB);
}

function isValidExtension(filename, allowedExts) {
    const ext = path.extname(filename).toLowerCase();
    return allowedExts.includes(ext);
}

function isVideoFile(filename) {
    return isValidExtension(filename, valid_vid_files);
}

function getVideoMimeType(filename) {
    return VIDEO_MIME_TYPES[path.extname(filename).toLowerCase()] || "application/octet-stream";
}

async function getVideoDuration(album, filename, filePath, mtimeMs) {
    const cacheKey = `${album}/${filename}:${Math.trunc(mtimeMs)}`;
    if (videoDurations.has(cacheKey)) {
        return videoDurations.get(cacheKey);
    }

    try {
        const { stdout } = await execFileAsync(
            "ffprobe",
            [
                "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                filePath
            ],
            { timeout: 5000 }
        );
        const parsed = Number.parseFloat(String(stdout).trim());
        const duration = Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
        videoDurations.set(cacheKey, duration);
        return duration;
    } catch (error) {
        if (error && error.code === "ENOENT") {
            if (!ffprobeMissingLogged) {
                console.warn("ffprobe not found in PATH; video durations will be omitted.");
                ffprobeMissingLogged = true;
            }
        } else {
            console.error(`ffprobe error for ${filename}:`, error.message || error);
        }
        videoDurations.set(cacheKey, null);
        return null;
    }
}

function invalidateVideoDuration(album, filename) {
    const prefix = `${album}/${filename}:`;
    for (const key of videoDurations.keys()) {
        if (key.startsWith(prefix)) {
            videoDurations.delete(key);
        }
    }
}

async function extractVideoFrame(filePath, seekSeconds) {
    const { stdout } = await execFileAsync(
        "ffmpeg",
        [
            "-v", "error",
            "-ss", String(seekSeconds),
            "-i", filePath,
            "-frames:v", "1",
            "-vf", "scale=500:-2",
            "-q:v", "4",
            "-f", "image2pipe",
            "-vcodec", "mjpeg",
            "pipe:1"
        ],
        {
            encoding: "buffer",
            maxBuffer: 10 * 1024 * 1024,
            timeout: 15000
        }
    );
    return Buffer.isBuffer(stdout) && stdout.length > 0 ? stdout : null;
}

async function generateVideoThumbnail(filePath) {
    try {
        const frame = await extractVideoFrame(filePath, 1);
        if (frame) return frame;
    } catch (error) {
        if (error && error.code === "ENOENT") {
            if (!ffmpegMissingLogged) {
                console.warn("ffmpeg not found in PATH; video thumbnails are unavailable.");
                ffmpegMissingLogged = true;
            }
            return null;
        }
    }

    try {
        return await extractVideoFrame(filePath, 0);
    } catch (error) {
        if (error && error.code !== "ENOENT") {
            console.error(`ffmpeg thumbnail error for ${path.basename(filePath)}:`, error.message || error);
        }
        return null;
    }
}

function sanitizeAlbumName(rawName) {
    if (typeof rawName !== "string") return null;
    const trimmed = rawName.trim();
    if (!trimmed || trimmed.length > 80) return null;
    if (trimmed === "." || trimmed === "..") return null;
    if (/[<>:"/\\|?*\x00-\x1f]/.test(trimmed)) return null;
    return trimmed;
}

function sanitizeFilename(rawName) {
    const base = path.basename(rawName || "").replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim();
    if (!base || base === "." || base === "..") return null;
    if (!isValidExtension(base, valid_media_files)) return null;
    return base;
}

function resolveInsideImgs(...segments) {
    const resolved = path.resolve(IMGS_DIR, ...segments);
    const relative = path.relative(IMGS_DIR, resolved);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
        return null;
    }
    return resolved;
}

function getThumbnailKeyHash(album, filename) {
    return crypto.createHash("sha256").update(`${album}\0${filename}`).digest("hex").slice(0, 32);
}

function getThumbnailCachePath(album, filename, mtimeMs, version) {
    return path.join(THUMB_CACHE_DIR, `${getThumbnailKeyHash(album, filename)}-${Math.trunc(mtimeMs)}-${version}.jpg`);
}

async function writeThumbnailCache(cachePath, buffer) {
    const tmpPath = `${cachePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
    try {
        await fs.mkdir(THUMB_CACHE_DIR, { recursive: true });
        await fs.writeFile(tmpPath, buffer);
        await fs.rename(tmpPath, cachePath);
    } catch (error) {
        await fs.unlink(tmpPath).catch(() => {});
        console.error("Thumbnail cache write error:", error);
    }
}

async function invalidateThumbnailCache(album, filename) {
    const prefix = `${getThumbnailKeyHash(album, filename)}-`;
    try {
        const entries = await fs.readdir(THUMB_CACHE_DIR);
        await Promise.all(
            entries
                .filter((entry) => entry.startsWith(prefix))
                .map((entry) => fs.unlink(path.join(THUMB_CACHE_DIR, entry)).catch(() => {}))
        );
    } catch (error) {
        if (!error || error.code !== "ENOENT") {
            console.error("Thumbnail cache invalidation error:", error);
        }
    }
}

async function getUniqueFilePath(dirPath, filename) {
    const ext = path.extname(filename);
    const stem = path.basename(filename, ext);
    let candidate = filename;
    let counter = 1;

    while (true) {
        const fullPath = path.join(dirPath, candidate);
        try {
            await fs.access(fullPath);
            candidate = `${stem} (${counter})${ext}`;
            counter += 1;
        } catch {
            return { fullPath, filename: candidate };
        }
    }
}

function resolveSelectedMedia(albumName, rawIndices) {
    const album = sanitizeAlbumName(albumName);
    if (!album || !images[album]) {
        return { error: { status: 404, message: "Album not found." } };
    }
    if (!Array.isArray(rawIndices) || rawIndices.length === 0) {
        return { error: { status: 400, message: "Select at least one item." } };
    }

    const seen = new Set();
    const items = [];
    for (const raw of rawIndices) {
        const idx = Number.isInteger(raw) ? raw : Number.parseInt(raw, 10);
        if (!Number.isInteger(idx) || idx < 0 || idx >= images[album].length) {
            return { error: { status: 400, message: "One or more selected items could not be found." } };
        }
        if (seen.has(idx)) continue;
        seen.add(idx);

        const filename = images[album][idx].split("/").pop();
        const filePath = resolveInsideImgs(album, filename);
        if (!filePath || !isValidExtension(filePath, valid_media_files)) {
            return { error: { status: 400, message: "Invalid media path." } };
        }
        items.push({ idx, filename, filePath });
    }

    return { album, items };
}

// Check login
app.post("/api/login", function (request, response) {
    const { username, password } = request.body || {};
    const expectedUser = process.env.ADMIN_USERNAME;
    const expectedPass = process.env.ADMIN_PASSWORD;

    if (!expectedUser || !expectedPass) {
        console.error("ADMIN_USERNAME or ADMIN_PASSWORD is not configured in .env");
        return response.status(503).json({ message: "Authentication is not configured on the server." });
    }

    if (safeEqual(username, expectedUser) && safeEqual(password, expectedPass)) {
        request.session.regenerate((err) => {
            if (err) {
                console.error("Session regenerate error:", err);
                return response.status(500).json({ message: "Could not establish session." });
            }
            request.session.isLoggedIn = true;
            response.status(200).json({ message: "Logged in successfully" });
        });
    } else {
        response.status(401).json({ message: "Invalid username or password!" });
    }
});

// Log out and destroy session
app.post("/api/logout", function (request, response) {
    request.session.destroy((err) => {
        if (err) {
            console.error("Logout error:", err);
            return response.status(500).json({ message: "Could not log out." });
        }
        response.clearCookie("connect.sid", {
            httpOnly: true,
            sameSite: "lax",
            secure: isProduction
        });
        return response.status(200).json({ message: "Logged out successfully" });
    });
});

// Send the starting website page, the login page
app.get("/", function (request, response) {
    response.sendFile(path.join(__dirname, "..", "client", "login.html"));
});

// Send the user to the photo gallery
app.get("/gallery", function (request, response) {
    if (!request.session.isLoggedIn) {
        return response.redirect("/");
    }
    response.sendFile(path.join(__dirname, "..", "client", "index.html"));
});

// Public read-only shared album view (serves gallery shell; status 404 if invalid/expired)
app.get("/share/:token", function (request, response) {
    const entry = resolveActiveShare(request.params.token);
    if (!entry) {
        response.status(404);
    }
    response.sendFile(path.join(__dirname, "..", "client", "index.html"));
});

// Function to load all images
async function LoadImages() {
    const imgs = {};
    const foundAlbums = [];

    try {
        await fs.mkdir(IMGS_DIR, { recursive: true });
        const items = await fs.readdir(IMGS_DIR);

        for (const item of items) {
            const new_path = path.join(IMGS_DIR, item);
            const stats = await fs.stat(new_path);

            if (stats.isDirectory()) {
                foundAlbums.push(item);
                const folder_imgs = [];
                const all_files = await fs.readdir(new_path);

                for (const file of all_files) {
                    if (isValidExtension(file, valid_media_files)) {
                        folder_imgs.push(`imgs/${item}/${file}`);
                    }
                }

                imgs[item] = folder_imgs;
            }
        }

        albums = foundAlbums;
        return imgs;
    } catch (error) {
        console.log("Failed to load images:", error);
        albums = [];
        return {};
    }
}

async function serveSingleImage(request, response, album, idx) {
    try {
        if (!album || !images[album] || Number.isNaN(idx) || idx < 0 || !images[album][idx]) {
            return response.status(404).send("Image index out of bounds");
        }

        const image_url = images[album][idx];
        const filename = image_url.split("/").pop();
        const image_path = resolveInsideImgs(album, filename);
        if (!image_path) {
            return response.status(400).send("Invalid image path");
        }

        if (isValidExtension(image_path, valid_img_files)) {
            response.setHeader(
                "Cache-Control",
                request.query.v ? "private, max-age=31536000, immutable" : "private, no-cache"
            );
            response.type("image/webp");
            sharp(image_path)
                .rotate()
                .resize({
                    width: 1920,
                    height: 1080,
                    fit: "inside",
                    withoutEnlargement: true
                })
                .webp({ quality: 80 })
                .pipe(response);
        } else {
            response.status(400).send("Not a valid image type");
        }
    } catch (error) {
        console.error("Single image error:", error);
        response.status(500).send("Couldn't load image");
    }
}

async function serveVideo(request, response, album, idx) {
    try {
        if (!album || !images[album] || Number.isNaN(idx) || idx < 0 || idx >= images[album].length) {
            return response.status(404).send("Video not found");
        }

        const filename = images[album][idx].split("/").pop();
        const filePath = resolveInsideImgs(album, filename);
        if (!filePath || !isVideoFile(filePath)) {
            return response.status(400).send("Not a valid video type");
        }

        const stats = await fs.stat(filePath);
        if (!stats.isFile()) {
            return response.status(404).send("Video not found");
        }

        const fileSize = stats.size;
        const mimeType = getVideoMimeType(filename);
        const rangeHeader = request.headers.range;

        response.setHeader("Accept-Ranges", "bytes");
        response.setHeader("Cache-Control", "private, max-age=3600");

        if (rangeHeader) {
            const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
            if (!match || (match[1] === "" && match[2] === "")) {
                response.setHeader("Content-Range", `bytes */${fileSize}`);
                return response.status(416).end();
            }

            let start;
            let end;
            if (match[1] === "") {
                const suffixLength = Number.parseInt(match[2], 10);
                if (Number.isNaN(suffixLength) || suffixLength <= 0) {
                    response.setHeader("Content-Range", `bytes */${fileSize}`);
                    return response.status(416).end();
                }
                start = Math.max(0, fileSize - suffixLength);
                end = fileSize - 1;
            } else {
                start = Number.parseInt(match[1], 10);
                end = match[2] ? Math.min(Number.parseInt(match[2], 10), fileSize - 1) : fileSize - 1;
            }

            if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= fileSize || start > end) {
                response.setHeader("Content-Range", `bytes */${fileSize}`);
                return response.status(416).end();
            }

            const chunkSize = end - start + 1;
            response.status(206);
            response.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
            response.setHeader("Content-Length", String(chunkSize));
            response.setHeader("Content-Type", mimeType);

            if (request.method === "HEAD") {
                return response.end();
            }

            const stream = fsSync.createReadStream(filePath, { start, end });
            response.on("close", () => stream.destroy());
            stream.on("error", (err) => {
                console.error("Video range stream error:", err);
                if (!response.headersSent) {
                    response.status(500).send("Could not stream video");
                } else {
                    response.destroy(err);
                }
            });
            return stream.pipe(response);
        }

        response.status(200);
        response.setHeader("Content-Length", String(fileSize));
        response.setHeader("Content-Type", mimeType);

        if (request.method === "HEAD") {
            return response.end();
        }

        const stream = fsSync.createReadStream(filePath);
        response.on("close", () => stream.destroy());
        stream.on("error", (err) => {
            console.error("Video stream error:", err);
            if (!response.headersSent) {
                response.status(500).send("Could not stream video");
            } else {
                response.destroy(err);
            }
        });
        return stream.pipe(response);
    } catch (error) {
        if (error && error.code === "ENOENT") {
            return response.status(404).send("Video not found");
        }
        console.error("Video endpoint error:", error);
        if (!response.headersSent) {
            return response.status(500).send("Could not load video");
        }
    }
}

async function serveDownloadImage(request, response, album, idx) {
    try {
        if (!album || !images[album] || Number.isNaN(idx) || idx < 0 || idx >= images[album].length) {
            return response.status(404).send("Media not found");
        }

        const filename = images[album][idx].split("/").pop();
        const filePath = resolveInsideImgs(album, filename);
        if (!filePath || !isValidExtension(filePath, valid_media_files)) {
            return response.status(400).send("Invalid media path");
        }

        await fs.access(filePath);
        response.setHeader("Cache-Control", "no-store");
        return response.download(filePath, filename, (err) => {
            if (err && !response.headersSent) {
                response.status(500).send("Could not download file");
            }
        });
    } catch (error) {
        console.error("Download media error:", error);
        return response.status(404).send("Media not found");
    }
}

async function serveDownloadAlbum(request, response, album) {
    if (!album || !images[album] || images[album].length === 0) {
        return response.status(404).send("Album not found or empty");
    }

    const filesToZip = [];
    for (const imgUrl of images[album]) {
        const filename = imgUrl.split("/").pop();
        const filePath = resolveInsideImgs(album, filename);
        if (filePath && isValidExtension(filePath, valid_media_files)) {
            filesToZip.push({ filePath, filename });
        }
    }

    if (filesToZip.length === 0) {
        return response.status(404).send("No downloadable media in album");
    }

    let estimatedSize = 22;
    const statsList = await Promise.all(
        filesToZip.map(({ filePath }) => fs.stat(filePath).catch(() => null))
    );
    for (let i = 0; i < filesToZip.length; i++) {
        const st = statsList[i];
        if (st) {
            // store: true ZIP adds local + central headers per entry (~100B + 2x filename)
            estimatedSize += st.size + 100 + Buffer.byteLength(filesToZip[i].filename) * 2;
        }
    }

    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Estimated-Size", String(estimatedSize));
    response.attachment(`${album}.zip`);

    // store: true avoids wasting CPU re-compressing already-compressed JPEGs/PNGs
    const archive = new ZipArchive({ store: true });

    response.on("close", () => {
        if (!response.writableEnded) {
            archive.abort();
        }
    });

    archive.on("warning", (err) => {
        if (err.code !== "ENOENT") {
            console.error("Album archive warning:", err);
        }
    });

    archive.on("error", (err) => {
        console.error("Album archive error:", err);
        if (!response.headersSent) {
            response.status(500).send("Could not create album archive");
        } else {
            response.destroy(err);
        }
    });

    archive.pipe(response);

    for (const { filePath, filename } of filesToZip) {
        archive.file(filePath, { name: filename });
    }

    try {
        await archive.finalize();
    } catch (error) {
        console.error("Album finalize error:", error);
        if (!response.headersSent) {
            response.status(500).send("Could not finalize album archive");
        }
    }
}

// Get a single full sized image
app.get("/api/get-single-image", requireAuth, function (request, response) {
    const idx = parseInt(request.query.img_idx, 10) || 0;
    return serveSingleImage(request, response, request.query.album_name, idx);
});

// Stream a video with HTTP Range (206 Partial Content) support for desktop & iOS Safari
app.get("/api/video", requireAuth, function (request, response) {
    const album = sanitizeAlbumName(request.query.album_name);
    const idx = Number.parseInt(request.query.img_idx, 10);
    return serveVideo(request, response, album, idx);
});

// Download a single original full-sized image or video
app.get("/api/download-image", requireAuth, function (request, response) {
    const album = sanitizeAlbumName(request.query.album_name);
    const idx = Number.parseInt(request.query.img_idx, 10);
    return serveDownloadImage(request, response, album, idx);
});

// Stream an entire album of original full-sized images and videos as a ZIP archive
app.get("/api/download-album", requireAuth, function (request, response) {
    const album = sanitizeAlbumName(request.query.album_name);
    return serveDownloadAlbum(request, response, album);
});

// Stream selected original full-sized images and videos as a ZIP archive
app.post("/api/download-selected", requireAuth, async function (request, response) {
    const { album_name, indices } = request.body || {};
    const resolved = resolveSelectedMedia(album_name, indices);
    if (resolved.error) {
        return response.status(resolved.error.status).json({ message: resolved.error.message });
    }

    const { album, items } = resolved;
    for (const { filePath } of items) {
        try {
            await fs.access(filePath);
        } catch {
            return response.status(404).json({ message: "One or more selected files were not found." });
        }
    }

    response.setHeader("Cache-Control", "no-store");
    response.attachment(`${album}-selected.zip`);

    const archive = new ZipArchive({ store: true });

    response.on("close", () => {
        if (!response.writableEnded) {
            archive.abort();
        }
    });

    archive.on("warning", (err) => {
        if (err.code !== "ENOENT") {
            console.error("Selected archive warning:", err);
        }
    });

    archive.on("error", (err) => {
        console.error("Selected archive error:", err);
        if (!response.headersSent) {
            response.status(500).json({ message: "Could not create ZIP archive." });
        } else {
            response.destroy(err);
        }
    });

    archive.pipe(response);

    for (const { filePath, filename } of items) {
        archive.file(filePath, { name: filename });
    }

    try {
        await archive.finalize();
    } catch (error) {
        console.error("Selected finalize error:", error);
        if (!response.headersSent) {
            response.status(500).json({ message: "Could not finalize ZIP archive." });
        }
    }
});

// Move selected media files to another existing or new album
app.post("/api/move-images", requireAuth, async function (request, response) {
    try {
        const { source_album, target_album, new_album_name, indices } = request.body || {};
        const resolved = resolveSelectedMedia(source_album, indices);
        if (resolved.error) {
            return response.status(resolved.error.status).json({ message: resolved.error.message });
        }

        const { album: sourceAlbum, items } = resolved;
        const targetAlbum = sanitizeAlbumName(new_album_name || target_album);
        if (!targetAlbum) {
            return response.status(400).json({
                message: "Enter a valid destination album name (no slashes or special filename characters)."
            });
        }

        if (targetAlbum === sourceAlbum) {
            return response.status(400).json({ message: "Choose a different destination album." });
        }

        const targetDir = resolveInsideImgs(targetAlbum);
        if (!targetDir) {
            return response.status(400).json({ message: "Invalid destination album path." });
        }

        await fs.mkdir(targetDir, { recursive: true });

        const moved = [];
        for (const { filename, filePath } of items) {
            const { fullPath: destPath, filename: destFilename } = await getUniqueFilePath(targetDir, filename);
            const verifiedDest = resolveInsideImgs(targetAlbum, destFilename);
            if (!verifiedDest) {
                return response.status(400).json({ message: "Invalid destination path." });
            }

            await fs.rename(filePath, verifiedDest);
            const oldKey = `${sourceAlbum}/${filename}`;
            if (imageVersions.has(oldKey)) {
                imageVersions.set(`${targetAlbum}/${destFilename}`, imageVersions.get(oldKey));
                imageVersions.delete(oldKey);
            }
            invalidateVideoDuration(sourceAlbum, filename);
            await invalidateThumbnailCache(sourceAlbum, filename);
            moved.push(destFilename);
        }

        images = await LoadImages();

        return response.status(200).json({
            moved,
            source_album: sourceAlbum,
            target_album: targetAlbum,
            remaining: (images[sourceAlbum] || []).length
        });
    } catch (error) {
        console.error("Move images error:", error);
        return response.status(500).json({ message: "Could not move selected items." });
    }
});

// Permanently delete multiple selected media files (requires explicit "DELETE" confirmation)
app.delete("/api/delete-images", requireAuth, async function (request, response) {
    try {
        const { album_name, indices, confirm } = request.body || {};

        if (confirm !== "DELETE") {
            return response.status(400).json({ message: 'Confirmation text must be "DELETE".' });
        }

        const resolved = resolveSelectedMedia(album_name, indices);
        if (resolved.error) {
            return response.status(resolved.error.status).json({ message: resolved.error.message });
        }

        const { album, items } = resolved;
        const deleted = [];
        for (const { filename, filePath } of items) {
            await fs.unlink(filePath);
            imageVersions.delete(`${album}/${filename}`);
            invalidateVideoDuration(album, filename);
            await invalidateThumbnailCache(album, filename);
            deleted.push(filename);
        }

        images = await LoadImages();

        return response.status(200).json({
            deleted,
            album,
            remaining: (images[album] || []).length
        });
    } catch (error) {
        console.error("Delete images error:", error);
        return response.status(500).json({ message: "Could not delete selected items." });
    }
});

async function buildThumbnailMetadata(album, startIdx, endIdx, buildUrl) {
    const chunk = images[album].slice(startIdx, endIdx);
    return Promise.all(
        chunk.map(async (mediaRelPath) => {
            const filename = mediaRelPath.split("/").pop();
            const version = imageVersions.get(`${album}/${filename}`);
            const query = version ? `?v=${version}` : "";
            const url = `${buildUrl(filename)}${query}`;
            const isVideo = isVideoFile(filename);
            let duration = null;

            if (isVideo) {
                const filePath = resolveInsideImgs(album, filename);
                if (filePath) {
                    try {
                        const stats = await fs.stat(filePath);
                        duration = await getVideoDuration(album, filename, filePath, stats.mtimeMs);
                    } catch {
                        duration = null;
                    }
                }
            }

            return {
                url,
                type: isVideo ? "video" : "image",
                duration
            };
        })
    );
}

async function serveThumbnail(request, response, album, filename) {
    if (path.basename(filename) !== filename) {
        return response.status(400).send("Invalid path");
    }
    const media_path = resolveInsideImgs(album, filename);

    if (!media_path) {
        return response.status(400).send("Invalid path");
    }

    if (!isValidExtension(filename, valid_media_files)) {
        return response.status(400).send("Not a valid media type");
    }

    try {
        const stats = await fs.stat(media_path);
        if (!stats.isFile()) {
            return response.status(404).send("Media not found");
        }

        const version = imageVersions.get(`${album}/${filename}`) || 0;
        const cachePath = getThumbnailCachePath(album, filename, stats.mtimeMs, version);

        response.setHeader(
            "Cache-Control",
            request.query.v ? "private, max-age=31536000, immutable" : "private, max-age=86400"
        );
        response.type("image/jpeg");

        try {
            const cached = await fs.readFile(cachePath);
            return response.send(cached);
        } catch {
            // Cache miss; generate below
        }

        let buffer;
        if (isVideoFile(filename)) {
            buffer = await generateVideoThumbnail(media_path);
            if (!buffer) {
                response.setHeader("Cache-Control", "no-store");
                return response.status(503).send("Video thumbnail unavailable");
            }
        } else {
            buffer = await sharp(media_path)
                .rotate()
                .resize({
                    width: 500,
                    withoutEnlargement: false
                })
                .jpeg({ quality: 70 })
                .toBuffer();
        }

        await writeThumbnailCache(cachePath, buffer);
        return response.send(buffer);
    } catch (error) {
        if (error && error.code === "ENOENT") {
            return response.status(404).send("Media not found");
        }
        console.error("Thumbnail error:", error);
        return response.status(500).send("Could not generate thumbnail");
    }
}

// Get thumbnail metadata for a slice of an album
app.get("/api/get-thumbnails", requireAuth, async function (request, response) {
    const start_idx = parseInt(request.query.start_idx, 10) || 0;
    const end_idx = parseInt(request.query.end_idx, 10) || 10;
    const album = request.query.album_name;

    if (!album || !images[album]) {
        return response.status(404).send("Album not found");
    }

    const items = await buildThumbnailMetadata(
        album,
        start_idx,
        end_idx,
        (filename) => `/api/thumbnail/${encodeURIComponent(album)}/${encodeURIComponent(filename)}`
    );
    response.status(200).json(items);
});

// Resize and serve a single image or video poster thumbnail
app.get("/api/thumbnail/:album/:filename", requireAuth, function (request, response) {
    return serveThumbnail(request, response, request.params.album, request.params.filename);
});

// Upload one or more photos/videos into an existing or new album
app.post("/api/upload", requireAuth, function (request, response) {
    upload.array("photos", 50)(request, response, async function (err) {
        if (err) {
            const msg = err.code === "LIMIT_FILE_SIZE"
                ? "A file exceeded the 500 MB size limit."
                : err.code === "LIMIT_FILE_COUNT"
                    ? "You can upload up to 50 files at once."
                    : err.message || "Upload failed.";
            return response.status(400).json({ message: msg });
        }

        const files = request.files || [];
        try {
            const rawAlbum = request.body.new_album_name || request.body.album_name;
            const targetAlbum = sanitizeAlbumName(rawAlbum);

            if (!targetAlbum) {
                return response.status(400).json({
                    message: "Enter a valid album name (no slashes or special filename characters)."
                });
            }

            if (files.length === 0) {
                return response.status(400).json({ message: "Select at least one photo or video to upload." });
            }

            const albumDir = resolveInsideImgs(targetAlbum);
            if (!albumDir) {
                return response.status(400).json({ message: "Invalid album path." });
            }

            await fs.mkdir(albumDir, { recursive: true });

            const uploaded = [];
            const skipped = [];

            for (const file of files) {
                const safeName = sanitizeFilename(file.originalname);
                if (!safeName || !isValidExtension(safeName, valid_media_files)) {
                    skipped.push(file.originalname);
                    continue;
                }

                const { fullPath, filename } = await getUniqueFilePath(albumDir, safeName);
                await fs.copyFile(file.path, fullPath);
                uploaded.push(filename);
            }

            images = await LoadImages();

            if (uploaded.length === 0) {
                return response.status(400).json({
                    message: "No supported media files (.jpg, .jpeg, .png, .mp4, .mov) were uploaded.",
                    skipped
                });
            }

            return response.status(200).json({
                album: targetAlbum,
                uploaded,
                skipped,
                total: (images[targetAlbum] || []).length
            });
        } catch (error) {
            console.error("Upload error:", error);
            return response.status(500).json({ message: "Failed to save uploaded files." });
        } finally {
            await Promise.all(
                files.map((f) => fs.unlink(f.path).catch(() => {}))
            );
        }
    });
});

// Rotate a single image in 90-degree intervals and save it in place
app.post("/api/rotate-image", requireAuth, async function (request, response) {
    let tmpPath = null;
    try {
        const { album_name, img_idx, degrees } = request.body || {};
        const parsedDegrees = Number(degrees);
        const normalizedDegrees = ((parsedDegrees % 360) + 360) % 360;

        if (!Number.isInteger(parsedDegrees) || ![90, 180, 270].includes(normalizedDegrees)) {
            return response.status(400).json({ message: "Rotation must be a 90-degree interval." });
        }

        const album = sanitizeAlbumName(album_name);
        const idx = Number.isInteger(img_idx) ? img_idx : parseInt(img_idx, 10);

        if (!album || !images[album] || Number.isNaN(idx) || idx < 0 || idx >= images[album].length) {
            return response.status(404).json({ message: "Image not found." });
        }

        const image_url = images[album][idx];
        const filename = image_url.split("/").pop();
        const filePath = resolveInsideImgs(album, filename);

        if (!filePath) {
            return response.status(400).json({ message: "Invalid image path." });
        }
        if (isVideoFile(filePath)) {
            return response.status(400).json({ message: "Videos cannot be rotated." });
        }
        if (!isValidExtension(filePath, valid_img_files)) {
            return response.status(400).json({ message: "Invalid image path." });
        }

        const inputBuffer = await fs.readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        let pipeline = sharp(inputBuffer).autoOrient().rotate(normalizedDegrees);

        if (ext === ".png") {
            pipeline = pipeline.png();
        } else {
            pipeline = pipeline.jpeg({ quality: 92 });
        }

        const outputBuffer = await pipeline.toBuffer();
        tmpPath = `${filePath}.${Date.now()}.tmp`;
        await fs.writeFile(tmpPath, outputBuffer);
        await fs.rename(tmpPath, filePath);
        tmpPath = null;

        const version = Date.now();
        imageVersions.set(`${album}/${filename}`, version);
        await invalidateThumbnailCache(album, filename);

        return response.status(200).json({
            rotated: filename,
            album,
            degrees: normalizedDegrees,
            version
        });
    } catch (error) {
        console.error("Rotate image error:", error);
        return response.status(500).json({ message: "Could not rotate image." });
    } finally {
        if (tmpPath) {
            await fs.unlink(tmpPath).catch(() => {});
        }
    }
});

// Permanently delete a single image (requires explicit "DELETE" confirmation)
app.delete("/api/delete-image", requireAuth, async function (request, response) {
    try {
        const { album_name, img_idx, confirm } = request.body || {};

        if (confirm !== "DELETE") {
            return response.status(400).json({ message: 'Confirmation text must be "DELETE".' });
        }

        const album = sanitizeAlbumName(album_name);
        const idx = Number.isInteger(img_idx) ? img_idx : parseInt(img_idx, 10);

        if (!album || !images[album] || Number.isNaN(idx) || idx < 0 || idx >= images[album].length) {
            return response.status(404).json({ message: "Image not found." });
        }

        const image_url = images[album][idx];
        const filename = image_url.split("/").pop();
        const filePath = resolveInsideImgs(album, filename);

        if (!filePath) {
            return response.status(400).json({ message: "Invalid image path." });
        }

        await fs.unlink(filePath);
        imageVersions.delete(`${album}/${filename}`);
        invalidateVideoDuration(album, filename);
        await invalidateThumbnailCache(album, filename);
        images = await LoadImages();

        return response.status(200).json({
            deleted: filename,
            album,
            remaining: (images[album] || []).length
        });
    } catch (error) {
        console.error("Delete image error:", error);
        return response.status(500).json({ message: "Could not delete image." });
    }
});

// Get the server to load the images again
app.post("/api/reload-images", requireAuth, async function (request, response) {
    try {
        images = await LoadImages();
        response.status(200).send("Loaded images");
    } catch (error) {
        console.log("Error:", error);
        response.status(500).send("Couldn't load images");
    }
});

// Get album metadata (name, item count, cover thumbnail URL)
app.get("/api/albums", requireAuth, async function (request, response) {
    try {
        const list = albums.map((name) => {
            const items = images[name] || [];
            let coverUrl = null;
            if (items.length > 0) {
                const filename = items[0].split("/").pop();
                const version = imageVersions.get(`${name}/${filename}`);
                const query = version ? `?v=${version}` : "";
                coverUrl = `/api/thumbnail/${encodeURIComponent(name)}/${encodeURIComponent(filename)}${query}`;
            }
            return {
                name,
                count: items.length,
                coverUrl
            };
        });
        response.status(200).json(list);
    } catch (error) {
        console.error("Failed to get albums metadata:", error);
        response.status(500).json({ message: "Could not load albums." });
    }
});

// Rename an existing album directory
app.post("/api/rename-album", requireAuth, async function (request, response) {
    try {
        const { old_name, new_name } = request.body || {};
        const oldName = sanitizeAlbumName(old_name);
        const newName = sanitizeAlbumName(new_name);

        if (!oldName || !newName) {
            return response.status(400).json({
                message: "Enter a valid album name (no slashes or special filename characters)."
            });
        }

        if (oldName === newName) {
            return response.status(400).json({ message: "New album name must be different." });
        }

        const oldDir = resolveInsideImgs(oldName);
        const newDir = resolveInsideImgs(newName);
        if (!oldDir || !newDir) {
            return response.status(400).json({ message: "Invalid album path." });
        }

        let oldStats;
        try {
            oldStats = await fs.stat(oldDir);
        } catch (error) {
            if (error && error.code === "ENOENT") {
                return response.status(404).json({ message: "Album not found." });
            }
            throw error;
        }
        if (!oldStats.isDirectory()) {
            return response.status(404).json({ message: "Album not found." });
        }

        if (oldName.toLowerCase() !== newName.toLowerCase()) {
            let exists = false;
            try {
                await fs.access(newDir);
                exists = true;
            } catch {
                exists = false;
            }
            if (exists) {
                return response.status(409).json({ message: "An album with that name already exists." });
            }
        }

        await fs.rename(oldDir, newDir);

        const oldPrefix = `${oldName}/`;
        for (const [key, value] of Array.from(imageVersions.entries())) {
            if (key.startsWith(oldPrefix)) {
                imageVersions.delete(key);
                imageVersions.set(`${newName}/${key.slice(oldPrefix.length)}`, value);
            }
        }
        for (const [key, value] of Array.from(videoDurations.entries())) {
            if (key.startsWith(oldPrefix)) {
                videoDurations.delete(key);
                videoDurations.set(`${newName}/${key.slice(oldPrefix.length)}`, value);
            }
        }

        images = await LoadImages();

        let sharesUpdated = false;
        for (const entry of Object.values(shares)) {
            if (entry && entry.album === oldName) {
                entry.album = newName;
                sharesUpdated = true;
            }
        }
        if (sharesUpdated) {
            await saveShares();
        }

        return response.status(200).json({
            old_name: oldName,
            new_name: newName
        });
    } catch (error) {
        console.error("Rename album error:", error);
        return response.status(500).json({ message: "Could not rename album." });
    }
});

// Delete an empty album directory
app.delete("/api/delete-album", requireAuth, async function (request, response) {
    try {
        const { album_name } = request.body || {};
        const album = sanitizeAlbumName(album_name);

        if (!album) {
            return response.status(400).json({ message: "Invalid album name." });
        }

        const albumDir = resolveInsideImgs(album);
        if (!albumDir) {
            return response.status(400).json({ message: "Invalid album path." });
        }

        let stats;
        try {
            stats = await fs.stat(albumDir);
        } catch (error) {
            if (error && error.code === "ENOENT") {
                return response.status(404).json({ message: "Album not found." });
            }
            throw error;
        }
        if (!stats.isDirectory()) {
            return response.status(404).json({ message: "Album not found." });
        }

        const entries = await fs.readdir(albumDir);
        if (entries.length > 0) {
            return response.status(409).json({
                message: "Only empty albums can be deleted."
            });
        }

        await fs.rmdir(albumDir);
        images = await LoadImages();

        let sharesUpdated = false;
        for (const [token, entry] of Object.entries(shares)) {
            if (entry && entry.album === album) {
                delete shares[token];
                sharesUpdated = true;
            }
        }
        if (sharesUpdated) {
            await saveShares();
        }

        return response.status(200).json({ deleted: album });
    } catch (error) {
        if (error && (error.code === "ENOTEMPTY" || error.code === "EEXIST")) {
            return response.status(409).json({ message: "Only empty albums can be deleted." });
        }
        console.error("Delete album error:", error);
        return response.status(500).json({ message: "Could not delete album." });
    }
});

// Send the album names to the client
app.get("/api/get-album-names", requireAuth, async function (request, response) {
    try {
        response.status(200).json(albums);
    } catch (error) {
        console.log(error);
        response.status(500).send("failed to get album names");
    }
});

// Send the total number of images for an album
app.get("/api/get-total-album-images", requireAuth, async function (request, response) {
    const album = request.query.album_name;
    if (!albums.includes(album) || !images[album]) {
        response.status(404).send("Not a valid album");
    } else {
        response.status(200).json(images[album].length);
    }
});

// Create a shareable read-only link for an album (with optional expiry in days)
app.post("/api/share-album", requireAuth, async function (request, response) {
    try {
        const { album_name, expires_in_days } = request.body || {};
        const album = sanitizeAlbumName(album_name);

        if (!album || !images[album]) {
            return response.status(404).json({ message: "Album not found." });
        }

        let expiresAt = null;
        if (expires_in_days !== undefined && expires_in_days !== null && expires_in_days !== "") {
            const days = Number(expires_in_days);
            if (!Number.isFinite(days) || days <= 0 || days > 3650) {
                return response.status(400).json({ message: "Expiry must be between 1 and 3650 days." });
            }
            expiresAt = Date.now() + Math.round(days * 24 * 60 * 60 * 1000);
        }

        pruneExpiredShares();
        const token = crypto.randomBytes(24).toString("base64url");
        const createdAt = Date.now();
        shares[token] = { album, createdAt, expiresAt };
        await saveShares();

        return response.status(201).json({
            token,
            album,
            createdAt,
            expiresAt,
            url: `/share/${token}`
        });
    } catch (error) {
        console.error("Create share link error:", error);
        return response.status(500).json({ message: "Could not create share link." });
    }
});

// List active share links (optionally filtered to one album)
app.get("/api/share-links", requireAuth, function (request, response) {
    pruneExpiredShares();
    const rawAlbum = request.query.album_name;
    const filterAlbum = rawAlbum !== undefined && rawAlbum !== "" ? sanitizeAlbumName(rawAlbum) : null;
    if (rawAlbum !== undefined && rawAlbum !== "" && !filterAlbum) {
        return response.status(400).json({ message: "Invalid album name." });
    }

    const list = Object.entries(shares)
        .filter(([, entry]) => entry && images[entry.album] && (!filterAlbum || entry.album === filterAlbum))
        .map(([token, entry]) => ({
            token,
            album: entry.album,
            createdAt: entry.createdAt,
            expiresAt: entry.expiresAt || null,
            url: `/share/${token}`
        }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    return response.status(200).json(list);
});

// Revoke an active share link
app.delete("/api/share-links/:token", requireAuth, async function (request, response) {
    const token = request.params.token;
    if (typeof token !== "string" || !SHARE_TOKEN_RE.test(token) || !Object.prototype.hasOwnProperty.call(shares, token)) {
        return response.status(404).json({ message: "Share link not found." });
    }

    delete shares[token];
    await saveShares();
    return response.status(200).json({ revoked: token });
});

// Public read-only shared album API (strictly scoped to the token's album)
app.get("/api/share/:token/info", requireShareToken, function (request, response) {
    const album = request.sharedAlbum;
    return response.status(200).json({
        album,
        total: (images[album] || []).length,
        expiresAt: request.shareEntry.expiresAt || null
    });
});

app.get("/api/share/:token/thumbnails", requireShareToken, async function (request, response) {
    const start_idx = parseInt(request.query.start_idx, 10) || 0;
    const end_idx = parseInt(request.query.end_idx, 10) || 10;
    const album = request.sharedAlbum;
    const encodedToken = encodeURIComponent(request.params.token);

    const items = await buildThumbnailMetadata(
        album,
        start_idx,
        end_idx,
        (filename) => `/api/share/${encodedToken}/thumbnail/${encodeURIComponent(filename)}`
    );
    return response.status(200).json(items);
});

app.get("/api/share/:token/thumbnail/:filename", requireShareToken, function (request, response) {
    return serveThumbnail(request, response, request.sharedAlbum, request.params.filename);
});

app.get("/api/share/:token/image", requireShareToken, function (request, response) {
    const idx = parseInt(request.query.img_idx, 10) || 0;
    return serveSingleImage(request, response, request.sharedAlbum, idx);
});

app.get("/api/share/:token/video", requireShareToken, function (request, response) {
    const idx = Number.parseInt(request.query.img_idx, 10);
    return serveVideo(request, response, request.sharedAlbum, idx);
});

app.get("/api/share/:token/download-image", requireShareToken, function (request, response) {
    const idx = Number.parseInt(request.query.img_idx, 10);
    return serveDownloadImage(request, response, request.sharedAlbum, idx);
});

app.get("/api/share/:token/download-album", requireShareToken, function (request, response) {
    return serveDownloadAlbum(request, response, request.sharedAlbum);
});

// Start the server on the given port
app.listen(port, async function () {
    images = await LoadImages();
    await loadShares();
    console.log(`hosting server on port: ${port}`);
});
