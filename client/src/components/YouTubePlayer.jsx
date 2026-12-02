import { useEffect, useRef } from 'react';

// Loads the YouTube IFrame API once for the whole app
let apiPromise;
const loadApi = () => {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(s);
    });
  }
  return apiPromise;
};

/** Plays a YouTube video inside the site. Starts automatically, calls onEnded when it finishes. */
export default function YouTubePlayer({ videoId, autoplay = true, onEnded, onError }) {
  const box = useRef(null);
  const cb = useRef({});
  cb.current = { onEnded, onError };

  useEffect(() => {
    let player;
    let dead = false;
    loadApi().then((YT) => {
      if (dead || !box.current) return;
      const el = document.createElement('div');
      box.current.innerHTML = '';
      box.current.appendChild(el);
      player = new YT.Player(el, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: { autoplay: autoplay ? 1 : 0, rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: (e) => { if (autoplay) e.target.playVideo(); },
          onStateChange: (e) => { if (e.data === YT.PlayerState.ENDED) cb.current.onEnded?.(); },
          onError: () => cb.current.onError?.(),
        },
      });
    });
    return () => { dead = true; try { player?.destroy(); } catch { /* ignore */ } };
  }, [videoId, autoplay]);

  return <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-lg [&_iframe]:h-full [&_iframe]:w-full"><div ref={box} className="h-full w-full" /></div>;
}
