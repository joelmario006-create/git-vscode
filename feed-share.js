function hideMiddleActionButton() {
    document.querySelectorAll(".feed-save-btn, .mobile-action-stack > div, .mobile-action-stack > button, button").forEach((el) => {
        const text = (el.textContent || "").trim();
        if (
            el.classList.contains("feed-save-btn") ||
            ((text === "Save" || text === "Saved" || text === "Share") && el.querySelector("svg"))
        ) {
            el.style.setProperty("display", "none", "important");
        }
    });
}

setInterval(hideMiddleActionButton, 250);