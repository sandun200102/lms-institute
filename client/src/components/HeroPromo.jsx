import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import api, { fileUrl } from '../api';

// Auto-sliding posters on the right side of the hero. Managed from Admin > Website > Ad.
export default function HeroPromo() {
  const [slides, setSlides] = useState([]);
  const [i, setI] = useState(0);
  const [closed, setClosed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => { api.get('/public/promos').then((r) => setSlides(r.data)).catch(() => {}); }, []);
  const n = slides.length;

  useEffect(() => {
    if (n < 2 || paused || closed) return undefined;
    const id = setInterval(() => setI((p) => (p + 1) % n), 4000);
    return () => clearInterval(id);
  }, [n, paused, closed, i]);

  if (!n || closed) return null;
  const s = slides[i % n];
  const img = <img src={fileUrl(s.image)} alt={s.title || ''} className="h-full w-full object-cover" draggable={false} />;
  const external = /^https?:\/\//i.test(s.link || '');

  return (
    <div
      className="absolute right-16 top-1/2 z-10 hidden w-64 -translate-y-1/2 lg:block xl:w-72 2xl:w-80"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-brand-800 shadow-2xl ring-1 ring-white/25">
        <AnimatePresence mode="wait">
          <motion.div key={s._id || i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.5 }} className="absolute inset-0">
            {s.link
              ? (external
                ? <a href={s.link} target="_blank" rel="noreferrer" className="block h-full w-full">{img}</a>
                : <Link to={s.link} className="block h-full w-full">{img}</Link>)
              : img}
          </motion.div>
        </AnimatePresence>

        {s.title && <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-8 pt-10 text-sm font-semibold text-white">{s.title}</div>}

        <button type="button" aria-label="Close" title="Close" onClick={() => setClosed(true)}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/80"><X size={16} /></button>

        {n > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {slides.map((_, k) => <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={`h-2 rounded-full transition-all duration-500 ${k === i % n ? 'w-6 bg-amber-400' : 'w-2 bg-white/60'}`} />)}
          </div>
        )}
      </div>
    </div>
  );
}
