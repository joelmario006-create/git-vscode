// recents-pass-sorter.js — Tags fresh uploads (0–6 days) from passed creators as 'recents_pass'
// Leaves 100% of their placement to their creator_tier sorter.

import { supabaseClient } from "./script.js";

async function tagFreshRecentsPass() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length === 0) return;

    const slideEntries = slides.map((slide) => {
        const videoId = slide.querySelector("[data-video-id]")?.getAttribute("data-video-id") || "";
        const href = slide.querySelector("a[href*='user-page.html?id=']")?.getAttribute("href") || "";
        const userId = href.split("id=")[1]?.split("&")[0] || "";
        return { videoId, userId };
    });

    const videoIds = slideEntries.map((e) => e.videoId).filter(Boolean);
    const userIds = [...new Set(slideEntries.map((e) => e.userId).filter(Boolean))];
    if (videoIds.length === 0 || userIds.length === 0) return;

    const [{ data: videos }, { data: profiles }] = await Promise.all([
        supabaseClient.from("videos").select("id, created_at, recents_bucket").in("id", videoIds),
        supabaseClient.from("profiles").select("id, creator_tier").in("id", userIds)
    ]);

    if (!videos || !profiles) return;

    const videoMap = new Map(videos.map((v) => [String(v.id), v]));
    const tierMap = new Map(
        profiles.map((p) => [String(p.id), (p.creator_tier || "testing").trim().toLowerCase()])
    );

    const PASSED_TIERS = new Set(["grinder", "spotlight", "cooldown_spotlight", "remaining"]);
    const SIX_DAYS_MS = 6 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (!PASSED_TIERS.has(tier)) continue;

        const vData = videoMap.get(entry.videoId);
        if (!vData?.created_at) continue;

        const ageMs = now - new Date(vData.created_at).getTime();
        if (ageMs < SIX_DAYS_MS && (vData.recents_bucket || "none") !== "recents_pass") {
            supabaseClient
                .from("videos")
                .update({ recents_bucket: "recents_pass" })
                .eq("id", vData.id)
                .then(() => {});
        }
    }
}

const feedContainer = document.querySelector(".scroll-container");
if (feedContainer) {
    let ran = false;
    const observer = new MutationObserver(() => {
        if (!ran && feedContainer.querySelector(".video-slide")) {
            ran = true;
            observer.disconnect();
            setTimeout(tagFreshRecentsPass, 1000);
        }
    });
    observer.observe(feedContainer, { childList: true });
}