import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, CalendarDays, FileText, GraduationCap, Mail, Users, UserCheck } from 'lucide-react';
import api, { fmtDate } from '../../api';
import { Spinner } from '../../components/Motion';

export default function AdminOverview() {
  const [s, setS] = useState(null);
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    api.get('/admin/stats').then((r) => setS(r.data));
    api.get('/admin/logs', { params: { limit: 8 } }).then((r) => setLogs(r.data));
  }, []);
  if (!s) return <Spinner />;

  const cards = [
    [Users, 'Total Students', s.students, 'bg-brand-50 text-brand-600'],
    [UserCheck, 'Verified', s.verified, 'bg-emerald-50 text-emerald-600'],
    [BadgeCheck, 'Class fee access (active)', s.withAccess, 'bg-amber-50 text-amber-600'],
    [CalendarDays, 'Class schedules', s.schedules, 'bg-sky-50 text-sky-600'],
    [FileText, 'Papers', s.papers, 'bg-rose-50 text-rose-600'],
    [GraduationCap, 'Courses', s.courses, 'bg-violet-50 text-violet-600'],
    [Mail, 'Messages', s.messages, 'bg-slate-100 text-slate-600'],
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([Icon, label, n, cls], i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card card-hover flex items-center gap-4 p-5">
            <div className={`grid h-12 w-12 place-items-center rounded-xl ${cls}`}><Icon /></div>
            <div><div className="text-2xl font-bold text-brand-900">{n}</div><div className="text-sm text-slate-500">{label}</div></div>
          </motion.div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-brand-900">Recent students</h3>
          <div className="divide-y divide-slate-100">
            {s.recent.map((u) => (
              <div key={u._id} className="flex items-center justify-between py-2.5 text-sm"><div><b>{u.name}</b><div className="font-mono text-xs text-slate-400">{u.indexNumber}</div></div><span className="text-slate-400">{fmtDate(u.createdAt)}</span></div>
            ))}
            {s.recent.length === 0 && <p className="text-sm text-slate-400">No students yet</p>}
          </div>
        </div>
        <div className="card p-5">
          <h3 className="mb-3 font-bold text-brand-900">Recent activity</h3>
          <div className="divide-y divide-slate-100">
            {logs.map((l) => (
              <div key={l._id} className="py-2.5 text-sm"><b>{l.userName}</b> <span className="text-slate-500">{l.action}</span> {l.entity} <span className="text-slate-400">{l.detail}</span></div>
            ))}
            {logs.length === 0 && <p className="text-sm text-slate-400">No activity yet</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
