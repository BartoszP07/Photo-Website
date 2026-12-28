const PAGE_SIZE = 30;
const NEW_ALBUM_VALUE = "__new__";
const VALID_IMG_EXTS = [".jpg", ".jpeg", ".png"];
const VALID_VID_EXTS = [".mp4", ".mov"];

const btnDiv = document.getElementById("img-btn-div");
const galleryStatus = document.getElementById("gallery-status");
const albumCountEl = document.getElementById("album-count");
const downloadAlbumBtn = document.getElementById("download-album-btn");
const logoutBtn = document.getElementById("logout-btn");
const albumNavDiv = document.getElementById("album-navigation-div");
const pageNavDiv = document.getElementById("page-navigation-div");
const pageNumberEl = document.getElementById("page-number");
const prevPageBtn = document.getElementById("prev-page-btn");
const nextPageBtn = document.getElementById("next-page-btn");

const lightbox = document.getElementById("img-overlay-div");
const lightboxAlbumEl = document.getElementById("lightbox-album");
const lightboxCounterEl = document.getElementById("lightbox-counter");
const lightboxLoader = document.getElementById("lightbox-loader");
const bigImg = document.getElementById("big-image");
const bigVid = document.getElementById("big-video");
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

// Delete confirmation modal elements
const deleteModal = document.getElementById("delete-modal");
const deleteCloseBtn = document.getElementById("delete-close-btn");
const deleteCancelBtn = document.getElementById("delete-cancel-btn");
const deleteForm = document.getElementById("delete-form");
const deleteContextEl = document.getElementById("delete-context");
const deleteErrorEl = document.getElementById("delete-error");
const deleteConfirmInput = document.getElementById("delete-confirm-input");
const deleteConfirmBtn = document.getElementById("delete-confirm-btn");

let albumNames = [];
let albumButtons = [];
let currentAlbum = "";
let page = 0; // 0-based internal page index
let totalPages = 1;
let totalImages = 0;
let currentGlobalIndex = 0;
let lastFocusedThumb = null;
let selectedUploadFiles = [];
let isRotating = false;

function hasExtension(src, extensions) {
    const lower = src.toLowerCase();
    return extensions.some((ext) => lower.endsWith(ext) || lower.includes(`${ext}?`));
}

function getImageDownloadUrl(album, idx) {
    return `/api/download-image?album_name=${encodeURIComponent(album)}&img_idx=${idx}`;
}

