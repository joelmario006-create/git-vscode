function initCreatorModalControls() {
    const modal = document.getElementById("profileVideoModal");
    const vidEl = document.getElementById("modalVideoPlayer");
    if (!modal || !vidEl) return;

    // 1. Wire the top-left back arrow (<) so tapping it stops video & exits cleanly
    const backBtn = document.getElementById("closeProfileModalBtn") || modal.querySelector("button");
    if (backBtn && !backBtn.dataset.wiredBack) {
        backBtn.dataset.wiredBack = "true";
        backBtn.style.position = "relative";
        backBtn.style.zIndex = "50";
        backBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            vidEl.pause();
            vidEl.removeAttribute("src");
            vidEl.load();
            modal.style.display = "none";
        });
    }

    // 2. Wire the bottom scrubber (<input type="range">) so it moves smoothly & lets you drag/seek
    const scrubber = modal.querySelector('input[type="range"]');
    if (scrubber && !scrubber.dataset.wiredScrubber) {
        scrubber.dataset.wiredScrubber = "true";
        scrubber.min = "0";
        scrubber.max = "100";
        scrubber.step = "0.1";
        scrubber.value = "0";
        scrubber.style.position = "relative";
        scrubber.style.zIndex = "50";
        scrubber.style.cursor = "pointer";

        let isDragging = false;

        vidEl.addEventListener("loadedmetadata", () => {
            scrubber.value = "0";
        });

        vidEl.addEventListener("timeupdate", () => {
            if (!isDragging && vidEl.duration && !Number.isNaN(vidEl.duration)) {
                scrubber.value = String((vidEl.currentTime / vidEl.duration) * 100);
            }
        });

        const startSeek = (e) => {
            e.stopPropagation();
            isDragging = true;
        };

        const moveSeek = (e) => {
            e.stopPropagation();
            if (vidEl.duration && !Number.isNaN(vidEl.duration)) {
                vidEl.currentTime = (parseFloat(scrubber.value) / 100) * vidEl.duration;
            }
        };

        const endSeek = (e) => {
            e.stopPropagation();
            isDragging = false;
        };

        scrubber.addEventListener("pointerdown", startSeek);
        scrubber.addEventListener("input", moveSeek);
        scrubber.addEventListener("change", endSeek);
        scrubber.addEventListener("pointerup", endSeek);
    }
}

document.addEventListener("DOMContentLoaded", initCreatorModalControls);