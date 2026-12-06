document.addEventListener("click", (e) => {
    const modal = document.getElementById("profileVideoModal");
    if (!modal || getComputedStyle(modal).display === "none") return;

    // Match the back arrow button or SVG path inside #profileVideoModal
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
}, true);