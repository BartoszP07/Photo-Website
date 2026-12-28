const PAGE_SIZE = 30;
const NEW_ALBUM_VALUE = "__new__";
const VALID_IMG_EXTS = [".jpg", ".jpeg", ".png"];
const VALID_VID_EXTS = [".mp4", ".mov"];
const sharePathMatch = /^\/share\/([^/]+)\/?$/.exec(window.location.pathname);
const SHARE_TOKEN = sharePathMatch ? decodeURIComponent(sharePathMatch[1]) : null;
const IS_SHARE_MODE = Boolean(SHARE_TOKEN);

const galleryTitleEl = document.getElementById("gallery-title");
const shareModeBadgeEl = document.getElementById("share-mode-badge");
const shareAlbumBtn = document.getElementById("share-album-btn");
const btnDiv = document.getElementById("img-btn-div");
const albumsGrid = document.getElementById("albums-grid");
const galleryStatus = document.getElementById("gallery-status");
const albumCountEl = document.getElementById("album-count");
const selectModeBtn = document.getElementById("select-mode-btn");
const downloadAlbumBtn = document.getElementById("download-album-btn");
const albumDownloadBar = document.getElementById("album-download-bar");
const albumDownloadLabel = document.getElementById("album-download-label");
const albumDownloadTrack = document.getElementById("album-download-track");
const albumDownloadFill = document.getElementById("album-download-fill");
const albumDownloadSaveBtn = document.getElementById("album-download-save-btn");
const albumDownloadCancelBtn = document.getElementById("album-download-cancel-btn");
const logoutBtn = document.getElementById("logout-btn");
const selectionBar = document.getElementById("selection-bar");
const selectionCountEl = document.getElementById("selection-count");
const selectAllPageBtn = document.getElementById("select-all-page-btn");
const clearSelectionBtn = document.getElementById("clear-selection-btn");
const exitSelectBtn = document.getElementById("exit-select-btn");
const selectionActionBar = document.getElementById("selection-action-bar");
const actionBarCountEl = document.getElementById("action-bar-count");
const bulkDownloadBtn = document.getElementById("bulk-download-btn");
const bulkMoveBtn = document.getElementById("bulk-move-btn");
const bulkDeleteBtn = document.getElementById("bulk-delete-btn");
const albumNavDiv = document.getElementById("album-navigation-div");
const pageNavDiv = document.getElementById("page-navigation-div");
const pageNumberEl = document.getElementById("page-number");
const prevPageBtn = document.getElementById("prev-page-btn");
const nextPageBtn = document.getElementById("next-page-btn");

const lightbox = document.getElementById("img-overlay-div");
const lightboxStage = document.getElementById("items-overlay-div");
const lightboxMedia = lightboxStage.querySelector(".lightbox-media");
const lightboxAlbumEl = document.getElementById("lightbox-album");
const lightboxCounterEl = document.getElementById("lightbox-counter");
const lightboxLoader = document.getElementById("lightbox-loader");
const bigImg = document.getElementById("big-image");
const bigVid = document.getElementById("big-video");
const videoErrorEl = document.getElementById("video-error");
const videoErrorMessageEl = document.getElementById("video-error-message");
const videoErrorDownloadEl = document.getElementById("video-error-download");
const prevImgBtn = document.getElementById("prev-btn");
const nextImgBtn = document.getElementById("next-btn");
const backBtn = document.getElementById("back-btn");
const deleteBtn = document.getElementById("delete-btn");
const downloadImgBtn = document.getElementById("download-img-btn");
const rotateLeftBtn = document.getElementById("rotate-left-btn");
const rotateRightBtn = document.getElementById("rotate-right-btn");

// Upload modal elements
const openUploadBtn = document.getElementById("open-upload-btn");
const uploadModal = document.getElementById("upload-modal");
const uploadCloseBtn = document.getElementById("upload-close-btn");
const uploadCancelBtn = document.getElementById("upload-cancel-btn");
const uploadForm = document.getElementById("upload-form");
const uploadErrorEl = document.getElementById("upload-error");
const uploadAlbumSelect = document.getElementById("upload-album-select");
const newAlbumField = document.getElementById("new-album-field");
const newAlbumInput = document.getElementById("new-album-input");
const uploadDropzone = document.getElementById("upload-dropzone");
const uploadFileInput = document.getElementById("upload-file-input");
const uploadFileSummary = document.getElementById("upload-file-summary");
const uploadFileCount = document.getElementById("upload-file-count");
const uploadFileList = document.getElementById("upload-file-list");
const uploadClearFilesBtn = document.getElementById("upload-clear-files");
const uploadSubmitBtn = document.getElementById("upload-submit-btn");
const uploadProgressEl = document.getElementById("upload-progress");
const uploadProgressLabel = document.getElementById("upload-progress-label");
const uploadProgressTrack = document.getElementById("upload-progress-track");
const uploadProgressFill = document.getElementById("upload-progress-fill");

// Delete confirmation modal elements
const deleteModal = document.getElementById("delete-modal");
const deleteModalTitleEl = document.getElementById("delete-modal-title");
const deleteCloseBtn = document.getElementById("delete-close-btn");
const deleteCancelBtn = document.getElementById("delete-cancel-btn");
const deleteForm = document.getElementById("delete-form");
const deleteContextEl = document.getElementById("delete-context");
const deleteErrorEl = document.getElementById("delete-error");
const deleteConfirmInput = document.getElementById("delete-confirm-input");
const deleteConfirmBtn = document.getElementById("delete-confirm-btn");

// Rename album modal elements
const renameAlbumModal = document.getElementById("rename-album-modal");
const renameAlbumCloseBtn = document.getElementById("rename-album-close-btn");
const renameAlbumCancelBtn = document.getElementById("rename-album-cancel-btn");
const renameAlbumForm = document.getElementById("rename-album-form");
const renameAlbumErrorEl = document.getElementById("rename-album-error");
const renameAlbumInput = document.getElementById("rename-album-input");
const renameAlbumSubmitBtn = document.getElementById("rename-album-submit-btn");

// Delete empty album modal elements
const deleteAlbumModal = document.getElementById("delete-album-modal");
const deleteAlbumCloseBtn = document.getElementById("delete-album-close-btn");
const deleteAlbumCancelBtn = document.getElementById("delete-album-cancel-btn");
const deleteAlbumForm = document.getElementById("delete-album-form");
const deleteAlbumContextEl = document.getElementById("delete-album-context");
const deleteAlbumErrorEl = document.getElementById("delete-album-error");
const deleteAlbumConfirmBtn = document.getElementById("delete-album-confirm-btn");

// Move selected modal elements
const moveModal = document.getElementById("move-modal");
const moveCloseBtn = document.getElementById("move-close-btn");
const moveCancelBtn = document.getElementById("move-cancel-btn");
const moveForm = document.getElementById("move-form");
const moveContextEl = document.getElementById("move-context");
const moveErrorEl = document.getElementById("move-error");
const moveAlbumSelect = document.getElementById("move-album-select");
const moveNewAlbumField = document.getElementById("move-new-album-field");
const moveNewAlbumInput = document.getElementById("move-new-album-input");
const moveSubmitBtn = document.getElementById("move-submit-btn");

// Share modal elements
const shareModal = document.getElementById("share-modal");
const shareCloseBtn = document.getElementById("share-close-btn");
const shareDoneBtn = document.getElementById("share-done-btn");
const shareForm = document.getElementById("share-form");
const shareContextEl = document.getElementById("share-context");
const shareErrorEl = document.getElementById("share-error");
const shareExpirySelect = document.getElementById("share-expiry-select");
const shareCreateBtn = document.getElementById("share-create-btn");
const shareEmptyEl = document.getElementById("share-empty");
const shareLinksList = document.getElementById("share-links-list");

let albumsData = [];
let albumNames = [];
let albumButtons = [];
let allAlbumsBtn = null;
let isAlbumsOverview = false;
let currentAlbum = "";
let page = 0; // 0-based internal page index
let totalPages = 1;
let totalImages = 0;
let currentGlobalIndex = 0;
let lastFocusedThumb = null;
let targetAlbumForAction = "";
let lastActionTrigger = null;
let selectedUploadFiles = [];
let activeUploadXhr = null;
let isRotating = false;
let mediaMetaByIndex = new Map();
let lightboxLoadToken = 0;
let isSelectMode = false;
const selectedIndices = new Set();
let lastSelectedIndex = null;
let pendingDeleteIndices = null;
let isBulkDownloading = false;
let isSharingMedia = false;
let albumDownloadController = null;
let pendingAlbumShare = null;

// shortcut: caps in-memory iOS direct-to-Photos share to avoid Safari tab OOM; larger albums fall back to ZIP
const IOS_DIRECT_SHARE_MAX_ITEMS = 60;
const IOS_DIRECT_SHARE_MAX_BYTES = 300 * 1024 * 1024;

function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function triggerBlobDownload(blob, filename) {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
}

function setAlbumDownloadProgress(percent, label, options = {}) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    albumDownloadBar.hidden = false;
    albumDownloadLabel.textContent = label;
    albumDownloadTrack.setAttribute("aria-valuenow", String(clamped));
    albumDownloadFill.style.transform = `scaleX(${clamped / 100})`;
    albumDownloadSaveBtn.hidden = !options.showSaveBtn;
    if (options.saveLabel) {
        albumDownloadSaveBtn.textContent = options.saveLabel;
    }
    albumDownloadCancelBtn.textContent = options.cancelLabel || "Cancel";
}

function resetAlbumDownloadBar() {
    if (albumDownloadController) {
        albumDownloadController.abort();
        albumDownloadController = null;
    }
    pendingAlbumShare = null;
    albumDownloadBar.hidden = true;
    albumDownloadSaveBtn.hidden = true;
    albumDownloadFill.style.transform = "scaleX(0)";
    albumDownloadTrack.setAttribute("aria-valuenow", "0");
    downloadAlbumBtn.classList.remove("is-busy");
    downloadAlbumBtn.removeAttribute("aria-busy");
}

async function tryNativeShareFiles(files) {
    if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
        return "unsupported";
    }
    if (!navigator.canShare({ files })) {
        return "unsupported";
    }
    try {
        await navigator.share({ files });
        return "shared";
    } catch (error) {
        if (error && error.name === "AbortError") {
            return "cancelled";
        }
        if (error && error.name === "NotAllowedError") {
            return "needs-gesture";
        }
        return "failed";
    }
}

