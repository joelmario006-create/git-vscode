import { supabaseClient } from "./script.js";

let urlToCreatedAt = null;
let isFetchingTimestamps = false;

function formatPostedAgo(isoString) {
    if (!isoString) return "";
    const diffSec = Math.max(1, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;

    const d = new Date(isoString);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

async function ensureVideoTimestampsLoaded() {
    if (urlToCreatedAt || isFetchingTimestamps) return;
    isFetchingTimestamps = true;

    const { data: videos } = await supabaseClient
        .from("videos")
        .select("video_url, created_at");

    urlToCreatedAt = new Map();
    (videos || []).forEach((v) => {
        if (v.video_url && v.created_at) {
            urlToCreatedAt.set(v.video_url, v.created_at);
        }
    });
    isFetchingTimestamps = false;
}

async function stampPostedTimeOnSlides() {
    await ensureVideoTimestampsLoaded();
    if (!urlToCreatedAt || urlToCreatedAt.size === 0) return;

    document.querySelectorAll(".video-slide").forEach((slide) => {
        if (slide.querySelector(".retu-posted-time-tag")) return;

        const vid = slide.querySelector("video");
        const url = vid?.getAttribute("src") || vid?.currentSrc || "";
        const createdAt = urlToCreatedAt.get(url);
        if (!createdAt) return;

        const labelText = formatPostedAgo(createdAt);
        if (!labelText) return;

        // Find the creator username link/row on the slide so the time sits right next to it
        const userAnchor = slide.querySelector("a[href*='user-page']");
        const badge = document.createElement("span");
        badge.className = "retu-posted-time-tag";
        badge.textContent = `• ${labelText}`;
        badge.style.cssText = [
            "font-size: 11px",
            "font-weight: 600",
            "color: rgba(255, 255, 255, 0.78)",
            "text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95)",
            "margin-left: 6px",
            "white-space: nowrap",
            "vertical-align: middle"
        ].join(";");

        if (userAnchor && userAnchor.parentElement) {
            userAnchor.parentElement.insertBefore(badge, userAnchor.nextSibling);
        } else {
            // Clean fallback placement if username anchor uses a different structure
            const card = slide.firstElementChild;
            if (card) {
                badge.style.position = "absolute";
                badge.style.left = "14px";
                badge.style.bottom = "86px";
                badge.style.marginLeft = "0";
                badge.style.zIndex = "25";
                card.appendChild(badge);
            }
        }
    });
}

setInterval(stampPostedTimeOnSlides, 450);