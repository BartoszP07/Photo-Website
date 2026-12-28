const PAGE_SIZE = 30;
const VALID_IMG_EXTS = [".jpg", ".jpeg", ".png"];
const VALID_VID_EXTS = [".mp4", ".mov"];

const btnDiv = document.getElementById("img-btn-div");
const galleryStatus = document.getElementById("gallery-status");
const albumCountEl = document.getElementById("album-count");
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

let albumNames = [];
let albumButtons = [];
let currentAlbum = "";
let page = 0; // 0-based internal page index
let totalPages = 1;
let totalImages = 0;
let currentGlobalIndex = 0;
let lastFocusedThumb = null;

function hasExtension(src, extensions) {
    const lower = src.toLowerCase();
    return extensions.some((ext) => lower.endsWith(ext) || lower.includes(`${ext}?`));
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
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "img-btn";
    const globalIdx = page * PAGE_SIZE + pageLocalIndex;
    btn.setAttribute("aria-label", `Open photo ${globalIdx + 1} of ${totalImages || ""}`.trim());

    if (hasExtension(src, VALID_IMG_EXTS)) {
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
    return btn;
}

async function loadThumbnails() {
    if (!currentAlbum) {
        btnDiv.textContent = "";
        return;
    }

    hideStatus();
    showSkeletons(Math.min(PAGE_SIZE, totalImages || 12));

    const startIdx = page * PAGE_SIZE;
    const endIdx = startIdx + PAGE_SIZE;
    const encodedAlbum = encodeURIComponent(currentAlbum);

    try {
        const response = await fetch(
            `/api/get-thumbnails?start_idx=${startIdx}&end_idx=${endIdx}&album_name=${encodedAlbum}`
        );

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
    albumNames.forEach((name, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = name;
        btn.className = "album-nav-btn";
        btn.setAttribute("aria-pressed", idx === 0 ? "true" : "false");
        if (idx === 0) btn.classList.add("selected");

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
        const isSelected = btn === selectedBtn;
        btn.classList.toggle("selected", isSelected);
        btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    });

    await fetchAlbumTotal();
    await loadThumbnails();
}

/* Lightbox */
function updateLightboxControls() {
    lightboxAlbumEl.textContent = currentAlbum;
    lightboxCounterEl.textContent = totalImages > 0
        ? `${currentGlobalIndex + 1} / ${totalImages}`
        : "";
    prevImgBtn.disabled = currentGlobalIndex <= 0;
    nextImgBtn.disabled = currentGlobalIndex >= totalImages - 1;
}

function loadLightboxImage() {
    updateLightboxControls();

    bigVid.hidden = true;
    bigImg.hidden = false;
    bigImg.classList.add("is-loading");
    lightboxLoader.hidden = false;

    const encodedAlbum = encodeURIComponent(currentAlbum);
    const targetSrc = `/api/get-single-image?img_idx=${currentGlobalIndex}&album_name=${encodedAlbum}`;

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
    document.body.classList.add("lightbox-open");
    loadLightboxImage();
    backBtn.focus();
}

async function closeLightbox() {
    if (lightbox.hidden) return;

    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");

    // Sync grid page if the user navigated across a page boundary inside the lightbox
    const newPage = Math.floor(currentGlobalIndex / PAGE_SIZE);
    if (newPage !== page) {
        page = newPage;
        updatePaginationUI();
        await loadThumbnails();
    } else if (lastFocusedThumb && document.contains(lastFocusedThumb)) {
        lastFocusedThumb.focus();
    }
}

function nextImage() {
    if (currentGlobalIndex >= totalImages - 1) return;
    currentGlobalIndex += 1;
    loadLightboxImage();
}

function previousImage() {
    if (currentGlobalIndex <= 0) return;
    currentGlobalIndex -= 1;
    loadLightboxImage();
}

prevImgBtn.addEventListener("click", previousImage);
nextImgBtn.addEventListener("click", nextImage);
backBtn.addEventListener("click", closeLightbox);
prevPageBtn.addEventListener("click", prevPage);
nextPageBtn.addEventListener("click", nextPage);

// Close lightbox when clicking backdrop outside image/controls
lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox || event.target.id === "items-overlay-div" || event.target.classList.contains("lightbox-media")) {
        closeLightbox();
    }
});

// Keyboard navigation for lightbox
document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") {
        closeLightbox();
    } else if (event.key === "ArrowRight") {
        nextImage();
    } else if (event.key === "ArrowLeft") {
        previousImage();
    }
});

window.addEventListener("load", async () => {
    showSkeletons(12);

    try {
        await fetch("/api/reload-images", { method: "POST" });
    } catch (error) {
        console.error("Failed to reload images:", error);
    }

    try {
        const response = await fetch("/api/get-album-names");
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const names = await response.json();
        albumNames = Array.isArray(names) ? names : [];
    } catch (error) {
        console.error("Failed to fetch album names:", error);
        btnDiv.textContent = "";
        showStatus("Could not connect to the gallery server.", true);
        return;
    }

    if (albumNames.length === 0) {
        btnDiv.textContent = "";
        updatePaginationUI();
        showStatus("No albums found yet.");
        return;
    }

    currentAlbum = albumNames[0];
    renderAlbumButtons();
    await fetchAlbumTotal();
    await loadThumbnails();
});
