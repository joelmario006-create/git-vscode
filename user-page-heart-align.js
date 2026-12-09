function alignModalLikeAndDeleteOnPhone() {
    // Strictly target phone screens (under 700px) so iPad stays untouched
    if (window.innerWidth >= 700) return;

    const modal = document.getElementById("profileVideoModal");
    if (!modal || getComputedStyle(modal).display === "none") return;

    const rightButtons = [];

    modal.querySelectorAll("button, div").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (
            rect.width > 18 &&
            rect.width < 80 &&
            rect.height > 20 &&
            rect.height < 110 &&
            rect.right > window.innerWidth - 45 &&
            el.querySelector("svg") &&
            !el.parentElement?.closest("button")
        ) {
            // Avoid matching both a wrapper div and its inner button
            if (el.tagName === "BUTTON" || !el.querySelector("button")) {
                rightButtons.push(el);
            }
        }
    });

    rightButtons.forEach((el) => {
        const hasNumberCount = /\d+/.test(el.textContent || "");
        const isDeleteBtn =
            /delete|trash|remove/i.test(el.id + " " + el.className + " " + (el.title || "") + " " + (el.getAttribute("aria-label") || "")) ||
            !hasNumberCount;

        el.style.position = "fixed";
        el.style.right = "16px";
        el.style.left = "auto";
        el.style.top = "auto";
        el.style.zIndex = "10005";

        if (!isDeleteBtn) {
            // Heart + Like Count sits higher (bottom: 188px)
            el.style.bottom = "188px";
        } else {
            // Delete trash icon sits cleanly underneath with generous spacing (bottom: 125px)
            el.style.bottom = "125px";
        }
    });
}

setInterval(alignModalLikeAndDeleteOnPhone, 250);