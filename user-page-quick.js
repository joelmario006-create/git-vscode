import { supabaseClient } from "./script.js";

const DESIGNATED_PUSH_IDS = new Set([
    "b6c5cca0-5e64-410b-8a5b-2b6d9e0022aa",
    "e845526b-24d9-46ad-9c90-27dc417c21f6",
    "2433a631-c18a-4e54-ac17-d03c5cd86410",
    "1051b1d8-d22f-4fc1-b285-0143b93439b5"
]);

const MAX_SELECTED_VIDEOS = 2;
const MAX_QUICK_PUSH_VIEWS = 44;
const QUICK_PUSH_WINDOW_MS = 2 * 60 * 60 * 1000;

let selectModeActive = false;
const selectedVideos = new Map();

async function initUserPageQuickPush() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user;

    // Strictly hidden unless signed into one of your 4 designated accounts
    if (!user || !DESIGNATED_PUSH_IDS.has(user.id)) return;

    const params = new URLSearchParams(window.location.search);
    const creatorId = params.get("id") || user.id;

    const { data: creatorVideos } = await supabaseClient
        .from("videos")
        .select("id, video_url, views, quick_push_target_views, quick_push_expires_at")
        .eq("user_id", creatorId);

    if (!creatorVideos || creatorVideos.length === 0) return;

    const urlToVideo = new Map(creatorVideos.map((v) => [v.video_url, v]));

    const bar = document.createElement("div");
    bar.id = "retuDesignatedQuickPushBar";
    bar.style.cssText = [
        "position: fixed",
        "bottom: 18px",
        "left: 50%",
        "transform: translateX(-50%)",
        "display: flex",
        "align-items: center",
        "gap: 8px",
        "background: rgba(4, 16, 43, 0.95)",
        "border: 1px solid rgba(250, 204, 21, 0.45)",
        "padding: 8px 14px",
        "border-radius: 999px",
        "box-shadow: 0 12px 28px rgba(0, 0, 0, 0.85)",
        "z-index: 9998",
        "font-family: Arial, sans-serif"
    ].join(";");

    bar.innerHTML = `
        <button type="button" id="retuToggleQuickPushBtn" style="background: #facc15; color: #04102b; border: none; border-radius: 999px; padding: 7px 14px; font-size: 12px; font-weight: 800; cursor: pointer;">
            ⚡ Quick Push
        </button>
        <button type="button" id="retuConfirmQuickPushBtn" style="display: none; background: #22c55e; color: #ffffff; border: none; border-radius: 999px; padding: 7px 14px; font-size: 12px; font-weight: 800; cursor: pointer;">
            Push Selected (0/2)
        </button>
        <button type="button" id="retuCancelQuickPushBtn" style="display: none; background: rgba(255,255,255,0.12); color: #e2e8f0; border: none; border-radius: 999px; padding: 7px 10px; font-size: 12px; font-weight: 700; cursor: pointer;">
            Cancel
        </button>
    `;
    document.body.appendChild(bar);

    const toggleBtn = bar.querySelector("#retuToggleQuickPushBtn");
    const confirmBtn = bar.querySelector("#retuConfirmQuickPushBtn");
    const cancelBtn = bar.querySelector("#retuCancelQuickPushBtn");

    function updateSelectionUI() {
        confirmBtn.textContent = `Push Selected (${selectedVideos.size}/2)`;
        confirmBtn.style.opacity = selectedVideos.size > 0 ? "1" : "0.55";
    }

    function exitSelectMode() {
        selectModeActive = false;
        selectedVideos.forEach(({ badgeEl, cardEl }) => {
            badgeEl.textContent = "Select";
            badgeEl.style.background = "rgba(4, 16, 43, 0.85)";
            badgeEl.style.color = "#ffffff";
            cardEl.style.outline = "none";
        });
        selectedVideos.clear();
        document.querySelectorAll(".retu-qp-select-badge").forEach((b) => { b.style.display = "none"; });
        toggleBtn.style.display = "inline-block";
        confirmBtn.style.display = "none";
        cancelBtn.style.display = "none";
    }

    function wireGridCards() {
        document.querySelectorAll("video:not(#modalVideoPlayer)").forEach((vid) => {
            const cardEl = vid.parentElement;
            if (!cardEl || cardEl.dataset.qpCardWired === "true") return;

            const src = vid.getAttribute("src") || vid.currentSrc || "";
            const videoRecord = urlToVideo.get(src) || creatorVideos.find((v) => src && v.video_url.includes(src));
            if (!videoRecord) return;

            cardEl.dataset.qpCardWired = "true";
            if (getComputedStyle(cardEl).position === "static") {
                cardEl.style.position = "relative";
            }

            const badge = document.createElement("div");
            badge.className = "retu-qp-select-badge";
            badge.textContent = "Select";
            badge.style.cssText = [
                "display: none",
                "position: absolute",
                "top: 8px",
                "right: 8px",
                "background: rgba(4, 16, 43, 0.85)",
                "border: 1.5px solid #facc15",
                "color: #ffffff",
                "font-size: 11px",
                "font-weight: 800",
                "padding: 4px 9px",
                "border-radius: 999px",
                "z-index: 50",
                "pointer-events: none"
            ].join(";");
            cardEl.appendChild(badge);

            cardEl.addEventListener("click", (e) => {
                if (!selectModeActive) return;
                e.preventDefault();
                e.stopImmediatePropagation();

                if (selectedVideos.has(videoRecord.id)) {
                    selectedVideos.delete(videoRecord.id);
                    badge.textContent = "Select";
                    badge.style.background = "rgba(4, 16, 43, 0.85)";
                    badge.style.color = "#ffffff";
                    cardEl.style.outline = "none";
                } else {
                    if (selectedVideos.size >= MAX_SELECTED_VIDEOS) {
                        alert("You can only select strictly 1 or 2 videos to Quick Push.");
                        return;
                    }
                    selectedVideos.set(videoRecord.id, { videoRecord, badgeEl: badge, cardEl });
                    badge.textContent = `✓ Selected #${selectedVideos.size}`;
                    badge.style.background = "#facc15";
                    badge.style.color = "#04102b";
                    cardEl.style.outline = "2.5px solid #facc15";
                }
                updateSelectionUI();
            }, true);
        });
    }

    wireGridCards();
    setTimeout(wireGridCards, 600);

    toggleBtn.addEventListener("click", () => {
        wireGridCards();
        selectModeActive = true;
        document.querySelectorAll(".retu-qp-select-badge").forEach((b) => { b.style.display = "block"; });
        toggleBtn.style.display = "none";
        confirmBtn.style.display = "inline-block";
        cancelBtn.style.display = "inline-block";
        updateSelectionUI();
    });

    cancelBtn.addEventListener("click", exitSelectMode);

    confirmBtn.addEventListener("click", async () => {
        if (selectedVideos.size < 1 || selectedVideos.size > MAX_SELECTED_VIDEOS) {
            alert("Please select strictly 1 or 2 videos on this user page first.");
            return;
        }

        const raw = prompt(`How many real views to give ${selectedVideos.size === 1 ? "this video" : "each of these 2 videos"} in the next 2 hours? (Enter 1 to 44 — strictly under 45):`);
        if (raw === null) return;

        const addViews = parseInt(raw.trim(), 10);
        if (isNaN(addViews) || addViews < 1 || addViews > MAX_QUICK_PUSH_VIEWS) {
            alert("Please enter a valid number between 1 and 44 (strictly under 45 views).");
            return;
        }

        const expiresAt = new Date(Date.now() + QUICK_PUSH_WINDOW_MS).toISOString();
        let pushedCount = 0;

        for (const [videoId, item] of selectedVideos.entries()) {
            const { data: freshVid } = await supabaseClient
                .from("videos")
                .select("views")
                .eq("id", videoId)
                .single();

            const baseViews = Number(freshVid?.views ?? item.videoRecord.views) || 0;
            const targetViews = baseViews + addViews;

            const { error } = await supabaseClient
                .from("videos")
                .update({
                    quick_push_target_views: targetViews,
                    quick_push_expires_at: expiresAt
                })
                .eq("id", videoId);

            if (!error) pushedCount++;
        }

        exitSelectMode();
        alert(`⚡ Quick Push activated on ${pushedCount} video(s)! They will stay pushed on the feed for up to 2 hours until real visitors watch them ${addViews} more time(s), then drop back into remaining videos.`);
    });
}

setTimeout(initUserPageQuickPush, 500);