import { supabaseClient } from "./script.js";

function setHeartWhite(likeSvg, isLiked) {
    if (!likeSvg) return;
    if (isLiked) {
        likeSvg.setAttribute("fill", "#ffffff");
        likeSvg.setAttribute("stroke", "#ffffff");
    } else {
        likeSvg.setAttribute("fill", "none");
        likeSvg.setAttribute("stroke", "#9ca3af");
    }
    likeSvg.style.filter = "drop-shadow(0 2px 6px rgba(0,0,0,0.85))";
}

async function getCurrentUser() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    return session?.user || null;
}

function wireSlide(slide) {
    if (slide.dataset.actionsWired === "true") return;
    slide.dataset.actionsWired = "true";

    const card = slide.firstElementChild;
    const vidEl = slide.querySelector("video");
    const likeBtn = slide.querySelector(".feed-like-btn");
    const likeSvg = likeBtn?.querySelector("svg");
    const likeCountEl = slide.querySelector(".like-count");
    const saveBtn = slide.querySelector(".feed-save-btn");
    const saveSvg = saveBtn?.querySelector("svg");
    const saveLabel = slide.querySelector(".save-label");
    const reportBtn = slide.querySelector(".feed-report-btn");
    const reportSvg = reportBtn?.querySelector("svg");
    const reportLabel = slide.querySelector(".report-label");
    const moreMenu = slide.querySelector(".feed-more-menu");
    const creatorLink = slide.querySelector('a[href^="user-page.html?id="]');

    const videoId = likeBtn?.dataset.videoId;
    if (!card || !vidEl || !videoId) return;

    const creatorId = creatorLink ? new URL(creatorLink.href).searchParams.get("id") : null;

    // 1. Frosted Pill Follow Button beside @username (ONLY visible to other users, never on your own video)
    let followBtn = null;
    if (creatorLink && creatorId) {
        const rowWrap = document.createElement("div");
        rowWrap.style.cssText = "display: inline-flex; align-items: center; gap: 10px; margin-bottom: 6px; flex-wrap: nowrap;";
        creatorLink.style.marginBottom = "0";
        creatorLink.parentNode.insertBefore(rowWrap, creatorLink);
        rowWrap.appendChild(creatorLink);

        followBtn = document.createElement("button");
        followBtn.type = "button";
        followBtn.className = "feed-follow-pill-btn";
        followBtn.style.cssText = "display: none; flex-direction: column; align-items: center; justify-content: center; gap: 1px; background: rgba(255, 255, 255, 0.16); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.25); color: #ffffff; border-radius: 10px; padding: 4px 12px; font-size: 12px; font-weight: 700; cursor: pointer; line-height: 1.1; box-shadow: 0 2px 8px rgba(0,0,0,0.45);";
        followBtn.innerHTML = `
            <span class="follow-plus-badge" style="width: 12px; height: 12px; border-radius: 3px; background: #ffffff; color: #04102b; font-size: 10px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; line-height: 1;">+</span>
            <span class="follow-pill-text">Follow</span>
        `;
        rowWrap.appendChild(followBtn);
    }

    // 2. Bottom Double-Tap Bar (Pause/Play + ↺ 4s Rewind)
    const bottomBar = document.createElement("div");
    bottomBar.style.cssText = "display: none; position: absolute; left: 14px; right: 14px; bottom: 10px; align-items: center; gap: 10px; z-index: 15;";
    bottomBar.innerHTML = `
        <button type="button" class="dbl-play-pause-btn" title="Pause / Play" style="background: rgba(4, 16, 43, 0.88); border: 1.5px solid rgba(255, 255, 255, 0.85); color: #ffffff; border-radius: 999px; width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;">
            <span class="dbl-play-icon" style="font-size: 12px; font-weight: 900; line-height: 1;">❚❚</span>
        </button>
        <button type="button" class="dbl-rewind-4s-btn" title="Skip back 4 seconds" style="background: rgba(4, 16, 43, 0.88); border: 1.5px solid rgba(255, 255, 255, 0.85); color: #ffffff; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;">
            ↺ 4s
        </button>
    `;
    card.appendChild(bottomBar);

    const playPauseBtn = bottomBar.querySelector(".dbl-play-pause-btn");
    const playIcon = bottomBar.querySelector(".dbl-play-icon");
    const rewindBtn = bottomBar.querySelector(".dbl-rewind-4s-btn");

    let hideTimer = null;
    function showBottomBar() {
        playIcon.textContent = vidEl.paused ? "▶" : "❚❚";
        bottomBar.style.display = "flex";
        clearTimeout(hideTimer);
        if (!vidEl.paused) {
            hideTimer = setTimeout(() => { bottomBar.style.display = "none"; }, 2500);
        }
    }

    vidEl.addEventListener("dblclick", (e) => { e.stopPropagation(); showBottomBar(); });
    rewindBtn.addEventListener("click", (e) => { e.stopPropagation(); vidEl.currentTime = Math.max(0, vidEl.currentTime - 4); showBottomBar(); });
    playPauseBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (vidEl.paused) { vidEl.muted = false; vidEl.play(); } else { vidEl.pause(); }
        showBottomBar();
    });

    let count = 0;
    let isLiked = false;
    let isSaved = false;
    let isReported = false;
    let isFollowing = false;

    function renderFollowPill() {
        if (!followBtn) return;
        const badge = followBtn.querySelector(".follow-plus-badge");
        const label = followBtn.querySelector(".follow-pill-text");
        if (isFollowing) {
            badge.style.display = "none";
            label.textContent = "Following";
            followBtn.style.background = "rgba(255, 255, 255, 0.08)";
            followBtn.style.padding = "6px 12px";
        } else {
            badge.style.display = "inline-flex";
            label.textContent = "Follow";
            followBtn.style.background = "rgba(255, 255, 255, 0.16)";
            followBtn.style.padding = "4px 12px";
        }
    }

    if (followBtn) {
        followBtn.addEventListener("click", async (e) => {
            e.stopPropagation();
            const user = await getCurrentUser();
            if (!user) { alert("Please sign in with Google first to follow creators."); return; }
            if (user.id === creatorId) return;

            if (isFollowing) {
                isFollowing = false;
                renderFollowPill();
                await supabaseClient.from("follows").delete().eq("follower_id", user.id).eq("following_id", creatorId);
            } else {
                isFollowing = true;
                renderFollowPill();
                await supabaseClient.from("follows").insert({ follower_id: user.id, following_id: creatorId });
            }
        });
    }

    // 3. Gray -> Solid White Like Button
    likeBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to like creations."); return; }

        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            setHeartWhite(likeSvg, false);
            likeCountEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            setHeartWhite(likeSvg, true);
            likeCountEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    });

    // 4. Save + Share Native Sheet
    saveBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to save creations."); return; }

        if (!isSaved) {
            isSaved = true;
            saveBtn.style.color = "#38bdf8";
            saveSvg.setAttribute("stroke", "#38bdf8");
            await supabaseClient.from("saves").insert({ user_id: user.id, video_id: videoId });
        }

        saveLabel.textContent = "Saving...";
        try {
            const response = await fetch(vidEl.src);
            const blob = await response.blob();
            const fileName = `retu-video-${videoId.slice(0, 8)}.mp4`;
            const file = new File([blob], fileName, { type: "video/mp4" });

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title: "Save Retu Creation" });
                saveLabel.textContent = "Saved";
                return;
            }
            if (window.showSaveFilePicker) {
                const handle = await window.showSaveFilePicker({
                    suggestedName: fileName,
                    types: [{ description: "MP4 Video", accept: { "video/mp4": [".mp4"] } }]
                });
                const writable = await handle.createWritable();
                await writable.write(blob);
                await writable.close();
                saveLabel.textContent = "Saved";
                return;
            }
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = blobUrl;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
            saveLabel.textContent = "Saved";
        } catch (err) {
            saveLabel.textContent = "Saved";
        }
    });

    // 5. Report Button inside ••• menu
    reportBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to report creations."); return; }
    });
}