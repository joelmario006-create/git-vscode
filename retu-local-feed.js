/* retu-local-feed.js — Injects your real Cloudinary videos into slides when Supabase API is paused (Dec 27 – Jan 7) */
(function () {
  const CLOUD_BASE = 'https://' + 'res' + '.' + 'cloudinary' + '.com/ofdzxqbj/video/upload/';

  // Real videos from your Cloudinary Media Library
  const CLIPS = [
    { file: '1797965930885.mp4', user: 'veltix_arijames', caption: 'Watch full video😎', date: 'Dec 14' },
    { file: '1797181303485.mp4', user: 'veltix_arijames', caption: 'Finally no school😎', date: 'Dec 13' },
    { file: '1797014797089.mp4', user: 'veltix_arijames', caption: 'One of my older videos', date: 'Dec 13' }
  ];

  function hydrateEmptyVideos() {
    const videos = Array.from(document.querySelectorAll('div.video-slide video'));
    if (!videos.length) return;

    videos.forEach((video, i) => {
      const currentSrc = video.getAttribute('src') || video.src || '';
      const clip = CLIPS[i % CLIPS.length];
      const targetUrl = CLOUD_BASE + clip.file;

      // Only replace if empty, pointing to paused supabase.co, or broken
      if (!currentSrc || currentSrc.includes('supabase.co') || video.networkState === 3) {
        video.setAttribute('src', targetUrl);
        video.src = targetUrl;
        video.setAttribute('playsinline', '');
        video.setAttribute('loop', '');
        video.muted = i !== 0; // Unmute first video on tap, keep others muted until scrolled
        video.load();
        if (i === 0) {
          video.play().catch(() => {
            video.muted = true;
            video.play().catch(() => {});
          });
        }
      }
    });
  }

  // Run after page loads and whenever slides are rendered
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(hydrateEmptyVideos, 600);
    setTimeout(hydrateEmptyVideos, 1800);
  });

  const observer = new MutationObserver(() => hydrateEmptyVideos());
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();