function getAlbumDownloadUrl(album) {
    return `/api/download-album?album_name=${encodeURIComponent(album)}`;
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

function updateBodyScrollLock() {
    const anyModalOpen = !lightbox.hidden || !uploadModal.hidden || !deleteModal.hidden;
    document.body.classList.toggle("lightbox-open", anyModalOpen);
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
    totalPages = Math.max(1, Math.ceil(totalImages / PAGE_SIZE));
    if (page >= totalPages) page = totalPages - 1;

    pageNumberEl.textContent = `Page ${page + 1} / ${totalPages}`;
    prevPageBtn.disabled = page <= 0;
    nextPageBtn.disabled = page >= totalPages - 1;
    pageNavDiv.hidden = totalImages === 0;

    if (currentAlbum) {
        const label = totalImages === 1 ? "1 photo" : `${totalImages} photos`;
        albumCountEl.textContent = label;
    } else {
        albumCountEl.textContent = "";
    }

    if (currentAlbum && totalImages > 0) {
        downloadAlbumBtn.href = getAlbumDownloadUrl(currentAlbum);
        downloadAlbumBtn.setAttribute(
            "aria-label",
            `Download all ${totalImages} full-size photos from ${currentAlbum}`
        );
        downloadAlbumBtn.hidden = false;
    } else {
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

function createThumbnailButton(src, pageLocalIndex) {
    const tile = document.createElement("div");
    tile.className = "photo-tile";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "img-btn";
    const globalIdx = page * PAGE_SIZE + pageLocalIndex;
    btn.setAttribute("aria-label", `Open photo ${globalIdx + 1} of ${totalImages || ""}`.trim());

    const isImage = hasExtension(src, VALID_IMG_EXTS);
    if (isImage) {
        const img = document.createElement("img");
        img.src = src;
        img.alt = `${currentAlbum} photo ${globalIdx + 1}`;
        img.loading = "lazy";
        img.decoding = "async";
        btn.appendChild(img);
    } else if (hasExtension(src, VALID_VID_EXTS)) {
        const video = document.createElement("video");
        video.src = src;
        video.preload = "metadata";
        btn.appendChild(video);
    }

    btn.addEventListener("click", () => openLightbox(globalIdx, btn));
    tile.appendChild(btn);

    if (isImage) {
        const dlLink = document.createElement("a");
        dlLink.className = "tile-download-btn";
        dlLink.href = getImageDownloadUrl(currentAlbum, globalIdx);
        dlLink.setAttribute("download", "");
        dlLink.setAttribute("aria-label", `Download full-size photo ${globalIdx + 1}`);
        dlLink.title = "Download full-size photo";
        dlLink.appendChild(createDownloadIconSvg(16));
        tile.appendChild(dlLink);
    }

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
    const encodedAlbum = encodeURIComponent(currentAlbum);

    try {
        const response = await fetch(
            `/api/get-thumbnails?start_idx=${startIdx}&end_idx=${endIdx}&album_name=${encodedAlbum}`
        );

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }

        const thumbnails = await response.json();
        btnDiv.textContent = "";

        if (!Array.isArray(thumbnails) || thumbnails.length === 0) {
            showStatus("This album has no photos yet.");
            return;
        }

        const fragment = document.createDocumentFragment();
        thumbnails.forEach((src, idx) => {
            fragment.appendChild(createThumbnailButton(src, idx));
        });
        btnDiv.appendChild(fragment);
    } catch (error) {
        console.error("Failed to load thumbnails:", error);
        btnDiv.textContent = "";
        showStatus("Could not load photos for this album. Please try again.", true);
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

    if (albumNames.length === 0) {
        return;
    }

    const fragment = document.createDocumentFragment();
    albumNames.forEach((name) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = name;
        btn.className = "album-nav-btn";
        const isSelected = name === currentAlbum;
        btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
        if (isSelected) btn.classList.add("selected");

        btn.addEventListener("click", () => selectAlbum(name, btn));
        albumButtons.push(btn);
        fragment.appendChild(btn);
    });
    albumNavDiv.appendChild(fragment);
}

async function selectAlbum(albumName, selectedBtn) {
    if (albumName === currentAlbum) return;

    page = 0;
    currentAlbum = albumName;

    albumButtons.forEach((btn) => {
        const isSelected = btn === selectedBtn || btn.textContent === albumName;
        btn.classList.toggle("selected", isSelected);
        btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });

    await fetchAlbumTotal();
    await loadThumbnails();
}

async function refreshAlbums(preferredAlbum = currentAlbum) {
    const response = await fetch("/api/get-album-names");
    if (response.status === 401) {
        window.location.href = "/";
        return;
    }
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const names = await response.json();
    albumNames = Array.isArray(names) ? names : [];

    if (albumNames.length === 0) {
        currentAlbum = "";
        renderAlbumButtons();
        updatePaginationUI();
        btnDiv.textContent = "";
        showStatus("No albums found yet. Click + Upload to add your first photos.");
        return;
    }

    currentAlbum = albumNames.includes(preferredAlbum) ? preferredAlbum : albumNames[0];
    renderAlbumButtons();
    await fetchAlbumTotal();
    await loadThumbnails();
}

/* Lightbox */
function updateLightboxControls() {
    lightboxAlbumEl.textContent = currentAlbum;
    lightboxCounterEl.textContent = totalImages > 0
        ? `${currentGlobalIndex + 1} / ${totalImages}`
        : "";
    prevImgBtn.disabled = isRotating || currentGlobalIndex <= 0;
    nextImgBtn.disabled = isRotating || currentGlobalIndex >= totalImages - 1;
    deleteBtn.disabled = isRotating || totalImages === 0;
    rotateLeftBtn.disabled = isRotating || totalImages === 0;
    rotateRightBtn.disabled = isRotating || totalImages === 0;

    const canDownload = !isRotating && totalImages > 0 && Boolean(currentAlbum);
    downloadImgBtn.href = canDownload ? getImageDownloadUrl(currentAlbum, currentGlobalIndex) : "#";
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
    if (isRotating || totalImages === 0 || !currentAlbum) return;

    isRotating = true;
    updateLightboxControls();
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
        loadLightboxImage();
    } catch (error) {
        console.error("Rotate request failed:", error);
        isRotating = false;
        updateLightboxControls();
        bigImg.classList.remove("is-loading");
        lightboxLoader.textContent = error.message || "Could not rotate image";
        lightboxLoader.hidden = false;
    }
}

function loadLightboxImage() {
    updateLightboxControls();

    bigVid.hidden = true;
    bigImg.hidden = false;
    bigImg.classList.add("is-loading");
    lightboxLoader.hidden = false;

    const encodedAlbum = encodeURIComponent(currentAlbum);
    const cacheBust = Date.now();
    const targetSrc = `/api/get-single-image?img_idx=${currentGlobalIndex}&album_name=${encodedAlbum}&t=${cacheBust}`;

    bigImg.onload = () => {
        bigImg.classList.remove("is-loading");
        lightboxLoader.hidden = true;
    };

    bigImg.onerror = () => {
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
    loadLightboxImage();
    backBtn.focus();
}

async function closeLightbox() {
    if (lightbox.hidden) return;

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
    loadLightboxImage();
}

function previousImage() {
    if (isRotating || currentGlobalIndex <= 0) return;
    currentGlobalIndex -= 1;
    loadLightboxImage();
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

function openUploadModal() {
    clearUploadError();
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
    event.preventDefault();
    uploadDropzone.classList.add("is-dragover");
});

uploadDropzone.addEventListener("dragleave", () => {
    uploadDropzone.classList.remove("is-dragover");
});

uploadDropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    uploadDropzone.classList.remove("is-dragover");
    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
        setUploadFiles(event.dataTransfer.files);
    }
});

