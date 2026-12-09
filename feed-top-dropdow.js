const wrap = document.getElementById("retuTopDropdownWrap");
const tabBtn = document.getElementById("retuTopDropToggle") || wrap?.querySelector("button");

if (wrap && tabBtn) {
    // Ensure it always starts collapsed on load
    wrap.classList.remove("is-open");

    tabBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        wrap.classList.toggle("is-open");
    });

    // Optional: also tuck back up if user taps on the video
    document.addEventListener("click", (e) => {
        if (!wrap.contains(e.target)) {
            wrap.classList.remove("is-open");
        }
    });
}