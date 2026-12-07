import { supabaseClient } from "./script.js";

async function startGoogleSignIn() {
    const redirectTo = window.location.origin + "/feed.html";
    const { error } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo }
    });
    if (error) {
        alert("Could not start Google Sign-In: " + error.message);
    }
}

async function initAboveVideoDropdown() {
    if (document.getElementById("retuTopDropdownWrap")) return;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUser = session?.user || null;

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
        "width: min(94vw, 440px)",
        "pointer-events: none"
    ].join(";");

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.ariaLabel = "Toggle feed menu";
    toggleBtn.style.cssText = [
        "pointer-events: auto",
        "background: rgba(11, 25, 56, 0.9)",
        "backdrop-filter: blur(8px)",
        "border: 1px solid rgba(255, 255, 255, 0.18)",
        "color: #ffffff",
        "border-radius: 999px",
        "padding: 5px 18px",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "cursor: pointer",
        "box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55)"
    ].join(";");

    toggleBtn.innerHTML = `
        <svg id="retuDropdownChevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.2s ease;">
            <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
    `;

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
        "padding: 10px",
        "display: none",
        "flex-direction: column",
        "gap: 8px",
        "box-shadow: 0 12px 28px rgba(0, 0, 0, 0.85)"
    ].join(";");

    const btnStyle = [
        "background: rgba(255, 255, 255, 0.08)",
        "border: 1px solid rgba(255, 255, 255, 0.12)",
        "color: #ffffff",
        "border-radius: 12px",
        "padding: 8px 6px",
        "display: flex",
        "flex-direction: column",
        "align-items: center",
        "gap: 4px",
        "font-size: 11px",
        "font-weight: 700",
        "cursor: pointer",
        "flex: 1",
        "min-width: 0"
    ].join(";");

    const subBtnStyle = [
        "background: rgba(255, 255, 255, 0.1)",
        "border: 1px solid rgba(255, 255, 255, 0.16)",
        "color: #ffffff",
        "border-radius: 10px",
        "padding: 9px 12px",
        "font-size: 12px",
        "font-weight: 700",
        "cursor: pointer",
        "flex: 1",
        "text-align: center"
    ].join(";");

    tray.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%;">
            <button type="button" id="retuDropPostBtn" style="${btnStyle}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="4"></rect>
                    <line x1="12" y1="8" x2="12" y2="16"></line>
                    <line x1="8" y1="12" x2="16" y2="12"></line>
                </svg>
                <span>Post</span>
            </button>

            <button type="button" id="retuDropProfileBtn" style="${btnStyle}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="8" r="4"></circle>
                    <path d="M4 20c1.8-4 14.2-4 16 0"></path>
                </svg>
                <span>Profile</span>
            </button>

            <button type="button" id="retuDropNotifBtn" style="${btnStyle}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                <span>Notifications</span>
            </button>

            <button type="button" id="retuDropAuthBtn" style="${btnStyle}">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                    <polyline points="10 17 15 12 10 7"></polyline>
                    <line x1="15" y1="12" x2="3" y2="12"></line>
                </svg>
                <span id="retuDropAuthLabel">${currentUser ? "Sign Out" : "Sign In"}</span>
            </button>
        </div>

        <!-- 2-Option Profile Submenu (Go to page / Edit profile) -->
        <div id="retuProfileSubMenu" style="display: none; align-items: center; gap: 8px; width: 100%; padding-top: 4px; border-top: 1px solid rgba(255, 255, 255, 0.12);">
            <button type="button" id="retuGoToPageBtn" style="${subBtnStyle}">Go to page</button>
            <button type="button" id="retuEditProfileBtn" style="${subBtnStyle}">Edit profile</button>
        </div>
    `;

    let isOpen = false;
    let profileSubOpen = false;
    const chevron = toggleBtn.querySelector("#retuDropdownChevron");
    const profileSubMenu = tray.querySelector("#retuProfileSubMenu");

    toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        isOpen = !isOpen;
        tray.style.display = isOpen ? "flex" : "none";
        if (!isOpen) {
            profileSubOpen = false;
            profileSubMenu.style.display = "none";
        }
        if (chevron) chevron.style.transform = isOpen ? "rotate(180deg)" : "rotate(0deg)";
    });

    document.addEventListener("click", (e) => {
        if (isOpen && !wrap.contains(e.target)) {
            isOpen = false;
            profileSubOpen = false;
            tray.style.display = "none";
            profileSubMenu.style.display = "none";
            if (chevron) chevron.style.transform = "rotate(0deg)";
        }
    });

    // 1. Post
    tray.querySelector("#retuDropPostBtn").addEventListener("click", async () => {
        const { data: { session: s } } = await supabaseClient.auth.getSession();
        if (!s?.user) {
            alert("Please sign in with Google first before posting a creation.");
            startGoogleSignIn();
            return;
        }
        window.location.href = "post.html";
    });

    // 2. Profile -> toggles 2 options: Go to page & Edit profile
    tray.querySelector("#retuDropProfileBtn").addEventListener("click", async (e) => {
        e.stopPropagation();
        const { data: { session: s } } = await supabaseClient.auth.getSession();
        if (!s?.user) {
            alert("Please sign in with Google first to open your profile.");
            startGoogleSignIn();
            return;
        }
        profileSubOpen = !profileSubOpen;
        profileSubMenu.style.display = profileSubOpen ? "flex" : "none";
    });

    tray.querySelector("#retuGoToPageBtn").addEventListener("click", async () => {
        const { data: { session: s } } = await supabaseClient.auth.getSession();
        if (s?.user) {
            window.location.href = `user-page.html?id=${s.user.id}`;
        }
    });

    tray.querySelector("#retuEditProfileBtn").addEventListener("click", () => {
        window.location.href = "profile.html";
    });

    // 3. Notifications
    tray.querySelector("#retuDropNotifBtn").addEventListener("click", async () => {
        const { data: { session: s } } = await supabaseClient.auth.getSession();
        if (!s?.user) {
            alert("Please sign in with Google first to view your notifications.");
            startGoogleSignIn();
            return;
        }
        const existingBell = document.querySelector("#notifBtn, #notificationsBtn, [data-open-notifications]");
        if (existingBell) {
            existingBell.click();
        } else {
            window.location.href = "notifications.html";
        }
    });

    // 4. Sign In / Sign Out
    tray.querySelector("#retuDropAuthBtn").addEventListener("click", async () => {
        const { data: { session: s } } = await supabaseClient.auth.getSession();
        if (s?.user) {
            await supabaseClient.auth.signOut();
            window.location.reload();
        } else {
            startGoogleSignIn();
        }
    });

    wrap.append(toggleBtn, tray);
    document.body.appendChild(wrap);
}

document.addEventListener("DOMContentLoaded", initAboveVideoDropdown);