async function downloadAlbumForIOS(album, count, signal) {
    if (count <= 0 || count > IOS_DIRECT_SHARE_MAX_ITEMS) {
        return { fallbackToZip: true };
    }
    if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
        return { fallbackToZip: true };
    }

    const files = new Array(count);
    let completed = 0;
    let totalBytes = 0;
    let nextIdx = 0;
    let exceededLimit = false;

    setAlbumDownloadProgress(0, `Preparing "${album}" — 0 / ${count} (0%)`);

    async function worker() {
        while (nextIdx < count && !exceededLimit) {
            const idx = nextIdx++;
            const response = await fetch(getImageDownloadUrl(album, idx), { signal });
            if (response.status === 401 && !IS_SHARE_MODE) {
                window.location.href = "/";
                throw new Error("AUTH_REDIRECT");
            }
            if (!response.ok) {
                throw new Error(`Status ${response.status}`);
            }

            const blob = await response.blob();
            totalBytes += blob.size;
            if (totalBytes > IOS_DIRECT_SHARE_MAX_BYTES) {
                exceededLimit = true;
                return;
            }

            const fallbackName = blob.type && blob.type.startsWith("video/")
                ? `video-${idx + 1}.mp4`
                : `photo-${idx + 1}.jpg`;
            const filename = getFilenameFromResponse(response, fallbackName);
            files[idx] = new File([blob], filename, { type: blob.type || "image/jpeg" });

            completed += 1;
            const pct = Math.round((completed / count) * 100);
            setAlbumDownloadProgress(pct, `Preparing "${album}" — ${completed} / ${count} (${pct}%)`);
        }
    }

    const concurrency = Math.min(4, count);
    await Promise.all(Array.from({ length: concurrency }, () => worker()));

    if (exceededLimit) {
        return { fallbackToZip: true };
    }

    const shareResult = await tryNativeShareFiles(files);
    if (shareResult === "shared" || shareResult === "cancelled") {
        resetAlbumDownloadBar();
        return { handled: true };
    }
    if (shareResult === "needs-gesture") {
        pendingAlbumShare = { files };
        const noun = files.length === 1 ? "item" : "items";
        setAlbumDownloadProgress(
            100,
            `Ready — ${files.length} ${noun} from "${album}"`,
            { showSaveBtn: true, saveLabel: `Save ${files.length} to Photos`, cancelLabel: "Dismiss" }
        );
        return { handled: true };
    }

    return { fallbackToZip: true };
}

async function downloadAlbumZipWithProgress(album, url, signal) {
    setAlbumDownloadProgress(0, `Starting download of "${album}"...`);

    const response = await fetch(url, { signal });
    if (response.status === 401 && !IS_SHARE_MODE) {
        window.location.href = "/";
        return;
    }
    if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
    }

    const estimatedSize = Number(response.headers.get("x-estimated-size"))
        || Number(response.headers.get("content-length"))
        || 0;
    const filename = getFilenameFromResponse(response, `${album}.zip`);

    let blob;
    let received = 0;

    if (response.body && typeof response.body.getReader === "function") {
        const reader = response.body.getReader();
        const chunks = [];
        let lastUpdate = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            received += value.byteLength;

            const now = performance.now();
            if (now - lastUpdate >= 60) {
                lastUpdate = now;
                if (estimatedSize > 0) {
                    const pct = Math.min(99, Math.round((received / estimatedSize) * 100));
                    setAlbumDownloadProgress(
                        pct,
                        `Downloading "${album}" — ${pct}% (${formatBytes(received)} / ${formatBytes(estimatedSize)})`
                    );
                } else {
                    setAlbumDownloadProgress(50, `Downloading "${album}" — ${formatBytes(received)}`);
                }
            }
        }
        blob = new Blob(chunks, { type: "application/zip" });
    } else {
        blob = await response.blob();
        received = blob.size;
    }

    if (isIOSDevice()) {
        const zipFile = new File([blob], filename, { type: "application/zip" });
        const shareResult = await tryNativeShareFiles([zipFile]);
        if (shareResult === "shared" || shareResult === "cancelled") {
            resetAlbumDownloadBar();
            return;
        }
        if (shareResult === "needs-gesture") {
            pendingAlbumShare = { files: [zipFile], fallbackBlob: blob, fallbackFilename: filename };
            setAlbumDownloadProgress(
                100,
                `Ready — "${album}.zip" (${formatBytes(received)})`,
                { showSaveBtn: true, saveLabel: "Save album ZIP", cancelLabel: "Dismiss" }
            );
            return;
        }
    }

    setAlbumDownloadProgress(100, `Downloaded "${album}" (${formatBytes(received)})`, { cancelLabel: "Dismiss" });
    triggerBlobDownload(blob, filename);
    setTimeout(() => {
        if (!albumDownloadController && !pendingAlbumShare) {
            albumDownloadBar.hidden = true;
        }
    }, 2500);
}

async function handleAlbumDownloadClick(event) {
    event.preventDefault();
    if (!currentAlbum || totalImages <= 0 || albumDownloadController) return;

    const album = currentAlbum;
    const count = totalImages;
    const url = getAlbumDownloadUrl(album);
    const controller = new AbortController();
    albumDownloadController = controller;
    pendingAlbumShare = null;
    downloadAlbumBtn.classList.add("is-busy");
    downloadAlbumBtn.setAttribute("aria-busy", "true");

    try {
        if (isIOSDevice()) {
            const iosResult = await downloadAlbumForIOS(album, count, controller.signal);
            if (iosResult.handled) {
                return;
            }
        }

        await downloadAlbumZipWithProgress(album, url, controller.signal);
    } catch (error) {
        if (error && (error.name === "AbortError" || error.message === "AUTH_REDIRECT")) {
            return;
        }
        console.error("Album download failed:", error);
        resetAlbumDownloadBar();
        showStatus("Could not download album. Please try again.", true);
    } finally {
        if (albumDownloadController === controller) {
            albumDownloadController = null;
        }
        downloadAlbumBtn.classList.remove("is-busy");
        downloadAlbumBtn.removeAttribute("aria-busy");
    }
}

function isIOSDevice() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function getFilenameFromResponse(response, fallback = "photo.jpg") {
    const header = response.headers.get("content-disposition") || "";
    const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match) {
        try {
            return decodeURIComponent(utf8Match[1]);
        } catch {}
    }
    const asciiMatch = header.match(/filename="([^"]+)"|filename=([^;\s]+)/i);
    if (asciiMatch) {
        return (asciiMatch[1] || asciiMatch[2]).trim();
    }
    return fallback;
}

async function handleMediaDownloadClick(event, linkEl) {
    if (linkEl.classList.contains("is-disabled") || linkEl.classList.contains("is-busy")) {
        event.preventDefault();
        return;
    }

    // Desktop & Android keep native <a download>; iOS opens the native Share Sheet ("Save Image" to Photos)
    if (!isIOSDevice() || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
        return;
    }

    event.preventDefault();
    if (isSharingMedia) return;

    const url = linkEl.href;
    isSharingMedia = true;
    linkEl.classList.add("is-busy");
    linkEl.setAttribute("aria-busy", "true");

    try {
        const response = await fetch(url);
        if (response.status === 401 && !IS_SHARE_MODE) {
            window.location.href = "/";
            return;
        }
        if (!response.ok) {
            throw new Error(`Status ${response.status}`);
        }

        const blob = await response.blob();
        const fallbackName = blob.type && blob.type.startsWith("video/") ? "video.mp4" : "photo.jpg";
        const filename = getFilenameFromResponse(response, fallbackName);
        const file = new File([blob], filename, { type: blob.type || "image/jpeg" });

        if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file] });
            return;
        }
        window.location.href = url;
    } catch (error) {
        if (error && error.name === "AbortError") {
            return;
        }
        // Fallback to direct download if Web Share fails (e.g. gesture timeout on slow connection)
        window.location.href = url;
    } finally {
        isSharingMedia = false;
        linkEl.classList.remove("is-busy");
        linkEl.removeAttribute("aria-busy");
    }
}

function getImageDownloadUrl(album, idx) {
    if (IS_SHARE_MODE) {
        return `/api/share/${encodeURIComponent(SHARE_TOKEN)}/download-image?img_idx=${idx}`;
    }
    return `/api/download-image?album_name=${encodeURIComponent(album)}&img_idx=${idx}`;
}

function getVideoStreamUrl(album, idx) {
    if (IS_SHARE_MODE) {
        return `/api/share/${encodeURIComponent(SHARE_TOKEN)}/video?img_idx=${idx}`;
    }
    return `/api/video?album_name=${encodeURIComponent(album)}&img_idx=${idx}`;
}

function getAlbumDownloadUrl(album) {
    if (IS_SHARE_MODE) {
        return `/api/share/${encodeURIComponent(SHARE_TOKEN)}/download-album`;
    }
    return `/api/download-album?album_name=${encodeURIComponent(album)}`;
}

function getThumbnailsApiUrl(album, startIdx, endIdx) {
    if (IS_SHARE_MODE) {
        return `/api/share/${encodeURIComponent(SHARE_TOKEN)}/thumbnails?start_idx=${startIdx}&end_idx=${endIdx}`;
    }
    return `/api/get-thumbnails?start_idx=${startIdx}&end_idx=${endIdx}&album_name=${encodeURIComponent(album)}`;
}

function getSingleImageUrl(album, idx) {
    const cacheBust = Date.now();
    if (IS_SHARE_MODE) {
        return `/api/share/${encodeURIComponent(SHARE_TOKEN)}/image?img_idx=${idx}&t=${cacheBust}`;
    }
    return `/api/get-single-image?img_idx=${idx}&album_name=${encodeURIComponent(album)}&t=${cacheBust}`;
}

function formatDuration(seconds) {
    if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
        return "";
    }
    const totalSeconds = Math.round(seconds);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function normalizeThumbItem(raw) {
    if (typeof raw === "string") {
        const lower = raw.toLowerCase();
        const isVideo = VALID_VID_EXTS.some((ext) => lower.endsWith(ext) || lower.includes(`${ext}?`));
        return { url: raw, type: isVideo ? "video" : "image", duration: null };
    }
    return {
        url: raw.url,
        type: raw.type === "video" ? "video" : "image",
        duration: typeof raw.duration === "number" ? raw.duration : null
    };
}

function isCurrentMediaVideo() {
    const meta = mediaMetaByIndex.get(currentGlobalIndex);
    return Boolean(meta && meta.type === "video");
}

function createPlayIconSvg() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "22");
    svg.setAttribute("height", "22");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("aria-hidden", "true");

    const polygon = document.createElementNS(svgNS, "polygon");
    polygon.setAttribute("points", "7,4 20,12 7,20");
    svg.appendChild(polygon);
    return svg;
}

