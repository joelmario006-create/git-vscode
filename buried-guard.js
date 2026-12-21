// buried-guard.js — Hard safety guard that blocks all 'buried' creators from appearing in feed.html

import { supabaseClient } from "./script.js";

let cachedBuriedIds = null;

async function getBuriedUserIds() {
    if (cachedBuriedIds) return cachedBuriedIds;

    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id")
        .eq("creator_tier", "buried");

    cachedBuriedIds = new Set((profiles || []).map((p) => String(p.id)));
    return cachedBuriedIds;
}

async function purgeBuriedSlides() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length === 0) return;

    const buriedIds = await getBuriedUserIds();
    if (buriedIds.size === 0) return;

    let removedAny = false;
    for (const slide of slides) {
        const href = slide.querySelector("a[href*='user-page.html?id=']")?.getAttribute("href") || "";
        const userId = href.split("id=")[1]?.split("&")[0] || "";
        if (userId && buriedIds.has(userId)) {
            slide.remove();
            removedAny = true;
        }
    }

    // Ensure the first remaining visible slide plays cleanly
    if (removedAny) {
        const firstSlide = container.querySelector(".video-slide");
        const firstVid = firstSlide?.querySelector("video");
        if (firstVid) {
            firstVid.muted = true;
            firstVid.play().catch(() => {});
        }
    }
}

const feedContainer = document.querySelector(".scroll-container");
if (feedContainer) {
    purgeBuriedSlides();
    const observer = new MutationObserver(() => {
        purgeBuriedSlides();
    });
    observer.observe(feedContainer, { childList: true });
}