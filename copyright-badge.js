import { supabaseClient } from "./script.js";

const FOUNDER_EMAILS = ["joelmario006@gmail.com"];

async function applyCopyrightBadges() {
    const params = new URLSearchParams(window.location.search);
    const profileId = params.get("id");
    if (!profileId) return;

    const { data: { user } } = await supabaseClient.auth.getUser();
    const isOwner = user && String(user.id) === String(profileId);
    const isFounder = user && user.email && FOUNDER_EMAILS.includes(user.email.toLowerCase());
    const canSeeFlagged = isOwner || isFounder;

    const { data: flaggedVideos, error } = await supabaseClient
        .from("videos")
        .select("id, video_url, status")
        .eq("user_id", profileId)
        .eq("status", "failed_copyright");

    if (error || !flaggedVideos || flaggedVideos.length === 0) return;

    const flaggedUrls = new Set(flaggedVideos.map((v) => v.video_url));
    const flaggedIds = new Set(flaggedVideos.map((v) => String(v.id)));

    const handleFlaggedCards = () => {
        document.querySelectorAll("video, [data-video-id]").forEach((el) => {
            const vidEl = el.tagName === "VIDEO" ? el : el.querySelector("video");
            // Never touch the shared full-screen modal video player
            if (vidEl && vidEl.id === "modalVideoPlayer") return;

            const card = el.closest("[data-video-id]") || (vidEl && vidEl.parentElement);
            if (!card || card.dataset.copyrightHandled || card.querySelector("#modalVideoPlayer")) return;

            const src = vidEl ? (vidEl.getAttribute("src") || vidEl.currentSrc || "") : "";
            const id = card.dataset.videoId ? String(card.dataset.videoId) : "";

            if (flaggedUrls.has(src) || flaggedIds.has(id)) {
                card.dataset.copyrightHandled = "true";

                // Hide flagged card completely from regular visitors
                if (!canSeeFlagged) {
                    card.style.display = "none";
                    return;
                }

                // Show neutral automated notice to the profile owner & founder
                if (getComputedStyle(card).position === "static") {
                    card.style.position = "relative";
                }

                const badge = document.createElement("div");
                badge.textContent = "Test failed due to copyrighted content";
                badge.style.cssText = [
                    "position: absolute",
                    "inset: 0",
                    "background: rgba(15, 23, 42, 0.82)",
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
                    "pointer-events: auto",
                    "cursor: not-allowed"
                ].join("; ");

                // Prevent tapping the flagged card from opening the shared modal player
                badge.addEventListener("click", (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                });

                card.appendChild(badge);
            }
        });
    };

    handleFlaggedCards();
    new MutationObserver(handleFlaggedCards).observe(document.body, { childList: true, subtree: true });
}

document.addEventListener("DOMContentLoaded", applyCopyrightBadges);