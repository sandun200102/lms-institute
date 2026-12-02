import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, Info, Trash2 } from 'lucide-react';
import api, { errMsg, fmtDate } from '../../api';
import { useOptions } from '../../hooks';
import { useLang } from '../../context/LangContext';

export default function AdminAccess() {
  const { t } = useLang();
  const { years } = useOptions();
  const [rows, setRows] = useState([]);
  const [students, setStudents] = useState([]);
  const [sq, setSq] = useState('');
  const [f, setF] = useState({ scope: 'student', userId: '', alYear: '', month: new Date().toISOString().slice(0, 7) });

  const load = () => api.get('/admin/access').then((r) => setRows(r.data));
  useEffect(() => { load(); api.get('/admin/students', { params: { verified: true } }).then((r) => setStudents(r.data)); }, []);

  const list = students.filter((s) => `${s.name} ${s.indexNumber} ${s.email}`.toLowerCase().includes(sq.toLowerCase())).slice(0, 60);

  const grant = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/access', f); toast.success('Access granted'); load(); } catch (er) { toast.error(errMsg(er)); }
  };
  const revoke = async (id) => {
    if (!confirm('Revoke this access?')) return;
    try { await api.delete(`/admin/access/${id}`); toast.success('Revoked'); load(); } catch (er) { toast.error(errMsg(er)); }
  };

  const target = (a) => (a.scope === 'all' ? 'All students' : a.scope === 'year' ? `A/L ${a.alYear} students` : `${a.user?.name || 'Deleted'} (${a.user?.indexNumber || '-'})`);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-brand-900">{t('Class Access')}</h2>
      <div className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-800">
        <Info size={20} className="mt-0.5 shrink-0" />
        <p>Only students with active access can open class schedules (Zoom link, notes, papers). Access automatically ends at the <b>end of the selected month</b>. Give access to one student, one A/L year, or everyone.</p>
      </div>

      <form onSubmit={grant} className="card grid gap-4 p-5 md:grid-cols-4">
        <div>
          <label className="label">Give access to</label>
          <select className="input" value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value })}>
            <option value="student">One student</option><option value="year">A/L year group</option><option value="all">All students</option>
          </select>
        </div>
        {f.scope === 'student' && (
          <div className="md:col-span-2">
            <label className="label">Student</label>
            <input className="input mb-2" placeholder="Search name / index…" value={sq} onChange={(e) => setSq(e.target.value)} />
            <select className="input" required value={f.userId} onChange={(e) => setF({ ...f, userId: e.target.value })} size={4}>
              {list.map((s) => <option key={s._id} value={s._id}>{s.indexNumber} – {s.name}{s.hasAccess ? ' ✔' : ''}</option>)}
            </select>
          </div>
        )}
        {f.scope === 'year' && (
          <div><label className="label">A/L Year</label><select className="input" required value={f.alYear} onChange={(e) => setF({ ...f, alYear: e.target.value })}><option value="">Select</option>{years.map((y) => <option key={y}>{y}</option>)}</select></div>
        )}
        <div><label className="label">Month (ends on its last day)</label><input type="month" className="input" required value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })} /></div>
        <div className="flex items-end"><button className="btn btn-primary w-full"><CalendarClock size={18} /> Grant access</button></div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50"><tr>{['Given to', 'Scope', 'Expires', 'Status', 'By'].map((h) => <th key={h} className="th">{h}</th>)}<th className="th" /></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((a) => {
              const active = new Date(a.expiresAt) > new Date();
              return (
                <tr key={a._id}>
                  <td className="td font-semibold">{target(a)}</td>
                  <td className="td capitalize">{a.scope}</td>
                  <td className="td">{fmtDate(a.expiresAt)}</td>
                  <td className="td">{active ? <span className="badge bg-emerald-50 text-emerald-700">Active</span> : <span className="badge bg-slate-100 text-slate-500">Expired</span>}</td>
                  <td className="td text-slate-500">{a.grantedBy}</td>
                  <td className="td text-right"><button className="btn btn-danger btn-sm" onClick={() => revoke(a._id)}><Trash2 size={15} /></button></td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-slate-500">No access records yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
