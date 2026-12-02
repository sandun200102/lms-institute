import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import api, { errMsg, fileUrl, fmtDate } from '../api';
import { useLang } from '../context/LangContext';
import FileInput from './FileInput';
import { Spinner } from './Motion';

export function Modal({ title, onClose, children, wide, xl }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/50 p-2 sm:p-4" onMouseDown={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }}
        className={`my-2 w-full rounded-2xl bg-white p-4 shadow-2xl sm:my-8 sm:p-6 ${xl ? 'max-w-5xl' : wide ? 'max-w-3xl' : 'max-w-xl'}`} onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="min-w-0 break-words pr-2 text-lg font-bold text-brand-900">{title}</h3>
          <button onClick={onClose} className="shrink-0 rounded-lg p-1 hover:bg-slate-100"><X /></button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

const attKinds = ['Notes', 'Paper', 'Material', 'Recording', 'Link'];

function Attachments({ value = [], onChange, uploadEndpoint }) {
  const upd = (i, patch) => onChange(value.map((a, k) => (k === i ? { ...a, ...patch } : a)));
  return (
    <div className="space-y-3">
      {value.map((a, i) => (
        <div key={i} className="rounded-xl border border-slate-200 p-3">
          <div className="grid gap-2 sm:grid-cols-3">
            <select className="input" value={a.kind} onChange={(e) => upd(i, { kind: e.target.value })}>{attKinds.map((k) => <option key={k}>{k}</option>)}</select>
            <input className="input sm:col-span-2" placeholder="Title" value={a.title || ''} onChange={(e) => upd(i, { title: e.target.value })} />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1"><FileInput uploadEndpoint={uploadEndpoint} allowLink value={a.url} onChange={(u) => upd(i, { url: u })} /></div>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(value.filter((_, k) => k !== i))}><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...value, { kind: 'Notes', title: '', url: '' }])}><Plus size={16} /> Add notes / paper / material / link</button>
    </div>
  );
}

function Field({ f, value, onChange, uploadEndpoint }) {
  const common = { className: 'input', value: value ?? '', required: f.required };
  switch (f.type) {
    case 'textarea': return <textarea rows={4} {...common} onChange={(e) => onChange(e.target.value)} />;
    case 'number': return <input type="number" {...common} onChange={(e) => onChange(e.target.value)} />;
    case 'date': return <input type="date" {...common} onChange={(e) => onChange(e.target.value)} />;
    case 'url': return <input type="url" {...common} placeholder="https://" onChange={(e) => onChange(e.target.value)} />;
    case 'select':
      return (
        <select {...common} onChange={(e) => onChange(e.target.value)}>
          <option value="">— Select —</option>
          {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case 'file': return <div><FileInput uploadEndpoint={uploadEndpoint} value={value} accept={f.accept} onChange={onChange} />{f.clearable && value && <button type="button" className="mt-2 text-xs text-red-500 hover:underline" onClick={() => onChange('')}>Remove video</button>}</div>;
    case 'image': return <FileInput uploadEndpoint={uploadEndpoint} image accept="image/*" value={value} onChange={onChange} />;
    case 'attachments': return <Attachments uploadEndpoint={uploadEndpoint} value={value} onChange={onChange} />;
    default: return <input {...common} onChange={(e) => onChange(e.target.value)} />;
  }
}

const norm = (f, v) => {
  if (f.type === 'attachments') return v || [];
  if (v && typeof v === 'object') return v._id || '';
  if (f.type === 'date') return v ? String(v).slice(0, 10) : '';
  return v ?? '';
};

function FormModal({ title, fields, initial, onClose, onSaved, url, uploadEndpoint, validate, extra }) {
  const { t } = useLang();
  const [v, setV] = useState(() => Object.fromEntries(fields.map((f) => [f.name, norm(f, initial?.[f.name])])));
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    for (const f of fields) if (f.required && !v[f.name]) return toast.error(`${f.label} is required`);
    const problem = validate?.(v, initial);
    if (problem) return toast.error(problem);
    const payload = { ...(extra || {}) };
    fields.forEach((f) => {
      let x = v[f.name];
      if (f.type === 'number') x = x === '' ? null : Number(x);
      else if (f.type === 'date' || f.type === 'select') x = x === '' ? null : x;
      payload[f.name] = x;
    });
    setBusy(true);
    try {
      if (initial?._id) await api.put(`${url}/${initial._id}`, payload);
      else await api.post(url, payload);
      toast.success('Saved');
      onSaved();
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <Modal title={title} onClose={onClose} wide={fields.some((f) => f.type === 'attachments' || f.half)}>
      <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <div key={f.name} className={f.half ? 'min-w-0' : 'min-w-0 sm:col-span-2'}>
            <label className="label">{f.label}{f.required && ' *'}</label>
            <Field uploadEndpoint={uploadEndpoint} f={f} value={v[f.name]} onChange={(x) => setV({ ...v, [f.name]: x })} />
          </div>
        ))}
        <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
          <button type="button" className="btn btn-outline" onClick={onClose}>{t('Cancel')}</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? '...' : t('Save')}</button>
        </div>
      </form>
    </Modal>
  );
}

function ViewModal({ title, fields, row, onClose }) {
  const show = (f) => {
    const v = row[f.name];
    if (f.type === 'attachments') return (v || []).length ? <ul className="list-disc pl-5">{v.map((a, i) => <li key={i}>{a.kind}: <a className="text-brand-600 underline" target="_blank" rel="noreferrer" href={a.url?.startsWith('/') ? fileUrl(a.url) : a.url}>{a.title || a.url}</a></li>)}</ul> : '—';
    if (f.type === 'image') return v ? <img src={fileUrl(v)} alt="" className="max-h-48 rounded-xl" /> : '—';
    if (f.type === 'file') return v ? <a className="text-brand-600 underline" target="_blank" rel="noreferrer" href={fileUrl(v)}>Open file</a> : '—';
    if (f.type === 'url') return v ? <a className="text-brand-600 underline" target="_blank" rel="noreferrer" href={v}>{v}</a> : '—';
    if (f.type === 'date') return v ? fmtDate(v) : '—';
    if (f.type === 'select') return (f.options || []).find((o) => o.value === (v?._id || v))?.label || v?.name || v || '—';
    return <span className="whitespace-pre-wrap">{v ?? '—'}</span>;
  };
  return (
    <Modal title={title} onClose={onClose} wide>
      <dl className="space-y-3">
        {fields.map((f) => (<div key={f.name}><dt className="text-xs font-semibold uppercase text-slate-400">{f.label}</dt><dd className="text-slate-800">{show(f)}</dd></div>))}
        <div><dt className="text-xs font-semibold uppercase text-slate-400">Created</dt><dd>{fmtDate(row.createdAt)}</dd></div>
      </dl>
    </Modal>
  );
}

/**
 * Generic admin list with Add / View / Edit / Delete.
 * fields: [{name,label,type,required,options,accept}]
 * columns: [{label, render:(row)=>node}]
 */
export default function AdminCrud({ title, endpoint, area = 'admin', fields, columns, noAdd, noEdit, entityLabel, validate, rowFilter, extra }) {
  const { t } = useLang();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // {mode:'add'|'edit'|'view', row}

  const url = `/${area}/${endpoint}`;
  const load = () => {
    api.get(url).then((r) => setRows(r.data)).catch((e) => {
      setRows([]);
      toast.error(errMsg(e));
    }).finally(() => setLoading(false));
  };
  useEffect(() => { setLoading(true); load(); }, [url]);

  const remove = async (r) => {
    if (!confirm('Delete this item? This cannot be undone.')) return;
    try { await api.delete(`${url}/${r._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const filtered = rows.filter((r) => (!rowFilter || rowFilter(r)) && JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const label = entityLabel || title;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
        <h2 className="text-xl font-extrabold text-brand-900 sm:text-2xl">{t(title)}</h2>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:flex-none"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input w-full pl-9 sm:w-52" placeholder={t('Search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {!noAdd && <button className="btn btn-primary" onClick={() => setModal({ mode: 'add' })}><Plus size={18} /> {t('Add')}</button>}
        </div>
      </div>

      <div className="card overflow-x-auto">
        {loading ? <Spinner /> : (
          <table className="w-full">
            <thead className="bg-slate-50"><tr>{columns.map((c) => <th key={c.label} className="th">{c.label}</th>)}<th className="th sticky right-0 bg-slate-50 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <motion.tr key={r._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="transition hover:bg-brand-50/40">
                  {columns.map((c) => <td key={c.label} className="td">{c.render(r, { updateRow: (patch) => setRows((current) => current.map((row) => row._id === r._id ? { ...row, ...patch } : row)) })}</td>)}
                  <td className="td sticky right-0 bg-white/95 shadow-[-8px_0_8px_-8px_rgba(15,23,42,0.15)] backdrop-blur-sm">
                    <div className="flex justify-end gap-1">
                      <button className="btn btn-outline btn-sm" title="View" onClick={() => setModal({ mode: 'view', row: r })}><Eye size={15} /></button>
                      {!noEdit && <button className="btn btn-outline btn-sm" title="Edit" onClick={() => setModal({ mode: 'edit', row: r })}><Pencil size={15} /></button>}
                      <button className="btn btn-danger btn-sm" title="Delete" onClick={() => remove(r)}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </motion.tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={columns.length + 1} className="py-10 text-center text-slate-500">No records</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      <AnimatePresence>
        {modal?.mode === 'view' && <ViewModal key="v" title={label} fields={fields} row={modal.row} onClose={() => setModal(null)} />}
        {(modal?.mode === 'add' || modal?.mode === 'edit') && (
          <FormModal key="f" title={`${modal.mode === 'add' ? 'Add' : 'Edit'} ${label}`} fields={fields} initial={modal.row} url={url} uploadEndpoint={area === 'teacher' ? `${url}/upload` : undefined} validate={validate} extra={extra}
            onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />
        )}
      </AnimatePresence>
    </div>
  );
}