function createDownloadIconSvg(size = 16) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4");
    const poly = document.createElementNS(svgNS, "polyline");
    poly.setAttribute("points", "7 10 12 15 17 10");
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", "12");
    line.setAttribute("y1", "15");
    line.setAttribute("x2", "12");
    line.setAttribute("y2", "3");

    svg.append(path, poly, line);
    return svg;
}

function createCheckIconSvg() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "3");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const poly = document.createElementNS(svgNS, "polyline");
    poly.setAttribute("points", "20 6 9 17 4 12");
    svg.appendChild(poly);
    return svg;
}

function updateBodyScrollLock() {
    const anyModalOpen = !lightbox.hidden
        || !uploadModal.hidden
        || !deleteModal.hidden
        || !renameAlbumModal.hidden
        || !deleteAlbumModal.hidden
        || !moveModal.hidden
        || !shareModal.hidden;
    document.body.classList.toggle("lightbox-open", anyModalOpen);
}

function syncSelectionUI() {
    const count = selectedIndices.size;
    const countLabel = count === 1 ? "1 selected" : `${count} selected`;

    selectModeBtn.setAttribute("aria-pressed", isSelectMode ? "true" : "false");
    selectModeBtn.classList.toggle("is-active", isSelectMode);
    selectModeBtn.textContent = isSelectMode ? "Done" : "Select";

    btnDiv.classList.toggle("is-select-mode", isSelectMode);
    selectionBar.hidden = !isSelectMode;
    selectionCountEl.textContent = countLabel;
    clearSelectionBtn.disabled = count === 0;

    const showActionBar = isSelectMode && count > 0;
    selectionActionBar.hidden = !showActionBar;
    document.body.classList.toggle("has-selection-bar", showActionBar);
    actionBarCountEl.textContent = countLabel;

    const tiles = btnDiv.querySelectorAll(".photo-tile");
    tiles.forEach((tile) => {
        const idx = Number.parseInt(tile.dataset.globalIdx, 10);
        const isSelected = isSelectMode && selectedIndices.has(idx);
        tile.classList.toggle("is-selected", isSelected);
        const btn = tile.querySelector(".img-btn");
        if (btn) {
            if (isSelectMode) {
                btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
            } else {
                btn.removeAttribute("aria-pressed");
            }
        }
    });
}

function setSelectMode(active) {
    const next = Boolean(active) && !isAlbumsOverview && Boolean(currentAlbum) && totalImages > 0;
    isSelectMode = next;
    if (!next) {
        selectedIndices.clear();
        lastSelectedIndex = null;
    }
    syncSelectionUI();
}

function toggleTileSelection(globalIdx, shiftKey) {
    if (shiftKey && lastSelectedIndex !== null) {
        const start = Math.min(lastSelectedIndex, globalIdx);
        const end = Math.max(lastSelectedIndex, globalIdx);
        for (let i = start; i <= end; i += 1) {
            selectedIndices.add(i);
        }
    } else if (selectedIndices.has(globalIdx)) {
        selectedIndices.delete(globalIdx);
    } else {
        selectedIndices.add(globalIdx);
    }
    lastSelectedIndex = globalIdx;
    syncSelectionUI();
}

function showStatus(message, isError = false) {
    galleryStatus.textContent = message;
    galleryStatus.classList.toggle("is-error", isError);
    galleryStatus.hidden = false;
}

function hideStatus() {
    galleryStatus.hidden = true;
    galleryStatus.textContent = "";
    galleryStatus.classList.remove("is-error");
}

function showSkeletons(count = 12) {
    btnDiv.textContent = "";
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
        const tile = document.createElement("div");
        tile.className = "skeleton-tile";
        tile.setAttribute("aria-hidden", "true");
        fragment.appendChild(tile);
    }
    btnDiv.appendChild(fragment);
}

function updatePaginationUI() {
    if (isAlbumsOverview) {
        pageNavDiv.hidden = true;
        selectModeBtn.hidden = true;
        shareAlbumBtn.hidden = true;
        downloadAlbumBtn.hidden = true;
        downloadAlbumBtn.removeAttribute("href");
        const count = albumsData.length;
        albumCountEl.textContent = count === 1 ? "1 album" : `${count} albums`;
        return;
    }

    totalPages = Math.max(1, Math.ceil(totalImages / PAGE_SIZE));
    if (page >= totalPages) page = totalPages - 1;

    pageNumberEl.textContent = `Page ${page + 1} / ${totalPages}`;
    prevPageBtn.disabled = page <= 0;
    nextPageBtn.disabled = page >= totalPages - 1;
    pageNavDiv.hidden = totalImages === 0;

    if (currentAlbum) {
        const label = totalImages === 1 ? "1 item" : `${totalImages} items`;
        albumCountEl.textContent = label;
    } else {
        albumCountEl.textContent = "";
    }

    shareAlbumBtn.hidden = IS_SHARE_MODE || !currentAlbum;

    if (currentAlbum && totalImages > 0) {
        selectModeBtn.hidden = IS_SHARE_MODE;
        downloadAlbumBtn.href = getAlbumDownloadUrl(currentAlbum);
        downloadAlbumBtn.setAttribute(
            "aria-label",
            `Download all ${totalImages} full-size items from ${currentAlbum}`
        );
        downloadAlbumBtn.hidden = false;
    } else {
        selectModeBtn.hidden = true;
        if (isSelectMode) setSelectMode(false);
        downloadAlbumBtn.hidden = true;
        downloadAlbumBtn.removeAttribute("href");
    }
}

function scrollTopPage() {
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function prevPage() {
    if (page <= 0) return;
    page -= 1;
    updatePaginationUI();
    scrollTopPage();
    await loadThumbnails();
}

async function nextPage() {
    if (page >= totalPages - 1) return;
    page += 1;
    updatePaginationUI();
    scrollTopPage();
    await loadThumbnails();
}

function createThumbnailButton(item, pageLocalIndex) {
    const tile = document.createElement("div");
    tile.className = "photo-tile";

    const isVideo = item.type === "video";
    const mediaLabel = isVideo ? "video" : "photo";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isVideo ? "img-btn is-video" : "img-btn";
    const globalIdx = page * PAGE_SIZE + pageLocalIndex;
    tile.dataset.globalIdx = String(globalIdx);
    const isSelected = isSelectMode && selectedIndices.has(globalIdx);
    if (isSelected) tile.classList.add("is-selected");
    if (isSelectMode) btn.setAttribute("aria-pressed", isSelected ? "true" : "false");

    const durationText = isVideo ? formatDuration(item.duration) : "";
    const durationSuffix = durationText ? `, duration ${durationText}` : "";
    btn.setAttribute(
        "aria-label",
        `Open ${mediaLabel} ${globalIdx + 1} of ${totalImages || ""}${durationSuffix}`.trim()
    );

    const img = document.createElement("img");
    img.src = item.url;
    img.alt = `${currentAlbum} ${mediaLabel} ${globalIdx + 1}`;
    img.loading = "lazy";
    img.decoding = "async";
    if (isVideo) {
        img.onerror = () => {
            img.hidden = true;
        };
    }
    btn.appendChild(img);

    const checkBadge = document.createElement("span");
    checkBadge.className = "tile-checkbox";
    checkBadge.setAttribute("aria-hidden", "true");
    checkBadge.appendChild(createCheckIconSvg());
    btn.appendChild(checkBadge);

    if (isVideo) {
        const playBadge = document.createElement("span");
        playBadge.className = "video-play-badge";
        playBadge.setAttribute("aria-hidden", "true");
        playBadge.appendChild(createPlayIconSvg());
        btn.appendChild(playBadge);

        if (durationText) {
            const durationBadge = document.createElement("span");
            durationBadge.className = "video-duration-badge";
            durationBadge.textContent = durationText;
            durationBadge.setAttribute("aria-hidden", "true");
            btn.appendChild(durationBadge);
        }
    }

    btn.addEventListener("click", (event) => {
        if (isSelectMode) {
            toggleTileSelection(globalIdx, event.shiftKey);
        } else {
            openLightbox(globalIdx, btn);
        }
    });
    tile.appendChild(btn);

    const dlLink = document.createElement("a");
    dlLink.className = "tile-download-btn";
    dlLink.href = getImageDownloadUrl(currentAlbum, globalIdx);
    dlLink.setAttribute("download", "");
    dlLink.setAttribute("aria-label", `Download original ${mediaLabel} ${globalIdx + 1}`);
    dlLink.title = `Download original ${mediaLabel}`;
    dlLink.appendChild(createDownloadIconSvg(16));
    dlLink.addEventListener("click", (event) => handleMediaDownloadClick(event, dlLink));
    tile.appendChild(dlLink);

    return tile;
}

async function loadThumbnails() {
    if (!currentAlbum) {
        btnDiv.textContent = "";
        return;
    }

    hideStatus();
    if (totalImages > 0) {
        showSkeletons(Math.min(PAGE_SIZE, totalImages));
    } else {
        btnDiv.textContent = "";
    }

    const startIdx = page * PAGE_SIZE;
    const endIdx = startIdx + PAGE_SIZE;

    try {
        const response = await fetch(getThumbnailsApiUrl(currentAlbum, startIdx, endIdx));

        if (!IS_SHARE_MODE && response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (IS_SHARE_MODE && response.status === 404) {
            btnDiv.textContent = "";
            showStatus("This share link is invalid or has expired.", true);
            return;
        }

        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }

        const thumbnails = await response.json();
        btnDiv.textContent = "";

        if (!Array.isArray(thumbnails) || thumbnails.length === 0) {
            showStatus("This album has no photos or videos yet.");
            return;
        }

        const fragment = document.createDocumentFragment();
        thumbnails.forEach((rawItem, idx) => {
            const item = normalizeThumbItem(rawItem);
            mediaMetaByIndex.set(startIdx + idx, item);
            fragment.appendChild(createThumbnailButton(item, idx));
        });
        btnDiv.appendChild(fragment);
    } catch (error) {
        console.error("Failed to load thumbnails:", error);
        btnDiv.textContent = "";
        showStatus("Could not load media for this album. Please try again.", true);
    }
}

async function fetchAlbumTotal() {
    if (!currentAlbum) {
        totalImages = 0;
        updatePaginationUI();
        return;
    }

    try {
        const encodedAlbum = encodeURIComponent(currentAlbum);
        const response = await fetch(`/api/get-total-album-images?album_name=${encodedAlbum}`);
        if (response.status === 401) {
            window.location.href = "/";
            return;
        }
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const count = await response.json();
        totalImages = Number(count) || 0;
    } catch (error) {
        console.error("Failed to get album image count:", error);
        totalImages = 0;
    }
    updatePaginationUI();
}

function renderAlbumButtons() {
    albumNavDiv.textContent = "";
    albumButtons = [];
    allAlbumsBtn = null;

    if (albumNames.length === 0) {
        return;
    }

    const fragment = document.createDocumentFragment();

    allAlbumsBtn = document.createElement("button");
    allAlbumsBtn.type = "button";
    allAlbumsBtn.textContent = "All Albums";
    allAlbumsBtn.className = "album-nav-btn";
    allAlbumsBtn.setAttribute("aria-pressed", isAlbumsOverview ? "true" : "false");
    if (isAlbumsOverview) allAlbumsBtn.classList.add("selected");
    allAlbumsBtn.addEventListener("click", openAlbumsOverview);
    fragment.appendChild(allAlbumsBtn);

    albumNames.forEach((name) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = name;
        btn.className = "album-nav-btn";
        const isSelected = !isAlbumsOverview && name === currentAlbum;
        btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
        if (isSelected) btn.classList.add("selected");

        btn.addEventListener("click", () => selectAlbum(name, btn));
        albumButtons.push(btn);
        fragment.appendChild(btn);
    });
    albumNavDiv.appendChild(fragment);
}

