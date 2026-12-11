function isPhoneScreen() {
    return window.innerWidth <= 599 && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
}

if (isPhoneScreen()) {
    const style = document.createElement("style");
    style.id = "retuPhoneStrictScrollStyle";
    style.textContent = `
        .scroll-container {
            scroll-snap-type: none !important;
            overscroll-behavior-y: contain !important;
            scroll-behavior: auto !important;
        }
    `;
    document.head.appendChild(style);

    let touchStartY = 0;
    let startSlideIndex = 0;
    let isAnimating = false;

    const smoothGlideTo = (scroller, targetTop, duration = 260) => {
        const startTop = scroller.scrollTop;
        const distance = targetTop - startTop;
        if (Math.abs(distance) < 2) {
            scroller.scrollTop = targetTop;
            isAnimating = false;
            return;
        }

        const startTime = performance.now();
        isAnimating = true;

        const step = (now) => {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            // Smooth cubic ease-out (glides cleanly to a stop with zero bounce)
            const ease = 1 - Math.pow(1 - progress, 3);
            scroller.scrollTop = startTop + distance * ease;

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                scroller.scrollTop = targetTop;
                isAnimating = false;
            }
        };

        requestAnimationFrame(step);
    };

    const attachStrictSwipe = () => {
        const scroller = document.querySelector(".scroll-container");
        if (!scroller || scroller.dataset.strictOneScroll === "true") return;

        scroller.dataset.strictOneScroll = "true";

        scroller.addEventListener(
            "touchstart",
            (e) => {
                if (isAnimating || e.touches.length !== 1) return;
                const slides = scroller.querySelectorAll(".video-slide");
                if (slides.length === 0) return;

                const slideHeight = slides[0].offsetHeight || window.innerHeight;
                touchStartY = e.touches[0].clientY;
                startSlideIndex = Math.round(scroller.scrollTop / slideHeight);
            },
            { passive: true }
        );

        scroller.addEventListener(
            "touchend",
            (e) => {
                if (isAnimating || e.changedTouches.length !== 1) return;

                const slides = scroller.querySelectorAll(".video-slide");
                if (slides.length === 0) return;

                const slideHeight = slides[0].offsetHeight || window.innerHeight;
                const touchEndY = e.changedTouches[0].clientY;
                const deltaY = touchStartY - touchEndY;

                let targetIndex = startSlideIndex;
                if (deltaY > 40) {
                    targetIndex = Math.min(slides.length - 1, startSlideIndex + 1);
                } else if (deltaY < -40) {
                    targetIndex = Math.max(0, startSlideIndex - 1);
                }

                // Kill native momentum overshoot immediately and glide cleanly to exact slide
                scroller.style.overflowY = "hidden";
                smoothGlideTo(scroller, targetIndex * slideHeight, 260);
                setTimeout(() => {
                    scroller.style.overflowY = "scroll";
                }, 270);
            },
            { passive: true }
        );
    };

    attachStrictSwipe();
    setInterval(attachStrictSwipe, 500);
}