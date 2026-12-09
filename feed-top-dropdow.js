const wrap = document.getElementById("retuTopDropdownWrap");
const tabBtn = document.getElementById("retuTopDropToggle") || wrap?.querySelector("button");

if (wrap && tabBtn) {
    // Ensure it always starts collapsed on load
    wrap.classList.remove("is-open");

    document.addEventListener("click", (e) => {
    const wrap = document.getElementById("retuTopDropdownWrap");
    if (!wrap) return;

    const tabBtn = e.target.closest("#retuTopDropToggle, #retuTopDropdownWrap > button:first-child");
    if (tabBtn) {
        e.preventDefault();
        e.stopPropagation();
        wrap.classList.toggle("is-open");
        return;
    }

    // If user clicked outside #retuTopDropdownWrap, drop it back up
    if (!wrap.contains(e.target)) {
        wrap.classList.remove("is-open");
    }
});
}