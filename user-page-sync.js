import { supabaseClient } from "./script.js";

document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUser = session?.user || null;

    const targetUserId = params.get("id") || currentUser?.id;
    if (!targetUserId) return;

    // 1. Sync creator's 6-colour circle (Red, Blue, Green, Gold, Purple, Pink) from Supabase
    const { data: profile } = await supabaseClient
        .from("profiles")
        .select("profile_color")
        .eq("id", targetUserId)
        .maybeSingle();

    const avatarEl = document.getElementById("pageColorAvatar");
    if (avatarEl && profile?.profile_color) {
        avatarEl.style.setProperty("background", profile.profile_color, "important");
        avatarEl.style.setProperty("background-color", profile.profile_color, "important");
    }

    // 2. Refresh Followers & Following counts
    const followersEl = document.getElementById("followersCount");
    const followingEl = document.getElementById("followingCount");

    async function refreshCounts() {
        const [{ count: followers }, { count: following }] = await Promise.all([
            supabaseClient.from("follows").select("*", { count: "exact", head: true }).eq("following_id", targetUserId),
            supabaseClient.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", targetUserId)
        ]);
        if (followersEl) followersEl.textContent = followers || 0;
        if (followingEl) followingEl.textContent = following || 0;
    }
    await refreshCounts();

    // 3. Add Follow / Following button for visitors only (hidden on your own page)
    const statsBar = document.querySelector(".stats-bar");
    if (statsBar && (!currentUser || currentUser.id !== targetUserId)) {
        const wrap = document.createElement("div");
        wrap.style.cssText = "display: flex; justify-content: center; width: 100%; max-width: 300px; margin: 12px auto 4px;";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.style.cssText = "width: 100%; padding: 9px 18px; border-radius: 999px; border: 1.5px solid #ffffff; background: #ffffff; color: #04102b; font-size: 14px; font-weight: 700; cursor: pointer;";
        wrap.appendChild(btn);
        statsBar.parentNode.insertBefore(wrap, statsBar);

        let isFollowing = false;
        if (currentUser) {
            const { data: existing } = await supabaseClient
                .from("follows")
                .select("id")
                .eq("follower_id", currentUser.id)
                .eq("following_id", targetUserId)
                .maybeSingle();
            isFollowing = Boolean(existing);
        }

        function renderBtn() {
            btn.textContent = isFollowing ? "Following" : "Follow";
            btn.style.background = isFollowing ? "transparent" : "#ffffff";
            btn.style.color = isFollowing ? "#ffffff" : "#04102b";
        }
        renderBtn();

        btn.addEventListener("click", async () => {
            if (!currentUser) {
                alert("Please sign in with Google first to follow creators.");
                return;
            }
            if (isFollowing) {
                isFollowing = false;
                renderBtn();
                await supabaseClient.from("follows").delete().eq("follower_id", currentUser.id).eq("following_id", targetUserId);
            } else {
                isFollowing = true;
                renderBtn();
                await supabaseClient.from("follows").insert({ follower_id: currentUser.id, following_id: targetUserId });
            }
            await refreshCounts();
        });
    }
});