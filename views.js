import { supabaseClient } from "./script.js";

function formatViews(n) {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
    return String(n);
}

// 1. Track strictly 1 view per play on feed.html when a video reaches 1.5+ seconds
function trackFeedViews() {
    const slides = document.querySelectorAll(".video-slide");
    if (slides.length === 0) return;

    slides.forEach((slide) => {
        if (slide.dataset.viewListenerAttached === "true") return;
        const vid = slide.querySelector("video");
        const videoId = slide.querySelector(".feed-like-btn")?.dataset.videoId;
        if (!vid || !videoId) return;

        // Lock immediately so setInterval NEVER attaches duplicate listeners
        slide.dataset.viewListenerAttached = "true";

        let countedThisPlay = false;
        vid.addEventListener("timeupdate", async () => {
            if (countedThisPlay || vid.currentTime < 1.5) return;
            countedThisPlay = true;

            const { data: { session } } = await supabaseClient.auth.getSession();
            await supabaseClient.from("video_views").insert({
                video_id: videoId,
                viewer_id: session?.user?.id || null
            });
        });
    });
}

// 2. Display live view counts on video cards on user-page.html
async function renderUserPageGridViews() {
    if (document.querySelector(".video-slide")) return;

    const cards = document.querySelectorAll(".video-card, .grid-video-card, [data-video-url]");
    const videoEls = cards.length > 0
        ? Array.from(cards)
        : Array.from(document.querySelectorAll("video")).map((v) => v.parentElement).filter(Boolean);

    if (videoEls.length === 0) return;

    for (const card of videoEls) {
        if (card.dataset.viewsRendered === "true") continue;
        const vid = card.querySelector("video");
        const videoUrl = card.dataset.videoUrl || vid?.currentSrc || vid?.src;
        if (!videoUrl) continue;

        card.dataset.viewsRendered = "true";
        if (getComputedStyle(card).position === "static") {
            card.style.position = "relative";
        }

        const { data: videoRow } = await supabaseClient
            .from("videos")
            .select("id")
            .eq("video_url", videoUrl)
            .maybeSingle();

        if (!videoRow?.id) continue;

        const { count } = await supabaseClient
            .from("video_views")
            .select("*", { count: "exact", head: true })
            .eq("video_id", videoRow.id);

        const badge = document.createElement("div");
        badge.style.cssText = "position: absolute; left: 8px; bottom: 8px; display: inline-flex; align-items: center; gap: 4px; background: rgba(0, 0, 0, 0.58); backdrop-filter: blur(4px); color: #ffffff; font-size: 11.5px; font-weight: 700; padding: 3px 7px; border-radius: 6px; pointer-events: none; z-index: 5;";
        badge.innerHTML = `<span>▶</span><span>${formatViews(count || 0)}</span>`;
        card.appendChild(badge);
    }
}

setInterval(() => {
    trackFeedViews();
    renderUserPageGridViews();
}, 400);