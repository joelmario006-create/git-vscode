import { supabaseClient } from "./script.js";

function formatTimeAgo(dateString) {
    if (!dateString) return "just now";
    const diffSec = Math.max(1, Math.floor((Date.now() - new Date(dateString).getTime()) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}

async function fetchRecentActivity(userId) {
    const items = [];

    // 1. Recent likes on your videos
    const { data: myVideos } = await supabaseClient
        .from("videos")
        .select("id")
        .eq("user_id", userId);

    const myVideoIds = (myVideos || []).map((v) => v.id);

    if (myVideoIds.length > 0) {
        const { data: recentLikes } = await supabaseClient
            .from("likes")
            .select("user_id, video_id, created_at")
            .in("video_id", myVideoIds)
            .neq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(10);

        (recentLikes || []).forEach((row) => {
            items.push({
                actorId: row.user_id,
                text: "liked your creation",
                createdAt: row.created_at
            });
        });
    }

    // 2. Recent followers
    const { data: recentFollows } = await supabaseClient
        .from("follows")
        .select("follower_id, created_at")
        .eq("following_id", userId)
        .order("created_at", { ascending: false })
        .limit(10);

    (recentFollows || []).forEach((row) => {
        items.push({
            actorId: row.follower_id,
            text: "started following you",
            createdAt: row.created_at
        });
    });

    items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    const topItems = items.slice(0, 12);

    const actorIds = [...new Set(topItems.map((i) => i.actorId).filter(Boolean))];
    let profileMap = new Map();

    if (actorIds.length > 0) {
        const { data: profiles } = await supabaseClient
            .from("profiles")
            .select("id, username, display_name, profile_color")
            .in("id", actorIds);
        profileMap = new Map((profiles || []).map((p) => [p.id, p]));
    }

    return topItems.map((item) => {
        const p = profileMap.get(item.actorId) || {};
        return {
            name: p.username || p.display_name || "Someone",
            color: p.profile_color || "#007AFF",
            text: item.text,
            timeAgo: formatTimeAgo(item.createdAt)
        };
    });
}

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
        "top: 8px",
        "left: 50%",
        "transform: translateX(-50%)",
        "z-index: 9999",
        "display: flex",
        "flex-direction: column",
        "align-items: center",
        "width: min(92vw, 390px)",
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
        "padding: 4px 16px",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "cursor: pointer",
        "box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55)"
    ].join(";");

    toggleBtn.innerHTML = `
        <svg id="retuDropdownChevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.2s ease;">
            <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
    `;

    // Compact tray so it stays sleek above the video without blocking playback
    const tray = document.createElement("div");
    tray.id = "retuTopDropdownTray";
    tray.style.cssText = [
        "pointer-events: auto",
        "margin-top: 6px",
        "width: 100%",
        "background: rgba(4, 16, 43, 0.95)",
        "backdrop-filter: blur(12px)",
        "border: 1px solid rgba(255, 255, 255, 0.18)",
        "border-radius: 14px",
        "padding: 7px 8px",
        "display: none",
        "flex-direction: column",
        "gap: 6px",
        "box-shadow: 0 10px 24px rgba(0, 0, 0, 0.85)"
    ].join(";");

    const btnStyle = [
        "background: rgba(255, 255, 255, 0.08)",
        "border: 1px solid rgba(255, 255, 255, 0.12)",
        "color: #ffffff",
        "border-radius: 10px",
        "padding: 6px 4px",
        "display: flex",
        "flex-direction: column",
        "align-items: center",
        "gap: 3px",
        "font-size: 10px",
        "font-weight: 700",
        "cursor: pointer",
        "flex: 1",
        "min-width: 0"
    ].join(";");

    const subBtnStyle = [
        "background: rgba(255, 255, 255, 0.1)",
        "border: 1px solid rgba(255, 255, 255, 0.16)",
        "color: #ffffff",
        "border-radius: 9px",
        "padding: 7px 10px",
        "font-size: 11px",
        "font-weight: 700",
        "cursor: pointer",
        "flex: 1",
        "text-align: center"
    ].join(";");

    tray.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 5px; width: 100%;">
            <button type="button" id="retuDropPostBtn" style="${btnStyle}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="4"></rect>
                    <line x1="12" y1="8" x2="12" y2="16"></line>
                    <line x1="8" y1="12" x2="16" y2="12"></line>
                </svg>
                <span>Post</span>
            </button>

            <button type="button" id="retuDropProfileBtn" style="${btnStyle}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="8" r="4"></circle>
                    <path d="M4 20c1.8-4 14.2-4 16 0"></path>
                </svg>
                <span>Profile</span>
            </button>

            <button type="button" id="retuDropNotifBtn" style="${btnStyle}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
                <span>Notifications</span>
            </button>

            <button type="button" id="retuDropAuthBtn" style="${btnStyle}">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                    <polyline points="10 17 15 12 10 7"></polyline>
                    <line x1="15" y1="12" x2="3" y2="12"></line>
                </svg>
                <span id="retuDropAuthLabel">${currentUser ? "Sign Out" : "Sign In"}</span>
            </button>
        </div>

        <!-- 2-Option Profile Submenu -->
        <div id="retuProfileSubMenu" style="display: none; align-items: center; gap: 6px; width: 100%; padding-top: 5px; border-top: 1px solid rgba(255, 255, 255, 0.12);">
            <button type="button" id="retuGoToPageBtn" style="${subBtnStyle}">Go to page</button>
            <button type="button" id="retuEditProfileBtn" style="${subBtnStyle}">Edit profile</button>
        </div>

        <!-- Compact Scrollable Notifications Submenu -->
        <div id="retuNotifSubMenu" style="display: none; flex-direction: column; width: 100%; padding-top: 5px; border-top: 1px solid rgba(255, 255, 255, 0.12);">
            <div style="font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; padding: 0 4px 4px;">Recent Activity</div>
            <div id="retuNotifScrollList" style="max-height: 145px; overflow-y: auto; display: flex; flex-direction: column; gap: 5px; padding-right: 2px; overscroll-behavior: contain;"></div>
        </div>
    `;

    let isOpen = false;
    let profileSubOpen = false;
    let notifSubOpen = false;
    const chevron = toggleBtn.querySelector("#retuDropdownChevron");
    const profileSubMenu = tray.querySelector("#retuProfileSubMenu");
    const notifSubMenu = tray.querySelector("#retuNotifSubMenu");
    const notifScrollList = tray.querySelector("#retuNotifScrollList");

    function closeAllSubMenus() {
        profileSubOpen = false;
        notifSubOpen = false;
        profileSubMenu.style.display = "none";
        notifSubMenu.style.display = "none";
    }

    toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        isOpen = !isOpen;
        tray.style.display = isOpen ? "flex" : "none";
        chevron.style.transform = isOpen ? "rotate(180deg)" : "";
        if (!isOpen) closeAllSubMenus();
    });

    document.addEventListener("click", (e) => {
        if (!wrap.contains(e.target)) {
            isOpen = false;
            tray.style.display = "none";
            chevron.style.transform = "";
            closeAllSubMenus();
        }
    });

    wrap.append(toggleBtn, tray);
    document.body.appendChild(wrap);
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAboveVideoDropdown, { once: true });
} else {
    initAboveVideoDropdown();
}