function renderAlbumsOverview() {
    btnDiv.hidden = true;
    btnDiv.textContent = "";
    albumsGrid.textContent = "";
    hideStatus();

    if (albumsData.length === 0) {
        albumsGrid.hidden = true;
        showStatus("No albums found yet. Click + Upload to add your first photos or videos.");
        return;
    }

    albumsGrid.hidden = false;
    const fragment = document.createDocumentFragment();

    albumsData.forEach((album) => {
        const card = document.createElement("article");
        card.className = "album-card";

        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "album-card-open";
        openBtn.setAttribute("aria-label", `Open album ${album.name}`);

        const cover = document.createElement("div");
        cover.className = "album-card-cover";

        if (album.coverUrl) {
            const img = document.createElement("img");
            img.src = album.coverUrl;
            img.alt = `${album.name} cover`;
            img.loading = "lazy";
            img.decoding = "async";
            img.onerror = () => {
                cover.textContent = "";
                const fallback = document.createElement("span");
                fallback.className = "album-card-empty";
                fallback.textContent = "No preview";
                cover.appendChild(fallback);
            };
            cover.appendChild(img);
        } else {
            const emptyLabel = document.createElement("span");
            emptyLabel.className = "album-card-empty";
            emptyLabel.textContent = "Empty album";
            cover.appendChild(emptyLabel);
        }

        const meta = document.createElement("div");
        meta.className = "album-card-meta";

        const title = document.createElement("span");
        title.className = "album-card-title";
        title.textContent = album.name;

        const count = document.createElement("span");
        count.className = "album-card-count";
        count.textContent = album.count === 1 ? "1 item" : `${album.count} items`;

        meta.append(title, count);
        openBtn.append(cover, meta);
        openBtn.addEventListener("click", () => selectAlbum(album.name));

        const actions = document.createElement("div");
        actions.className = "album-card-actions";

        const renameBtn = document.createElement("button");
        renameBtn.type = "button";
        renameBtn.className = "album-action-btn";
        renameBtn.textContent = "Rename";
        renameBtn.setAttribute("aria-label", `Rename album ${album.name}`);
        renameBtn.addEventListener("click", () => openRenameAlbumModal(album.name, renameBtn));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "album-action-btn is-danger";
        delBtn.textContent = "Delete";
        delBtn.setAttribute("aria-label", `Delete empty album ${album.name}`);
        if (album.count > 0) {
            delBtn.disabled = true;
            delBtn.title = "Empty this album before deleting";
        } else {
            delBtn.title = "Delete empty album";
            delBtn.addEventListener("click", () => openDeleteAlbumModal(album.name, delBtn));
        }

        actions.append(renameBtn, delBtn);
        card.append(openBtn, actions);
        fragment.appendChild(card);
    });

    albumsGrid.appendChild(fragment);
}

async function fetchAlbumsData() {
    const response = await fetch("/api/albums");
    if (response.status === 401) {
        window.location.href = "/";
        return false;
    }
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const list = await response.json();
    albumsData = Array.isArray(list) ? list : [];
    albumNames = albumsData.map((a) => a.name);
    return true;
}

async function openAlbumsOverview() {
    setSelectMode(false);
    isAlbumsOverview = true;
    try {
        const ok = await fetchAlbumsData();
        if (!ok) return;
    } catch (error) {
        console.error("Failed to refresh albums:", error);
    }
    renderAlbumButtons();
    updatePaginationUI();
    renderAlbumsOverview();
    scrollTopPage();
}

async function selectAlbum(albumName, selectedBtn) {
    if (!isAlbumsOverview && albumName === currentAlbum) return;

    setSelectMode(false);
    isAlbumsOverview = false;
    albumsGrid.hidden = true;
    btnDiv.hidden = false;
    page = 0;
    currentAlbum = albumName;
    mediaMetaByIndex.clear();

    if (allAlbumsBtn) {
        allAlbumsBtn.classList.remove("selected");
        allAlbumsBtn.setAttribute("aria-pressed", "false");
    }

    albumButtons.forEach((btn) => {
        const isSelected = btn === selectedBtn || btn.textContent === albumName;
        btn.classList.toggle("selected", isSelected);
        btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });

    await fetchAlbumTotal();
    await loadThumbnails();
}

async function refreshAlbums(preferredAlbum = currentAlbum, stayInOverview = isAlbumsOverview) {
    const ok = await fetchAlbumsData();
    if (!ok) return;

    if (albumNames.length === 0) {
        currentAlbum = "";
        isAlbumsOverview = false;
        albumsGrid.hidden = true;
        btnDiv.hidden = false;
        mediaMetaByIndex.clear();
        renderAlbumButtons();
        updatePaginationUI();
        btnDiv.textContent = "";
        showStatus("No albums found yet. Click + Upload to add your first photos or videos.");
        return;
    }

    currentAlbum = albumNames.includes(preferredAlbum) ? preferredAlbum : albumNames[0];
    isAlbumsOverview = Boolean(stayInOverview);
    mediaMetaByIndex.clear();
    renderAlbumButtons();

    if (isAlbumsOverview) {
        updatePaginationUI();
        renderAlbumsOverview();
        return;
    }

    albumsGrid.hidden = true;
    btnDiv.hidden = false;
    await fetchAlbumTotal();
    await loadThumbnails();
}

/* Lightbox */
function stopLightboxVideo() {
    bigVid.onloadedmetadata = null;
    bigVid.oncanplay = null;
    bigVid.onerror = null;
    bigVid.pause();
    bigVid.removeAttribute("src");
    bigVid.removeAttribute("poster");
    bigVid.load();
    bigVid.hidden = true;
    videoErrorEl.hidden = true;
}

function showVideoError(message) {
    stopLightboxVideo();
    lightboxLoader.hidden = true;
    videoErrorMessageEl.textContent = message;
    videoErrorDownloadEl.href = getImageDownloadUrl(currentAlbum, currentGlobalIndex);
    videoErrorEl.hidden = false;
}

function updateLightboxControls(isVideo = isCurrentMediaVideo()) {
    lightboxAlbumEl.textContent = currentAlbum;
    lightboxCounterEl.textContent = totalImages > 0
        ? `${currentGlobalIndex + 1} / ${totalImages}`
        : "";
    prevImgBtn.disabled = isRotating || currentGlobalIndex <= 0;
    nextImgBtn.disabled = isRotating || currentGlobalIndex >= totalImages - 1;
    deleteBtn.hidden = IS_SHARE_MODE;
    deleteBtn.disabled = IS_SHARE_MODE || isRotating || totalImages === 0;
    deleteBtn.setAttribute("aria-label", isVideo ? "Delete video" : "Delete photo");

    rotateLeftBtn.hidden = IS_SHARE_MODE || isVideo;
    rotateRightBtn.hidden = IS_SHARE_MODE || isVideo;
    rotateLeftBtn.disabled = IS_SHARE_MODE || isVideo || isRotating || totalImages === 0;
    rotateRightBtn.disabled = IS_SHARE_MODE || isVideo || isRotating || totalImages === 0;

    const canDownload = !isRotating && totalImages > 0 && Boolean(currentAlbum);
    const dlLabel = isVideo ? "Download original video" : "Download full-size photo";
    downloadImgBtn.href = canDownload ? getImageDownloadUrl(currentAlbum, currentGlobalIndex) : "#";
    downloadImgBtn.setAttribute("aria-label", dlLabel);
    downloadImgBtn.title = `${dlLabel} (D)`;
    downloadImgBtn.classList.toggle("is-disabled", !canDownload);
    downloadImgBtn.setAttribute("aria-disabled", canDownload ? "false" : "true");
    downloadImgBtn.tabIndex = canDownload ? 0 : -1;
}

function bustThumbnailCache(globalIdx, version) {
    const localIdx = globalIdx - page * PAGE_SIZE;
    if (localIdx < 0 || localIdx >= btnDiv.children.length) return;
    const img = btnDiv.children[localIdx].querySelector("img");
    if (!img) return;
    const baseSrc = img.src.split("?")[0];
    img.src = `${baseSrc}?v=${version}`;
}

async function rotateCurrentImage(degrees) {
    if (isRotating || totalImages === 0 || !currentAlbum || isCurrentMediaVideo()) return;

    isRotating = true;
    updateLightboxControls(false);
    bigImg.classList.add("is-loading");
    lightboxLoader.textContent = "Rotating...";
    lightboxLoader.hidden = false;

    try {
        const response = await fetch("/api/rotate-image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                album_name: currentAlbum,
                img_idx: currentGlobalIndex,
                degrees
            })
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error(data.message || "Could not rotate image.");
        }

        bustThumbnailCache(currentGlobalIndex, data.version || Date.now());
        isRotating = false;
        loadLightboxMedia();
    } catch (error) {
        console.error("Rotate request failed:", error);
        isRotating = false;
        updateLightboxControls(false);
        bigImg.classList.remove("is-loading");
        lightboxLoader.textContent = error.message || "Could not rotate image";
        lightboxLoader.hidden = false;
    }
}

async function ensureMediaMeta(globalIdx) {
    if (mediaMetaByIndex.has(globalIdx)) {
        return mediaMetaByIndex.get(globalIdx);
    }
    const response = await fetch(getThumbnailsApiUrl(currentAlbum, globalIdx, globalIdx + 1));
    if (!IS_SHARE_MODE && response.status === 401) {
        window.location.href = "/";
        return null;
    }
    if (!response.ok) {
        return null;
    }
    const items = await response.json();
    if (Array.isArray(items) && items.length > 0) {
        const meta = normalizeThumbItem(items[0]);
        mediaMetaByIndex.set(globalIdx, meta);
        return meta;
    }
    return null;
}

