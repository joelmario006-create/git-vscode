import { supabaseClient } from "./script.js";

function styleHeart(svg, isLiked) {
    if (!svg) return;
    if (isLiked) {
        svg.setAttribute("fill", "#ffffff");
        svg.setAttribute("stroke", "#ffffff");
    } else {
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "#9ca3af");
    }
}

async function syncUserPageModalLike() {
    // 1. Detect visible <video> inside position: fixed modal
    const videos = Array.from(document.querySelectorAll("video"));
    const activeVid = videos.find((v) => v.getBoundingClientRect().height > 0 && (v.currentSrc || v.src));
    if (!activeVid) return;

    const videoUrl = activeVid.currentSrc || activeVid.src;

    // 2. Find the heart SVG (skipping the '<' back arrow) inside the modal
    let container = activeVid.parentElement;
    let heartSvg = null;
    for (let i = 0; i < 6 && container && container !== document.body; i++) {
        const svgs = Array.from(container.querySelectorAll("svg"));
        heartSvg = svgs.find((s) => s.innerHTML.includes("20.84") || s.innerHTML.includes("12 21.35"))
            || svgs.find((s) => {
                const nextText = (s.parentElement?.innerText || "").trim();
                return /^\d+$/.test(nextText);
            });
        if (heartSvg) break;
        container = container.parentElement;
    }
    if (!heartSvg) return;

    const clickTarget = heartSvg.closest("button, div, span") || heartSvg.parentElement;
    if (!clickTarget) return;

    if (clickTarget.dataset.syncedUrl === videoUrl) return;
    clickTarget.dataset.syncedUrl = videoUrl;

    // Locate the numeric count text node/element ('0')
    const countEl = Array.from(clickTarget.querySelectorAll("span, div, p")).find((el) => /^\d+$/.test(el.textContent.trim()))
        || (clickTarget.nextElementSibling && /^\d+$/.test(clickTarget.nextElementSibling.textContent.trim()) ? clickTarget.nextElementSibling : null);

    styleHeart(heartSvg, false);
    clickTarget.style.cursor = "pointer";

    // 3. Match exact video row in Supabase by video_url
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
            styleHeart(heartSvg, true);
        }
    }

    clickTarget.onclick = async (e) => {
        e.stopPropagation();
        if (!user) {
            alert("Please sign in with Google first to like creations.");
            return;
        }
        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            styleHeart(heartSvg, false);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            styleHeart(heartSvg, true);
            if (countEl) countEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    };
}

setInterval(syncUserPageModalLike, 300);