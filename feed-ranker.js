// feed-ranker.js — Forces Grinders -> Spotlight -> Cooldown Spotlight -> Remaining to the top of feed.html

import { supabaseClient } from "./script.js";

async function sortFeedByQuality() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const slides = Array.from(container.querySelectorAll(".video-slide"));
    if (slides.length === 0) return;

    const slideMap = new Map();
    for (const slide of slides) {
        const id = slide.querySelector("[data-video-id]")?.getAttribute("data-video-id");
        if (id) slideMap.set(String(id), slide);
    }

    const ids = [...slideMap.keys()];
    if (ids.length === 0) return;

    const { data: videos } = await supabaseClient.from("videos").select("*").in("id", ids);
    if (!videos || videos.length === 0) return;

    const userIds = [...new Set(videos.map((v) => v.user_id).filter(Boolean))];
    const { data: profiles } = await supabaseClient.from("profiles").select("*").in("id", userIds);

    const profileMap = new Map((profiles || []).map((p) => [String(p.id), p]));
    const byUser = new Map();
    for (const v of videos) {
        if (!v.user_id) continue;
        const uid = String(v.user_id);
        if (!byUser.has(uid)) byUser.set(uid, []);
        byUser.get(uid).push(v);
    }
    for (const list of byUser.values()) {
        list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    }

    const grinders = [];
    const spotlight = [];
    const cooldownSpotlight = [];
    const remaining = [];
    const testing = [];

    for (const video of videos) {
        const uid = String(video.user_id || "");
        const profile = profileMap.get(uid) || {};
        const tier = (profile.creator_tier || "testing").trim().toLowerCase();

        if (tier === "buried") continue;
        if (tier === "grinder") { grinders.push(video); continue; }
        if (tier === "spotlight") { spotlight.push(video); continue; }
        if (tier === "cooldown_spotlight") { cooldownSpotlight.push(video); continue; }
        if (tier === "remaining") { remaining.push(video); continue; }

        const history = byUser.get(uid) || [];
        if (tier === "catch_up") {
            const recentThree = history.slice(-3);
            const idx = recentThree.findIndex((item) => String(item.id) === String(video.id));
            if (idx === -1) continue;
            const cap = idx === 0 ? 20 : idx === 1 ? 15 : 10;
            if ((Number(video.views) || 0) < cap) testing.push(video);
            continue;
        }

        const idx = history.findIndex((item) => String(item.id) === String(video.id));
        if (idx === -1 || idx > 2) continue;

        const cap = idx === 0 ? 20 : idx === 1 ? 15 : 10;
        if ((Number(video.views) || 0) < cap) testing.push(video);
    }

    const byLikesDesc = (a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0);
    grinders.sort(byLikesDesc);
    spotlight.sort(byLikesDesc);
    cooldownSpotlight.sort(byLikesDesc);
    remaining.sort(byLikesDesc);

    const primary = [...grinders, ...spotlight, ...cooldownSpotlight, ...remaining];
    const ordered = [];
    let tIdx = 0;

    for (let i = 0; i < primary.length; i++) {
        ordered.push(primary[i]);
        if ((i + 1) % 5 === 0 && tIdx < testing.length) ordered.push(testing[tIdx++]);
    }
    while (tIdx < testing.length) ordered.push(testing[tIdx++]);

    if (ordered.length === 0) return;

    const keepIds = new Set(ordered.map((v) => String(v.id)));
    for (const [id, slide] of slideMap.entries()) {
        if (!keepIds.has(id)) slide.remove();
    }

    // Re-insert in exact ranked order and lock slide #1 at the top
    const fragment = document.createDocumentFragment();
    ordered.forEach((video, index) => {
        const slide = slideMap.get(String(video.id));
        if (!slide) return;
        const vid = slide.querySelector("video");
        if (vid) {
            if (index === 0) {
                vid.setAttribute("autoplay", "");
                vid.muted = true;
                vid.play().catch(() => {});
            } else {
                vid.removeAttribute("autoplay");
                vid.pause();
            }
        }
        fragment.appendChild(slide);
    });

    container.innerHTML = "";
    container.appendChild(fragment);
    container.scrollTop = 0;
}

function initFeedRanker() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    let timer = null;
    const scheduleSort = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            if (container.querySelector(".video-slide")) {
                sortFeedByQuality();
            }
        }, 350);
    };

    scheduleSort();
    const obs = new MutationObserver((mutations) => {
        // Re-run whenever Videos.js adds new slides, without looping on our own reorder
        const addedSlides = mutations.some((m) =>
            Array.from(m.addedNodes).some((n) => n.classList && n.classList.contains("video-slide"))
        );
        if (addedSlides) {
            obs.disconnect();
            scheduleSort();
        }
    });
    obs.observe(container, { childList: true });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFeedRanker);
} else {
    initFeedRanker();
}