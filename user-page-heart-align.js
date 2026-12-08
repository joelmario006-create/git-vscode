function alignModalLikeButtonOnMobile() {
    if (window.innerWidth > 900) return;

    const modal = document.getElementById("profileVideoModal");
    if (!modal || getComputedStyle(modal).display === "none") return;

    modal.querySelectorAll("button, div").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (
            rect.width > 18 &&
            rect.width < 80 &&
            rect.height > 24 &&
            rect.height < 110 &&
            rect.right > window.innerWidth - 35 &&
            el.querySelector("svg")
        ) {
            el.style.position = "fixed";
            el.style.right = "16px";
            el.style.left = "auto";
            el.style.top = "auto";
            el.style.bottom = "145px";
            el.style.zIndex = "10005";
        }
    });
}

setInterval(alignModalLikeButtonOnMobile, 300);