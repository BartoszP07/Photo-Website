// Import modules
const express = require("express");
const session = require("express-session");
const crypto = require("crypto");
const path = require("path");
const os = require("os");
const fs = require("fs/promises");
const cors = require("cors");
const sharp = require("sharp");
const multer = require("multer");
const { ZipArchive } = require("archiver");

// Make express app
const app = express();

// Use global variables from .env file
require("dotenv").config();
const port = process.env.SERVER_PORT || process.env.HOST_PORT || 3000;
const IMGS_DIR = path.resolve(__dirname, "imgs");
const THUMB_CACHE_DIR = path.resolve(__dirname, ".cache");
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

// Dictionary for all images
let images = {};
let albums = [];
const imageVersions = new Map();

// Specify valid files (lowercase extensions)
const valid_img_files = [".jpg", ".jpeg", ".png"];
const valid_vid_files = [".mp4", ".mov"];
const valid_media_files = [...valid_img_files, ...valid_vid_files];

// Multer temp upload config (streams to OS temp dir to avoid buffering large files in RAM)
const upload = multer({
    dest: os.tmpdir(),
    limits: {
        fileSize: 100 * 1024 * 1024, // 100 MB per file
        files: 50
    }
});

function requireAuth(request, response, next) {
    if (!request.session || !request.session.isLoggedIn) {
        return response.status(401).json({ message: "Authentication required" });
    }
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
                    if (isValidExtension(file, valid_img_files)) {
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

// Get a single full sized image
app.get("/api/get-single-image", requireAuth, async function (request, response) {
    try {
        const idx = parseInt(request.query.img_idx, 10) || 0;
        const album = request.query.album_name;

        if (!album || !images[album] || !images[album][idx]) {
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
});

// Download a single original full-sized image
app.get("/api/download-image", requireAuth, async function (request, response) {
    try {
        const album = sanitizeAlbumName(request.query.album_name);
        const idx = Number.parseInt(request.query.img_idx, 10);

        if (!album || !images[album] || Number.isNaN(idx) || idx < 0 || idx >= images[album].length) {
            return response.status(404).send("Image not found");
        }

        const filename = images[album][idx].split("/").pop();
        const filePath = resolveInsideImgs(album, filename);
        if (!filePath || !isValidExtension(filePath, valid_img_files)) {
            return response.status(400).send("Invalid image path");
        }

        await fs.access(filePath);
        response.setHeader("Cache-Control", "no-store");
        return response.download(filePath, filename, (err) => {
            if (err && !response.headersSent) {
                response.status(500).send("Could not download image");
            }
        });
    } catch (error) {
        console.error("Download image error:", error);
        return response.status(404).send("Image not found");
    }
});

// Stream an entire album of original full-sized images as a ZIP archive
app.get("/api/download-album", requireAuth, async function (request, response) {
    const album = sanitizeAlbumName(request.query.album_name);

    if (!album || !images[album] || images[album].length === 0) {
        return response.status(404).send("Album not found or empty");
    }

    const filesToZip = [];
    for (const imgUrl of images[album]) {
        const filename = imgUrl.split("/").pop();
        const filePath = resolveInsideImgs(album, filename);
        if (filePath && isValidExtension(filePath, valid_img_files)) {
            filesToZip.push({ filePath, filename });
        }
    }

    if (filesToZip.length === 0) {
        return response.status(404).send("No downloadable images in album");
    }

    response.setHeader("Cache-Control", "no-store");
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
});

// Get thumbnail URLs for a slice of an album
app.get("/api/get-thumbnails", requireAuth, function (request, response) {
    const start_idx = parseInt(request.query.start_idx, 10) || 0;
    const end_idx = parseInt(request.query.end_idx, 10) || 10;
    const album = request.query.album_name;

    if (!album || !images[album]) {
        return response.status(404).send("Album not found");
    }

    const chunk = images[album].slice(start_idx, end_idx);
    const thumbnail_urls = chunk.map((img) => {
        const filename = img.split("/").pop();
        const version = imageVersions.get(`${album}/${filename}`);
        const query = version ? `?v=${version}` : "";
        return `/api/thumbnail/${encodeURIComponent(album)}/${encodeURIComponent(filename)}${query}`;
    });
    response.status(200).json(thumbnail_urls);
});

// Resize and serve a single thumbnail
app.get("/api/thumbnail/:album/:filename", requireAuth, async function (request, response) {
    const album = request.params.album;
    const filename = request.params.filename;
    const image_path = resolveInsideImgs(album, filename);

    if (!image_path) {
        return response.status(400).send("Invalid path");
    }

    if (!isValidExtension(filename, valid_img_files)) {
        return response.status(400).send("Not a valid image type");
    }

    try {
        const stats = await fs.stat(image_path);
        if (!stats.isFile()) {
            return response.status(404).send("Image not found");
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

        const buffer = await sharp(image_path)
            .rotate()
            .resize({
                width: 500,
                withoutEnlargement: false
            })
            .jpeg({ quality: 70 })
            .toBuffer();

        await writeThumbnailCache(cachePath, buffer);
        return response.send(buffer);
    } catch (error) {
        if (error && error.code === "ENOENT") {
            return response.status(404).send("Image not found");
        }
        console.error("Thumbnail error:", error);
        return response.status(500).send("Could not generate thumbnail");
    }
});

// Upload one or more photos into an existing or new album
app.post("/api/upload", requireAuth, function (request, response) {
    upload.array("photos", 50)(request, response, async function (err) {
        if (err) {
            const msg = err.code === "LIMIT_FILE_SIZE"
                ? "A file exceeded the 100 MB size limit."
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
                return response.status(400).json({ message: "Select at least one photo to upload." });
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
                if (!safeName || !isValidExtension(safeName, valid_img_files)) {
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
                    message: "No supported image files (.jpg, .jpeg, .png) were uploaded.",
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

        if (!filePath || !isValidExtension(filePath, valid_img_files)) {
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

// Start the server on the given port
app.listen(port, async function () {
    images = await LoadImages();
    console.log(`hosting server on port: ${port}`);
});
