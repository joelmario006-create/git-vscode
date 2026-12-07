import { supabaseClient } from "./script.js";

function timeAgo(iso) {
    if (!iso) return "just now";
    const sec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    return `${Math.floor(hr / 24)}d ago`;
}

async function loadNotificationsPipeline(userId, listEl) {
    listEl.innerHTML = `<div style="color:#94a3b8;font-size:11px;padding:6px;text-align:center;">Loading...</div>`;
    const events = [];

    // 1. Recent likes on user's videos
    const { data: vids } = await supabaseClient.from("videos").select("id").eq("user_id", userId);
    const vidIds = (vids || []).map((v) => v.id);
    if (vidIds.length > 0) {
        const { data: likes } = await supabaseClient
            .from("likes")
            .select("user_id, created_at")
            .in("video_id", vidIds)
            .neq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(8);
        (likes || []).forEach((l) => events.push({ actorId: l.user_id, action: "liked your video", at: l.created_at }));
    }

    // 2. Recent followers
    const { data: follows } = await supabaseClient
        .from("follows")
        .select("follower_id, created_at")
        .eq("following_id", userId)
        .order("created_at", { ascending: false })
        .limit(8);
    (follows || []).forEach((f) => events.push({ actorId: f.follower_id, action: "followed you", at: f.created_at }));

    events.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
    const recent = events.slice(0, 10);

    if (recent.length === 0) {
        listEl.innerHTML = `<div style="color:#94a3b8;font-size:11px;padding:6px;text-align:center;">No recent likes or follows yet</div>`;
        return;
    }

    const ids = [...new Set(recent.map((e) => e.actorId).filter(Boolean))];
    const { data: profiles } = await supabaseClient.from("profiles").select("id, username, display_name, profile_color").in("id", ids);
    const map = new Map((profiles || []).map((p) => [p.id, p]));

    listEl.innerHTML = recent.map((ev) => {
        const p = map.get(ev.actorId) || {};
        const name = p.username || p.display_name || "User";
        const color = p.profile_color || "#007AFF";
        return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:rgba(255,255,255,0.06);border-radius:8px;padding:5px 7px;">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                    <span style="width:20px;height:20px;border-radius:50%;background:${color};border:1.5px solid #fff;flex-shrink:0;"></span>
                    <span style="color:#f8fafc;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><strong>${name}</strong> ${ev.action}</span>
                </div>
                <span style="color:#94a3b8;font-size:10px;flex-shrink:0;">${timeAgo(ev.at)}</span>
            </div>
        `;
    }).join("");
}

function wireNotificationsDropdown() {
    const notifBtn = document.getElementById("retuDropNotifBtn");
    const slot = document.getElementById("retuNotifSlot");
    if (!notifBtn || !slot || notifBtn.dataset.wired) return;
    notifBtn.dataset.wired = "true";

    const box = document.createElement("div");
    box.id = "retuNotifBox";
    box.style.cssText = "display:none;flex-direction:column;width:100%;padding-top:5px;border-top:1px solid rgba(255,255,255,0.12);";
    box.innerHTML = `
        <div style="font-size:10px;font-weight:700;color:#94a3b8;padding:0 2px 4px;">RECENT ACTIVITY</div>
        <div id="retuNotifList" style="max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;overscroll-behavior:contain;"></div>
    `;
    slot.appendChild(box);

    notifBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const { data } = await supabaseClient.auth.getSession();
        const user = data?.session?.user;
        if (!user) {
            alert("Sign in first to see notifications.");
            return;
        }
        const profileSub = document.getElementById("retuProfileSubMenu");
        if (profileSub) profileSub.style.display = "none";

        const isOpening = box.style.display !== "flex";
        box.style.display = isOpening ? "flex" : "none";
        if (isOpening) {
            await loadNotificationsPipeline(user.id, box.querySelector("#retuNotifList"));
        }
    });
}

setInterval(wireNotificationsDropdown, 300);