import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { CalendarClock, Download, Eye, FileText, Pencil, Plus, Search, Send, Trash2, Users, Zap } from 'lucide-react';
import api, { downloadFile, errMsg, fileUrl, fmtDateTime, fmtDuration } from '../../api';
import { downloadCSV, useOptions } from '../../hooks';
import { useLang } from '../../context/LangContext';
import { Modal } from '../../components/AdminCrud';
import FileInput from '../../components/FileInput';
import { Spinner } from '../../components/Motion';

const PARTS = [['applied', 'Applied'], ['pure', 'Pure']];
const KINDS = [['theory', 'Theory Paper'], ['revision', 'Revision Paper']];
const kindBadge = (k) => (k === 'revision' ? 'bg-emerald-50 text-emerald-700' : 'bg-brand-50 text-brand-700');
const pad = (n) => String(n).padStart(2, '0');
const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeStr = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const extOf = (u) => (u.match(/\.[a-z0-9]+$/i) || [''])[0];
const fileName = (row, i) => `${row.student?.indexNumber || 'student'}_${row.part}_${i + 1}${extOf(row.files[i])}`;
const downloadAll = async (row) => {
  for (let i = 0; i < row.files.length; i++) {
    await downloadFile(row.files[i], fileName(row, i));
    await new Promise((r) => setTimeout(r, 400));
  }
};
const isImg = (u) => /\.(png|jpe?g|webp|gif|heic|heif)$/i.test(u);