uploadModal.addEventListener("click", (event) => {
    if (event.target === uploadModal) closeUploadModal();
});

uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearUploadError();

    const creatingNew = uploadAlbumSelect.value === NEW_ALBUM_VALUE;
    const albumName = creatingNew ? newAlbumInput.value.trim() : uploadAlbumSelect.value;

    if (!albumName) {
        showUploadError("Enter a name for the new album.");
        newAlbumInput.focus();
        return;
    }

    if (selectedUploadFiles.length === 0) {
        showUploadError("Select at least one photo to upload.");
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

    uploadSubmitBtn.disabled = true;
    uploadCancelBtn.disabled = true;
    uploadSubmitBtn.textContent = `Uploading (${selectedUploadFiles.length})...`;

    try {
        const response = await fetch("/api/upload", {
            method: "POST",
            body: formData
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            showUploadError(data.message || "Upload failed. Please try again.");
            return;
        }

        page = 0;
        closeUploadModal();
        await refreshAlbums(data.album || albumName);
    } catch (error) {
        console.error("Upload request failed:", error);
        showUploadError("Could not reach the server. Please try again.");
    } finally {
        uploadSubmitBtn.disabled = false;
        uploadCancelBtn.disabled = false;
        uploadSubmitBtn.textContent = "Upload photos";
    }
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

    clearDeleteError();
    deleteContextEl.textContent = `Photo ${currentGlobalIndex + 1} of ${totalImages} in "${currentAlbum}".`;
    deleteConfirmInput.value = "";
    deleteConfirmBtn.disabled = true;
    deleteModal.hidden = false;
    updateBodyScrollLock();
    deleteCancelBtn.focus();
}

function closeDeleteModal() {
    if (deleteModal.hidden) return;
    deleteModal.hidden = true;
    updateBodyScrollLock();
    if (!lightbox.hidden) {
        deleteBtn.focus();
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

    try {
        const response = await fetch("/api/delete-image", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                album_name: currentAlbum,
                img_idx: currentGlobalIndex,
                confirm: "DELETE"
            })
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        if (!response.ok) {
            showDeleteError(data.message || "Could not delete photo.");
            return;
        }

        closeDeleteModal();
        await fetchAlbumTotal();
        await loadThumbnails();

        if (totalImages === 0) {
            await closeLightbox();
        } else {
            if (currentGlobalIndex >= totalImages) {
                currentGlobalIndex = totalImages - 1;
            }
            loadLightboxImage();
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

/* Lightbox & Page Navigation Listeners */
prevImgBtn.addEventListener("click", previousImage);
nextImgBtn.addEventListener("click", nextImage);
backBtn.addEventListener("click", closeLightbox);
rotateLeftBtn.addEventListener("click", () => rotateCurrentImage(-90));
rotateRightBtn.addEventListener("click", () => rotateCurrentImage(90));
downloadImgBtn.addEventListener("click", (event) => {
    if (downloadImgBtn.classList.contains("is-disabled")) {
        event.preventDefault();
    }
});
prevPageBtn.addEventListener("click", prevPage);
nextPageBtn.addEventListener("click", nextPage);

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
        } else if (event.key === "r" && !event.ctrlKey && !event.metaKey && !event.altKey) {
            rotateCurrentImage(90);
        } else if (event.key === "R" && !event.ctrlKey && !event.metaKey && !event.altKey) {
            rotateCurrentImage(-90);
        } else if (event.key === "d" && !event.ctrlKey && !event.metaKey && !event.altKey) {
            if (!downloadImgBtn.classList.contains("is-disabled")) {
                downloadImgBtn.click();
            }
        }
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
