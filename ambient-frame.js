// ambient-frame.js — Adds a synchronized soft ambient glow behind non-vertical videos on Retu

function attachAmbientGlow(video) {
    if (video.classList.contains("retu-ambient-bg") || video.dataset.ambientAttached) return;
    const card = video.closest(".video-card, .video-slide > div:first-child");
    if (!card) return;

    video.dataset.ambientAttached = "true";

    const bgVideo = document.createElement("video");
    bgVideo.className = "retu-ambient-bg";
    bgVideo.src = video.currentSrc || video.src;
    bgVideo.muted = true;
    bgVideo.loop = true;
    bgVideo.playsInline = true;
    bgVideo.setAttribute("aria-hidden", "true");

    card.insertBefore(bgVideo, card.firstChild);

    // Keep ambient glow synced with main video playback
    const syncSource = () => {
        const latestSrc = video.currentSrc || video.src;
        if (latestSrc && bgVideo.src !== latestSrc) {
            bgVideo.src = latestSrc;
        }
    };

    video.addEventListener("loadeddata", syncSource);
    video.addEventListener("play", () => {
        syncSource();
        bgVideo.currentTime = video.currentTime;
        bgVideo.play().catch(() => {});
    });
    video.addEventListener("pause", () => bgVideo.pause());
    video.addEventListener("seeked", () => {
        bgVideo.currentTime = video.currentTime;
    });
}

function scanFeedVideos() {
    document.querySelectorAll(".video-slide video").forEach(attachAmbientGlow);
}

document.addEventListener("DOMContentLoaded", () => {
    scanFeedVideos();
    const observer = new MutationObserver(scanFeedVideos);
    observer.observe(document.body, { childList: true, subtree: true });
});