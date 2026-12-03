import { supabaseClient } from "./script.js";

async function loadNotifications() {
    const likesList = document.getElementById("notifLikesList");
    const followersList = document.getElementById("notifFollowersList");
    if (!likesList || !followersList) return;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUser = session?.user;
    if (!currentUser) {
        likesList.innerHTML = `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">Sign in to see likes.</p>`;
        followersList.innerHTML = `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">Sign in to see followers.</p>`;
        return;
    }

    // 1. Fetch likes on current user's videos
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
            .limit(20);
        likesData = data || [];
    }

    // 2. Fetch followers of current user
    const { data: followersData } = await supabaseClient
        .from("follows")
        .select("follower_id, created_at")
        .eq("following_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(20);

    const actorIds = [
        ...new Set([
            ...likesData.map((l) => l.user_id),
            ...(followersData || []).map((f) => f.follower_id)
        ])
    ];

    const { data: profiles } = actorIds.length > 0
        ? await supabaseClient.from("profiles").select("id, username, display_name, profile_color").in("id", actorIds)
        : { data: [] };

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

    likesList.innerHTML = likesData.length === 0
        ? `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">No likes yet.</p>`
        : likesData.map((item) => {
            const actor = profileMap.get(item.user_id) || {};
            const name = actor.username || actor.display_name || "Someone";
            const color = actor.profile_color || "#007AFF";
            return `
                <a href="user-page.html?id=${item.user_id}" style="display: flex; align-items: center; gap: 8px; padding: 6px 4px; text-decoration: none; color: #ffffff; font-size: 12.5px;">
                    <span style="width: 24px; height: 24px; border-radius: 50%; background: ${color}; border: 1.5px solid #ffffff; flex-shrink: 0;"></span>
                    <span><strong>${name}</strong> liked your creation</span>
                </a>
            `;
        }).join("");

    followersList.innerHTML = (followersData || []).length === 0
        ? `<p style="color:#9ca3af; font-size:12px; margin:4px 0;">No followers yet.</p>`
        : (followersData || []).map((item) => {
            const actor = profileMap.get(item.follower_id) || {};
            const name = actor.username || actor.display_name || "Someone";
            const color = actor.profile_color || "#007AFF";
            return `
                <a href="user-page.html?id=${item.follower_id}" style="display: flex; align-items: center; gap: 8px; padding: 6px 4px; text-decoration: none; color: #ffffff; font-size: 12.5px;">
                    <span style="width: 24px; height: 24px; border-radius: 50%; background: ${color}; border: 1.5px solid #ffffff; flex-shrink: 0;"></span>
                    <span><strong>${name}</strong> followed you</span>
                </a>
            `;
        }).join("");
}

document.addEventListener("DOMContentLoaded", loadNotifications);
document.getElementById("topNotifBtn")?.addEventListener("click", loadNotifications);