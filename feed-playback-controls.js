function attachPlaybackPill(videoEl) {
    if (!videoEl || videoEl.id === "modalVideoPlayer" || videoEl.dataset.hasPlaybackPill) return;
    const card = videoEl.closest(".video-card, .feed-item, .slide") || videoEl.parentElement;
    if (!card) return;

    videoEl.dataset.hasPlaybackPill = "true";
    if (getComputedStyle(card).position === "static") {
        card.style.position = "relative";
    }

    const pill = document.createElement("div");
    pill.className = "retu-playback-pill";
    pill.style.cssText = [
        "position: absolute",
        "left: 14px",
        "bottom: 68px",
        "display: flex",
        "align-items: center",
        "gap: 6px",
        "background: rgba(15, 23, 42, 0.72)",
        "backdrop-filter: blur(6px)",
        "border: 1px solid rgba(255, 255, 255, 0.14)",
        "border-radius: 999px",
        "padding: 4px 10px",
        "z-index: 30",
        "user-select: none"
    ].join(";");

    const btnStyle = [
        "background: none",
        "border: none",
        "color: #ffffff",
        "font-size: 11px",
        "font-weight: 600",
        "cursor: pointer",
        "padding: 2px 4px",
        "line-height: 1",
        "display: flex",
        "align-items: center"
    ].join(";");

    const back4Btn = document.createElement("button");
    back4Btn.type = "button";
    back4Btn.title = "Rewind 4 seconds";
    back4Btn.textContent = "↺ 4s";
    back4Btn.style.cssText = btnStyle;

    const playPauseBtn = document.createElement("button");
    playPauseBtn.type = "button";
    playPauseBtn.title = "Pause / Play";
    playPauseBtn.textContent = videoEl.paused ? "▶" : "⏸";
    playPauseBtn.style.cssText = btnStyle + ";font-size: 12px;padding: 2px 6px;";

    const fwd4Btn = document.createElement("button");
    fwd4Btn.type = "button";
    fwd4Btn.title = "Forward 4 seconds";
    fwd4Btn.textContent = "4s ↻";
    fwd4Btn.style.cssText = btnStyle;

    back4Btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        videoEl.currentTime = Math.max(0, videoEl.currentTime - 4);
    });

    playPauseBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (videoEl.paused) {
            videoEl.play().catch(() => {});
        } else {
            videoEl.pause();
        }
    });

    fwd4Btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const maxTime = Number.isFinite(videoEl.duration) ? videoEl.duration : videoEl.currentTime + 4;
        videoEl.currentTime = Math.min(maxTime, videoEl.currentTime + 4);
    });

    videoEl.addEventListener("play", () => { playPauseBtn.textContent = "⏸"; });
    videoEl.addEventListener("pause", () => { playPauseBtn.textContent = "▶"; });

    pill.append(back4Btn, playPauseBtn, fwd4Btn);
    card.appendChild(pill);
}

function scanFeedVideos() {
    document.querySelectorAll("video").forEach(attachPlaybackPill);
}

scanFeedVideos();
new MutationObserver(scanFeedVideos).observe(document.body, { childList: true, subtree: true });