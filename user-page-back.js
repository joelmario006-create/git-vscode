// 1. Remove the stray bottom-left back arrow outside #profileVideoModal
function hideStrayBottomBackArrow() {
    document.querySelectorAll("button, a").forEach((el) => {
        if (el.closest("#profileVideoModal")) return;
        const rect = el.getBoundingClientRect();
        const hasChevron = el.querySelector("svg path[d*='15 19']") || (el.textContent || "").trim() === "<";
        // Target the stray floating back arrow near the bottom-left of the screen
        if (hasChevron && rect.top > window.innerHeight * 0.4 && rect.left < 100) {
            el.style.display = "none";
        }
    });
}

// 2. Close modal cleanly AND restore vertical page scrolling immediately
document.addEventListener("click", (e) => {
    const modal = document.getElementById("profileVideoModal");
    if (!modal || getComputedStyle(modal).display === "none") return;

    const clickedBack = e.target.closest("#closeProfileModalBtn") ||
        (e.target.closest("#profileVideoModal button") && !e.target.closest("#modalLikeBox"));

    if (!clickedBack) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const vidEl = document.getElementById("modalVideoPlayer");
    if (vidEl) {
        vidEl.pause();
        vidEl.removeAttribute("src");
        vidEl.load();
    }

    modal.style.display = "none";

    // Unlock scrolling on both html and body so user-page.html scrolls freely again
    document.documentElement.style.overflow = "";
    document.documentElement.style.overflowY = "auto";
    document.body.style.overflow = "";
    document.body.style.overflowY = "auto";
    document.body.style.position = "";
}, true);

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hideStrayBottomBackArrow);
} else {
    hideStrayBottomBackArrow();
}
setTimeout(hideStrayBottomBackArrow, 400);