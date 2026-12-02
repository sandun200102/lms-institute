import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import api, { fmtDateTime } from '../../api';
import { useLang } from '../../context/LangContext';
import { Spinner } from '../../components/Motion';

const colors = { create: 'bg-emerald-50 text-emerald-700', update: 'bg-sky-50 text-sky-700', delete: 'bg-red-50 text-red-600', login: 'bg-slate-100 text-slate-600' };

export default function AdminHistory() {
  const { t } = useLang();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const load = () => api.get('/admin/logs').then((r) => setRows(r.data));
  useEffect(() => { load(); }, []);
  if (!rows) return <Spinner />;
  const list = rows.filter((r) => `${r.userName} ${r.action} ${r.entity} ${r.detail}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-brand-900">{t('History')}</h2>
        <div className="flex gap-2">
          <input className="input w-60" placeholder={t('Search')} value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn btn-outline" onClick={load}><RefreshCw size={18} /></button>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50"><tr>{['When', 'Who', 'Action', 'Section', 'Details'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((r) => (
              <tr key={r._id}>
                <td className="td whitespace-nowrap text-slate-500">{fmtDateTime(r.createdAt)}</td>
                <td className="td font-semibold">{r.userName}</td>
                <td className="td"><span className={`badge ${colors[r.action] || 'bg-brand-50 text-brand-700'}`}>{r.action}</span></td>
                <td className="td">{r.entity}</td>
                <td className="td text-slate-600">{r.detail}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-slate-500">No history</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
