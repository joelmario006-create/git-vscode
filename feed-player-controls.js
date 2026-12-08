function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function attachControlsToSlide(slide) {
    const card = slide.firstElementChild;
    const vid = slide.querySelector("video");
    if (!card || !vid || card.querySelector(".retu-feed-controls-wrap")) return;

    // 1. Prevent tapping the video frame itself from pausing playback
    if (!vid.dataset.pauseLocked) {
        vid.dataset.pauseLocked = "true";
        vid.addEventListener("pause", () => {
            // If the user didn't explicitly tap the Pause icon AND the slide is visible, resume immediately
            if (vid.dataset.userPaused !== "true") {
                const rect = slide.getBoundingClientRect();
                if (rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3) {
                    vid.play().catch(() => {});
                }
            }
        });
    }

    // 2. Build slim scrubber + [-4s | Pause/Play | +4s] bar directly above the username row
    const wrap = document.createElement("div");
    wrap.className = "retu-feed-controls-wrap";
    wrap.style.cssText = [
        "position: absolute",
        "left: 14px",
        "right: 68px",
        "bottom: 108px",
        "display: flex",
        "flex-direction: column",
        "gap: 6px",
        "z-index: 9995",
        "pointer-events: auto",
        "touch-action: manipulation"
    ].join(";");

    wrap.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <button type="button" class="retu-skip-back-btn" title="Back 4s" style="background: rgba(4, 16, 43, 0.78); border: 1px solid rgba(255, 255, 255, 0.22); color: #ffffff; border-radius: 999px; padding: 5px 10px; font-size: 11px; font-weight: 700; display: flex; align-items: center; gap: 3px; cursor: pointer; touch-action: manipulation;">
                <span>«</span><span>4s</span>
            </button>

            <button type="button" class="retu-play-pause-btn" title="Pause / Play" style="width: 30px; height: 30px; border-radius: 50%; background: rgba(4, 16, 43, 0.85); border: 1px solid rgba(255, 255, 255, 0.28); color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation;">
                <svg class="retu-pause-icon" width="13" height="13" viewBox="0 0 24 24" fill="#ffffff" style="pointer-events: none;">
                    <rect x="6" y="4" width="4" height="16" rx="1"></rect>
                    <rect x="14" y="4" width="4" height="16" rx="1"></rect>
                </svg>
                <svg class="retu-play-icon" width="13" height="13" viewBox="0 0 24 24" fill="#ffffff" style="display: none; pointer-events: none;">
                    <polygon points="6,4 20,12 6,20"></polygon>
                </svg>
            </button>

            <button type="button" class="retu-skip-fwd-btn" title="Forward 4s" style="background: rgba(4, 16, 43, 0.78); border: 1px solid rgba(255, 255, 255, 0.22); color: #ffffff; border-radius: 999px; padding: 5px 10px; font-size: 11px; font-weight: 700; display: flex; align-items: center; gap: 3px; cursor: pointer; touch-action: manipulation;">
                <span>4s</span><span>»</span>
            </button>

            <span class="retu-time-readout" style="font-size: 11px; font-weight: 700; color: rgba(255, 255, 255, 0.85); text-shadow: 0 1px 4px rgba(0,0,0,0.9); margin-left: 2px;">0:00</span>
        </div>

        <input type="range" class="retu-feed-scrubber" min="0" max="100" step="0.1" value="0" style="width: 100%; height: 4px; accent-color: #ef4444; background: rgba(255, 255, 255, 0.3); border-radius: 999px; cursor: pointer; touch-action: pan-x;" />
    `;

    // Block touch/pointer events on controls from triggering video tap-to-unmute
    ["touchstart", "touchend", "pointerdown", "pointerup", "click"].forEach((evt) => {
        wrap.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
    });

    const backBtn = wrap.querySelector(".retu-skip-back-btn");
    const toggleBtn = wrap.querySelector(".retu-play-pause-btn");
    const pauseIcon = wrap.querySelector(".retu-pause-icon");
    const playIcon = wrap.querySelector(".retu-play-icon");
    const fwdBtn = wrap.querySelector(".retu-skip-fwd-btn");
    const timeEl = wrap.querySelector(".retu-time-readout");
    const scrubber = wrap.querySelector(".retu-feed-scrubber");

    let isScrubbing = false;

    function syncPlayPauseIcon() {
        if (vid.paused) {
            pauseIcon.style.display = "none";
            playIcon.style.display = "block";
        } else {
            pauseIcon.style.display = "block";
            playIcon.style.display = "none";
        }
    }

    // Skip back 4 seconds
    backBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        vid.currentTime = Math.max(0, (vid.currentTime || 0) - 4);
    });

    // Skip forward 4 seconds
    fwdBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const dur = Number.isFinite(vid.duration) ? vid.duration : (vid.currentTime + 4);
        vid.currentTime = Math.min(dur, (vid.currentTime || 0) + 4);
    });

    // Toggle Pause / Play ONLY when tapping this center icon
    toggleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (vid.paused) {
            vid.dataset.userPaused = "false";
            vid.play().catch(() => {});
        } else {
            vid.dataset.userPaused = "true";
            vid.pause();
        }
        syncPlayPauseIcon();
    });

    // Scrubber drag / seek
    scrubber.addEventListener("pointerdown", () => { isScrubbing = true; });
    scrubber.addEventListener("touchstart", () => { isScrubbing = true; }, { passive: true });

    scrubber.addEventListener("input", () => {
        if (Number.isFinite(vid.duration) && vid.duration > 0) {
            const seekTo = (parseFloat(scrubber.value) / 100) * vid.duration;
            vid.currentTime = seekTo;
            timeEl.textContent = formatTime(seekTo);
        }
    });

    const endScrub = () => { isScrubbing = false; };
    scrubber.addEventListener("pointerup", endScrub);
    scrubber.addEventListener("touchend", endScrub, { passive: true });
    scrubber.addEventListener("change", endScrub);

    // Live progress updates as video plays
    vid.addEventListener("timeupdate", () => {
        if (!isScrubbing && Number.isFinite(vid.duration) && vid.duration > 0) {
            scrubber.value = String((vid.currentTime / vid.duration) * 100);
            timeEl.textContent = formatTime(vid.currentTime);
        }
    });

    vid.addEventListener("play", syncPlayPauseIcon);
    vid.addEventListener("pause", syncPlayPauseIcon);

    card.appendChild(wrap);
}

setInterval(() => {
    document.querySelectorAll(".video-slide").forEach(attachControlsToSlide);
}, 400);