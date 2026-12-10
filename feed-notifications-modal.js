import { supabaseClient } from "./script.js";

function formatTimeAgo(iso) {
    if (!iso) return "";
    const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return `${Math.floor(diffHr / 24)}d ago`;
}

async function openRetuNotificationsModal() {
    const existing = document.getElementById("retuNotificationsOverlay");
    if (existing) {
        existing.remove();
        return;
    }

    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user;
    if (!user) return;

    const overlay = document.createElement("div");
    overlay.id = "retuNotificationsOverlay";
    overlay.style.cssText = [
        "position: fixed",
        "inset: 0",
        "background: rgba(0, 0, 0, 0.72)",
        "backdrop-filter: blur(6px)",
        "z-index: 10025",
        "display: flex",
        "align-items: center",
        "justify-content: center",
        "padding: 16px"
    ].join(";");

    const box = document.createElement("div");
    box.style.cssText = [
        "width: min(92vw, 380px)",
        "max-height: 70dvh",
        "background: #04102b",
        "border: 1px solid rgba(255, 255, 255, 0.22)",
        "border-radius: 18px",
        "padding: 16px",
        "color: #ffffff",
        "font-family: Arial, sans-serif",
        "display: flex",
        "flex-direction: column",
        "gap: 12px",
        "box-shadow: 0 18px 45px rgba(0, 0, 0, 0.9)"
    ].join(";");

    box.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255,255,255,0.14); padding-bottom: 10px;">
            <span style="font-size: 13px; font-weight: 800; letter-spacing: 0.6px; text-transform: uppercase;">Recent Activity</span>
            <button type="button" id="closeRetuNotifBtn" style="background: rgba(255,255,255,0.12); border: none; color: #ffffff; width: 28px; height: 28px; border-radius: 999px; font-size: 15px; font-weight: 700; cursor: pointer;">✕</button>
        </div>
        <div id="retuNotifList" style="overflow-y: auto; display: flex; flex-direction: column; gap: 10px; font-size: 13px; max-height: 52dvh;">
            <div style="opacity: 0.75; text-align: center; padding: 18px 0;">Loading activity...</div>
        </div>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    overlay.addEventListener("click", (e) => {
        if (e.target === overlay || e.target.id === "closeRetuNotifBtn") {
            overlay.remove();
        }
    });

    const listEl = box.querySelector("#retuNotifList");

    try {
        // Fetch user's videos to check likes & 50-view / 4-like milestones
        const { data: myVideos } = await supabaseClient
            .from("videos")
            .select("id, caption, views, created_at")
            .eq("user_id", user.id);

        const videoIds = (myVideos || []).map((v) => v.id);
        let items = [];

        // Check milestone notifications on user's videos
        (myVideos || []).forEach((v) => {
            if ((v.views || 0) >= 50) {
                items.push({
                    text: `🔥 Your video "${(v.caption || "Creation").slice(0, 26)}" crossed 50 views!`,
                    time: v.created_at
                });
            }
        });

        // Check recent likes on user's videos
        if (videoIds.length > 0) {
            const { data: recentLikes } = await supabaseClient
                .from("likes")
                .select("created_at, user_id, video_id")
                .in("video_id", videoIds)
                .neq("user_id", user.id)
                .order("created_at", { ascending: false })
                .limit(15);

            (recentLikes || []).forEach((lk) => {
                items.push({
                    text: "❤️ Someone liked your video",
                    time: lk.created_at
                });
            });
        }

        // Check recent followers
        const { data: recentFollows } = await supabaseClient
            .from("follows")
            .select("created_at, follower_id")
            .eq("following_id", user.id)
            .order("created_at", { ascending: false })
            .limit(15);

        (recentFollows || []).forEach((fl) => {
            items.push({
                text: "👤 Someone started following you",
                time: fl.created_at
            });
        });

        items.sort((a, b) => new Date(b.time || 0) - new Date(a.time || 0));

        if (items.length === 0) {
            listEl.innerHTML = `<div style="opacity: 0.75; text-align: center; padding: 20px 0;">No new notifications yet — share your videos to get likes & follows!</div>`;
        } else {
            listEl.innerHTML = items.map((it) => `
                <div style="background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                    <span>${it.text}</span>
                    <span style="font-size: 11px; opacity: 0.65; white-space: nowrap;">${formatTimeAgo(it.time)}</span>
                </div>
            `).join("");
        }
    } catch {
        listEl.innerHTML = `<div style="opacity: 0.75; text-align: center; padding: 20px 0;">Welcome to Retu! Your likes, follows, and view milestones appear here.</div>`;
    }
}

window.openRetuNotifications = openRetuNotificationsModal;