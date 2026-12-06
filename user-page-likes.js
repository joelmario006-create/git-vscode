import { supabaseClient } from "./script.js";

let currentVideoId = null;
let currentUser = null;
let isLiked = false;
let likeCount = 0;
let isBusy = false;

function updateHeartVisual() {
    const likeBox = document.getElementById("modalLikeBox");
    const countEl = document.getElementById("modalLikeCount");
    if (!likeBox) return;

    let svg = likeBox.querySelector("svg");
    if (!svg) {
        svg = document.createElementNS("http://w3.org", "svg");
        svg.setAttribute("width", "26");
        svg.setAttribute("height", "26");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("stroke", "#ffffff");
        svg.setAttribute("stroke-width", "2.2");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");

        const path = document.createElementNS("http://w3.org", "path");
        path.setAttribute("d", "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z");
        svg.appendChild(path);

        if (countEl) {
            likeBox.insertBefore(svg, countEl);
        } else {
            likeBox.appendChild(svg);
        }
    }

    const fill = isLiked ? "#ffffff" : "none";
    svg.setAttribute("fill", fill);
    svg.style.fill = fill;
    const path = svg.querySelector("path");
    if (path) {
        path.setAttribute("fill", fill);
        path.style.fill = fill;
    }

    if (countEl) {
        countEl.textContent = String(likeCount);
    }
}

async function loadLikesForCurrentVideo() {
    const vidEl = document.getElementById("modalVideoPlayer");
    if (!vidEl) return;

    const videoUrl = vidEl.currentSrc || vidEl.src;
    if (!videoUrl) return;

    const { data: videoRow } = await supabaseClient
        .from("videos")
        .select("id")
        .eq("video_url", videoUrl)
        .maybeSingle();

    if (!videoRow?.id) return;
    currentVideoId = videoRow.id;

    const { data: { session } } = await supabaseClient.auth.getSession();
    currentUser = session?.user || null;

    const { count } = await supabaseClient
        .from("likes")
        .select("*", { count: "exact", head: true })
        .eq("video_id", currentVideoId);

    likeCount = count || 0;
    isLiked = false;

    if (currentUser) {
        const { data: existing } = await supabaseClient
            .from("likes")
            .select("id")
            .eq("user_id", currentUser.id)
            .eq("video_id", currentVideoId)
            .maybeSingle();

        isLiked = Boolean(existing);
    }

    updateHeartVisual();
}

document.addEventListener("click", async (e) => {
    // 1. If user clicked a video card to open modal, load its likes once
    if (e.target.closest(".creation-card, [data-video-url]") && !e.target.closest("#profileVideoModal")) {
        setTimeout(loadLikesForCurrentVideo, 150);
        return;
    }

    // 2. If user clicked the heart/like box inside the modal
    const likeBox = e.target.closest("#modalLikeBox");
    if (!likeBox) return;

    e.stopPropagation();
    if (isBusy) return;

    if (!currentUser) {
        alert("Please sign in with Google first to like creations.");
        return;
    }

    if (!currentVideoId) {
        await loadLikesForCurrentVideo();
        if (!currentVideoId) return;
    }

    isBusy = true;
    try {
        if (isLiked) {
            isLiked = false;
            likeCount = Math.max(0, likeCount - 1);
            updateHeartVisual();
            await supabaseClient
                .from("likes")
                .delete()
                .eq("user_id", currentUser.id)
                .eq("video_id", currentVideoId);
        } else {
            isLiked = true;
            likeCount += 1;
            updateHeartVisual();
            await supabaseClient
                .from("likes")
                .insert({ user_id: currentUser.id, video_id: currentVideoId });
        }
    } finally {
        isBusy = false;
    }
});