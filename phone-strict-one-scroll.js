function isPhoneScreen() {
    return window.innerWidth <= 599 && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
}

if (isPhoneScreen()) {
    const style = document.createElement("style");
    style.id = "retuPhoneStrictScrollStyle";
    style.textContent = `
        .scroll-container {
            scroll-snap-type: y mandatory !important;
            overscroll-behavior-y: contain !important;
            scroll-behavior: smooth !important;
        }
        .video-slide {
            scroll-snap-align: start !important;
            scroll-snap-stop: always !important;
        }
    `;
    document.head.appendChild(style);

    let touchStartY = 0;
    let isLocked = false;

    const attachStrictSwipe = () => {
        const scroller = document.querySelector(".scroll-container");
        if (!scroller || scroller.dataset.strictOneScroll === "true") return;

        scroller.dataset.strictOneScroll = "true";

        scroller.addEventListener(
            "touchstart",
            (e) => {
                if (e.touches.length !== 1) return;
                touchStartY = e.touches[0].clientY;
            },
            { passive: true }
        );

        scroller.addEventListener(
            "touchend",
            (e) => {
                if (isLocked || e.changedTouches.length !== 1) return;

                const touchEndY = e.changedTouches[0].clientY;
                const deltaY = touchStartY - touchEndY;

                // Ignore tiny taps; trigger strictly 1 slide step on intentional swipes (> 45px)
                if (Math.abs(deltaY) < 45) return;

                const slides = Array.from(scroller.querySelectorAll(".video-slide"));
                if (slides.length === 0) return;

                const slideHeight = slides[0].offsetHeight || window.innerHeight;
                const currentIndex = Math.round(scroller.scrollTop / slideHeight);
                const direction = deltaY > 0 ? 1 : -1;
                const targetIndex = Math.max(0, Math.min(slides.length - 1, currentIndex + direction));

                isLocked = true;
                scroller.scrollTo({
                    top: targetIndex * slideHeight,
                    behavior: "smooth"
                });

                setTimeout(() => {
                    isLocked = false;
                }, 420);
            },
            { passive: true }
        );
    };

    attachStrictSwipe();
    setInterval(attachStrictSwipe, 500);
}