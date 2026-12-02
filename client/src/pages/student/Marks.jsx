import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, BadgeCheck, GraduationCap, PenLine, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import MarksChart from '../../components/MarksChart';
import api, { fmtDate } from '../../api';
import { useLang } from '../../context/LangContext';
import { Empty, Spinner } from '../../components/Motion';

export const pctColor = (p) => (p >= 75 ? 'bg-emerald-500' : p >= 50 ? 'bg-amber-400' : p >= 35 ? 'bg-orange-400' : 'bg-red-500');

export function Bar({ percent }) {
  return <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-all duration-700 ${pctColor(percent)}`} style={{ width: `${Math.min(percent, 100)}%` }} /></div>;
}

export default function Marks() {
  const { t } = useLang();
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/student/marks').then((r) => setD(r.data)); }, []);
  if (!d) return <Spinner />;

  const stats = [
    [PenLine, 'Papers marked', d.papers.length, 'bg-brand-50 text-brand-600'],
    [TrendingUp, 'Average', d.average == null ? '—' : `${d.average}%`, 'bg-emerald-50 text-emerald-600'],
    [GraduationCap, 'Courses completed', d.courses.filter((c) => c.completed).length, 'bg-amber-50 text-amber-600'],
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-brand-900">{t('My Marks')}</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([Icon, label, v, cls], i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="card flex items-center gap-4 p-5">
            <div className={`grid h-12 w-12 place-items-center rounded-xl ${cls}`}><Icon /></div>
            <div><div className="text-2xl font-bold text-brand-900">{v}</div><div className="text-sm text-slate-500">{t(label)}</div></div>
          </motion.div>
        ))}
      </div>

      <MarksChart papers={d.papers} />
      {/* Write Paper marks */}
      <div className="card p-5">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-brand-900"><Award size={20} className="text-brand-600" /> {t('Write Paper marks')}</h3>
        {d.papers.length === 0 ? <Empty>{t('No marks yet. Marks appear here once your teacher marks your papers.')}</Empty> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr>{['Paper', 'Part', 'Marks', '%', 'Date'].map((h) => <th key={h} className="th">{t(h)}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {d.papers.map((p) => (
                  <tr key={p._id}>
                    <td className="td font-semibold text-brand-900">{p.title}{p.late && <span className="badge ml-2 bg-amber-50 text-amber-700">Late</span>}</td>
                    <td className="td">{p.part === 'applied' ? 'Applied' : 'Pure'}</td>
                    <td className="td whitespace-nowrap font-bold text-brand-700">{p.marks} <span className="font-normal text-slate-400">/ {p.totalMarks}</span></td>
                    <td className="td min-w-[120px]"><div className="mb-1 text-xs font-semibold">{p.percent}%</div><Bar percent={p.percent} /></td>
                    <td className="td whitespace-nowrap text-slate-500">{fmtDate(p.markedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Link to="/student/write-papers" className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:underline">{t('Write Papers')} →</Link>
      </div>

      {/* Course quiz marks */}
      <div className="card p-5">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-brand-900"><GraduationCap size={20} className="text-brand-600" /> {t('Course quiz marks')}</h3>
        {d.courses.length === 0 ? <Empty>{t('No course quizzes completed yet.')}</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {d.courses.map((c) => (
              <Link key={c._id} to={`/student/courses/${c._id}`} className="rounded-xl border border-slate-200 p-4 transition hover:border-brand-400">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-brand-900">{c.title}</div>
                  {c.completed ? <span className="badge bg-emerald-100 text-emerald-700"><BadgeCheck size={12} /> {t('Completed')}</span> : <span className="badge bg-slate-100 text-slate-600">{c.done}/{c.count}</span>}
                </div>
                {c.total > 0 && <><div className="mt-2 text-xl font-bold text-brand-700">{c.score} <span className="text-sm font-normal text-slate-400">/ {c.total} ({c.percent}%)</span></div><div className="mt-2"><Bar percent={c.percent} /></div></>}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
