// 1. Remove the stray bottom-left back arrow outside #profileVideoModal
function hideStrayBottomBackArrow() {
    document.querySelectorAll("button, a").forEach((el) => {
        if (el.closest("#profileVideoModal")) return;
        const rect = el.getBoundingClientRect();
        const hasChevron = el.querySelector("svg path[d*='15 19']") || (el.textContent || "").trim() === "<";
        if (hasChevron && rect.top > window.innerHeight * 0.4 && rect.left < 100) {
            el.style.display = "none";
        }
    });
}

// 2. Close modal ONLY when clicking the top-left (<) back arrow (never the trash can!)
document.addEventListener("click", (e) => {
    const modal = document.getElementById("profileVideoModal");
    if (!modal || getComputedStyle(modal).display === "none") return;

    const btn = e.target.closest("#profileVideoModal button");
    if (!btn || btn.closest("#modalLikeBox")) return;

    const rect = btn.getBoundingClientRect();
    const isTopBackArrow = btn.id === "closeProfileModalBtn" ||
        (rect.top < 130 && rect.left < window.innerWidth * 0.5 && Boolean(btn.querySelector("svg path[d*='15 19']")));

    if (!isTopBackArrow) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    const vidEl = document.getElementById("modalVideoPlayer");
    if (vidEl) {
        vidEl.pause();
        vidEl.removeAttribute("src");
        vidEl.load();
    }

    modal.style.display = "none";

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