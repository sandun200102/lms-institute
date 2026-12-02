import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Printer } from 'lucide-react';
import api from '../../api';
import { useLang } from '../../context/LangContext';
import { Spinner } from '../../components/Motion';

function Bars({ title, data, color = 'bg-brand-500' }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className="card break-inside-avoid p-5">
      <h3 className="mb-4 font-bold text-brand-900">{title}</h3>
      <div className="space-y-3">
        {data.map((d, i) => (
          <div key={d.name}>
            <div className="mb-1 flex justify-between text-sm"><span className="text-slate-700">{d.name}</span><b>{d.count}</b></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <motion.div className={`h-full rounded-full ${color}`} initial={{ width: 0 }} animate={{ width: `${(d.count / max) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05 }} />
            </div>
          </div>
        ))}
        {data.length === 0 && <p className="text-sm text-slate-400">No data</p>}
      </div>
    </div>
  );
}

export default function AdminReports() {
  const { t } = useLang();
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/admin/reports').then((r) => setD(r.data)); }, []);
  if (!d) return <Spinner />;
  const T = d.totals;
  const cards = [['Students', T.students], ['Class fee paid', T.paid], ['No access', T.unpaid], ['Papers', T.papers], ['Notes & materials', T.materials], ['Courses', T.courses], ['Class schedules', T.schedules], ['Messages', T.messages]];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h2 className="text-2xl font-extrabold text-brand-900">{t('Reports')}</h2>
        <button className="btn btn-outline" onClick={() => window.print()}><Printer size={18} /> Print / Save PDF</button>
      </div>
      <p className="hidden text-sm text-slate-500 print:block">Final report generated on {new Date().toLocaleString()}</p>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map(([l, n], i) => (
          <motion.div key={l} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="card p-5">
            <div className="text-3xl font-bold text-brand-700">{n}</div><div className="text-sm text-slate-500">{l}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Bars title="Students by A/L year" data={d.byYear} />
        <Bars title="Students by gender" data={d.byGender} color="bg-amber-400" />
        <Bars title="Students by province" data={d.byProvince} color="bg-emerald-500" />
        <Bars title="Top districts" data={d.byDistrict} color="bg-sky-500" />
        <div className="lg:col-span-2"><Bars title="New students – last 12 months" data={d.signups} color="bg-violet-500" /></div>
      </div>
      <p className="text-xs text-slate-400 print:hidden">Tip: export the full student list from Students → CSV.</p>
    </div>
  );
}
