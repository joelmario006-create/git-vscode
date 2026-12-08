let isLoopingBatch = false;

function resetClonedSlideState(clone) {
    // Reset per-slide sync flags so mobile-tap-fix.js syncs real likes cleanly
    delete clone.dataset.actionsSynced;
    const likeBtn = clone.querySelector(".feed-like-btn");
    if (likeBtn) {
        delete likeBtn.dataset.synced;
        delete likeBtn.dataset.busy;
    }

    // Reset report button state in case the original slide was reported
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

    // Reset video element so scroll observer plays it cleanly when scrolled into view
    const vid = clone.querySelector("video");
    if (vid) {
        delete vid.dataset.phoneWired;
        delete vid.dataset.ipadWired;
        delete vid.dataset.mobileWired;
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

    // Lock in the original number of unique videos on first loop
    const originalCount = Number(container.dataset.originalSlideCount) || allSlides.length;
    if (!container.dataset.originalSlideCount) {
        container.dataset.originalSlideCount = String(originalCount);
    }

    const baseSlides = allSlides.slice(0, originalCount);
    isLoopingBatch = true;

    // Shuffle a copy of the base slides so repeated loops feel fresh
    const shuffled = [...baseSlides].sort(() => Math.random() - 0.5);

    shuffled.forEach((slide) => {
        const clone = slide.cloneNode(true);
        resetClonedSlideState(clone);
        container.appendChild(clone);
    });

    // Keep at most 35 slides in the DOM so mobile phones & iPads never lag
    const updatedSlides = Array.from(container.querySelectorAll(".video-slide"));
    if (updatedSlides.length > 35) {
        const excess = updatedSlides.length - 35;
        for (let i = 0; i < excess; i++) {
            updatedSlides[i].remove();
        }
    }

    setTimeout(() => {
        isLoopingBatch = false;
    }, 350);
}

function wireInfiniteFeedLoop() {
    const container = document.querySelector(".scroll-container");
    if (!container || container.dataset.infiniteLoopWired === "true") return;
    container.dataset.infiniteLoopWired = "true";

    container.addEventListener("scroll", () => {
        const distanceToBottom = container.scrollHeight - (container.scrollTop + container.clientHeight);
        // Append next shuffled batch when within 1.5 screen heights of the bottom
        if (distanceToBottom < window.innerHeight * 1.5) {
            appendNextLoopBatch();
        }
    }, { passive: true });
}

setInterval(wireInfiniteFeedLoop, 400);