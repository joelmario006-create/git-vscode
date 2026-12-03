import { supabaseClient } from "./script.js";

function formatNotifTime(isoString) {
    if (!isoString) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(isoString).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function updateBellBadge(unreadCount) {
    const bellBtn = document.getElementById("topNotifBtn");
    if (!bellBtn) return;

    let badge = document.getElementById("notifUnreadBadge");
    if (!badge) {
        badge = document.createElement("span");
        badge.id = "notifUnreadBadge";
        badge.style.cssText = "position: absolute; top: -2px; right: -3px; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: #ef4444; color: #ffffff; font-size: 10px; font-weight: 800; display: none; align-items: center; justify-content: center; border: 1.5px solid #04102b; line-height: 1; pointer-events: none; box-shadow: 0 2px 6px rgba(0,0,0,0.6);";
        bellBtn.appendChild(badge);
    }

    if (unreadCount <= 0) {
        badge.style.display = "none";
    } else {
        badge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
        badge.style.display = "inline-flex";
    }
}

async function loadNotifications(markAsRead = false) {
    const likesList = document.getElementById("notifLikesList");
    const followersList = document.getElementById("notifFollowersList");
    if (!likesList || !followersList) return;

    // Compact short-scroll container (~3 items visible, smooth scroll up to 5 recent items)
    likesList.style.maxHeight = "112px";
    likesList.style.overflowY = "auto";
    followersList.style.maxHeight = "112px";
    followersList.style.overflowY = "auto";

    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUser = session?.user;
    if (!currentUser) {
        updateBellBadge(0);
        likesList.innerHTML = `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">Sign in to see likes.</p>`;
        followersList.innerHTML = `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">Sign in to see followers.</p>`;
        return;
    }

    const storageKey = `retu_notif_last_seen_${currentUser.id}`;

    // 1. Fetch most recent likes on current user's videos
    const { data: myVideos } = await supabaseClient
        .from("videos")
        .select("id")
        .eq("user_id", currentUser.id);

    const myVideoIds = (myVideos || []).map((v) => v.id);
    let likesData = [];
    if (myVideoIds.length > 0) {
        const { data } = await supabaseClient
            .from("likes")
            .select("user_id, created_at")
            .in("video_id", myVideoIds)
            .neq("user_id", currentUser.id)
            .order("created_at", { ascending: false })
            .limit(30);
        likesData = data || [];
    }

    // 2. Fetch most recent followers of current user
    const { data: followersData } = await supabaseClient
        .from("follows")
        .select("follower_id, created_at")
        .eq("following_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(30);

    const allEvents = [
        ...likesData.map((l) => l.created_at),
        ...(followersData || []).map((f) => f.created_at)
    ].filter(Boolean);

    if (markAsRead) {
        const latestTs = allEvents.length > 0
            ? allEvents.sort().reverse()[0]
            : new Date().toISOString();
        localStorage.setItem(storageKey, latestTs);
        updateBellBadge(0);
    } else {
        const lastSeen = localStorage.getItem(storageKey) || "1970-01-01T00:00:00.000Z";
        const unreadCount = allEvents.filter((ts) => ts > lastSeen).length;
        updateBellBadge(unreadCount);
    }

    // Keep strictly the 5 most recent likes and 5 most recent followers (6th drops off)
    const recentLikes = likesData.slice(0, 5);
    const recentFollowers = (followersData || []).slice(0, 5);

    const actorIds = [
        ...new Set([
            ...recentLikes.map((l) => l.user_id),
            ...recentFollowers.map((f) => f.follower_id)
        ])
    ];

    const { data: profiles } = actorIds.length > 0
        ? await supabaseClient.from("profiles").select("id, username, display_name, profile_color").in("id", actorIds)
        : { data: [] };

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

    likesList.innerHTML = recentLikes.length === 0
        ? `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">No likes yet.</p>`
        : recentLikes.map((item) => {
            const actor = profileMap.get(item.user_id) || {};
            const name = actor.username || actor.display_name || "Someone";
            const color = actor.profile_color || "#007AFF";
            const timeLabel = formatNotifTime(item.created_at);
            return `
                <a href="user-page.html?id=${item.user_id}" style="display: flex; align-items: center; gap: 8px; padding: 6px 4px; text-decoration: none; color: #ffffff; font-size: 12.5px;">
                    <span style="width: 24px; height: 24px; border-radius: 50%; background: ${color}; border: 1.5px solid #ffffff; flex-shrink: 0;"></span>
                    <div style="display: flex; flex-direction: column; min-width: 0; line-height: 1.25;">
                        <span><strong>${name}</strong> liked your creation</span>
                        ${timeLabel ? `<span style="font-size: 11px; color: #9ca3af;">${timeLabel}</span>` : ""}
                    </div>
                </a>
            `;
        }).join("");

    followersList.innerHTML = recentFollowers.length === 0
        ? `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">No followers yet.</p>`
        : recentFollowers.map((item) => {
            const actor = profileMap.get(item.follower_id) || {};
            const name = actor.username || actor.display_name || "Someone";
            const color = actor.profile_color || "#007AFF";
            const timeLabel = formatNotifTime(item.created_at);
            return `
                <a href="user-page.html?id=${item.follower_id}" style="display: flex; align-items: center; gap: 8px; padding: 6px 4px; text-decoration: none; color: #ffffff; font-size: 12.5px;">
                    <span style="width: 24px; height: 24px; border-radius: 50%; background: ${color}; border: 1.5px solid #ffffff; flex-shrink: 0;"></span>
                    <div style="display: flex; flex-direction: column; min-width: 0; line-height: 1.25;">
                        <span><strong>${name}</strong> followed you</span>
                        ${timeLabel ? `<span style="font-size: 11px; color: #9ca3af;">${timeLabel}</span>` : ""}
                    </div>
                </a>
            `;
        }).join("");
}

document.addEventListener("DOMContentLoaded", () => loadNotifications(false));
document.getElementById("topNotifBtn")?.addEventListener("click", () => loadNotifications(true));

// Auto-poll every 6 seconds so new likes/follows pop up on the Bell badge live!
setInterval(() => {
    const panel = document.getElementById("notifDropdownPanel");
    const isOpen = panel && getComputedStyle(panel).display !== "none";
    loadNotifications(isOpen);
}, 6000);