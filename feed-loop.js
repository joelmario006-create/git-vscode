let isLoopingBatch = false;

function resetClonedSlideState(clone) {
    // Remove any cloned control wrappers so feed-player-controls.js wires fresh working listeners
    clone.querySelectorAll(".retu-feed-pill-wrap, .retu-feed-scrubber-wrap").forEach((el) => el.remove());

    // Reset per-slide sync flags so mobile-tap-fix.js syncs real likes cleanly
    delete clone.dataset.actionsSynced;
    const likeBtn = clone.querySelector(".feed-like-btn");
    if (likeBtn) {
        delete likeBtn.dataset.synced;
        delete likeBtn.dataset.busy;
    }

    // Reset report button state
    const reportBtn = clone.querySelector(".feed-report-btn");
    if (reportBtn) {
        reportBtn.disabled = false;
        const label = reportBtn.querySelector(".report-label");
        if (label) label.textContent = "Report";
    }

    // Close any cloned open dropdown menus
    clone.querySelectorAll(".feed-more-menu").forEach((menu) => {
        menu.style.display = "none";
    });

    // Reset video element cleanly
    const vid = clone.querySelector("video");
    if (vid) {
        delete vid.dataset.phoneWired;
        delete vid.dataset.ipadWired;
        delete vid.dataset.mobileWired;
        delete vid.dataset.pauseLocked;
        delete vid.dataset.userPaused;
        vid.muted = true;
        vid.pause();
        vid.currentTime = 0;
    }
}

function appendNextLoopBatch() {
    if (isLoopingBatch) return;
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const allSlides = Array.from(container.querySelectorAll(".video-slide"));
    if (allSlides.length === 0) return;

    const originalCount = Number(container.dataset.originalSlideCount) || allSlides.length;
    if (!container.dataset.originalSlideCount) {
        container.dataset.originalSlideCount = String(originalCount);
    }

    const baseSlides = allSlides.slice(0, originalCount);
    isLoopingBatch = true;

    const shuffled = [...baseSlides].sort(() => Math.random() - 0.5);

    shuffled.forEach((slide) => {
        const clone = slide.cloneNode(true);
        resetClonedSlideState(clone);
        container.appendChild(clone);
    });

    // Keep max 35 slides in DOM so phones & iPads never lag
    const updatedSlides = Array.from(container.querySelectorAll(".video-slide"));
    if (updatedSlides.length > 35) {
        const excess = updatedSlides.length - 35;
        for (let i = 0; i < excess; i++) {
            updatedSlides[i].remove();
        }
    }

    setTimeout(() => {
        isLoopingBatch = false;
    }, 300);
}

function wireInfiniteFeedLoop() {
    const container = document.querySelector(".scroll-container");
    if (!container || container.dataset.infiniteLoopWired === "true") return;
    container.dataset.infiniteLoopWired = "true";

    // Pre-append one batch immediately once initial slides render so user never hits the bottom wall
    setTimeout(appendNextLoopBatch, 1100);

    container.addEventListener("scroll", () => {
        const distanceToBottom = container.scrollHeight - (container.scrollTop + container.clientHeight);
        // Append next batch early (within 2.5 screen heights of bottom) so scroll never hits an end
        if (distanceToBottom < window.innerHeight * 2.5) {
            appendNextLoopBatch();
        }
    }, { passive: true });
}

setInterval(wireInfiniteFeedLoop, 300);