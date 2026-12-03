import { supabaseClient } from "./script.js";

function getFollowingOverlay() {
    let overlay = document.getElementById("retuFollowingOverlay");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "retuFollowingOverlay";
    overlay.style.cssText = "display: none; position: fixed; inset: 0; z-index: 9999; background: radial-gradient(circle at center, #0e1466 0%, #05082e 100%); color: #ffffff; font-family: Arial, sans-serif; flex-direction: column; overflow-y: auto; padding: 22px 24px 36px;";
    overlay.innerHTML = `
        <div style="width: 100%; max-width: 820px; margin: 0 auto;">
            <button type="button" id="closeFollowingOverlayBtn" style="background: transparent; border: none; color: #ffffff; font-size: 24px; cursor: pointer; padding: 0; margin-bottom: 14px; line-height: 1;">←</button>
            <h1 style="margin: 0 0 22px; font-size: 28px; font-weight: 800; letter-spacing: -0.3px;">Following</h1>
            <div id="retuFollowingList" style="display: flex; flex-direction: column; gap: 18px;"></div>
        </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelector("#closeFollowingOverlayBtn").addEventListener("click", () => {
        overlay.style.display = "none";
    });
    return overlay;
}

async function openFollowingScreen(targetUserId) {
    const overlay = getFollowingOverlay();
    const listEl = overlay.querySelector("#retuFollowingList");
    overlay.style.display = "flex";

    const { data: { session } } = await supabaseClient.auth.getSession();
    const currentUser = session?.user || null;

    // Early Privacy Protection: block viewing another user's Following list
    if (!currentUser || currentUser.id !== targetUserId) {
        listEl.innerHTML = `
            <div style="margin: 70px auto 0; max-width: 360px; text-align: center; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 16px; padding: 24px 20px;">
                <div style="font-size: 28px; margin-bottom: 10px;">🔒</div>
               <p style="margin: 0; font-size: 15px; font-weight: 700; line-height: 1.45; color: #ffffff;">
    The platform blocked the following list due to Early Users Privacy.
</p>
                </p>
            </div>
        `;
        return;
    }

    listEl.innerHTML = `<p style="color: #9ca3af; font-size: 14px;">Loading...</p>`;

    // 1. Get everyone targetUserId is following (owner view only)
    const { data: rows } = await supabaseClient
        .from("follows")
        .select("following_id")
        .eq("follower_id", targetUserId);

    const userIds = [...new Set((rows || []).map((r) => r.following_id).filter(Boolean))];
    if (userIds.length === 0) {
        listEl.innerHTML = `<p style="color: #9ca3af; font-size: 15px; text-align: center; margin-top: 60px;">This page is empty</p>`;
        return;
    }

    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id, display_name, username, profile_color")
        .in("id", userIds);

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

    listEl.innerHTML = "";
    userIds.forEach((uid) => {
        const p = profileMap.get(uid) || {};
        const displayName = p.display_name || p.username || "Creator";
        const username = p.username ? `@${p.username.replace(/^@/, "")}` : "@user";
        const color = p.profile_color || "#007AFF";
        let isFollowing = true;

        const row = document.createElement("div");
        row.style.cssText = "display: flex; align-items: center; justify-content: space-between; gap: 14px;";
        row.innerHTML = `
            <a href="user-page.html?id=${uid}" style="display: flex; align-items: center; gap: 14px; text-decoration: none; color: #ffffff; min-width: 0;">
                <span style="width: 44px; height: 44px; border-radius: 50%; background: ${color}; border: 2px solid #ffffff; display: inline-block; flex-shrink: 0;"></span>
                <div style="display: flex; flex-direction: column; min-width: 0;">
                    <span style="font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${displayName}</span>
                    <span style="font-size: 13px; color: #a5b4fc;">${username}</span>
                </div>
            </a>
            <button type="button" class="row-follow-btn" style="min-width: 104px; padding: 8px 18px; border-radius: 999px; border: none; font-size: 13px; font-weight: 700; cursor: pointer;"></button>
        `;

        const btn = row.querySelector(".row-follow-btn");
        function syncBtn() {
            if (isFollowing) {
                btn.textContent = "Following";
                btn.style.background = "rgba(255, 255, 255, 0.22)";
                btn.style.color = "#ffffff";
            } else {
                btn.textContent = "Follow";
                btn.style.background = "#ffffff";
                btn.style.color = "#05082e";
            }
        }
        syncBtn();

        btn.addEventListener("click", async () => {
            if (isFollowing) {
                isFollowing = false;
                syncBtn();
                await supabaseClient.from("follows").delete().eq("follower_id", currentUser.id).eq("following_id", uid);
            } else {
                isFollowing = true;
                syncBtn();
                await supabaseClient.from("follows").insert({ follower_id: currentUser.id, following_id: uid });
            }
        });

        listEl.appendChild(row);
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    const params = new URLSearchParams(window.location.search);
    const { data: { session } } = await supabaseClient.auth.getSession();
    const targetUserId = params.get("id") || session?.user?.id;
    if (!targetUserId) return;

    const followingEl = document.getElementById("followingCount");
    const box = followingEl?.parentElement || followingEl;
    if (box) {
        box.style.cursor = "pointer";
        box.addEventListener("click", () => openFollowingScreen(targetUserId));
    }
});