import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';

/** Number that counts up from 0 every time it scrolls into view */
export default function Counter({ to = 0, duration = 1800, suffix = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: false, amount: 0.5 });
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) { setN(0); return; }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); // ease-out
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);

  return <span ref={ref}>{n.toLocaleString()}{suffix}</span>;
}
