function initAboveVideoDropdown() {
    if (document.getElementById("retuTopDropdownWrap")) return;

    const wrap = document.createElement("div");
    wrap.id = "retuTopDropdownWrap";
    wrap.style.cssText = [
        "position: fixed",
        "top: 10px",
        "left: 50%",
        "transform: translateX(-50%)",
        "z-index: 9999",
        "display: flex",
        "flex-direction: column",
        "align-items: center",
        "width: min(92vw, 420px)",
        "pointer-events: none"
    ].join(";");

    // Compact toggle handle sitting right above the video
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.ariaLabel = "Toggle feed menu";
    toggleBtn.style.cssText = [
        "pointer-events: auto",
        "background: rgba(11, 25, 56, 0.88)",
        "backdrop-filter: blur(8px)",
        "border: 1px solid rgba(255, 255, 255, 0.18)",
        "color: #ffffff",
        "border-radius: 999px",
        "padding: 5px 18px",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "gap: 6px",
        "font-size: 12px",
        "font-weight: 700",
        "cursor: pointer",
        "box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55)"
    ].join(";");

    toggleBtn.innerHTML = `
        <svg id="retuDropdownChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.2s ease;">
            <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
    `;

    // Dropdown tray holding all features right above the video
    const tray = document.createElement("div");
    tray.id = "retuTopDropdownTray";
    tray.style.cssText = [
        "pointer-events: auto",
        "margin-top: 8px",
        "width: 100%",
        "background: rgba(4, 16, 43, 0.96)",
        "backdrop-filter: blur(12px)",
        "border: 1px solid rgba(255, 255, 255, 0.18)",
        "border-radius: 16px",
        "padding: 10px 12px",
        "display: none",
        "align-items: center",
        "justify-content: space-around",
        "gap: 8px",
        "box-shadow: 0 12px 28px rgba(0, 0, 0, 0.8)"
    ].join(";");

    const itemStyle = [
        "background: rgba(255, 255, 255, 0.08)",
        "border: 1px solid rgba(255, 255, 255, 0.12)",
        "color: #ffffff",
        "text-decoration: none",
        "border-radius: 12px",
        "padding: 8px 12px",
        "display: flex",
        "flex-direction: column",
        "align-items: center",
        "gap: 4px",
        "font-size: 11px",
        "font-weight: 700",
        "cursor: pointer",
        "flex: 1"
    ].join(";");

    tray.innerHTML = `
        <a href="post.html" style="${itemStyle}">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="4"></rect>
                <line x1="12" y1="8" x2="12" y2="16"></line>
                <line x1="8" y1="12" x2="16" y2="12"></line>
            </svg>
            <span>Post</span>
        </a>
        <a href="profile.html" style="${itemStyle}">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="8" r="4"></circle>
                <path d="M4 20c1.8-4 14.2-4 16 0"></path>
            </svg>
            <span>Profile</span>
        </a>
        <a href="notifications.html" style="${itemStyle}">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <span>Alerts</span>
        </a>
        <a href="index.html" style="${itemStyle}">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                <polyline points="10 17 15 12 10 7"></polyline>
                <line x1="15" y1="12" x2="3" y2="12"></line>
            </svg>
            <span>Sign In</span>
        </a>
    `;

    let isOpen = false;
    const chevron = toggleBtn.querySelector("#retuDropdownChevron");

    toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        isOpen = !isOpen;
        tray.style.display = isOpen ? "flex" : "none";
        if (chevron) chevron.style.transform = isOpen ? "rotate(180deg)" : "rotate(0deg)";
    });

    // Auto-close dropdown cleanly when user taps anywhere else on the video
    document.addEventListener("click", (e) => {
        if (isOpen && !wrap.contains(e.target)) {
            isOpen = false;
            tray.style.display = "none";
            if (chevron) chevron.style.transform = "rotate(0deg)";
        }
    });

    wrap.append(toggleBtn, tray);
    document.body.appendChild(wrap);
}

document.addEventListener("DOMContentLoaded", initAboveVideoDropdown);