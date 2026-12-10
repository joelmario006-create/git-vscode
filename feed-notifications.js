import { supabaseClient } from "./script.js";

let lastNotifTapTime = 0;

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

async function fetchRecentActivity(userId) {
    const events = [];
    try {
        const { data: vids } = await supabaseClient.from("videos").select("id").eq("user_id", userId);
        const vidIds = (vids || []).map((v) => v.id);
        if (vidIds.length > 0) {
            const { data: likes } = await supabaseClient
                .from("likes")
                .select("user_id, created_at")
                .in("video_id", vidIds)
                .neq("user_id", userId)
                .order("created_at", { ascending: false })
                .limit(15);
            (likes || []).forEach((l) => events.push({ actorId: l.user_id, action: "liked your video", at: l.created_at }));
        }

        const { data: follows } = await supabaseClient
            .from("follows")
            .select("follower_id, created_at")
            .eq("following_id", userId)
            .order("created_at", { ascending: false })
            .limit(15);
        (follows || []).forEach((f) => events.push({ actorId: f.follower_id, action: "followed you", at: f.created_at }));
    } catch (err) {
        console.error("Notifications fetch error:", err);
    }

    events.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
    return events.slice(0, 15);
}

function renderUnreadBadges(unreadCount) {
    const toggleBtn = document.getElementById("retuTopDropToggle");
    const bellBtn = document.getElementById("retuDropNotifBtn");

    // 1. Glowing red dot on the top arrow dropdown tab (uses <b> so CSS button span { display:none } never hides it)
    if (toggleBtn) {
        toggleBtn.style.position = "relative";
        toggleBtn.style.overflow = "visible";
        let tabDot = document.getElementById("retuTabUnreadDot");
        if (unreadCount > 0) {
            if (!tabDot) {
                tabDot = document.createElement("b");
                tabDot.id = "retuTabUnreadDot";
                tabDot.style.cssText = "position:absolute;top:-2px;right:2px;width:9px;height:9px;border-radius:50%;background:#ef4444;border:1.5px solid #0b1938;box-shadow:0 0 8px #ef4444;pointer-events:none;z-index:20;";
                toggleBtn.appendChild(tabDot);
            }
        } else if (tabDot) {
            tabDot.remove();
        }
    }

    // 2. Red circle with number directly on the Notifications Bell icon (uses <b> so it stays 100% visible)
    if (bellBtn) {
        bellBtn.style.position = "relative";
        bellBtn.style.overflow = "visible";
        let bellBadge = document.getElementById("retuBellUnreadBadge");
        if (unreadCount > 0) {
            if (!bellBadge) {
                bellBadge = document.createElement("b");
                bellBadge.id = "retuBellUnreadBadge";
                bellBadge.style.cssText = "position:absolute;top:-3px;right:-3px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:#ef4444;color:#ffffff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;border:1.5px solid #04102b;pointer-events:none;line-height:1;z-index:20;";
                bellBtn.appendChild(bellBadge);
            }
            bellBadge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
        } else if (bellBadge) {
            bellBadge.remove();
        }
    }
}

async function checkUnreadNotifications() {
    const { data } = await supabaseClient.auth.getSession();
    const user = data?.session?.user;
    if (!user) return;

    const seenKey = `retu_notif_seen_${user.id}`;
    const lastSeen = Number(localStorage.getItem(seenKey) || 0);
    const events = await fetchRecentActivity(user.id);
    const unread = events.filter((ev) => ev.at && new Date(ev.at).getTime() > lastSeen);
    renderUnreadBadges(unread.length);
}

async function loadNotificationsPipeline(userId, listEl) {
    listEl.innerHTML = `<div style="color:#94a3b8;font-size:11px;padding:8px;text-align:center;">Loading activity...</div>`;
    const recent = await fetchRecentActivity(userId);

    if (recent.length === 0) {
        listEl.innerHTML = `<div style="color:#94a3b8;font-size:11px;padding:8px;text-align:center;">No recent likes or follows yet</div>`;
        return;
    }

    const ids = [...new Set(recent.map((e) => e.actorId).filter(Boolean))];
    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id, username, display_name, profile_color")
        .in("id", ids);
    const map = new Map((profiles || []).map((p) => [p.id, p]));

    listEl.innerHTML = recent.map((ev) => {
        const p = map.get(ev.actorId) || {};
        const name = p.username || p.display_name || "User";
        const color = p.profile_color || "#007AFF";
        return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:rgba(255,255,255,0.07);border-radius:8px;padding:6px 8px;">
                <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                    <span style="width:20px;height:20px;border-radius:50%;background:${color};border:1.5px solid #fff;flex-shrink:0;"></span>
                    <span style="color:#f8fafc;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><strong>${name}</strong> ${ev.action}</span>
                </div>
                <span style="color:#94a3b8;font-size:10px;flex-shrink:0;">${timeAgo(ev.at)}</span>
            </div>
        `;
    }).join("");
}

function ensureNotifBoxExists() {
    const slot = document.getElementById("retuNotifSlot");
    if (!slot) return null;

    let box = document.getElementById("retuNotifBox");
    if (!box) {
        box = document.createElement("div");
        box.id = "retuNotifBox";
        box.style.cssText = "display:none;flex-direction:column;width:100%;padding-top:6px;border-top:1px solid rgba(255,255,255,0.14);";
        box.innerHTML = `
            <div style="font-size:10px;font-weight:700;color:#94a3b8;padding:0 2px 4px;letter-spacing:0.4px;">RECENT ACTIVITY</div>
            <div id="retuNotifList" ontouchmove="event.stopPropagation()" style="max-height:110px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;"></div>
        `;
        slot.appendChild(box);
    }
    return box;
}

async function handleNotifTap(e) {
    const notifBtn = e.target.closest("#retuDropNotifBtn");
    if (!notifBtn) return;

    if (e.type === "click" && Date.now() - lastNotifTapTime < 300) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
    }

    if (e.type !== "pointerup" && e.type !== "click") return;

    e.preventDefault();
    e.stopImmediatePropagation();
    lastNotifTapTime = Date.now();

    const box = ensureNotifBoxExists();
    if (!box) return;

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

    const tray = document.getElementById("retuTopDropdownTray");
    if (tray) {
        tray.style.setProperty("border-radius", isOpening ? "12px" : "999px", "important");
        tray.style.setProperty("width", isOpening ? "260px" : "auto", "important");
    }

    if (isOpening) {
        // Mark notifications as read and clear both red badges
        localStorage.setItem(`retu_notif_seen_${user.id}`, String(Date.now()));
        renderUnreadBadges(0);

        const listEl = box.querySelector("#retuNotifList");
        if (listEl) await loadNotificationsPipeline(user.id, listEl);
    }
}

document.addEventListener("pointerup", handleNotifTap, true);
document.addEventListener("click", handleNotifTap, true);

// Check immediately on load, every 5 seconds, and instantly via Supabase Realtime
setTimeout(checkUnreadNotifications, 800);
setInterval(checkUnreadNotifications, 5000);

supabaseClient
    .channel("retu-live-notif-badges")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "likes" }, () => checkUnreadNotifications())
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "follows" }, () => checkUnreadNotifications())
    .subscribe();