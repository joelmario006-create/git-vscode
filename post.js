import { supabaseClient } from "./script.js";

const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB free-tier safety cap

// Creator-diversity rotation (prevents one account from playing back-to-back)
function interleaveByCreator(videos) {
    const buckets = new Map();
    for (const video of videos) {
        const key = video.user_id || "unknown";
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(video);
    }
    const result = [];
    let added = true;
    while (added) {
        added = false;
        for (const list of buckets.values()) {
            if (list.length > 0) {
                result.push(list.shift());
                added = true;
            }
        }
    }
    return result;
}

export async function loadLiveFeed() {
    const container = document.querySelector(".scroll-container");
    if (!container) return;

    const { data: videos, error } = await supabaseClient
        .from("videos")
        .select("id, user_id, video_url, caption, created_at")
        .order("created_at", { ascending: false })
        .limit(40);

    if (error || !videos || videos.length === 0) return;

    const userIds = [...new Set(videos.map((v) => v.user_id).filter(Boolean))];
    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id, username, full_name, avatar_color")
        .in("id", userIds);

    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));
    const diverseVideos = interleaveByCreator(videos);

    container.innerHTML = "";
    diverseVideos.forEach((video) => {
        const creator = profileMap.get(video.user_id) || {};
        const handle = creator.username ? `@${creator.username}` : (creator.full_name || "@creator");
        const color = creator.avatar_color || "#007AFF";

        const slide = document.createElement("div");
        slide.className = "video-slide";
        slide.style.cssText = "position: relative; width: 100%; height: 100%; scroll-snap-align: start; background: #000;";

        slide.innerHTML = `
            <video src="${video.video_url}" playsinline loop controls style="width: 100%; height: 100%; object-fit: cover;"></video>
            <div style="position: absolute; left: 14px; bottom: 22px; right: 76px; color: #fff; font-family: Arial, sans-serif; text-shadow: 0 2px 8px rgba(0,0,0,0.85);">
                <a href="user-page.html?id=${video.user_id}" style="display: inline-flex; align-items: center; gap: 8px; text-decoration: none; color: #fff; font-weight: 700; font-size: 14px; margin-bottom: 6px;">
                    <span style="width: 28px; height: 28px; border-radius: 50%; background: ${color}; display: inline-block; border: 1.5px solid #fff;"></span>
                    <span>${handle}</span>
                </a>
                <p style="margin: 0; font-size: 13px; line-height: 1.35;">${video.caption || ""}</p>
            </div>
        `;
        container.appendChild(slide);
    });
}

function setupCreateStudio() {
    const fileInput = document.getElementById("videoFileInput");
    const dropZone = document.getElementById("videoDropZone");
    const changeBtn = document.getElementById("changeVideoBtn");
    const placeholder = document.getElementById("dropPlaceholder");
    const previewPlayer = document.getElementById("videoPreviewPlayer");
    const publishBtn = document.getElementById("publishVideoBtn");
    const captionInput = document.getElementById("videoCaptionInput");
    const statusMsg = document.getElementById("uploadStatusMsg");

    if (!fileInput || !publishBtn) return;

    let currentPreviewUrl = null;

    // Tap "+ Add Your video here" to open Windows file picker (only when no video is loaded yet)
    if (dropZone) {
        dropZone.addEventListener("click", (e) => {
            if (previewPlayer && previewPlayer.style.display === "block") return;
            fileInput.click();
        });
    }

    // "Change Video" completely removes the video and resets back to "+ Add Your video here"
    if (changeBtn) {
        changeBtn.addEventListener("click", () => {
            if (previewPlayer) {
                previewPlayer.pause();
                previewPlayer.removeAttribute("src");
                previewPlayer.load();
                previewPlayer.style.display = "none";
            }
            if (currentPreviewUrl) {
                URL.revokeObjectURL(currentPreviewUrl);
                currentPreviewUrl = null;
            }
            fileInput.value = "";
            if (placeholder) placeholder.style.display = "flex";
            statusMsg.textContent = "";
        });
    }

    fileInput.addEventListener("change", () => {
        const file = fileInput.files && fileInput.files;
        if (!file) return;

        if (file.size > MAX_VIDEO_BYTES) {
            statusMsg.style.color = "#dc2626";
            statusMsg.textContent = "Keep videos under 25 MB for fast loading.";
            fileInput.value = "";
            return;
        }

        statusMsg.textContent = "";
        if (currentPreviewUrl) URL.revokeObjectURL(currentPreviewUrl);
        currentPreviewUrl = URL.createObjectURL(file);

        if (placeholder) placeholder.style.display = "none";
        if (previewPlayer) {
            previewPlayer.src = currentPreviewUrl;
            previewPlayer.style.display = "block";
        }
    });

    publishBtn.addEventListener("click", async () => {
        const file = fileInput.files && fileInput.files;
        if (!file) {
            statusMsg.style.color = "#dc2626";
            statusMsg.textContent = "Tap '+ Add Your video here' to select a video first.";
            return;
        }

        const { data: { user } } = await supabaseClient.auth.getUser();
        if (!user) {
            statusMsg.style.color = "#dc2626";
            statusMsg.textContent = "Please sign in with Google on the feed first.";
            return;
        }

        publishBtn.disabled = true;
        publishBtn.textContent = "Uploading...";
        statusMsg.style.color = "#0066ff";
        statusMsg.textContent = "Uploading your creation...";

        const ext = file.name.split(".").pop() || "mp4";
        const filePath = `${user.id}/${Date.now()}.${ext}`;

        const { error: uploadError } = await supabaseClient.storage
            .from("videos")
            .upload(filePath, file, { contentType: file.type || "video/mp4" });

        if (uploadError) {
            publishBtn.disabled = false;
            publishBtn.textContent = "Add Creation";
            statusMsg.style.color = "#dc2626";
            statusMsg.textContent = `Upload failed: ${uploadError.message}`;
            return;
        }

        const { data: publicData } = supabaseClient.storage
            .from("videos")
            .getPublicUrl(filePath);

        const { error: dbError } = await supabaseClient
            .from("videos")
            .insert({
                user_id: user.id,
                video_url: publicData.publicUrl,
                caption: captionInput?.value?.trim() || ""
            });

        if (dbError) {
            publishBtn.disabled = false;
            publishBtn.textContent = "Add Creation";
            statusMsg.style.color = "#dc2626";
            statusMsg.textContent = `Database error: ${dbError.message}`;
            return;
        }

        statusMsg.style.color = "#16a34a";
        statusMsg.textContent = "Creation added! Returning to feed...";
        setTimeout(() => {
            window.location.href = "feed.html";
        }, 900);
    });
}

document.addEventListener("DOMContentLoaded", () => {
    setupCreateStudio();
    loadLiveFeed();
});