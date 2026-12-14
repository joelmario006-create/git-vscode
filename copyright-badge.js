import { supabaseClient } from "./script.js";

async function applyCopyrightBadges() {
    const params = new URLSearchParams(window.location.search);
    const profileId = params.get("id");
    if (!profileId) return;

    const { data: flaggedVideos, error } = await supabaseClient
        .from("videos")
        .select("id, video_url, status")
        .eq("user_id", profileId)
        .eq("status", "failed_copyright");

    if (error || !flaggedVideos || flaggedVideos.length === 0) return;

    const flaggedUrls = new Set(flaggedVideos.map((v) => v.video_url));
    const flaggedIds = new Set(flaggedVideos.map((v) => String(v.id)));

    const stampBadge = () => {
        document.querySelectorAll("video, [data-video-id]").forEach((el) => {
            const vidEl = el.tagName === "VIDEO" ? el : el.querySelector("video");
            const card = el.closest("[data-video-id]") || (vidEl && vidEl.parentElement);
            if (!card || card.dataset.copyrightBadged) return;

            const src = vidEl ? (vidEl.getAttribute("src") || vidEl.currentSrc || "") : "";
            const id = card.dataset.videoId ? String(card.dataset.videoId) : "";

            if (flaggedUrls.has(src) || flaggedIds.has(id)) {
                card.dataset.copyrightBadged = "true";
                if (getComputedStyle(card).position === "static") {
                    card.style.position = "relative";
                }

                const badge = document.createElement("div");
                badge.textContent = "Test failed due to copyrighted content";
                badge.style.cssText = [
                    "position: absolute",
                    "inset: 0",
                    "background: rgba(15, 23, 42, 0.78)",
                    "color: #f8fafc",
                    "display: flex",
                    "align-items: center",
                    "justify-content: center",
                    "text-align: center",
                    "padding: 12px",
                    "font-family: Arial, sans-serif",
                    "font-size: 12px",
                    "font-weight: 700",
                    "line-height: 1.35",
                    "border-radius: inherit",
                    "z-index: 15",
                    "pointer-events: none"
                ].join("; ");

                card.appendChild(badge);
            }
        });
    };

    stampBadge();
    new MutationObserver(stampBadge).observe(document.body, { childList: true, subtree: true });
}

document.addEventListener("DOMContentLoaded", applyCopyrightBadges);