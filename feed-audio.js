let audioUnlocked = false;

function getActiveFeedVideo() {
    const videos = Array.from(document.querySelectorAll("video")).filter((v) => {
        if (v.id === "modalVideoPlayer") return false;
        const rect = v.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3;
    });
    return videos[0] || document.querySelector("video:not(#modalVideoPlayer)");
}

function unlockAndUnmuteActiveVideo() {
    const activeVid = getActiveFeedVideo();
    if (!activeVid) return;

    audioUnlocked = true;
    activeVid.muted = false;
    activeVid.removeAttribute("muted");
    activeVid.volume = 1.0;

    if (activeVid.paused) {
        activeVid.play().catch(() => {});
    }
}

// Unlock audio on the very first tap, click, or touch anywhere on the feed
["pointerdown", "touchstart", "click"].forEach((evt) => {
    document.addEventListener(evt, (e) => {
        // Ignore clicks on buttons/inputs so action buttons still work normally
        if (e.target.closest("button, a, input")) return;
        unlockAndUnmuteActiveVideo();
    }, { capture: true, passive: true });
});

// Keep every subsequent video unmuted as the user scrolls through the short feed
setInterval(() => {
    if (!audioUnlocked) return;
    const activeVid = getActiveFeedVideo();
    if (activeVid && activeVid.muted) {
        activeVid.muted = false;
        activeVid.removeAttribute("muted");
        activeVid.volume = 1.0;
    }
}, 250);