export default function AdminWritePapers() {
  const { t } = useLang();
  const [tab, setTab] = useState('papers');
  const [focus, setFocus] = useState('');

  const tabs = [['papers', 'Papers & Schedule'], ['submissions', 'Student Submissions & Marks']];
  return (
    <div>
      <h2 className="mb-4 text-2xl font-extrabold text-brand-900">{t('Write Papers')}</h2>
      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-full px-5 py-2 text-sm font-semibold transition ${tab === k ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30' : 'bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-600'}`}>{l}</button>
        ))}
      </div>
      {tab === 'papers'
        ? <PapersTab onViewSubmissions={(id) => { setFocus(id); setTab('submissions'); }} />
        : <SubmissionsTab initialPaper={focus} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Papers list                                                         */
/* ------------------------------------------------------------------ */
function PapersTab({ onViewSubmissions }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [kindFlt, setKindFlt] = useState('');

  const load = () => api.get('/admin/written-papers').then((r) => setRows(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const remove = async (p) => {
    if (!confirm(`Delete "${p.title}"?\nAll student submissions for it will be deleted too.`)) return;
    try { await api.delete(`/admin/written-papers/${p._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const partCell = (p, k) => (p[k]
    ? (
      <div className="text-sm">
        <div className="font-medium">{fmtDuration(p[k].durationMin)} · {p[k].totalMarks} marks</div>
        <div className="text-xs text-slate-500">+ {fmtDuration(p[k].submissionMin || 15)} submission</div>
        <div className="text-xs text-slate-400">{p.submitted[k]} submitted · <a className="text-brand-600 underline" href={fileUrl(p[k].file)} target="_blank" rel="noreferrer">file</a></div>
      </div>
    )
    : <span className="text-slate-300">—</span>);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[['', 'All'], ...KINDS].map(([k, l]) => (
            <button key={k} onClick={() => setKindFlt(k)} className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${kindFlt === k ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-brand-50'}`}>{l}</button>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => setModal({})}><Plus size={18} /> Upload paper</button>
      </div>
      <div className="card overflow-x-auto">
        {loading ? <Spinner /> : (
          <table className="w-full">
            <thead className="bg-slate-50"><tr>{['Paper', 'Type', 'Applied', 'Pure', 'Publish', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.filter((p) => !kindFlt || (p.kind || 'theory') === kindFlt).map((p) => (
                <tr key={p._id} className="transition hover:bg-brand-50/40">
                  <td className="td"><div className="font-semibold">{p.title}</div><div className="text-xs text-slate-400">{p.alYear ? `A/L ${p.alYear}` : 'All years'}</div></td>
                  <td className="td"><span className={`badge ${kindBadge(p.kind)}`}>{p.kind === 'revision' ? 'Revision' : 'Theory'}</span></td>
                  <td className="td">{partCell(p, 'applied')}</td>
                  <td className="td">{partCell(p, 'pure')}</td>
                  <td className="td">
                    {p.published
                      ? <><span className="badge bg-emerald-50 text-emerald-700">Published</span><div className="mt-1 text-xs text-slate-400">{fmtDateTime(p.publishAt)}</div></>
                      : <><span className="badge bg-amber-50 text-amber-700"><CalendarClock size={12} /> Scheduled</span><div className="mt-1 text-xs text-slate-400">{fmtDateTime(p.publishAt)}</div></>}
                  </td>
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      <button className="btn btn-outline btn-sm" title="Submissions & marks" onClick={() => onViewSubmissions(p._id)}><Users size={15} /></button>
                      <button className="btn btn-outline btn-sm" title="Edit" onClick={() => setModal({ paper: p })}><Pencil size={15} /></button>
                      <button className="btn btn-danger btn-sm" title="Delete" onClick={() => remove(p)}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-slate-500">No papers uploaded yet</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      <AnimatePresence>
        {modal && <PaperForm key="f" paper={modal.paper} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      </AnimatePresence>
    </div>
  );
}

function PartBox({ label, v, onChange }) {
  const set = (patch) => onChange({ ...v, ...patch });
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold text-brand-900">{label} Paper <span className="text-xs font-normal text-slate-400">(optional)</span></div>
        {v.file && <button type="button" className="text-xs text-red-500 hover:underline" onClick={() => onChange({ file: '', durationMin: '', submissionMin: 15, totalMarks: 100 })}>Remove</button>}
      </div>
      <FileInput value={v.file} accept=".pdf,image/*" onChange={(u) => set({ file: u })} />
      <div className="mt-3"><label className="label">Marking scheme (optional)</label><FileInput value={v.markingScheme} accept=".pdf,image/*" onChange={(u) => set({ markingScheme: u })} />{v.markingScheme && <button type="button" className="mt-1 text-xs text-red-500" onClick={() => set({ markingScheme: '' })}>Remove marking scheme</button>}<p className="mt-1 text-xs text-slate-500">Students can view it after submitting or when their submission time ends.</p></div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Paper time (minutes){v.file && ' *'}</label>
          <input type="number" min="1" className="input" placeholder="e.g. 180" value={v.durationMin} onChange={(e) => set({ durationMin: e.target.value })} />
        </div>
        <div>
          <label className="label">Submission time (minutes){v.file && ' *'}</label>
          <input type="number" min="1" className="input" placeholder="e.g. 15" value={v.submissionMin} onChange={(e) => set({ submissionMin: e.target.value })} />
          <p className="mt-1 text-[11px] text-slate-400">Starts when the paper time ends. After it ends, answers cannot be uploaded.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Total marks</label>
          <input type="number" min="1" className="input" value={v.totalMarks} onChange={(e) => set({ totalMarks: e.target.value })} />
        </div>
      </div>
    </div>
  );
}

function PaperForm({ paper, onClose, onSaved }) {
  const { years } = useOptions();
  const published = !!paper && new Date(paper.publishAt) <= new Date();
  const when = paper && !published ? new Date(paper.publishAt) : null;
  const part = (p) => ({ file: p?.file || '', markingScheme: p?.markingScheme || '', durationMin: p?.durationMin || '', submissionMin: p?.submissionMin || 15, totalMarks: p?.totalMarks || 100 });

  const [f, setF] = useState({
    title: paper?.title || '', kind: paper?.kind || 'theory', alYear: paper?.alYear || '', description: paper?.description || '',
    applied: part(paper?.applied), pure: part(paper?.pure),
    mode: published ? 'keep' : paper ? 'later' : 'now',
    date: when ? dateStr(when) : '', time: when ? timeStr(when) : '',
  });
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (!f.title.trim()) return toast.error('Title is required');
    if (!f.applied.file && !f.pure.file) return toast.error('Upload at least one paper (Applied or Pure)');
    for (const [k, l] of PARTS) if (f[k].file && !(Number(f[k].durationMin) >= 1)) return toast.error(`Enter the paper time for the ${l} paper`);
    for (const [k, l] of PARTS) if (f[k].file && !(Number(f[k].submissionMin) >= 1)) return toast.error(`Enter the submission time for the ${l} paper`);

    let publishAt;
    if (f.mode === 'later') {
      if (!f.date || !f.time) return toast.error('Select the date and time to publish');
      const d = new Date(`${f.date}T${f.time}`);
      if (d <= new Date()) return toast.error('The scheduled time must be in the future');
      publishAt = d.toISOString();
    }
    const out = (p) => (p.file ? { file: p.file, markingScheme: p.markingScheme || '', durationMin: Number(p.durationMin), submissionMin: Number(p.submissionMin), totalMarks: Number(p.totalMarks) || 100 } : null);
    const payload = {
      title: f.title, kind: f.kind, description: f.description, alYear: f.alYear ? Number(f.alYear) : null,
      applied: out(f.applied), pure: out(f.pure), publishMode: f.mode, publishAt,
    };
    setBusy(true);
    try {
      if (paper) await api.put(`/admin/written-papers/${paper._id}`, payload);
      else await api.post('/admin/written-papers', payload);
      toast.success(f.mode === 'later' ? 'Saved – will be published automatically' : 'Saved');
      onSaved();
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  const modes = [['now', 'Schedule now', 'Visible to students immediately', Zap], ['later', 'Schedule later', 'Publishes automatically at the date & time you choose', CalendarClock]];

  return (
    <Modal title={paper ? 'Edit written paper' : 'Create written paper'} onClose={onClose} xl>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Title *</label><input className="input" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
          <div className="sm:col-span-2">
            <label className="label">Paper type *</label>
            <select className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <p className="mt-1 text-[11px] text-slate-400">Theory and Revision papers are shown in separate tabs to students and ranked separately.</p>
          </div>
          <div>
            <label className="label">A/L Year (empty = all years)</label>
            <select className="input" value={f.alYear} onChange={(e) => setF({ ...f, alYear: e.target.value })}><option value="">All years</option>{years.map((y) => <option key={y} value={y}>A/L {y}</option>)}</select>
          </div>
          <div><label className="label">Description</label><input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        </div>

        <p className="text-sm text-slate-500">Upload the Applied paper, the Pure paper, or both. Each one has its own time duration.</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {PARTS.map(([k, l]) => <PartBox key={k} label={l} v={f[k]} onChange={(v) => setF({ ...f, [k]: v })} />)}
        </div>

        <div>
          <label className="label">Publish to student dashboard</label>
          {f.mode === 'keep' ? (
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">Already published on {fmtDateTime(paper.publishAt)}.</div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {modes.map(([k, title, sub, Icon]) => (
                  <button key={k} type="button" onClick={() => setF({ ...f, mode: k })} className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${f.mode === k ? 'border-brand-500 bg-brand-50 ring-4 ring-brand-100' : 'border-slate-200 hover:border-brand-300'}`}>
                    <Icon size={20} className="mt-0.5 text-brand-600" />
                    <span><span className="block font-semibold text-brand-900">{title}</span><span className="text-xs text-slate-500">{sub}</span></span>
                  </button>
                ))}
              </div>
              {f.mode === 'later' && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div><label className="label">Date *</label><input type="date" className="input" min={dateStr(new Date())} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
                  <div><label className="label">Time *</label><input type="time" className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}><Send size={16} /> {busy ? '...' : f.mode === 'later' ? 'Schedule' : paper ? 'Save' : 'Upload & publish'}</button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Submissions + marks                                                 */
/* ------------------------------------------------------------------ */
function MarksCell({ row, onSaved }) {
  const [v, setV] = useState(row.marks ?? '');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setV(row.marks ?? ''); }, [row.marks]);
  const dirty = String(v) !== String(row.marks ?? '');

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await api.put(`/admin/submissions/${row._id}/marks`, { marks: v === '' ? null : Number(v) });
      toast.success('Marks saved');
      onSaved(row._id, data.marks);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="flex items-center gap-1.5">
      <input type="number" min="0" max={row.totalMarks} step="0.5" className="input w-20 px-2 py-1.5" value={v}
        onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && dirty && save()} />
      <span className="text-xs text-slate-400">/ {row.totalMarks}</span>
      {dirty && <button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>Save</button>}
    </div>
  );
}

function FilesModal({ row, onClose }) {
  return (
    <Modal title={`${row.student?.name || 'Student'} – ${row.student?.indexNumber || ''}`} onClose={onClose} wide>
      <div className="mb-3 flex items-center justify-between text-sm text-slate-500">
        <span>{row.paperTitle} · {row.part === 'applied' ? 'Applied' : 'Pure'} · {row.files.length} file(s)</span>
        <button className="btn btn-outline btn-sm" onClick={() => downloadAll(row)}><Download size={15} /> Download all</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {row.files.map((u, i) => (
          <div key={u} className="rounded-xl border border-slate-200 p-3">
            {isImg(u)
              ? <a href={fileUrl(u)} target="_blank" rel="noreferrer"><img src={fileUrl(u)} alt="" className="h-48 w-full rounded-lg bg-slate-50 object-contain" /></a>
              : <div className="grid h-48 place-items-center rounded-lg bg-slate-50 text-slate-400"><FileText size={48} /></div>}
            <div className="mt-2 flex gap-2">
              <a className="btn btn-outline btn-sm flex-1" href={fileUrl(u)} target="_blank" rel="noreferrer"><Eye size={15} /> View</a>
              <button className="btn btn-primary btn-sm flex-1" onClick={() => downloadFile(u, fileName(row, i))}><Download size={15} /> Download</button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function SubmissionsTab({ initialPaper }) {
  const { years } = useOptions();
  const [papers, setPapers] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flt, setFlt] = useState({ paper: initialPaper || '', part: '', alYear: '', status: '', q: '', sort: initialPaper ? 'marks_desc' : 'recent' });
  const [view, setView] = useState(null);

  useEffect(() => { api.get('/admin/written-papers').then((r) => setPapers(r.data)); }, []);
  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => api.get('/admin/submissions', { params: flt }).then((r) => setRows(r.data)).finally(() => setLoading(false)), 250);
    return () => clearTimeout(id);
  }, [flt]);

  const onSaved = (id, marks) => setRows((rs) => rs.map((r) => (r._id === id ? { ...r, marks } : r)));
  const set = (k) => (e) => setFlt({ ...flt, [k]: e.target.value });
  const stats = useMemo(() => {
    const m = rows.filter((r) => r.marks != null).map((r) => r.marks);
    return { marked: m.length, avg: m.length ? (m.reduce((a, b) => a + b, 0) / m.length).toFixed(1) : '—' };
  }, [rows]);

  const exportCsv = () => downloadCSV('written-paper-marks.csv', rows, [
    { label: 'Index', get: (r) => r.student?.indexNumber }, { label: 'Name', get: (r) => r.student?.name },
    { label: 'A/L Year', get: (r) => r.student?.alYear }, { label: 'Paper', get: (r) => r.paperTitle },
    { label: 'Part', get: (r) => r.part }, { label: 'Submitted', get: (r) => fmtDateTime(r.submittedAt) },
    { label: 'Late', get: (r) => (r.late ? 'Yes' : 'No') }, { label: 'Marks', get: (r) => r.marks ?? '' }, { label: 'Total', get: (r) => r.totalMarks },
  ]);

  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <select className="input" value={flt.paper} onChange={set('paper')}><option value="">All papers</option>{papers.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}</select>
        <select className="input" value={flt.part} onChange={set('part')}><option value="">Applied & Pure</option><option value="applied">Applied only</option><option value="pure">Pure only</option></select>
        <select className="input" value={flt.sort} onChange={set('sort')}>
          <option value="recent">Sort: Latest submitted</option>
          <option value="marks_desc">Sort: Marks – high to low</option>
          <option value="marks_asc">Sort: Marks – low to high</option>
        </select>
        <div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Student name or index…" value={flt.q} onChange={set('q')} /></div>
        <select className="input" value={flt.alYear} onChange={set('alYear')}><option value="">All A/L years</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
        <select className="input" value={flt.status} onChange={set('status')}><option value="">Marked & not marked</option><option value="unmarked">Not marked yet</option><option value="marked">Marked</option></select>
      </div>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
        <span>{rows.length} submission(s) · {stats.marked} marked · average {stats.avg}</span>
        <button className="btn btn-outline btn-sm" onClick={exportCsv} disabled={!rows.length}><Download size={15} /> CSV</button>
      </div>

      <div className="card overflow-x-auto">
        {loading ? <Spinner /> : (
          <table className="w-full">
            <thead className="bg-slate-50"><tr>{['Student', 'Index', 'Paper', 'Submitted', 'Answers', 'Marks'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r._id} className="transition hover:bg-brand-50/40">
                  <td className="td"><div className="font-semibold">{r.student?.name || '—'}</div><div className="text-xs text-slate-400">{r.student?.alYear ? `A/L ${r.student.alYear}` : ''}</div></td>
                  <td className="td font-mono text-xs">{r.student?.indexNumber || '—'}</td>
                  <td className="td"><div>{r.paperTitle}</div><span className={`badge ${r.part === 'applied' ? 'bg-amber-50 text-amber-700' : 'bg-brand-50 text-brand-700'}`}>{r.part === 'applied' ? 'Applied' : 'Pure'}</span></td>
                  <td className="td text-xs">{fmtDateTime(r.submittedAt)}{r.late && <div><span className="badge bg-red-50 text-red-600">Late</span></div>}</td>
                  <td className="td">
                    <div className="flex gap-1">
                      <button className="btn btn-outline btn-sm" onClick={() => setView(r)}><Eye size={15} /> {r.files.length}</button>
                      <button className="btn btn-outline btn-sm" title="Download" onClick={() => downloadAll(r)}><Download size={15} /></button>
                    </div>
                  </td>
                  <td className="td"><MarksCell row={r} onSaved={onSaved} /></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-slate-500">No submissions found</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      <AnimatePresence>{view && <FilesModal key="v" row={view} onClose={() => setView(null)} />}</AnimatePresence>
    </div>
  );
}
