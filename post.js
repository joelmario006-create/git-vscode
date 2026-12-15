import { supabaseClient } from "./script.js";

const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB safety cap
const CLOUDINARY_CLOUD_NAME = "ofdzxqbj";
const CLOUDINARY_UPLOAD_PRESET = "ml_default";

function setupCreateStudio() {
    const fileInput = document.getElementById("videoFileInput");
    const dropZone = document.getElementById("videoDropZone");
    const guidelineCard = document.getElementById("guidelineCard");
    const guidelineMiniTab = document.getElementById("guidelineMiniTab");
    const changeBtn = document.getElementById("changeVideoBtn");
    const placeholder = document.getElementById("dropPlaceholder");
    const previewPlayer = document.getElementById("videoPreviewPlayer");
    const scrubWrap = document.getElementById("customScrubWrap");
    const scrubber = document.getElementById("customVideoScrubber");
    const publishBtn = document.getElementById("publishVideoBtn");
    const captionInput = document.getElementById("videoCaptionInput");
    const statusMsg = document.getElementById("uploadStatusMsg");

    if (!fileInput || !publishBtn) return;

    let currentPreviewUrl = null;
    let selectedFile = null;

    if (previewPlayer && scrubber) {
        previewPlayer.addEventListener("click", () => {
            if (previewPlayer.paused) {
                previewPlayer.play();
            } else {
                previewPlayer.pause();
            }
        });

        previewPlayer.addEventListener("timeupdate", () => {
            if (previewPlayer.duration) {
                scrubber.value = (previewPlayer.currentTime / previewPlayer.duration) * 100;
            }
        });

        scrubber.addEventListener("input", () => {
            if (previewPlayer.duration) {
                previewPlayer.currentTime = (scrubber.value / 100) * previewPlayer.duration;
            }
        });
    }

    function updateButtonStates(hasVideo) {
        if (changeBtn) {
            changeBtn.disabled = !hasVideo;
            changeBtn.style.backgroundColor = hasVideo ? "#0066ff" : "#e2e8f0";
            changeBtn.style.color = hasVideo ? "#ffffff" : "#94a3b8";
            changeBtn.style.borderColor = hasVideo ? "#0066ff" : "#cbd5e1";
            changeBtn.style.cursor = hasVideo ? "pointer" : "not-allowed";
        }
        if (publishBtn) {
            publishBtn.disabled = !hasVideo;
            publishBtn.style.backgroundColor = hasVideo ? "#0066ff" : "#cbd5e1";
            publishBtn.style.color = hasVideo ? "#ffffff" : "#64748b";
            publishBtn.style.boxShadow = hasVideo ? "0 8px 20px rgba(0, 102, 255, 0.25)" : "none";
            publishBtn.style.cursor = hasVideo ? "pointer" : "not-allowed";
        }
    }

    updateButtonStates(false);

    if (guidelineMiniTab) {
        guidelineMiniTab.addEventListener("click", () => {
            guidelineMiniTab.style.display = "none";
            if (guidelineCard) guidelineCard.style.display = "flex";
        });
    }

    if (guidelineCard) {
        guidelineCard.addEventListener("click", (e) => {
            if (!selectedFile) return;
            if (e.target.closest("#guidelineSpeakerBtn")) return;
            guidelineCard.style.display = "none";
            if (guidelineMiniTab) guidelineMiniTab.style.display = "flex";
        });
    }

    if (dropZone) {
        dropZone.addEventListener("click", () => {
            if (selectedFile) return;
            fileInput.click();
        });
    }

    if (changeBtn) {
        changeBtn.addEventListener("click", () => {
            if (!selectedFile) return;
            selectedFile = null;
            if (previewPlayer) {
                previewPlayer.pause();
                previewPlayer.removeAttribute("src");
                previewPlayer.load();
                previewPlayer.style.display = "none";
            }
            if (scrubWrap) scrubWrap.style.display = "none";
            if (scrubber) scrubber.value = 0;
            if (currentPreviewUrl) {
                URL.revokeObjectURL(currentPreviewUrl);
                currentPreviewUrl = null;
            }
            fileInput.value = "";
            if (dropZone) dropZone.classList.remove("has-video");
            if (guidelineMiniTab) guidelineMiniTab.style.display = "none";
            if (guidelineCard) guidelineCard.style.display = "flex";
            if (placeholder) placeholder.style.display = "flex";
            statusMsg.textContent = "";
            updateButtonStates(false);
        });
    }

    fileInput.addEventListener("change", () => {
        const files = fileInput.files;
        const file = files && files.length > 0 ? files[0] : null;
        if (!file) return;

        if (file.size > MAX_VIDEO_BYTES) {
            statusMsg.style.color = "#dc2626";
            statusMsg.textContent = "Keep videos under 25 MB for fast loading.";
            fileInput.value = "";
            selectedFile = null;
            updateButtonStates(false);
            return;
        }

        selectedFile = file;
        statusMsg.textContent = "";
        if (currentPreviewUrl) URL.revokeObjectURL(currentPreviewUrl);
        currentPreviewUrl = URL.createObjectURL(file);

        if (guidelineCard) guidelineCard.style.display = "none";
        if (guidelineMiniTab) guidelineMiniTab.style.display = "flex";
        if (placeholder) placeholder.style.display = "none";
        if (dropZone) dropZone.classList.add("has-video");
        if (previewPlayer) {
            previewPlayer.src = currentPreviewUrl;
            previewPlayer.style.display = "block";
        }
        if (scrubWrap) scrubWrap.style.display = "flex";
        updateButtonStates(true);
    });

    publishBtn.addEventListener("click", async () => {
        if (!selectedFile) return;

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

        try {
            const formData = new FormData();
            formData.append("file", selectedFile);
            formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
            formData.append("folder", `retu/${user.id}`);

            const uploadEndpoint = "https://" + "https://cloudinary.com" + "/v1_1/" + CLOUDINARY_CLOUD_NAME + "/video/upload";
            const cloudRes = await fetch(uploadEndpoint, {
                method: "POST",
                body: formData
            });

            const cloudData = await cloudRes.json();

            if (!cloudRes.ok || !cloudData.secure_url) {
                throw new Error(cloudData.error?.message || "Cloudinary upload failed");
            }

            const { error: dbError } = await supabaseClient
                .from("videos")
                .insert({
                    user_id: user.id,
                    video_url: cloudData.secure_url,
                    caption: captionInput?.value?.trim() || ""
                });

            if (dbError) {
                throw new Error(`Database error: ${dbError.message}`);
            }

            statusMsg.style.color = "#16a34a";
            statusMsg.textContent = "Creation added! Returning to feed...";
            setTimeout(() => {
                window.location.href = "feed.html";
            }, 900);
        } catch (err) {
            publishBtn.disabled = false;
            publishBtn.textContent = "Add Creation";
            statusMsg.style.color = "#dc2626";
            statusMsg.textContent = `Upload failed: ${err.message}`;
        }
    });
}

document.addEventListener("DOMContentLoaded", setupCreateStudio);