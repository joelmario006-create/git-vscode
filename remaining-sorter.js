// remaining-sorter.js — Standalone Underdog Backup Yard for 'remaining' (1/3) Creators
// - 0% swipe 1-2 | 0% scrolls 3-4 (never steals top-of-feed massive reach from Spotlight & Grinder)
// - Forms the main deep-scroll underdog yard right after Spotlight & Grinder
// - Orders 'remaining' clips highest-likes first (giving stronger underdog clips fair discovery views)
// - Keeps high-quality Spotlight & Grinder backup clips interwoven every 3–4 swipes so feed quality never dips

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

async function applyRemainingUnderdogYard() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length < 2) return;

    const slideEntries = slides.map((slide) => {
        const videoId = slide.querySelector("[data-video-id]")?.getAttribute("data-video-id") || "";
        const href = slide.querySelector("a[href*='user-page.html?id=']")?.getAttribute("href") || "";
        const userId = href.split("id=")[1]?.split("&")[0] || "";
        const likesText = slide.querySelector(".like-count")?.textContent || "0";
        const likes = parseInt(likesText, 10) || 0;
        return { slide, videoId, userId, likes };
    });

    const userIds = [...new Set(slideEntries.map((e) => e.userId).filter(Boolean))];
    if (userIds.length === 0) return;

    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id, creator_tier")
        .in("id", userIds);

    if (!profiles) return;

    const tierMap = new Map(
        profiles.map((p) => [String(p.id), (p.creator_tier || "testing").trim().toLowerCase()])
    );

    const remainingSlides = [];
    const nonRemainingSlides = [];

    for (const entry of slideEntries) {
        const tier = tierMap.get(entry.userId) || "testing";
        if (tier === "buried") continue;

        if (tier === "remaining") {
            remainingSlides.push({ ...entry, tier });
        } else {
            nonRemainingSlides.push({ ...entry, tier });
        }
    }

    if (remainingSlides.length === 0) return;

    // Sort 'remaining' clips highest-likes first (with slight randomness on ties so everyone gets fair underdog views)
    remainingSlides.sort((a, b) => (b.likes - a.likes) || (Math.random() - 0.5));

    // Anchor the Remaining underdog yard right after the front Spotlight / Cooldown Spotlight / lead Grinder wave
    // Never lands in swipes 1-4 so Spotlight & Grinder hold the key to massive viral views
    const topWaveTiers = new Set(["cooldown_spotlight", "spotlight"]);
    let lastTopWaveIdx = -1;
    nonRemainingSlides.forEach((e, idx) => {
        if (topWaveTiers.has(e.tier) && idx < 6) {
            lastTopWaveIdx = idx;
        }
    });

    const yardStart = Math.max(4, lastTopWaveIdx + 1);
    const finalOrder = [...nonRemainingSlides];

    // Space remaining clips 2 slots apart so high-quality Grinder & Spotlight backup videos stay interwoven
    remainingSlides.forEach((item, idx) => {
        const pos = Math.min(yardStart + (idx * 2), finalOrder.length);
        finalOrder.splice(pos, 0, item);
    });

    const cleanOrder = preventBackToBack(finalOrder);

    cleanOrder.forEach((entry, index) => {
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
            // Runs at 980ms (right after spotlight, grinder, cooldown_spotlight, and recents-testing)
            setTimeout(applyRemainingUnderdogYard, 980);
        }
    });
    observer.observe(feedContainer, { childList: true });
}