const GUIDELINE_TEXT = "Please follow our strict Community Guidelines. Do not post any sexual, copyrighted, or abusive content on this platform. We are aiming for original and positive content.";

function initGuidelineSpeaker() {
    const speakerBtn = Array.from(document.querySelectorAll("button, div, span")).find((el) => {
        const txt = (el.textContent || "").trim();
        return txt.startsWith("Speaker") && txt.length < 25;
    });

    if (!speakerBtn || speakerBtn.dataset.speakerWired) return;
    speakerBtn.dataset.speakerWired = "true";
    speakerBtn.style.cursor = "pointer";

    let isSpeaking = false;

    speakerBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!("speechSynthesis" in window)) {
            alert(GUIDELINE_TEXT);
            return;
        }

        // If already speaking, tap again to stop cleanly
        if (isSpeaking || window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            isSpeaking = false;
            speakerBtn.style.opacity = "1";
            return;
        }

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(GUIDELINE_TEXT);
        utterance.lang = "en-US";
        utterance.rate = 0.96;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
            isSpeaking = true;
            speakerBtn.style.opacity = "0.7";
        };

        utterance.onend = () => {
            isSpeaking = false;
            speakerBtn.style.opacity = "1";
        };

        utterance.onerror = () => {
            isSpeaking = false;
            speakerBtn.style.opacity = "1";
        };

        window.speechSynthesis.speak(utterance);
    });

    // Stop voice cleanly if user leaves post.html
    window.addEventListener("beforeunload", () => {
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGuidelineSpeaker);
} else {
    initGuidelineSpeaker();
}