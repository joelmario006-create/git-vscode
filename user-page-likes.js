import { supabaseClient } from "./script.js";

function setHeartUI(heartEl, isLiked) {
    if (!heartEl) return;
    heartEl.textContent = isLiked ? "♥️" : "♡";
    heartEl.classList.toggle("liked", isLiked);
}

async function syncProfileVideoModalLike() {
    const modal = document.getElementById("profileVideoModal");
    const vidEl = document.getElementById("modalVideoPlayer");
    const likeBox = document.getElementById("modalLikeBox");
    const heartEl = document.getElementById("modalLikeHeart");
    const countEl = document.getElementById("modalLikeCount");

    if (!modal || !vidEl || !likeBox || getComputedStyle(modal).display === "none") return;

    const videoUrl = vidEl.currentSrc || vidEl.src;
    if (!videoUrl || likeBox.dataset.syncedUrl === videoUrl) return;
    likeBox.dataset.syncedUrl = videoUrl;

    setHeartUI(heartEl, false);
    if (countEl) countEl.textContent = "0";

    const { data: videoRow } = await supabaseClient
        .from("videos")
        .select("id")
        .eq("video_url", videoUrl)
        .maybeSingle();

    if (!videoRow?.id) return;
    const videoId = videoRow.id;

    const { data: { session } } = await supabaseClient.auth.getSession();
    const user = session?.user || null;

    let count = 0;
    let isLiked = false;

    const { count: initialCount } = await supabaseClient
        .from("likes")
        .select("*", { count: "exact", head: true })
        .eq("video_id", videoId);

    count = initialCount || 0;
    if (countEl) countEl.textContent = count;

    if (user) {
        const { data: existing } = await supabaseClient
            .from("likes")
            .select("id")
            .eq("user_id", user.id)
            .eq("video_id", videoId)
            .maybeSingle();

        if (existing) {
            isLiked = true;
            setHeartUI(heartEl, true);
        }
    }

    likeBox.onclick = async (e) => {
        e.stopPropagation();
        if (!user) {
            alert("Please sign in with Google first to like creations.");
            return;
        }
        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            setHeartUI(heartEl, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            setHeartUI(heartEl, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncProfileVideoModalLike, 250);