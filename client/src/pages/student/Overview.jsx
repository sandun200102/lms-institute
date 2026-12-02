import { levelLabel } from '../../levels';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, BadgeCheck, CalendarDays, FolderOpen, Lock, NotebookText } from 'lucide-react';
import api, { fmtDate } from '../../api';
import { useLang } from '../../context/LangContext';
import { Spinner } from '../../components/Motion';
import RankCards from '../../components/RankCards';
import Avatar from '../../components/Avatar';
import MarksChart from '../../components/MarksChart';


export default function StudentOverview() {
  const { t } = useLang();
  const [d, setD] = useState(null);
  const [marks, setMarks] = useState(null);
  const [rank, setRank] = useState(null);
  useEffect(() => { api.get('/student/dashboard').then((r) => setD(r.data)); api.get('/student/marks').then((r) => setMarks(r.data)).catch(() => {}); api.get('/student/ranking').then((r) => setRank(r.data)).catch(() => {}); }, []);
  if (!d) return <Spinner />;
  const { user, access, counts, upcoming } = d;

  const stats = [
    [CalendarDays, 'Class Schedule', counts.schedules, '/student/schedules', 'bg-brand-50 text-brand-600'],
    [NotebookText, 'Notes', counts.notes, '/student/notes', 'bg-amber-50 text-amber-600'],
    [FolderOpen, 'Materials', counts.materials, '/student/materials', 'bg-emerald-50 text-emerald-600'],
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Profile banner: stacks on phones (photo + name, then fee status), one row on larger screens */}
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 to-brand-900 p-4 text-white sm:rounded-3xl sm:p-6 md:p-8">
        <span className="pointer-events-none absolute -right-2 -top-6 hidden animate-float text-[120px] font-bold text-white/5 sm:block md:text-[160px]">∫</span>
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Avatar src={user.image} name={user.name} className="h-16 w-16 sm:h-20 sm:w-20" text="text-2xl sm:text-3xl" rounded="rounded-2xl" fallback="bg-white/20 text-white" ring="ring-4 ring-white/30" />
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-xl font-bold leading-tight sm:text-2xl">{user.name}</h2>
              <p className="mt-1 text-sm text-brand-200 sm:text-base">
                <span className="block sm:inline">{t('Index Number')}: <b className="break-all text-amber-300">{user.indexNumber}</b></span>
                <span className="hidden sm:inline"> · </span>
                <span className="block sm:inline">{levelLabel(user.entryLevel, user.alYear)}</span>
              </p>
              <p className="break-words text-xs text-brand-200 sm:text-sm">{[user.school, user.district].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
          {access.active ? (
            <div className="w-full shrink-0 rounded-2xl bg-emerald-400/20 px-4 py-3 text-sm sm:w-auto"><div className="flex items-center gap-2 font-semibold text-emerald-300"><BadgeCheck size={18} className="shrink-0" /> {t('Class fee paid')}</div><div className="text-brand-100">until {fmtDate(access.expiresAt)}</div></div>
          ) : (
            <div className="w-full shrink-0 rounded-2xl bg-red-400/20 px-4 py-3 text-sm sm:w-auto"><div className="flex items-center gap-2 font-semibold text-red-200"><Lock size={18} className="shrink-0" /> {t('Class fee not paid')}</div><div className="text-brand-100">Contact admin to unlock classes</div></div>
          )}
        </div>
      </motion.div>

      {/* Counters: three compact tiles side by side on phones */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        {stats.map(([Icon, label, n, to, cls], i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="min-w-0">
            <Link to={to} className="card card-hover flex h-full flex-col items-start gap-2 p-3 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl sm:h-12 sm:w-12 ${cls}`}><Icon size={20} /></div>
              <div className="min-w-0"><div className="text-xl font-bold text-brand-900 sm:text-2xl">{n}</div><div className="break-words text-xs leading-tight text-slate-500 sm:text-sm">{t(label)}</div></div>
            </Link>
          </motion.div>
        ))}
      </div>

      {d.whatsappGroupLink && <a href={d.whatsappGroupLink} target="_blank" rel="noreferrer" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-600 p-5 text-white shadow-lg"><span><b className="text-lg">Join WhatsApp</b><span className="mt-1 block text-sm text-emerald-50">Join your A/L {user.alYear} class group for updates.</span></span><span className="rounded-xl bg-white/20 px-4 py-2 font-semibold">Join WhatsApp →</span></a>}
      {marks && <MarksChart papers={marks.papers} />}
      <RankCards data={rank} />

      {marks && (
        <div className="card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-lg font-bold text-brand-900"><Award size={20} className="text-brand-600" /> {t('Latest marks')}</h3>
            <Link to="/student/marks" className="text-sm font-semibold text-brand-600 hover:underline">{t('View all marks')} →</Link>
          </div>
          {marks.papers.length === 0 ? <p className="text-sm text-slate-500">{t('No marks yet. Marks appear here once your teacher marks your papers.')}</p> : (
            <div className="divide-y divide-slate-100">
              {marks.papers.slice(0, 3).map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0"><div className="break-words font-semibold text-brand-900">{p.title}</div><div className="text-sm text-slate-500">{p.part === 'applied' ? 'Applied' : 'Pure'} · {fmtDate(p.markedAt)}</div></div>
                  <div className="shrink-0 text-right"><div className="text-xl font-bold text-brand-700">{p.marks}<span className="text-sm font-normal text-slate-400"> / {p.totalMarks}</span></div><div className="text-xs text-slate-500">{p.percent}%</div></div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="card p-4 sm:p-5">
        <h3 className="mb-4 text-lg font-bold text-brand-900">{t('Upcoming classes')}</h3>
        {upcoming.length === 0 ? <p className="text-sm text-slate-500">—</p> : (
          <div className="divide-y divide-slate-100">
            {upcoming.map((s) => (
              <Link key={s._id} to={access.active ? `/student/schedules/${s._id}` : '/student/schedules'} className="flex items-center justify-between gap-3 py-3 transition hover:translate-x-1">
                <div className="min-w-0"><div className="break-words font-semibold text-brand-900">{s.title}</div><div className="text-sm text-slate-500">{fmtDate(s.date)} {s.time && `· ${s.time}`}</div></div>
                {!access.active && <Lock size={16} className="shrink-0 text-slate-400" />}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
