function alignModalLikeButtonOnMobile() {
    if (window.innerWidth > 900) return;

    const modal = document.getElementById("profileVideoModal");
    if (!modal || getComputedStyle(modal).display === "none") return;

    // Find the like button / heart container sitting near the right edge of the modal
    modal.querySelectorAll("button, div").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (
            rect.width > 18 &&
            rect.width < 80 &&
            rect.height > 24 &&
            rect.height < 110 &&
            rect.right > window.innerWidth - 10 &&
            el.querySelector("svg")
        ) {
            el.style.position = "fixed";
            el.style.right = "14px";
            el.style.left = "auto";
            el.style.zIndex = "10005";
        }
    });
}

setInterval(alignModalLikeButtonOnMobile, 300);