async function loadLightboxMedia() {
    const loadToken = ++lightboxLoadToken;
    stopLightboxVideo();

    let meta = mediaMetaByIndex.get(currentGlobalIndex);
    if (!meta && currentAlbum) {
        updateLightboxControls(false);
        bigImg.hidden = true;
        lightboxLoader.textContent = "Loading...";
        lightboxLoader.hidden = false;
        try {
            meta = await ensureMediaMeta(currentGlobalIndex);
        } catch (error) {
            console.error("Failed to fetch media metadata:", error);
        }
        if (loadToken !== lightboxLoadToken || lightbox.hidden) return;
    }

    const isVideo = Boolean(meta && meta.type === "video");
    updateLightboxControls(isVideo);

    if (isVideo) {
        bigImg.onload = null;
        bigImg.onerror = null;
        bigImg.hidden = true;
        bigImg.classList.remove("is-loading");
        bigImg.removeAttribute("src");

        videoErrorEl.hidden = true;
        bigVid.hidden = false;
        if (meta && meta.url) {
            bigVid.poster = meta.url;
        }
        lightboxLoader.textContent = "Loading video...";
        lightboxLoader.hidden = false;

        bigVid.onloadedmetadata = () => {
            if (loadToken !== lightboxLoadToken) return;
            if (bigVid.videoWidth === 0) {
                showVideoError(
                    "This video's codec isn't supported by your browser. Download the original file to watch it."
                );
                return;
            }
            lightboxLoader.hidden = true;
        };

        bigVid.oncanplay = () => {
            if (loadToken !== lightboxLoadToken) return;
            lightboxLoader.hidden = true;
        };

        bigVid.onerror = () => {
            if (loadToken !== lightboxLoadToken) return;
            showVideoError(
                "This video format or codec isn't supported by your browser. Download the original file to play it locally."
            );
        };

        bigVid.src = getVideoStreamUrl(currentAlbum, currentGlobalIndex);
        bigVid.load();
        return;
    }

    bigImg.hidden = false;
    bigImg.classList.add("is-loading");
    lightboxLoader.hidden = false;

    const targetSrc = getSingleImageUrl(currentAlbum, currentGlobalIndex);

    bigImg.onload = () => {
        if (loadToken !== lightboxLoadToken) return;
        bigImg.classList.remove("is-loading");
        lightboxLoader.hidden = true;
    };

    bigImg.onerror = () => {
        if (loadToken !== lightboxLoadToken) return;
        bigImg.classList.remove("is-loading");
        lightboxLoader.textContent = "Failed to load image";
        lightboxLoader.hidden = false;
    };

    lightboxLoader.textContent = "Loading...";
    bigImg.alt = `${currentAlbum} photo ${currentGlobalIndex + 1} of ${totalImages}`;
    bigImg.src = targetSrc;
}

function openLightbox(globalIdx, triggerBtn) {
    currentGlobalIndex = globalIdx;
    lastFocusedThumb = triggerBtn || null;
    lightbox.hidden = false;
    updateBodyScrollLock();
    loadLightboxMedia();
    backBtn.focus();
}

async function closeLightbox() {
    if (lightbox.hidden) return;

    swipeState = null;
    resetSwipeVisual(false);
    lightboxLoadToken += 1;
    stopLightboxVideo();
    lightbox.hidden = true;
    updateBodyScrollLock();

    const newPage = Math.floor(currentGlobalIndex / PAGE_SIZE);
    if (totalImages > 0 && newPage !== page) {
        page = newPage;
        updatePaginationUI();
        await loadThumbnails();
    } else if (lastFocusedThumb && document.contains(lastFocusedThumb)) {
        lastFocusedThumb.focus();
    }
}

function nextImage() {
    if (isRotating || currentGlobalIndex >= totalImages - 1) return;
    currentGlobalIndex += 1;
    loadLightboxMedia();
}

function previousImage() {
    if (isRotating || currentGlobalIndex <= 0) return;
    currentGlobalIndex -= 1;
    loadLightboxMedia();
}

/* Upload Modal */
function populateUploadAlbumSelect() {
    uploadAlbumSelect.textContent = "";

    albumNames.forEach((name) => {
        const opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        uploadAlbumSelect.appendChild(opt);
    });

    const newOpt = document.createElement("option");
    newOpt.value = NEW_ALBUM_VALUE;
    newOpt.textContent = "+ Create new album...";
    uploadAlbumSelect.appendChild(newOpt);

    uploadAlbumSelect.value = currentAlbum || NEW_ALBUM_VALUE;
    syncNewAlbumVisibility();
}

function syncNewAlbumVisibility() {
    const creatingNew = uploadAlbumSelect.value === NEW_ALBUM_VALUE;
    newAlbumField.hidden = !creatingNew;
    newAlbumInput.required = creatingNew;
    if (creatingNew) {
        newAlbumInput.focus();
    }
}

function showUploadError(message) {
    uploadErrorEl.textContent = message;
    uploadErrorEl.hidden = false;
}

function clearUploadError() {
    uploadErrorEl.textContent = "";
    uploadErrorEl.hidden = true;
}

function renderSelectedFiles() {
    uploadFileList.textContent = "";
    if (selectedUploadFiles.length === 0) {
        uploadFileSummary.hidden = true;
        return;
    }

    const count = selectedUploadFiles.length;
    uploadFileCount.textContent = count === 1 ? "1 file selected" : `${count} files selected`;

    const fragment = document.createDocumentFragment();
    selectedUploadFiles.forEach((file) => {
        const li = document.createElement("li");
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        li.textContent = `${file.name} (${sizeMb} MB)`;
        fragment.appendChild(li);
    });
    uploadFileList.appendChild(fragment);
    uploadFileSummary.hidden = false;
}

function setUploadFiles(fileList) {
    clearUploadError();
    selectedUploadFiles = Array.from(fileList || []);
    renderSelectedFiles();
}

function resetUploadProgress() {
    uploadProgressEl.hidden = true;
    uploadProgressEl.classList.remove("is-processing");
    uploadProgressLabel.textContent = "";
    uploadProgressTrack.setAttribute("aria-valuenow", "0");
    uploadProgressFill.style.transform = "scaleX(0)";
}

function setUploadProcessing() {
    uploadProgressTrack.setAttribute("aria-valuenow", "100");
    uploadProgressFill.style.transform = "scaleX(1)";
    uploadProgressEl.classList.add("is-processing");
    uploadProgressLabel.textContent = "Processing...";
}

function setUploadFormBusy(busy) {
    uploadSubmitBtn.disabled = busy;
    uploadAlbumSelect.disabled = busy;
    newAlbumInput.disabled = busy;
    uploadFileInput.disabled = busy;
    uploadClearFilesBtn.disabled = busy;
    uploadDropzone.classList.toggle("is-disabled", busy);
    uploadSubmitBtn.textContent = busy
        ? `Uploading (${selectedUploadFiles.length})...`
        : "Upload media";
}

function openUploadModal() {
    clearUploadError();
    resetUploadProgress();
    setUploadFormBusy(false);
    newAlbumInput.value = "";
    uploadFileInput.value = "";
    selectedUploadFiles = [];
    renderSelectedFiles();
    populateUploadAlbumSelect();

    uploadModal.hidden = false;
    updateBodyScrollLock();
    if (uploadAlbumSelect.value === NEW_ALBUM_VALUE) {
        newAlbumInput.focus();
    } else {
        uploadAlbumSelect.focus();
    }
}

function closeUploadModal() {
    if (activeUploadXhr) {
        const xhr = activeUploadXhr;
        activeUploadXhr = null;
        xhr.abort();
    }
    resetUploadProgress();
    setUploadFormBusy(false);
    if (uploadModal.hidden) return;
    uploadModal.hidden = true;
    updateBodyScrollLock();
    openUploadBtn.focus();
}

openUploadBtn.addEventListener("click", openUploadModal);
uploadCloseBtn.addEventListener("click", closeUploadModal);
uploadCancelBtn.addEventListener("click", closeUploadModal);
uploadAlbumSelect.addEventListener("change", () => {
    clearUploadError();
    syncNewAlbumVisibility();
});
newAlbumInput.addEventListener("input", clearUploadError);

uploadFileInput.addEventListener("change", () => {
    setUploadFiles(uploadFileInput.files);
});

uploadClearFilesBtn.addEventListener("click", () => {
    uploadFileInput.value = "";
    setUploadFiles([]);
});

uploadDropzone.addEventListener("dragover", (event) => {
    if (activeUploadXhr) return;
    event.preventDefault();
    uploadDropzone.classList.add("is-dragover");
});

uploadDropzone.addEventListener("dragleave", () => {
    uploadDropzone.classList.remove("is-dragover");
});

uploadDropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    uploadDropzone.classList.remove("is-dragover");
    if (activeUploadXhr) return;
    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
        setUploadFiles(event.dataTransfer.files);
    }
});

uploadModal.addEventListener("click", (event) => {
    if (event.target === uploadModal) closeUploadModal();
});

uploadForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (activeUploadXhr) return;
    clearUploadError();

    const creatingNew = uploadAlbumSelect.value === NEW_ALBUM_VALUE;
    const albumName = creatingNew ? newAlbumInput.value.trim() : uploadAlbumSelect.value;

    if (!albumName) {
        showUploadError("Enter a name for the new album.");
        newAlbumInput.focus();
        return;
    }

    if (selectedUploadFiles.length === 0) {
        showUploadError("Select at least one photo or video to upload.");
        return;
    }

    const formData = new FormData();
    if (creatingNew) {
        formData.append("new_album_name", albumName);
    } else {
        formData.append("album_name", albumName);
    }
    selectedUploadFiles.forEach((file) => {
        formData.append("photos", file);
    });

    const MB = 1024 * 1024;
    const totalBytes = selectedUploadFiles.reduce((sum, file) => sum + file.size, 0);

    setUploadFormBusy(true);
    uploadProgressEl.classList.remove("is-processing");
    uploadProgressTrack.setAttribute("aria-valuenow", "0");
    uploadProgressFill.style.transform = "scaleX(0)";
    uploadProgressLabel.textContent = totalBytes > 0
        ? `Uploading 0% (0.0 / ${(totalBytes / MB).toFixed(1)} MB)`
        : "Uploading 0%";
    uploadProgressEl.hidden = false;

    const xhr = new XMLHttpRequest();
    activeUploadXhr = xhr;
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (progressEvent) => {
        if (xhr !== activeUploadXhr) return;
        if (progressEvent.lengthComputable && progressEvent.total > 0) {
            const ratio = Math.min(1, Math.max(0, progressEvent.loaded / progressEvent.total));
            const pct = Math.round(ratio * 100);
            uploadProgressTrack.setAttribute("aria-valuenow", String(pct));
            uploadProgressFill.style.transform = `scaleX(${ratio})`;
            if (progressEvent.loaded >= progressEvent.total) {
                setUploadProcessing();
            } else {
                const loadedMb = (progressEvent.loaded / MB).toFixed(1);
                const totalMb = (progressEvent.total / MB).toFixed(1);
                uploadProgressLabel.textContent = `Uploading ${pct}% (${loadedMb} / ${totalMb} MB)`;
            }
        } else {
            const loadedMb = (progressEvent.loaded / MB).toFixed(1);
            uploadProgressLabel.textContent = `Uploading (${loadedMb} MB)...`;
        }
    };

    xhr.upload.onload = () => {
        if (xhr !== activeUploadXhr) return;
        setUploadProcessing();
    };

    xhr.onload = async () => {
        if (xhr !== activeUploadXhr) return;
        activeUploadXhr = null;

        let data = {};
        try {
            data = JSON.parse(xhr.responseText || "{}");
        } catch {
            // Non-JSON response falls through to generic error message
        }

        if (xhr.status === 401) {
            window.location.href = "/";
            return;
        }

        if (xhr.status < 200 || xhr.status >= 300) {
            resetUploadProgress();
            setUploadFormBusy(false);
            showUploadError(data.message || "Upload failed. Please try again.");
            return;
        }

        page = 0;
        closeUploadModal();
        await refreshAlbums(data.album || albumName, false);
    };

    xhr.onerror = () => {
        if (xhr !== activeUploadXhr) return;
        activeUploadXhr = null;
        resetUploadProgress();
        setUploadFormBusy(false);
        showUploadError("Could not reach the server. Please try again.");
    };

    xhr.onabort = () => {
        if (xhr === activeUploadXhr) {
            activeUploadXhr = null;
        }
        resetUploadProgress();
        setUploadFormBusy(false);
    };

    xhr.send(formData);
});

/* High-Friction Delete Confirmation Modal */
function showDeleteError(message) {
    deleteErrorEl.textContent = message;
    deleteErrorEl.hidden = false;
}

function clearDeleteError() {
    deleteErrorEl.textContent = "";
    deleteErrorEl.hidden = true;
}

function openDeleteModal() {
    if (totalImages === 0 || !currentAlbum) return;

    pendingDeleteIndices = null;
    const isVideo = isCurrentMediaVideo();
    clearDeleteError();
    deleteModalTitleEl.textContent = isVideo ? "Delete video permanently?" : "Delete photo permanently?";
    deleteContextEl.textContent = `${isVideo ? "Video" : "Photo"} ${currentGlobalIndex + 1} of ${totalImages} in "${currentAlbum}".`;
    deleteConfirmInput.value = "";
    deleteConfirmBtn.disabled = true;
    deleteModal.hidden = false;
    updateBodyScrollLock();
    deleteCancelBtn.focus();
}

function openBulkDeleteModal() {
    if (!currentAlbum || selectedIndices.size === 0) return;

    pendingDeleteIndices = Array.from(selectedIndices).sort((a, b) => a - b);
    const count = pendingDeleteIndices.length;
    const noun = count === 1 ? "item" : "items";
    clearDeleteError();
    deleteModalTitleEl.textContent = `Delete ${count} ${noun} permanently?`;
    deleteContextEl.textContent = `Permanently delete ${count} selected ${noun} from "${currentAlbum}".`;
    deleteConfirmInput.value = "";
    deleteConfirmBtn.disabled = true;
    deleteModal.hidden = false;
    updateBodyScrollLock();
    deleteCancelBtn.focus();
}

function closeDeleteModal() {
    if (deleteModal.hidden) return;
    const wasBulk = Array.isArray(pendingDeleteIndices);
    pendingDeleteIndices = null;
    deleteModal.hidden = true;
    updateBodyScrollLock();
    if (!lightbox.hidden) {
        deleteBtn.focus();
    } else if (wasBulk && !selectionActionBar.hidden) {
        bulkDeleteBtn.focus();
    }
}

deleteBtn.addEventListener("click", openDeleteModal);
deleteCloseBtn.addEventListener("click", closeDeleteModal);
deleteCancelBtn.addEventListener("click", closeDeleteModal);

deleteConfirmInput.addEventListener("input", () => {
    clearDeleteError();
    deleteConfirmBtn.disabled = deleteConfirmInput.value !== "DELETE";
});

deleteModal.addEventListener("click", (event) => {
    if (event.target === deleteModal) closeDeleteModal();
});

deleteForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearDeleteError();

    if (deleteConfirmInput.value !== "DELETE") {
        showDeleteError('Type "DELETE" exactly to confirm.');
        return;
    }

    deleteConfirmBtn.disabled = true;
    deleteCancelBtn.disabled = true;
    deleteConfirmBtn.textContent = "Deleting...";

    const bulkIndices = Array.isArray(pendingDeleteIndices) ? pendingDeleteIndices : null;

    try {
        const response = await fetch(bulkIndices ? "/api/delete-images" : "/api/delete-image", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
                bulkIndices
                    ? { album_name: currentAlbum, indices: bulkIndices, confirm: "DELETE" }
                    : { album_name: currentAlbum, img_idx: currentGlobalIndex, confirm: "DELETE" }
            )
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            showDeleteError(data.message || "Could not delete selected items.");
            return;
        }

        closeDeleteModal();
        if (bulkIndices) {
            setSelectMode(false);
        }
        mediaMetaByIndex.clear();
        await fetchAlbumTotal();
        await loadThumbnails();

        if (!bulkIndices) {
            if (totalImages === 0) {
                await closeLightbox();
            } else {
                if (currentGlobalIndex >= totalImages) {
                    currentGlobalIndex = totalImages - 1;
                }
                loadLightboxMedia();
            }
        }
    } catch (error) {
        console.error("Delete request failed:", error);
        showDeleteError("Could not reach the server. Please try again.");
    } finally {
        deleteCancelBtn.disabled = false;
        deleteConfirmBtn.textContent = "Delete permanently";
        deleteConfirmBtn.disabled = deleteConfirmInput.value !== "DELETE";
    }
});

/* Rename & Delete Empty Album Modals */
function showRenameAlbumError(message) {
    renameAlbumErrorEl.textContent = message;
    renameAlbumErrorEl.hidden = false;
}

function clearRenameAlbumError() {
    renameAlbumErrorEl.textContent = "";
    renameAlbumErrorEl.hidden = true;
}

function openRenameAlbumModal(albumName, triggerEl) {
    targetAlbumForAction = albumName;
    lastActionTrigger = triggerEl || null;
    clearRenameAlbumError();
    renameAlbumInput.value = albumName;
    renameAlbumSubmitBtn.disabled = false;
    renameAlbumSubmitBtn.textContent = "Save name";
    renameAlbumModal.hidden = false;
    updateBodyScrollLock();
    renameAlbumInput.focus();
    renameAlbumInput.select();
}

function closeRenameAlbumModal() {
    if (renameAlbumModal.hidden) return;
    renameAlbumModal.hidden = true;
    updateBodyScrollLock();
    if (lastActionTrigger && document.contains(lastActionTrigger)) {
        lastActionTrigger.focus();
    }
}

renameAlbumCloseBtn.addEventListener("click", closeRenameAlbumModal);
renameAlbumCancelBtn.addEventListener("click", closeRenameAlbumModal);
renameAlbumInput.addEventListener("input", clearRenameAlbumError);
renameAlbumModal.addEventListener("click", (event) => {
    if (event.target === renameAlbumModal) closeRenameAlbumModal();
});

renameAlbumForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearRenameAlbumError();

    const newName = renameAlbumInput.value.trim();
    if (!newName) {
        showRenameAlbumError("Enter a new album name.");
        renameAlbumInput.focus();
        return;
    }
    if (newName === targetAlbumForAction) {
        closeRenameAlbumModal();
        return;
    }

    renameAlbumSubmitBtn.disabled = true;
    renameAlbumCancelBtn.disabled = true;
    renameAlbumSubmitBtn.textContent = "Saving...";

    try {
        const response = await fetch("/api/rename-album", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                old_name: targetAlbumForAction,
                new_name: newName
            })
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            showRenameAlbumError(data.message || "Could not rename album.");
            return;
        }

        const preferred = currentAlbum === targetAlbumForAction ? (data.new_name || newName) : currentAlbum;
        closeRenameAlbumModal();
        await refreshAlbums(preferred, isAlbumsOverview);
    } catch (error) {
        console.error("Rename album request failed:", error);
        showRenameAlbumError("Could not reach the server. Please try again.");
    } finally {
        renameAlbumSubmitBtn.disabled = false;
        renameAlbumCancelBtn.disabled = false;
        renameAlbumSubmitBtn.textContent = "Save name";
    }
});

function showDeleteAlbumError(message) {
    deleteAlbumErrorEl.textContent = message;
    deleteAlbumErrorEl.hidden = false;
}

function clearDeleteAlbumError() {
    deleteAlbumErrorEl.textContent = "";
    deleteAlbumErrorEl.hidden = true;
}

function openDeleteAlbumModal(albumName, triggerEl) {
    targetAlbumForAction = albumName;
    lastActionTrigger = triggerEl || null;
    clearDeleteAlbumError();
    deleteAlbumContextEl.textContent = `Delete empty album "${albumName}"?`;
    deleteAlbumConfirmBtn.disabled = false;
    deleteAlbumConfirmBtn.textContent = "Delete album";
    deleteAlbumModal.hidden = false;
    updateBodyScrollLock();
    deleteAlbumCancelBtn.focus();
}

function closeDeleteAlbumModal() {
    if (deleteAlbumModal.hidden) return;
    deleteAlbumModal.hidden = true;
    updateBodyScrollLock();
    if (lastActionTrigger && document.contains(lastActionTrigger)) {
        lastActionTrigger.focus();
    }
}

deleteAlbumCloseBtn.addEventListener("click", closeDeleteAlbumModal);
deleteAlbumCancelBtn.addEventListener("click", closeDeleteAlbumModal);
deleteAlbumModal.addEventListener("click", (event) => {
    if (event.target === deleteAlbumModal) closeDeleteAlbumModal();
});

deleteAlbumForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearDeleteAlbumError();

    deleteAlbumConfirmBtn.disabled = true;
    deleteAlbumCancelBtn.disabled = true;
    deleteAlbumConfirmBtn.textContent = "Deleting...";

    try {
        const response = await fetch("/api/delete-album", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ album_name: targetAlbumForAction })
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            showDeleteAlbumError(data.message || "Could not delete album.");
            return;
        }

        const preferred = currentAlbum === targetAlbumForAction ? "" : currentAlbum;
        closeDeleteAlbumModal();
        await refreshAlbums(preferred, isAlbumsOverview);
    } catch (error) {
        console.error("Delete album request failed:", error);
        showDeleteAlbumError("Could not reach the server. Please try again.");
    } finally {
        deleteAlbumConfirmBtn.disabled = false;
        deleteAlbumCancelBtn.disabled = false;
        deleteAlbumConfirmBtn.textContent = "Delete album";
    }
});

/* Multi-Select & Bulk Actions */
selectModeBtn.addEventListener("click", () => setSelectMode(!isSelectMode));
exitSelectBtn.addEventListener("click", () => setSelectMode(false));

selectAllPageBtn.addEventListener("click", () => {
    if (!isSelectMode || totalImages === 0) return;
    const startIdx = page * PAGE_SIZE;
    const endIdx = Math.min(totalImages, startIdx + PAGE_SIZE);
    for (let i = startIdx; i < endIdx; i += 1) {
        selectedIndices.add(i);
    }
    lastSelectedIndex = endIdx > startIdx ? endIdx - 1 : null;
    syncSelectionUI();
});

clearSelectionBtn.addEventListener("click", () => {
    selectedIndices.clear();
    lastSelectedIndex = null;
    syncSelectionUI();
});

bulkDeleteBtn.addEventListener("click", openBulkDeleteModal);

