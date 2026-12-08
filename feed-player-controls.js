function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
}

// Strict single-audio guard: ensures ONLY the single video centered on screen can ever play audio
function enforceSingleActiveVideoAudio() {
    const slides = Array.from(document.querySelectorAll(".video-slide"));
    if (slides.length === 0) return;

    const midY = window.innerHeight * 0.5;
    let activeSlide = null;
    let bestDistance = Infinity;

    slides.forEach((slide) => {
        const rect = slide.getBoundingClientRect();
        const slideMid = rect.top + rect.height * 0.5;
        const dist = Math.abs(slideMid - midY);
        if (dist < bestDistance) {
            bestDistance = dist;
            activeSlide = slide;
        }
    });

    slides.forEach((slide) => {
        const vid = slide.querySelector("video");
        if (!vid) return;

        if (slide !== activeSlide) {
            // Immediately mute & pause any slide not centered on screen
            vid.muted = true;
            vid.volume = 0;
            if (!vid.paused) vid.pause();
        } else {
            // Active centered slide: keep audio level normal if unmuted
            if (!vid.muted) vid.volume = 1.0;
        }
    });
}

function attachControlsToSlide(slide) {
    const card = slide.firstElementChild;
    const vid = slide.querySelector("video");
    if (!card || !vid || card.querySelector(".retu-feed-pill-wrap")) return;

    // 1. Prevent accidental pause on the active video unless user explicitly tapped Pause
    if (!vid.dataset.pauseLocked) {
        vid.dataset.pauseLocked = "true";
        vid.addEventListener("pause", () => {
            if (vid.dataset.userPaused !== "true") {
                const rect = slide.getBoundingClientRect();
                const slideMid = rect.top + rect.height * 0.5;
                if (Math.abs(slideMid - window.innerHeight * 0.5) < window.innerHeight * 0.25) {
                    vid.play().catch(() => {});
                }
            }
        });
    }

    // 2. Tap-to-reveal [« 4s | Pause/Play | 4s »] pill directly above username (hidden by default)
    const pillWrap = document.createElement("div");
    pillWrap.className = "retu-feed-pill-wrap";
    pillWrap.style.cssText = [
        "position: absolute",
        "left: 14px",
        "bottom: 106px",
        "display: flex",
        "align-items: center",
        "gap: 10px",
        "opacity: 0",
        "pointer-events: none",
        "transition: opacity 0.2s ease",
        "z-index: 9995",
        "touch-action: manipulation"
    ].join(";");

    pillWrap.innerHTML = `
        <button type="button" class="retu-skip-back-btn" title="Back 4s" style="background: rgba(4, 16, 43, 0.82); border: 1px solid rgba(255, 255, 255, 0.24); color: #ffffff; border-radius: 999px; padding: 5px 10px; font-size: 11px; font-weight: 700; display: flex; align-items: center; gap: 3px; cursor: pointer; touch-action: manipulation;">
            <span>«</span><span>4s</span>
        </button>

        <button type="button" class="retu-play-pause-btn" title="Pause / Play" style="width: 30px; height: 30px; border-radius: 50%; background: rgba(4, 16, 43, 0.88); border: 1px solid rgba(255, 255, 255, 0.3); color: #ffffff; display: flex; align-items: center; justify-content: center; cursor: pointer; touch-action: manipulation;">
            <svg class="retu-pause-icon" width="13" height="13" viewBox="0 0 24 24" fill="#ffffff" style="pointer-events: none;">
                <rect x="6" y="4" width="4" height="16" rx="1"></rect>
                <rect x="14" y="4" width="4" height="16" rx="1"></rect>
            </svg>
            <svg class="retu-play-icon" width="13" height="13" viewBox="0 0 24 24" fill="#ffffff" style="display: none; pointer-events: none;">
                <polygon points="6,4 20,12 6,20"></polygon>
            </svg>
        </button>

        <button type="button" class="retu-skip-fwd-btn" title="Forward 4s" style="background: rgba(4, 16, 43, 0.82); border: 1px solid rgba(255, 255, 255, 0.24); color: #ffffff; border-radius: 999px; padding: 5px 10px; font-size: 11px; font-weight: 700; display: flex; align-items: center; gap: 3px; cursor: pointer; touch-action: manipulation;">
            <span>4s</span><span>»</span>
        </button>

        <span class="retu-time-readout" style="font-size: 11px; font-weight: 700; color: rgba(255, 255, 255, 0.9); text-shadow: 0 1px 4px rgba(0,0,0,0.95);">0:00</span>
    `;

    // 3. Tiny slim scrubber below the caption words (also hidden by default until tap or pause)
    const scrubberWrap = document.createElement("div");
    scrubberWrap.className = "retu-feed-scrubber-wrap";
    scrubberWrap.style.cssText = [
        "position: absolute",
        "left: 14px",
        "right: 14px",
        "bottom: 10px",
        "display: flex",
        "align-items: center",
        "opacity: 0",
        "pointer-events: none",
        "transition: opacity 0.2s ease",
        "z-index: 9995",
        "touch-action: pan-x"
    ].join(";");

    scrubberWrap.innerHTML = `
        <input type="range" class="retu-feed-scrubber" min="0" max="100" step="0.1" value="0" style="width: 100%; height: 2.5px; accent-color: #ef4444; background: rgba(255, 255, 255, 0.28); border-radius: 999px; cursor: pointer; touch-action: pan-x;" />
    `;

    ["touchstart", "touchend", "pointerdown", "pointerup", "click"].forEach((evt) => {
        pillWrap.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
        scrubberWrap.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
    });

    const backBtn = pillWrap.querySelector(".retu-skip-back-btn");
    const toggleBtn = pillWrap.querySelector(".retu-play-pause-btn");
    const pauseIcon = pillWrap.querySelector(".retu-pause-icon");
    const playIcon = pillWrap.querySelector(".retu-play-icon");
    const fwdBtn = pillWrap.querySelector(".retu-skip-fwd-btn");
    const timeEl = pillWrap.querySelector(".retu-time-readout");
    const scrubber = scrubberWrap.querySelector(".retu-feed-scrubber");

    let hideTimer = null;
    let isScrubbing = false;

    function setControlsVisible(visible) {
        const val = visible ? "1" : "0";
        const pe = visible ? "auto" : "none";
        pillWrap.style.opacity = val;
        pillWrap.style.pointerEvents = pe;
        scrubberWrap.style.opacity = val;
        scrubberWrap.style.pointerEvents = pe;
    }

    function revealControlsForTwoSeconds() {
        setControlsVisible(true);
        clearTimeout(hideTimer);
        // If video is playing, auto-hide both pill and tiny scrubber after 2 seconds
        if (!vid.paused && !isScrubbing) {
            hideTimer = setTimeout(() => {
                if (!vid.paused && !isScrubbing) {
                    setControlsVisible(false);
                }
            }, 2000);
        }
    }

    // Show pill + tiny scrubber for 2 seconds when user taps once on the video
    card.addEventListener("pointerup", (e) => {
        if (e.target.closest("button, a, input, .mobile-action-stack, .retu-feed-pill-wrap, .retu-feed-scrubber-wrap")) return;
        revealControlsForTwoSeconds();
    });

    function syncPlayPauseIcon() {
        if (vid.paused) {
            pauseIcon.style.display = "none";
            playIcon.style.display = "block";
            // Freeze both pill and tiny scrubber visible while paused
            clearTimeout(hideTimer);
            setControlsVisible(true);
        } else {
            pauseIcon.style.display = "block";
            playIcon.style.display = "none";
            revealControlsForTwoSeconds();
        }
    }

    backBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        vid.currentTime = Math.max(0, (vid.currentTime || 0) - 4);
        revealControlsForTwoSeconds();
    });

    fwdBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const dur = Number.isFinite(vid.duration) ? vid.duration : (vid.currentTime + 4);
        vid.currentTime = Math.min(dur, (vid.currentTime || 0) + 4);
        revealControlsForTwoSeconds();
    });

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

    scrubber.addEventListener("pointerdown", () => {
        isScrubbing = true;
        clearTimeout(hideTimer);
    });
    scrubber.addEventListener("touchstart", () => {
        isScrubbing = true;
        clearTimeout(hideTimer);
    }, { passive: true });

    scrubber.addEventListener("input", () => {
        if (Number.isFinite(vid.duration) && vid.duration > 0) {
            const seekTo = (parseFloat(scrubber.value) / 100) * vid.duration;
            vid.currentTime = seekTo;
            timeEl.textContent = formatTime(seekTo);
        }
    });

    const endScrub = () => {
        isScrubbing = false;
        revealControlsForTwoSeconds();
    };
    scrubber.addEventListener("pointerup", endScrub);
    scrubber.addEventListener("touchend", endScrub, { passive: true });
    scrubber.addEventListener("change", endScrub);

    vid.addEventListener("timeupdate", () => {
        if (!isScrubbing && Number.isFinite(vid.duration) && vid.duration > 0) {
            scrubber.value = String((vid.currentTime / vid.duration) * 100);
            timeEl.textContent = formatTime(vid.currentTime);
        }
    });

    vid.addEventListener("play", syncPlayPauseIcon);
    vid.addEventListener("pause", syncPlayPauseIcon);

    card.appendChild(pillWrap);
    card.appendChild(scrubberWrap);
}

setInterval(() => {
    document.querySelectorAll(".video-slide").forEach(attachControlsToSlide);
    enforceSingleActiveVideoAudio();
}, 500);