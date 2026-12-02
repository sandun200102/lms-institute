import { levelLabel, levels } from '../../levels';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { Ban, CheckCircle2, Download, Eye, KeyRound, Pencil, Search, Trash2 } from 'lucide-react';
import api, { errMsg, fileUrl, fmtDate } from '../../api';
import { downloadCSV, useOptions } from '../../hooks';
import { useLang } from '../../context/LangContext';
import { Modal } from '../../components/AdminCrud';
import { Spinner } from '../../components/Motion';

export default function AdminStudents() {
  const { t } = useLang();
  const { years, provinces, districts } = useOptions();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flt, setFlt] = useState({ q: '', entryLevel: '', alYear: '', province: '', district: '' });
  const [modal, setModal] = useState(null);

  const load = () => {
    api.get('/admin/students', { params: flt }).then((r) => setRows(r.data)).finally(() => setLoading(false));
  };
  useEffect(() => { const id = setTimeout(load, 250); return () => clearTimeout(id); }, [flt]);

  const dList = useMemo(() => districts.filter((d) => !flt.province || d.province === flt.province), [districts, flt.province]);
  const act = async (fn, msg) => { try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); } };

  const exportCsv = () => downloadCSV('students.csv', rows, [
    { label: 'Index', get: (r) => r.indexNumber }, { label: 'Name', get: (r) => r.name }, { label: 'Email', get: (r) => r.email },
    { label: 'Phone', get: (r) => r.phone }, { label: 'Grade / Exam Level', get: (r) => levelLabel(r.entryLevel, r.alYear) }, { label: 'Province', get: (r) => r.province },
    { label: 'District', get: (r) => r.district }, { label: 'School', get: (r) => r.school }, { label: 'Gender', get: (r) => r.gender },
    { label: 'Verified', get: (r) => (r.verified ? 'Yes' : 'No') }, { label: 'Class fee access', get: (r) => (r.hasAccess ? 'Yes' : 'No') },
    { label: 'Registered', get: (r) => fmtDate(r.createdAt) },
  ]);

  const actions = (r) => (
    <>
                      <button className="btn btn-outline btn-sm" title="View" onClick={() => setModal({ mode: 'view', r })}><Eye size={15} /></button>
                      <button className="btn btn-outline btn-sm" title="Edit" onClick={() => setModal({ mode: 'edit', r })}><Pencil size={15} /></button>
                      {r.verified && <button className="btn btn-outline btn-sm" title="Grant access until month end" onClick={() => act(() => api.post('/admin/access', { scope: 'student', userId: r._id }), 'Access granted until month end')}><KeyRound size={15} /></button>}
                      <button className="btn btn-outline btn-sm" title={r.blocked ? 'Unblock' : 'Block'} onClick={() => act(() => api.put(`/admin/students/${r._id}`, { blocked: !r.blocked }), r.blocked ? 'Unblocked' : 'Blocked')}>{r.blocked ? <CheckCircle2 size={15} /> : <Ban size={15} />}</button>
                      <button className="btn btn-danger btn-sm" title="Delete" onClick={() => confirm(`Delete ${r.name}?`) && act(() => api.delete(`/admin/students/${r._id}`), 'Deleted')}><Trash2 size={15} /></button>
    </>
  );

  const statusBadge = (r) => (!r.verified ? <span className="badge bg-amber-50 text-amber-700">Unverified</span> : r.blocked ? <span className="badge bg-red-50 text-red-600">Blocked</span> : <span className="badge bg-emerald-50 text-emerald-700">Active</span>);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-brand-900">{t('Students')} <span className="text-base font-normal text-slate-400">({rows.length})</span></h2>
        <button className="btn btn-outline" onClick={exportCsv}><Download size={18} /> CSV</button>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Name, index, email, school…" value={flt.q} onChange={(e) => setFlt({ ...flt, q: e.target.value })} /></div>
        <select aria-label="Filter by grade or exam level" className="input" value={flt.entryLevel} onChange={(e) => setFlt({ ...flt, entryLevel: e.target.value, alYear: '' })}><option value="">All levels</option>{levels.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select>
        <select aria-label="Filter by A/L year" disabled={!!flt.entryLevel && flt.entryLevel !== 'AL'} className="input" value={flt.alYear} onChange={(e) => setFlt({ ...flt, alYear: e.target.value })}><option value="">All A/L years</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
        <select className="input" value={flt.province} onChange={(e) => setFlt({ ...flt, province: e.target.value, district: '' })}><option value="">All provinces</option>{provinces.map((p) => <option key={p}>{p}</option>)}</select>
        <select className="input" value={flt.district} onChange={(e) => setFlt({ ...flt, district: e.target.value })}><option value="">All districts</option>{dList.map((d) => <option key={d.value}>{d.value}</option>)}</select>
      </div>

      {/* phones: one card per student */}
      <div className="space-y-3 md:hidden">
        {loading ? <Spinner /> : rows.length === 0 ? <div className="card py-10 text-center text-slate-500">No students</div> : rows.map((r) => (
          <div key={r._id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="break-words font-semibold text-brand-900">{r.name}</div>
                <div className="break-all text-xs text-slate-400">{r.email}</div>
                <div className="mt-1 font-mono text-xs text-brand-600">{r.indexNumber || '—'}</div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {statusBadge(r)}
                {r.hasAccess ? <span className="badge bg-emerald-50 text-emerald-700">Paid</span> : <span className="badge bg-slate-100 text-slate-500">No access</span>}
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-500">{levelLabel(r.entryLevel, r.alYear)} · {r.district}</div>
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">{actions(r)}</div>
          </div>
        ))}
      </div>

      <div className="card hidden overflow-x-auto md:block">
        {loading ? <Spinner /> : (
          <table className="w-full">
            <thead className="bg-slate-50"><tr>{['Index', 'Name', 'Level', 'District', 'Class fee', 'Status'].map((h) => <th key={h} className="th">{h}</th>)}<th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r._id} className="transition hover:bg-brand-50/40">
                  <td className="td font-mono text-xs">{r.indexNumber || '—'}</td>
                  <td className="td"><div className="font-semibold">{r.name}</div><div className="text-xs text-slate-400">{r.email}</div></td>
                  <td className="td">{levelLabel(r.entryLevel, r.alYear)}</td>
                  <td className="td">{r.district}</td>
                  <td className="td">{r.hasAccess ? <span className="badge bg-emerald-50 text-emerald-700">Paid</span> : <span className="badge bg-slate-100 text-slate-500">No access</span>}</td>
                  <td className="td">{!r.verified ? <span className="badge bg-amber-50 text-amber-700">Unverified</span> : r.blocked ? <span className="badge bg-red-50 text-red-600">Blocked</span> : <span className="badge bg-emerald-50 text-emerald-700">Active</span>}</td>
                  <td className="td">
                    <div className="flex justify-end gap-1">{actions(r)}</div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-slate-500">No students</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      <AnimatePresence>
        {modal?.mode === 'view' && (
          <Modal key="v" title="Student details" onClose={() => setModal(null)}>
            <div className="flex items-center gap-4">
              {modal.r.image ? <img src={fileUrl(modal.r.image)} alt="" className="h-20 w-20 rounded-2xl object-cover" /> : <div className="grid h-20 w-20 place-items-center rounded-2xl bg-brand-100 text-2xl font-bold text-brand-700">{modal.r.name[0]}</div>}
              <div><div className="text-xl font-bold">{modal.r.name}</div><div className="font-mono text-sm text-brand-600">{modal.r.indexNumber}</div></div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
              {[['Email', modal.r.email], ['Phone', modal.r.phone], ['Grade / Exam Level', levelLabel(modal.r.entryLevel, modal.r.alYear)], ['Gender', modal.r.gender], ['Province', modal.r.province], ['District', modal.r.district], ['School', modal.r.school], ['Registered', fmtDate(modal.r.createdAt)]].map(([k, v]) => (
                <div key={k}><dt className="text-xs uppercase text-slate-400">{k}</dt><dd className="font-medium">{v || '—'}</dd></div>
              ))}
            </dl>
          </Modal>
        )}
        {modal?.mode === 'edit' && <EditStudent key="e" r={modal.r} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      </AnimatePresence>
    </div>
  );
}

function EditStudent({ r, onClose, onSaved }) {
  const { years, provinces, districts } = useOptions();
  const [f, setF] = useState({ name: r.name, phone: r.phone || '', school: r.school || '', gender: r.gender || '', province: r.province || '', district: r.district || '', alYear: r.alYear || '' });
  const dList = districts.filter((d) => d.province === f.province);
  const save = async (e) => {
    e.preventDefault();
    try { await api.put(`/admin/students/${r._id}`, { ...f, alYear: f.alYear || null }); toast.success('Saved'); onSaved(); } catch (er) { toast.error(errMsg(er)); }
  };
  return (
    <Modal title="Edit student" onClose={onClose}>
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Name</label><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">Phone</label><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        {(!r.entryLevel || r.entryLevel === 'AL') && (
          <div><label className="label">A/L Year</label><select className="input" value={f.alYear} onChange={(e) => setF({ ...f, alYear: e.target.value })}>{years.map((y) => <option key={y}>{y}</option>)}</select></div>
        )}
        <div><label className="label">Province</label><select className="input" value={f.province} onChange={(e) => setF({ ...f, province: e.target.value, district: '' })}><option value="">Select</option>{provinces.map((p) => <option key={p}>{p}</option>)}</select></div>
        <div><label className="label">District</label><select className="input" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}><option value="">Select</option>{dList.map((d) => <option key={d.value}>{d.value}</option>)}</select></div>
        <div className="sm:col-span-2"><label className="label">School</label><input className="input" value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} /></div>
        <div><label className="label">Gender</label><select className="input" value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option>Male</option><option>Female</option><option>Other</option></select></div>
        <div className="flex items-end justify-end gap-2 sm:col-span-2"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary">Save</button></div>
      </form>
    </Modal>
  );
}
