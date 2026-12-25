/* retu-cloudinary-fix.js — Automatically redirects any old supabase.co video URL to Cloudinary */
(function () {
  const CLOUD_BASE = 'https://' + 'res' + '.' + 'cloudinary' + '.com/ofdzxqbj/video/upload/';

  function fixVideoSrc(el) {
    if (!el) return;
    const rawSrc = el.getAttribute('src') || el.src || '';
    if (rawSrc.includes('supabase.co') && rawSrc.includes('.mp4')) {
      const filename = rawSrc.split('/').pop().split('?')[0];
      const cleanUrl = CLOUD_BASE + filename;
      el.setAttribute('src', cleanUrl);
      el.src = cleanUrl;
      if (el.tagName === 'VIDEO') {
        el.load();
      } else if (el.parentElement && el.parentElement.tagName === 'VIDEO') {
        el.parentElement.load();
      }
    }
  }

  function scanAllVideos() {
    document.querySelectorAll('video, video source').forEach(fixVideoSrc);
  }

  window.addEventListener('DOMContentLoaded', scanAllVideos);
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((m) => {
      if (m.type === 'attributes' && m.attributeName === 'src') {
        fixVideoSrc(m.target);
      }
      m.addedNodes.forEach((node) => {
        if (node.nodeType === 1) {
          if (node.matches && node.matches('video, source')) fixVideoSrc(node);
          node.querySelectorAll && node.querySelectorAll('video, source').forEach(fixVideoSrc);
        }
      });
    });
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src']
  });
})();