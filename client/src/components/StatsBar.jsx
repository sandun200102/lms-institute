import { useEffect, useState } from 'react';
import { GraduationCap, FileText, PlayCircle, Users } from 'lucide-react';
import api from '../api';
import { useLang } from '../context/LangContext';
import Counter from './Counter';

export default function StatsBar() {
  const { t } = useLang();
  const [s, setS] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let retryTimer;
    const load = async (number = 1) => {
      setLoading(true);
      setError(false);
      setAttempt(number);
      try {
        const { data } = await api.get('/public/stats', { signal: controller.signal, timeout: 60000 });
        const values = {};
        for (const key of ['students', 'courses', 'papers', 'videos']) {
          if (data?.[key] == null || !Number.isFinite(Number(data[key])) || Number(data[key]) < 0) throw new Error('Invalid stats response');
          values[key] = Number(data[key]);
        }
        if (!controller.signal.aborted) { setS(values); setLoading(false); }
      } catch (e) {
        if (controller.signal.aborted) return;
        if (number < 3) retryTimer = setTimeout(() => load(number + 1), 3000);
        else { setError(true); setLoading(false); }
      }
    };
    load();
    return () => { controller.abort(); clearTimeout(retryTimer); };
  }, [retryKey]);

  const items = [
    [Users, s?.students, 'Students'],
    [GraduationCap, s?.courses, 'Courses'],
    [PlayCircle, s?.videos, 'Video lessons'],
    [FileText, s?.papers, 'Papers & notes'],
  ];
  return (
    <section className="bg-gradient-to-r from-brand-800 to-brand-900 text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 md:grid-cols-4">
        {items.map(([Icon, n, label], i) => (
          <div key={label} className="min-w-0">
            <div className="flex flex-col items-center text-center md:border-r md:border-white/10 md:last:border-0">
              <Icon className="mb-2 text-amber-300" size={28} />
              <div className="text-4xl font-extrabold md:text-5xl">{Number.isFinite(Number(n)) && n != null ? <Counter to={Number(n)} suffix="+" /> : <span>{error ? '—' : '…'}</span>}</div>
              <div className="mt-1 text-sm font-medium text-brand-200">{t(label)}</div>
            </div>
          </div>
        ))}
      </div>
      {loading && attempt > 1 && <p className="px-4 pb-5 text-center text-sm text-brand-100">Connecting to load counts…</p>}
      {error && <div className="px-4 pb-5 text-center text-sm text-brand-100">Counts are temporarily unavailable. <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="ml-2 underline">Retry</button></div>}
    </section>
  );
}
