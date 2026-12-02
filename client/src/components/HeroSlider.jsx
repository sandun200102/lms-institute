import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api, { fileUrl } from '../api';
import { useLang } from '../context/LangContext';
import HeroPromo from './HeroPromo';

const defaults = [
  { title: 'Tuition classes from Grade 1 to A/L', subtitle: 'Find teachers, lessons and study resources for your grade.' },
  { title: 'Past Papers & Model Papers', subtitle: 'Download papers by category and practise every day' },
  { title: 'Learn Anywhere with Zoom', subtitle: 'Live classes, recordings and notes right from your dashboard' },
];
const symbols = ['∑', '∫', 'π', '√', '∞', 'Δ', 'θ', 'x²', 'dy/dx'];

// true on phone-sized screens (below Tailwind's `md` breakpoint)
function useIsMobile(query = '(max-width: 767px)') {
  const [m, setM] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const on = (e) => setM(e.matches);
    setM(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [query]);
  return m;
}

export default function HeroSlider() {
  const { t } = useLang();
  const [slides, setSlides] = useState([]);
  const [mobileSlides, setMobileSlides] = useState([]);
  const [i, setI] = useState(0);
  const [failedVideo, setFailedVideo] = useState(null);
  const touchX = useRef(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    api.get('/public/slides').then((r) => setSlides(r.data)).catch(() => {});
    api.get('/public/mobile-slides').then((r) => setMobileSlides(r.data)).catch(() => {});
  }, []);

  // Phones use the images uploaded in Admin > Mobile Hero Images (when there are any); everything else uses the normal hero slides
  const useMobileSet = isMobile && mobileSlides.length > 0;
  const list = useMobileSet ? mobileSlides : slides.length ? slides : defaults;
  const n = list.length;

  const activeVideo = list[i % n]?.video;
  useEffect(() => {
    if (activeVideo && failedVideo !== activeVideo) return undefined;
    const id = setInterval(() => setI((p) => (p + 1) % n), 5500);
    return () => clearInterval(id);
  }, [n, i, activeVideo, failedVideo]);

  const s = list[i % n];
  // a mobile image without a heading is shown as a clean full picture (no overlay, text or buttons)
  const showText = !useMobileSet || !!s.title;
  const prev = () => setI((i - 1 + n) % n);
  const next = () => setI((i + 1) % n);

  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touchX.current == null || n < 2) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
  };

  return (
    <section
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative h-screen supports-[height:100svh]:h-[100svh] min-h-[585px] w-full overflow-hidden bg-brand-900 text-white"
    >
      <AnimatePresence>
        <motion.div
          key={`${useMobileSet ? 'm' : 'd'}-${i}`}
          initial={{ opacity: 0, scale: 1.12 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.3, ease: 'easeOut' }}
          className="absolute inset-0 bg-cover bg-center"
          style={s.image
            ? { backgroundImage: `url(${fileUrl(s.image)})` }
            : { backgroundImage: 'linear-gradient(135deg,#1e1b4b 0%,#3730a3 55%,#6366f1 100%)' }}
        />
      </AnimatePresence>

      {s.video && failedVideo !== s.video && (
        <video key={s.video} src={fileUrl(s.video)} poster={s.image ? fileUrl(s.image) : undefined}
          autoPlay muted playsInline loop={n === 1} preload="metadata" aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          onEnded={() => { if (n > 1) next(); }}
          onError={() => setFailedVideo(s.video)} />
      )}

      {showText && (
        <div className={isMobile
          ? 'absolute inset-0 bg-gradient-to-b from-brand-900/90 via-brand-900/45 to-transparent'
          : 'absolute inset-0 bg-gradient-to-r from-brand-900/90 via-brand-900/60 to-transparent'} />
      )}

      {/* Keep the symbols mounted above every image/video, including mobile-only slides. */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
        {symbols.map((sym, k) => (
          <span
            key={sym}
            className="pointer-events-none absolute select-none animate-float font-bold text-white/25 md:text-white/10"
            style={{ left: `${(k * 11 + 6) % 88}%`, top: `${(k * 23 + 8) % 80 + 5}%`, fontSize: `${isMobile ? 28 + (k % 4) * 12 : 40 + (k % 4) * 22}px`, animationDelay: `${k * -0.8}s` }}
          >
            {sym}
          </span>
        ))}
      </div>

      {showText && (
        <div className={`relative z-20 mx-auto flex h-full max-w-7xl px-5 sm:px-6 lg:px-8 ${isMobile ? 'items-center pb-12 pt-24 text-left' : 'items-center pt-16'}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${useMobileSet ? 'm' : 'd'}-${i}`}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              transition={{ duration: 0.7 }}
              className="max-w-2xl"
            >
              {!useMobileSet && (
                <span className="mb-4 inline-block rounded-full bg-amber-400/20 px-4 py-1 text-sm font-semibold text-amber-300">
                  Grade 1–11 · O/L · A/L
                </span>
              )}
              <h1 className="break-words text-[1.75rem] font-extrabold leading-tight min-[400px]:text-4xl md:text-6xl">{t(s.title)}</h1>
              <p className="mt-3 text-base text-brand-100 sm:mt-5 sm:text-lg md:text-xl">{t(s.subtitle || '')}</p>
              <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
                <Link to="/signup" className="btn btn-accent flex-1 sm:flex-none">{t('Join Now')}</Link>
                <Link to="/courses" className="btn flex-1 border border-white/40 text-white hover:bg-white/10 sm:flex-none">{t('View Courses')}</Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      <HeroPromo />

      {n > 1 && (
        <>
          <button onClick={prev} aria-label="Previous slide" className="absolute left-3 top-1/2 z-30 hidden -translate-y-1/2 rounded-full bg-white/10 p-2 backdrop-blur transition hover:bg-white/25 md:block"><ChevronLeft /></button>
          <button onClick={next} aria-label="Next slide" className="absolute right-3 top-1/2 z-30 hidden -translate-y-1/2 rounded-full bg-white/10 p-2 backdrop-blur transition hover:bg-white/25 md:block"><ChevronRight /></button>
          <div className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 gap-2">
            {list.map((_, k) => (
              <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={`h-2.5 rounded-full transition-all duration-500 ${k === i % n ? 'w-8 bg-amber-400' : 'w-2.5 bg-white/50'}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