bulkDownloadBtn.addEventListener("click", async () => {
    if (isBulkDownloading || !currentAlbum || selectedIndices.size === 0) return;

    const indices = Array.from(selectedIndices).sort((a, b) => a - b);
    isBulkDownloading = true;
    bulkDownloadBtn.disabled = true;
    bulkDownloadBtn.textContent = "Preparing ZIP...";

    try {
        const response = await fetch("/api/download-selected", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ album_name: currentAlbum, indices })
        });

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            showStatus(data.message || "Could not download selected items.", true);
            return;
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${currentAlbum}-selected.zip`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (error) {
        console.error("Bulk download failed:", error);
        showStatus("Could not download selected items. Please try again.", true);
    } finally {
        isBulkDownloading = false;
        bulkDownloadBtn.disabled = false;
        bulkDownloadBtn.textContent = "Download ZIP";
    }
});

function showMoveError(message) {
    moveErrorEl.textContent = message;
    moveErrorEl.hidden = false;
}

function clearMoveError() {
    moveErrorEl.textContent = "";
    moveErrorEl.hidden = true;
}

function syncMoveNewAlbumVisibility() {
    const creatingNew = moveAlbumSelect.value === NEW_ALBUM_VALUE;
    moveNewAlbumField.hidden = !creatingNew;
    moveNewAlbumInput.required = creatingNew;
    if (creatingNew) {
        moveNewAlbumInput.focus();
    }
}

function openMoveModal() {
    if (!currentAlbum || selectedIndices.size === 0) return;

    clearMoveError();
    const count = selectedIndices.size;
    const noun = count === 1 ? "item" : "items";
    moveContextEl.textContent = `Move ${count} selected ${noun} from "${currentAlbum}".`;
    moveNewAlbumInput.value = "";
    moveAlbumSelect.textContent = "";

    albumNames
        .filter((name) => name !== currentAlbum)
        .forEach((name) => {
            const opt = document.createElement("option");
            opt.value = name;
            opt.textContent = name;
            moveAlbumSelect.appendChild(opt);
        });

    const newOpt = document.createElement("option");
    newOpt.value = NEW_ALBUM_VALUE;
    newOpt.textContent = "+ Create new album...";
    moveAlbumSelect.appendChild(newOpt);

    moveAlbumSelect.selectedIndex = 0;
    moveSubmitBtn.disabled = false;
    moveSubmitBtn.textContent = "Move items";
    moveModal.hidden = false;
    updateBodyScrollLock();
    syncMoveNewAlbumVisibility();
    if (moveAlbumSelect.value !== NEW_ALBUM_VALUE) {
        moveAlbumSelect.focus();
    }
}

function closeMoveModal() {
    if (moveModal.hidden) return;
    moveModal.hidden = true;
    updateBodyScrollLock();
    if (!selectionActionBar.hidden) {
        bulkMoveBtn.focus();
    }
}

bulkMoveBtn.addEventListener("click", openMoveModal);
moveCloseBtn.addEventListener("click", closeMoveModal);
moveCancelBtn.addEventListener("click", closeMoveModal);
moveAlbumSelect.addEventListener("change", () => {
    clearMoveError();
    syncMoveNewAlbumVisibility();
});
moveNewAlbumInput.addEventListener("input", clearMoveError);
moveModal.addEventListener("click", (event) => {
    if (event.target === moveModal) closeMoveModal();
});

moveForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMoveError();

    const creatingNew = moveAlbumSelect.value === NEW_ALBUM_VALUE;
    const targetName = creatingNew ? moveNewAlbumInput.value.trim() : moveAlbumSelect.value;

    if (!targetName) {
        showMoveError("Enter a name for the new album.");
        moveNewAlbumInput.focus();
        return;
    }

    const indices = Array.from(selectedIndices).sort((a, b) => a - b);
    moveSubmitBtn.disabled = true;
    moveCancelBtn.disabled = true;
    moveSubmitBtn.textContent = "Moving...";

    try {
        const response = await fetch("/api/move-images", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
                creatingNew
                    ? { source_album: currentAlbum, new_album_name: targetName, indices }
                    : { source_album: currentAlbum, target_album: targetName, indices }
            )
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            showMoveError(data.message || "Could not move selected items.");
            return;
        }

        closeMoveModal();
        setSelectMode(false);
        await refreshAlbums(currentAlbum, false);
    } catch (error) {
        console.error("Move request failed:", error);
        showMoveError("Could not reach the server. Please try again.");
    } finally {
        moveSubmitBtn.disabled = false;
        moveCancelBtn.disabled = false;
        moveSubmitBtn.textContent = "Move items";
    }
});

/* Share Album Modal */
let activeShareLinks = [];

function showShareError(message) {
    shareErrorEl.textContent = message;
    shareErrorEl.hidden = false;
}

function clearShareError() {
    shareErrorEl.textContent = "";
    shareErrorEl.hidden = true;
}

function formatShareExpiry(expiresAt) {
    if (!expiresAt) return "Never expires";
    return `Expires ${new Date(expiresAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    })}`;
}

async function copyTextToClipboard(text, inputEl) {
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall through to input selection fallback
        }
    }
    if (inputEl) {
        inputEl.focus();
        inputEl.select();
        try {
            return document.execCommand("copy");
        } catch {
            return false;
        }
    }
    return false;
}

function renderShareLinks() {
    shareLinksList.textContent = "";
    if (activeShareLinks.length === 0) {
        shareEmptyEl.hidden = false;
        shareLinksList.hidden = true;
        return;
    }

    shareEmptyEl.hidden = true;
    shareLinksList.hidden = false;

    const fragment = document.createDocumentFragment();
    activeShareLinks.forEach((link) => {
        const fullUrl = `${window.location.origin}${link.url}`;
        const li = document.createElement("li");
        li.className = "share-link-item";

        const urlInput = document.createElement("input");
        urlInput.type = "text";
        urlInput.readOnly = true;
        urlInput.className = "modal-input share-link-url";
        urlInput.value = fullUrl;
        urlInput.setAttribute("aria-label", `Share link for ${link.album}`);
        urlInput.addEventListener("focus", () => urlInput.select());

        const footer = document.createElement("div");
        footer.className = "share-link-footer";

        const meta = document.createElement("span");
        meta.className = "share-link-meta";
        meta.textContent = formatShareExpiry(link.expiresAt);

        const actions = document.createElement("div");
        actions.className = "share-link-actions";

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "album-action-btn";
        copyBtn.textContent = "Copy";
        copyBtn.addEventListener("click", async () => {
            const copied = await copyTextToClipboard(fullUrl, urlInput);
            copyBtn.textContent = copied ? "Copied" : "Select & copy";
            setTimeout(() => {
                copyBtn.textContent = "Copy";
            }, 1800);
        });

        const revokeBtn = document.createElement("button");
        revokeBtn.type = "button";
        revokeBtn.className = "album-action-btn is-danger";
        revokeBtn.textContent = "Revoke";
        revokeBtn.addEventListener("click", async () => {
            clearShareError();
            revokeBtn.disabled = true;
            revokeBtn.textContent = "Revoking...";
            try {
                const response = await fetch(`/api/share-links/${encodeURIComponent(link.token)}`, {
                    method: "DELETE"
                });
                if (response.status === 401) {
                    window.location.href = "/";
                    return;
                }
                if (!response.ok) {
                    const data = await response.json().catch(() => ({}));
                    showShareError(data.message || "Could not revoke share link.");
                    revokeBtn.disabled = false;
                    revokeBtn.textContent = "Revoke";
                    return;
                }
                activeShareLinks = activeShareLinks.filter((item) => item.token !== link.token);
                renderShareLinks();
            } catch (error) {
                console.error("Revoke share link failed:", error);
                showShareError("Could not reach the server. Please try again.");
                revokeBtn.disabled = false;
                revokeBtn.textContent = "Revoke";
            }
        });

        actions.append(copyBtn, revokeBtn);
        footer.append(meta, actions);
        li.append(urlInput, footer);
        fragment.appendChild(li);
    });

    shareLinksList.appendChild(fragment);
}

async function loadActiveShareLinks() {
    if (!currentAlbum) return;
    shareEmptyEl.textContent = "Loading active links...";
    shareEmptyEl.hidden = false;
    shareLinksList.hidden = true;

    try {
        const response = await fetch(`/api/share-links?album_name=${encodeURIComponent(currentAlbum)}`);
        if (response.status === 401) {
            window.location.href = "/";
            return;
        }
        if (!response.ok) {
            throw new Error(`Status ${response.status}`);
        }
        const list = await response.json();
        activeShareLinks = Array.isArray(list) ? list : [];
        shareEmptyEl.textContent = "No active share links for this album yet.";
        renderShareLinks();
    } catch (error) {
        console.error("Failed to load share links:", error);
        activeShareLinks = [];
        shareEmptyEl.textContent = "No active share links for this album yet.";
        renderShareLinks();
        showShareError("Could not load existing share links.");
    }
}

async function openShareModal() {
    if (IS_SHARE_MODE || !currentAlbum) return;
    clearShareError();
    shareContextEl.textContent = `Anyone with a link can view and download "${currentAlbum}" in read-only mode.`;
    shareExpirySelect.value = "";
    shareCreateBtn.disabled = false;
    shareCreateBtn.textContent = "Create link";
    shareModal.hidden = false;
    updateBodyScrollLock();
    shareCreateBtn.focus();
    await loadActiveShareLinks();
}

function closeShareModal() {
    if (shareModal.hidden) return;
    shareModal.hidden = true;
    updateBodyScrollLock();
    if (!shareAlbumBtn.hidden) {
        shareAlbumBtn.focus();
    }
}

shareAlbumBtn.addEventListener("click", openShareModal);
shareCloseBtn.addEventListener("click", closeShareModal);
shareDoneBtn.addEventListener("click", closeShareModal);
shareModal.addEventListener("click", (event) => {
    if (event.target === shareModal) closeShareModal();
});

shareForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!currentAlbum) return;
    clearShareError();

    const rawDays = shareExpirySelect.value;
    const payload = { album_name: currentAlbum };
    if (rawDays) {
        payload.expires_in_days = Number(rawDays);
    }

    shareCreateBtn.disabled = true;
    shareCreateBtn.textContent = "Creating...";

    try {
        const response = await fetch("/api/share-album", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }
        if (!response.ok) {
            showShareError(data.message || "Could not create share link.");
            return;
        }

        activeShareLinks = [data, ...activeShareLinks];
        renderShareLinks();
    } catch (error) {
        console.error("Create share link failed:", error);
        showShareError("Could not reach the server. Please try again.");
    } finally {
        shareCreateBtn.disabled = false;
        shareCreateBtn.textContent = "Create link";
    }
});

/* Lightbox & Page Navigation Listeners */
prevImgBtn.addEventListener("click", previousImage);
nextImgBtn.addEventListener("click", nextImage);
backBtn.addEventListener("click", closeLightbox);
rotateLeftBtn.addEventListener("click", () => rotateCurrentImage(-90));
rotateRightBtn.addEventListener("click", () => rotateCurrentImage(90));
downloadImgBtn.addEventListener("click", (event) => handleMediaDownloadClick(event, downloadImgBtn));
downloadAlbumBtn.addEventListener("click", handleAlbumDownloadClick);
albumDownloadCancelBtn.addEventListener("click", resetAlbumDownloadBar);
albumDownloadSaveBtn.addEventListener("click", async () => {
    if (!pendingAlbumShare) return;
    const { files, fallbackBlob, fallbackFilename } = pendingAlbumShare;
    const shareResult = await tryNativeShareFiles(files);
    if (shareResult === "shared" || shareResult === "cancelled") {
        resetAlbumDownloadBar();
    } else if (fallbackBlob && fallbackFilename) {
        triggerBlobDownload(fallbackBlob, fallbackFilename);
        resetAlbumDownloadBar();
    }
});
prevPageBtn.addEventListener("click", prevPage);
nextPageBtn.addEventListener("click", nextPage);

/* Lightbox Touch Swipe Gestures */
const SWIPE_LOCK_PX = 10;
const SWIPE_NAV_PX = 50;
const SWIPE_CLOSE_PX = 80;
let swipeState = null;

function isViewportZoomed() {
    return Boolean(window.visualViewport && window.visualViewport.scale > 1.01);
}

function resetSwipeVisual(animate = false) {
    if (animate) {
        lightboxMedia.classList.remove("is-swiping");
        lightboxMedia.style.transform = "";
        lightboxMedia.style.opacity = "";
        return;
    }
    lightboxMedia.classList.add("is-swiping");
    lightboxMedia.style.transform = "";
    lightboxMedia.style.opacity = "";
    void lightboxMedia.offsetWidth;
    lightboxMedia.classList.remove("is-swiping");
}

lightboxStage.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) {
        if (swipeState) {
            swipeState = null;
            resetSwipeVisual(false);
        }
        return;
    }
    if (lightbox.hidden || !deleteModal.hidden || !uploadModal.hidden || isRotating || isViewportZoomed()) {
        return;
    }
    // Skip interactive controls so taps and native video scrubbing are unaffected
    const targetEl = event.target instanceof Element ? event.target : null;
    if (targetEl && targetEl.closest("button, a, video")) {
        return;
    }

    const touch = event.touches[0];
    swipeState = { startX: touch.clientX, startY: touch.clientY, dx: 0, dy: 0, axis: null };
}, { passive: true });

lightboxStage.addEventListener("touchmove", (event) => {
    if (!swipeState) return;
    if (event.touches.length !== 1 || isViewportZoomed()) {
        swipeState = null;
        resetSwipeVisual(false);
        return;
    }

    const touch = event.touches[0];
    const dx = touch.clientX - swipeState.startX;
    const dy = touch.clientY - swipeState.startY;
    swipeState.dx = dx;
    swipeState.dy = dy;

    if (!swipeState.axis) {
        if (Math.abs(dx) < SWIPE_LOCK_PX && Math.abs(dy) < SWIPE_LOCK_PX) return;
        if (Math.abs(dx) >= Math.abs(dy)) {
            swipeState.axis = "x";
        } else if (dy > 0) {
            swipeState.axis = "y";
        } else {
            swipeState = null;
            return;
        }
        lightboxMedia.classList.add("is-swiping");
    }

    event.preventDefault();

    if (swipeState.axis === "x") {
        const canMove = dx < 0 ? currentGlobalIndex < totalImages - 1 : currentGlobalIndex > 0;
        const factor = canMove ? 0.45 : 0.2;
        const maxOffset = canMove ? 96 : 40;
        const offsetX = Math.max(-maxOffset, Math.min(maxOffset, dx * factor));
        lightboxMedia.style.transform = `translate3d(${offsetX.toFixed(1)}px, 0, 0)`;
    } else {
        const clampedDy = Math.max(0, dy);
        const offsetY = Math.min(140, clampedDy * 0.5);
        const opacity = Math.max(0.45, 1 - clampedDy / 320);
        lightboxMedia.style.transform = `translate3d(0, ${offsetY.toFixed(1)}px, 0)`;
        lightboxMedia.style.opacity = opacity.toFixed(2);
    }
}, { passive: false });

lightboxStage.addEventListener("touchend", () => {
    if (!swipeState) return;
    const { axis, dx, dy } = swipeState;
    swipeState = null;
    if (!axis) return;

    if (axis === "x" && Math.abs(dx) >= SWIPE_NAV_PX) {
        if (dx < 0 && currentGlobalIndex < totalImages - 1) {
            resetSwipeVisual(false);
            nextImage();
            return;
        }
        if (dx > 0 && currentGlobalIndex > 0) {
            resetSwipeVisual(false);
            previousImage();
            return;
        }
    }

    if (axis === "y" && dy >= SWIPE_CLOSE_PX && !isViewportZoomed()) {
        resetSwipeVisual(false);
        closeLightbox();
        return;
    }

    resetSwipeVisual(true);
});

lightboxStage.addEventListener("touchcancel", () => {
    if (!swipeState) return;
    swipeState = null;
    resetSwipeVisual(true);
});

lightbox.addEventListener("click", (event) => {
    if (
        event.target === lightbox ||
        event.target.id === "items-overlay-div" ||
        event.target.classList.contains("lightbox-media")
    ) {
        closeLightbox();
    }
});

document.addEventListener("keydown", (event) => {
    // Handle topmost modal first
    if (!deleteModal.hidden) {
        if (event.key === "Escape") closeDeleteModal();
        return;
    }

    if (!deleteAlbumModal.hidden) {
        if (event.key === "Escape") closeDeleteAlbumModal();
        return;
    }

    if (!renameAlbumModal.hidden) {
        if (event.key === "Escape") closeRenameAlbumModal();
        return;
    }

    if (!moveModal.hidden) {
        if (event.key === "Escape") closeMoveModal();
        return;
    }

    if (!shareModal.hidden) {
        if (event.key === "Escape") closeShareModal();
        return;
    }

    if (!uploadModal.hidden) {
        if (event.key === "Escape") closeUploadModal();
        return;
    }

    if (!lightbox.hidden) {
        if (event.key === "Escape") {
            closeLightbox();
        } else if (event.key === "ArrowRight") {
            nextImage();
        } else if (event.key === "ArrowLeft") {
            previousImage();
        } else if (!IS_SHARE_MODE && event.key === "r" && !event.ctrlKey && !event.metaKey && !event.altKey) {
            if (!isCurrentMediaVideo()) rotateCurrentImage(90);
        } else if (!IS_SHARE_MODE && event.key === "R" && !event.ctrlKey && !event.metaKey && !event.altKey) {
            if (!isCurrentMediaVideo()) rotateCurrentImage(-90);
        } else if (event.key === "d" && !event.ctrlKey && !event.metaKey && !event.altKey) {
            if (!downloadImgBtn.classList.contains("is-disabled")) {
                downloadImgBtn.click();
            }
        }
        return;
    }

    if (isSelectMode && event.key === "Escape") {
        setSelectMode(false);
    }
});

logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
        await fetch("/api/logout", { method: "POST" });
    } catch (error) {
        console.error("Logout request failed:", error);
    } finally {
        window.location.href = "/";
    }
});

window.addEventListener("load", async () => {
    if (IS_SHARE_MODE) {
        openUploadBtn.hidden = true;
        logoutBtn.hidden = true;
        shareAlbumBtn.hidden = true;
        albumNavDiv.hidden = true;
        selectModeBtn.hidden = true;
        rotateLeftBtn.hidden = true;
        rotateRightBtn.hidden = true;
        deleteBtn.hidden = true;
        shareModeBadgeEl.hidden = false;
        showSkeletons(12);

        try {
            const response = await fetch(`/api/share/${encodeURIComponent(SHARE_TOKEN)}/info`);
            if (!response.ok) {
                btnDiv.textContent = "";
                showStatus("This share link is invalid or has expired.", true);
                return;
            }
            const info = await response.json();
            currentAlbum = info.album || "";
            totalImages = Number(info.total) || 0;
            galleryTitleEl.textContent = currentAlbum || "Shared Album";
            document.title = currentAlbum ? `${currentAlbum} — Shared Photos` : "Shared Photos";
            updatePaginationUI();
            await loadThumbnails();
        } catch (error) {
            console.error("Failed to load shared album:", error);
            btnDiv.textContent = "";
            showStatus("Could not load this shared album. Please try again.", true);
        }
        return;
    }

    showSkeletons(12);

    try {
        const reloadRes = await fetch("/api/reload-images", { method: "POST" });
        if (reloadRes.status === 401) {
            window.location.href = "/";
            return;
        }
    } catch (error) {
        console.error("Failed to reload images:", error);
    }

    try {
        await refreshAlbums();
    } catch (error) {
        console.error("Failed to fetch album names:", error);
        btnDiv.textContent = "";
        showStatus("Could not connect to the gallery server.", true);
    }
});
