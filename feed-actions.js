import { supabaseClient } from "./script.js";

function setHeartNeon(likeSvg, isLiked) {
    if (!likeSvg) return;
    if (isLiked) {
        likeSvg.setAttribute("fill", "#ffffff");
        likeSvg.setAttribute("stroke", "#ffffff");
        likeSvg.style.filter = "drop-shadow(0 2px 6px rgba(0,0,0,0.85))";
    } else {
        likeSvg.setAttribute("fill", "none");
        likeSvg.setAttribute("stroke", "#9ca3af");
        likeSvg.style.filter = "drop-shadow(0 2px 6px rgba(0,0,0,0.85))";
    }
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

    const videoId = likeBtn?.dataset.videoId;
    if (!card || !vidEl || !videoId) return;

    // Add bottom double-tap bar (Pause/Play + ↺ 4s Rewind)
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

    // 1. Gray -> White Neon Like Button
    likeBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to like creations."); return; }

        if (isLiked) {
            isLiked = false;
            count = Math.max(0, count - 1);
            setHeartNeon(likeSvg, false);
            likeCountEl.textContent = count;
            await supabaseClient.from("likes").delete().eq("user_id", user.id).eq("video_id", videoId);
        } else {
            isLiked = true;
            count += 1;
            setHeartNeon(likeSvg, true);
            likeCountEl.textContent = count;
            await supabaseClient.from("likes").insert({ user_id: user.id, video_id: videoId });
        }
    });

    // 2. Save Button -> Opens Native System Save Picker / Mobile Gallery Sheet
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

            // Mobile Phone: opens native Share / Save to Gallery sheet
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: "Save Retu Creation"
                });
                saveLabel.textContent = "Saved";
                return;
            }

            // Desktop Chrome / Edge: opens real Windows "Save As" folder picker
            if (window.showSaveFilePicker) {
                const handle = await window.showSaveFilePicker({
                    suggestedName: fileName,
                    types: [{
                        description: "MP4 Video",
                        accept: { "video/mp4": [".mp4"] }
                    }]
                });
                const writable = await handle.createWritable();
                await writable.write(blob);
                await writable.close();
                saveLabel.textContent = "Saved";
                return;
            }

            // Fallback automatic download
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

    // 3. Report Button inside ••• menu
    reportBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const user = await getCurrentUser();
        if (!user) { alert("Please sign in with Google first to report content."); return; }

        if (!isReported) {
            isReported = true;
            reportBtn.style.color = "#f59e0b";
            reportSvg.setAttribute("fill", "#f59e0b");
            reportSvg.setAttribute("stroke", "#f59e0b");
            reportLabel.textContent = "Reported";
            await supabaseClient.from("reports").insert({
                user_id: user.id,
                video_id: videoId,
                reason: "Community Guidelines violation"
            });
        }
        setTimeout(() => { if (moreMenu) moreMenu.style.display = "none"; }, 400);
    });

    // Load initial counts & user states from Supabase
    (async () => {
        const { count: initialLikes } = await supabaseClient
            .from("likes")
            .select("*", { count: "exact", head: true })
            .eq("video_id", videoId);

        count = initialLikes || 0;
        likeCountEl.textContent = count;

        const user = await getCurrentUser();
        if (!user) return;

        const [likedRes, savedRes, reportedRes] = await Promise.all([
            supabaseClient.from("likes").select("id").eq("user_id", user.id).eq("video_id", videoId).maybeSingle(),
            supabaseClient.from("saves").select("id").eq("user_id", user.id).eq("video_id", videoId).maybeSingle(),
            supabaseClient.from("reports").select("id").eq("user_id", user.id).eq("video_id", videoId).maybeSingle()
        ]);

        if (likedRes.data) { isLiked = true; setHeartNeon(likeSvg, true); }
        if (savedRes.data) { isSaved = true; saveBtn.style.color = "#38bdf8"; saveSvg.setAttribute("stroke", "#38bdf8"); saveLabel.textContent = "Saved"; }
        if (reportedRes.data) { isReported = true; reportBtn.style.color = "#f59e0b"; reportSvg.setAttribute("fill", "#f59e0b"); reportSvg.setAttribute("stroke", "#f59e0b"); reportLabel.textContent = "Reported"; }
    })();
}

setInterval(() => {
    document.querySelectorAll(".video-slide").forEach(wireSlide);
}, 300);