import { levelLabel } from '../../levels';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { CalendarDays, Clock, Lock, PlayCircle, Unlock } from 'lucide-react';
import api, { fileUrl, fmtDate } from '../../api';
import { useLang } from '../../context/LangContext';
import { Empty, Spinner } from '../../components/Motion';
import MathText from '../../components/MathText';

export default function StudentSchedules() {
  const { t } = useLang();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/student/schedules').then((r) => setD(r.data)); }, []);
  if (!d) return <Spinner />;

  const open = (s) => {
    if (d.locked) return toast.error('Class fee not paid for this month. Please contact the admin.');
    nav(`/student/schedules/${s._id}`);
  };

  return (
    <div>
      <h2 className="mb-5 text-2xl font-extrabold text-brand-900">{t('Class Schedule')}</h2>
      {d.schedules.length === 0 ? <Empty>No classes scheduled yet</Empty> : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {d.schedules.map((s, i) => (
            <motion.button
              key={s._id}
              onClick={() => open(s)}
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
              whileHover={{ y: -6 }} whileTap={{ scale: 0.98 }}
              className="card group overflow-hidden text-left hover:shadow-xl hover:shadow-brand-600/15"
            >
              <div className="relative h-44 overflow-hidden bg-gradient-to-br from-brand-600 to-brand-900">
                {s.image ? <img src={fileUrl(s.image)} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" /> : <span className="absolute inset-0 grid place-items-center text-7xl font-bold text-white/20">∑</span>}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <span className={`badge absolute right-3 top-3 ${d.locked ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'}`}>
                  {d.locked ? <Lock size={12} /> : <Unlock size={12} />} {d.locked ? t('Locked') : t('Open')}
                </span>
                {(s.entryLevel || s.alYear) && <span className="badge absolute left-3 top-3 bg-white/90 text-brand-700">{levelLabel(s.entryLevel, s.alYear)}</span>}
              </div>
              <div className="p-5">
                <h3 className="text-lg font-bold text-brand-900">{s.title}</h3>
                {s.subject && <p className="mt-1 text-sm text-slate-600">{[s.subject, s.teacherName].filter(Boolean).join(' · ')}</p>}
                {s.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600"><MathText>{s.description}</MathText></p>}
                <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-500">
                  {s.date && <span className="flex items-center gap-1"><CalendarDays size={15} /> {fmtDate(s.date)}</span>}
                  {s.time && <span className="flex items-center gap-1"><Clock size={15} /> {s.time}</span>}
                  {s.hasRecording && <span className="flex items-center gap-1 font-semibold text-emerald-600"><PlayCircle size={15} /> {t('Recording')}</span>}
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
