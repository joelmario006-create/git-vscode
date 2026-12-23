// recent-remaining-sorter.js — Standalone tagger & placer for fresh uploads (0–6 days) from 'remaining' (1/3) creators

import { supabaseClient } from "./script.js";

function preventBackToBack(orderedList) {
    const result = [...orderedList];
    for (let i = 1; i < result.length; i++) {
        if (result[i].userId && result[i].userId === result[i - 1].userId) {
            for (let j = i + 1; j < result.length; j++) {
                if (result[j].userId !== result[i - 1].userId) {
                    const temp = result[i];
                    result[i] = result[j];
                    result[j] = temp;
                    break;
                }
            }
        }
    }
    return result;
}

async function applyRecentRemainingPlacement() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    const slideEntries = slides.map((slide) => {
        const videoId = slide.querySelector("[data-video-id]")?.getAttribute("data-video-id") || "";
        const href = slide.querySelector("a[href*='user-page.html?id=']")?.getAttribute("href") || "";
        const userId = href.split("id=")[1]?.split("&")[0] || "";
        return { slide, videoId, userId };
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

    const SIX_DAYS_MS = 6 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    const freshRemaining = [];
    const otherSlides = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;

        const vData = videoMap.get(entry.videoId);
        const ageMs = vData?.created_at ? (now - new Date(vData.created_at).getTime()) : Infinity;

        if (tier === "remaining" && vData?.created_at && ageMs < SIX_DAYS_MS) {
            if ((vData.recents_bucket || "none") !== "recent_remaining") {
                supabaseClient
                    .from("videos")
                    .update({ recents_bucket: "recent_remaining" })
                    .eq("id", vData.id)
                    .then(() => {});
            }
            freshRemaining.push({ ...entry, tier, createdAt: vData.created_at });
        } else {
            otherSlides.push({ ...entry, tier });
        }
    }

    if (freshRemaining.length === 0) return;

    // Sort newest fresh 'remaining' posts first and place them right at the front of the 'remaining' section
    freshRemaining.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    let finalOrder = [...otherSlides];
    const firstRemainingIdx = finalOrder.findIndex((e) => e.tier === "remaining");
    const insertPos = firstRemainingIdx !== -1
        ? firstRemainingIdx
        : Math.max(3, Math.floor(finalOrder.length * 0.55));

    freshRemaining.forEach((item, idx) => {
        const pos = Math.min(insertPos + (idx * 2), finalOrder.length);
        finalOrder.splice(pos, 0, item);
    });

    finalOrder = preventBackToBack(finalOrder);

    finalOrder.forEach((entry, index) => {
        const vid = entry.slide.querySelector("video");
        if (vid) {
            if (index === 0) {
                vid.muted = true;
                vid.play().catch(() => {});
            } else {
                vid.pause();
            }
        }
        container.appendChild(entry.slide);
    });

    container.scrollTop = 0;
}

const feedContainer = document.querySelector(".scroll-container");
if (feedContainer) {
    let ran = false;
    const observer = new MutationObserver(() => {
        if (!ran && feedContainer.querySelector(".video-slide")) {
            ran = true;
            observer.disconnect();
            setTimeout(applyRecentRemainingPlacement, 1080);
        }
    });
    observer.observe(feedContainer, { childList: true });
}