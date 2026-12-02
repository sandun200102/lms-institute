import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { ChevronDown, ChevronUp, Pencil, Plus, Search, Trash2, Users, UserPlus, X } from 'lucide-react';
import api, { errMsg, fileUrl } from '../../api';
import { useLang } from '../../context/LangContext';
import { useOptions } from '../../hooks';
import FileInput from '../../components/FileInput';
import { Modal } from '../../components/AdminCrud';
import { Spinner } from '../../components/Motion';
import MathText, { hasMath } from '../../components/MathText';

const ytThumb = (u = '') => {
  const m = String(u).match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/) || (/^[\w-]{11}$/.test(u) ? [0, u] : null);
  return m ? `https://img.youtube.com/vi/${m[1]}/mqdefault.jpg` : null;
};

const blankQ = () => ({ question: '', image: '', options: ['', '', '', ''], correct: 0 });
const blankV = () => ({ title: '', url: '', questions: [blankQ()] });
const blank = { title: '', description: '', image: '', isFree: true, price: '', duration: '', alYear: '', materials: [], videos: [blankV()] };

// ------------------------------------------------------------------ editor
function Editor({ initial, onClose, onSaved, level = 'al' }) {
  const { years } = useOptions();
  const [f, setF] = useState(() => (initial ? { ...blank, ...initial, alYear: initial.alYear || '', videos: initial.videos || [], materials: initial.materials || [] } : blank));
  const [openV, setOpenV] = useState(() => new Set(initial ? [] : [0]));
  const [busy, setBusy] = useState(false);

  const set = (patch) => setF((p) => ({ ...p, ...patch }));
  const setVideo = (i, patch) => set({ videos: f.videos.map((v, k) => (k === i ? { ...v, ...patch } : v)) });
  const setQ = (i, j, patch) => setF((current) => ({ ...current, videos: current.videos.map((v, k) => k === i ? { ...v, questions: v.questions.map((q, x) => x === j ? { ...q, ...patch } : q) } : v) }));
  const setOpt = (i, j, o, val) => setQ(i, j, { options: f.videos[i].questions[j].options.map((x, k) => (k === o ? val : x)) });
  const toggle = (i) => setOpenV((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });

  const save = async (e) => {
    e.preventDefault();
    if (!f.title.trim()) return toast.error('Course name is required');
    setBusy(true);
    try {
      const body = { ...f, level, alYear: level === 'ol' ? null : (f.alYear ? Number(f.alYear) : null) };
      if (initial?._id) await api.put(`/admin/courses/${initial._id}`, body);
      else await api.post('/admin/courses', body);
      toast.success('Saved');
      onSaved();
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <Modal title={`${initial ? 'Edit' : 'Add'} ${level === 'ol' ? 'O/L ' : ''}Course`} onClose={onClose} wide>
      <form onSubmit={save} className="space-y-5">
        <div><label className="label">Course name *</label><input className="input" required value={f.title} onChange={(e) => set({ title: e.target.value })} /></div>
        <div><label className="label">Description</label><textarea rows={3} className="input" value={f.description} onChange={(e) => set({ description: e.target.value })} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Course image</label><FileInput image accept="image/*" value={f.image} onChange={(u) => set({ image: u })} /></div>
          {level !== 'ol' && <div><label className="label">A/L Year (empty = all years)</label>
            <select className="input" value={f.alYear} onChange={(e) => set({ alYear: e.target.value })}><option value="">All years</option>{years.map((y) => <option key={y} value={y}>A/L {y}</option>)}</select>
          </div>}
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <label className="label">Course type</label>
          <div className="flex gap-2">
            {[[true, 'Free'], [false, 'Paid']].map(([val, label]) => (
              <button type="button" key={label} onClick={() => set({ isFree: val })} className={`btn btn-sm flex-1 ${f.isFree === val ? 'btn-primary' : 'btn-outline'}`}>{label}</button>
            ))}
          </div>
          {!f.isFree && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div><label className="label">Price *</label><input className="input" placeholder="Rs. 2500" value={f.price} onChange={(e) => set({ price: e.target.value })} /></div>
              <div className="self-end text-xs text-slate-500">Paid courses are locked. Give students access from the “Students” button in the course list.</div>
            </div>
          )}
          <div className="mt-3"><label className="label">Duration (optional)</label><input className="input" placeholder="e.g. 6 hours" value={f.duration} onChange={(e) => set({ duration: e.target.value })} /></div>
        </div>

        {/* PDFs / materials */}
        <div>
          <label className="label">PDFs &amp; materials</label>
          <div className="space-y-2">
            {f.materials.map((m, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2">
                <input className="input min-w-[140px] flex-1" placeholder="Title" value={m.title || ''} onChange={(e) => set({ materials: f.materials.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)) })} />
                <FileInput accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,image/*" value={m.url} onChange={(u, name) => set({ materials: f.materials.map((x, k) => (k === i ? { ...x, url: u, title: x.title || name || '' } : x)) })} />
                <button type="button" className="btn btn-danger btn-sm" onClick={() => set({ materials: f.materials.filter((_, k) => k !== i) })}><Trash2 size={15} /></button>
              </div>
            ))}
            <button type="button" className="btn btn-outline btn-sm" onClick={() => set({ materials: [...f.materials, { title: '', url: '' }] })}><Plus size={15} /> Add PDF / material</button>
          </div>
        </div>

        {/* Videos + MCQ */}
        <div>
          <label className="label">YouTube videos &amp; MCQ questions</label>
          <div className="space-y-3">
            {f.videos.map((v, i) => {
              const thumb = ytThumb(v.url);
              const open = openV.has(i);
              return (
                <div key={v._id || i} className="rounded-2xl border border-slate-200">
                  <div className="flex items-center gap-3 p-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-600">{i + 1}</span>
                    {thumb && <img src={thumb} alt="" className="hidden h-10 w-16 rounded-lg object-cover sm:block" />}
                    <button type="button" className="min-w-0 flex-1 truncate text-left font-semibold text-slate-800" onClick={() => toggle(i)}>{v.title || 'Untitled video'} <span className="text-xs font-normal text-slate-400">· {v.questions.length} questions</span></button>
                    <button type="button" className="rounded-lg p-1.5 hover:bg-slate-100" onClick={() => toggle(i)}>{open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => { if (confirm('Remove this video and its questions?')) set({ videos: f.videos.filter((_, k) => k !== i) }); }}><Trash2 size={15} /></button>
                  </div>
                  {open && (
                    <div className="space-y-4 border-t border-slate-100 p-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div><label className="label">Video title *</label><input className="input" value={v.title} onChange={(e) => setVideo(i, { title: e.target.value })} /></div>
                        <div><label className="label">YouTube link *</label><input className="input" placeholder="https://www.youtube.com/watch?v=..." value={v.url || ''} onChange={(e) => setVideo(i, { url: e.target.value })} /></div>
                      </div>

                      <div className="space-y-4">
                        {v.questions.map((q, j) => (
                          <div key={q._id || j} className="rounded-xl bg-slate-50 p-3">
                            <div className="flex items-start gap-2">
                              <span className="mt-2.5 text-sm font-bold text-slate-500">Q{j + 1}</span>
                              <textarea rows={2} className="input flex-1" placeholder="Question text (optional when an image is uploaded)" value={q.question || ''} onChange={(e) => setQ(i, j, { question: e.target.value })} />
                              <button type="button" className="mt-1 rounded-lg p-2 text-red-500 hover:bg-red-50" title="Remove question" onClick={() => setVideo(i, { questions: v.questions.filter((_, k) => k !== j) })}><X size={16} /></button>
                            </div>
                            <div className="ml-7 mt-3 rounded-xl border border-slate-200 bg-white p-3">
                              <label className="label">Question image (optional)</label>
                              <FileInput image accept="image/png,image/jpeg,image/webp,image/gif" value={q.image || ''} onChange={(url) => setQ(i, j, { image: url })} />
                              {q.image && <><a href={fileUrl(q.image)} target="_blank" rel="noreferrer" className="mt-3 block"><img src={fileUrl(q.image)} alt={`Question ${j + 1} preview`} className="max-h-64 max-w-full rounded-lg object-contain" /></a><button type="button" className="mt-2 text-xs text-red-500 hover:underline" onClick={() => setQ(i, j, { image: '' })}>Remove question image</button></>}
                              <p className="mt-2 text-xs text-slate-500">Add text, an image, or both. Enter answer choices below and select the correct answer.</p>
                            </div>
                            {hasMath(q.question) && <div className="ml-7 mt-1 rounded-lg bg-white px-3 py-2 text-sm text-slate-800 ring-1 ring-slate-200"><span className="mr-2 text-xs text-slate-400">Preview</span><MathText>{q.question}</MathText></div>}
                            <div className="mt-2 space-y-2 pl-7">
                              {q.options.map((o, k) => (
                                <div key={k} className="flex items-center gap-2">
                                  <input type="radio" title="Correct answer" className="h-4 w-4 accent-emerald-600" name={`c-${i}-${j}`} checked={Number(q.correct) === k} onChange={() => setQ(i, j, { correct: k })} />
                                  <input className={`input py-2 ${Number(q.correct) === k ? 'border-emerald-400 bg-emerald-50' : ''}`} placeholder={`Answer ${k + 1}`} value={o} onChange={(e) => setOpt(i, j, k, e.target.value)} />
                                  {hasMath(o) && <span className="hidden max-w-[40%] shrink-0 overflow-x-auto rounded-lg bg-white px-2 py-1 text-sm ring-1 ring-slate-200 sm:block"><MathText>{o}</MathText></span>}
                                  {q.options.length > 2 && <button type="button" className="text-slate-400 hover:text-red-500" onClick={() => setQ(i, j, { options: q.options.filter((_, x) => x !== k), correct: Number(q.correct) === k ? 0 : Number(q.correct) > k ? Number(q.correct) - 1 : q.correct })}><X size={15} /></button>}
                                </div>
                              ))}
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-slate-500">● Select the correct answer · Formulas: write <code>$x^2+\frac{1}{2}$</code></span>
                                {q.options.length < 6 && <button type="button" className="text-xs font-semibold text-brand-600 hover:underline" onClick={() => setQ(i, j, { options: [...q.options, ''] })}>+ Add answer</button>}
                              </div>
                            </div>
                          </div>
                        ))}
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => setVideo(i, { questions: [...v.questions, blankQ()] })}><Plus size={15} /> Add question</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <button type="button" className="btn btn-outline w-full" onClick={() => { set({ videos: [...f.videos, blankV()] }); setOpenV((s) => new Set(s).add(f.videos.length)); }}><Plus size={16} /> Add YouTube video</button>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? '...' : 'Save course'}</button>
        </div>
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------ progress + access
function StudentsModal({ course, onClose, onChanged }) {
  const { years } = useOptions();
  const [tab, setTab] = useState('progress');
  const [progress, setProgress] = useState(null);
  const [enrolled, setEnrolled] = useState([]);
  const [students, setStudents] = useState([]);
  const [q, setQ] = useState('');
  const [yr, setYr] = useState('');

  const loadEnrolled = () => api.get(`/admin/courses/${course._id}/enrolled`).then((r) => setEnrolled(r.data));
  useEffect(() => {
    api.get(`/admin/courses/${course._id}/progress`).then((r) => setProgress(r.data));
    if (!course.isFree) { loadEnrolled(); api.get('/admin/students').then((r) => setStudents(r.data)); }
  }, [course._id]);

  const grant = async (body) => {
    try { const { data } = await api.post(`/admin/courses/${course._id}/enroll`, body); toast.success(`Access given (${data.added})`); loadEnrolled(); onChanged(); } catch (e) { toast.error(errMsg(e)); }
  };
  const revoke = async (uid) => { await api.delete(`/admin/courses/${course._id}/enroll/${uid}`); loadEnrolled(); };

  const hits = q.trim() ? students.filter((s) => `${s.name} ${s.indexNumber} ${s.email}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : [];
  const has = new Set(enrolled.map((u) => u._id));

  return (
    <Modal title={`Students – ${course.title}`} onClose={onClose} wide>
      <div className="mb-4 flex gap-2">
        <button className={`btn btn-sm ${tab === 'progress' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('progress')}>Progress &amp; marks</button>
        {!course.isFree && <button className={`btn btn-sm ${tab === 'access' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTab('access')}>Access ({enrolled.length})</button>}
      </div>

      {tab === 'progress' && (!progress ? <Spinner /> : progress.length === 0 ? <p className="py-8 text-center text-slate-500">No student has started this course yet.</p> : (
        <div className="overflow-x-auto"><table className="w-full">
          <thead className="bg-slate-50"><tr>{['Student', 'Index', 'Videos', 'Marks', 'Status'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {progress.map((p) => (
              <tr key={p._id}>
                <td className="td font-semibold">{p.user.name}</td><td className="td">{p.user.indexNumber}</td>
                <td className="td">{p.done}/{p.count}</td><td className="td">{p.total ? `${p.score}/${p.total}` : '—'}</td>
                <td className="td">{p.completed ? <span className="badge bg-emerald-100 text-emerald-700">Completed</span> : <span className="badge bg-slate-100 text-slate-600">In progress</span>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      ))}

      {tab === 'access' && (
        <div className="space-y-5">
          <div>
            <label className="label">Give access to a student</label>
            <div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Search name / index number" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            {hits.length > 0 && <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {hits.map((s) => (
                <div key={s._id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span><b>{s.name}</b> · {s.indexNumber} · A/L {s.alYear}</span>
                  {has.has(s._id) ? <span className="text-xs text-emerald-600">Has access</span> : <button className="btn btn-primary btn-sm" onClick={() => grant({ userId: s._id })}><UserPlus size={14} /> Add</button>}
                </div>
              ))}
            </div>}
          </div>
          <div>
            <label className="label">Or give access to a whole A/L year</label>
            <div className="flex flex-wrap gap-2 sm:flex-nowrap">
              <select className="input" value={yr} onChange={(e) => setYr(e.target.value)}><option value="">Select year</option>{years.map((y) => <option key={y} value={y}>A/L {y}</option>)}</select>
              <button className="btn btn-primary" disabled={!yr} onClick={() => grant({ alYear: yr })}>Give access</button>
            </div>
          </div>
          <div>
            <label className="label">Students with access ({enrolled.length})</label>
            {enrolled.length === 0 ? <p className="text-sm text-slate-500">No one yet.</p> : (
              <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {enrolled.map((u) => (
                  <div key={u._id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span><b>{u.name}</b> · {u.indexNumber} · A/L {u.alYear}</span>
                    <button className="btn btn-danger btn-sm" onClick={() => revoke(u._id)}><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ------------------------------------------------------------------ list page
export default function AdminCourses({ level = 'al' }) {
  const { t } = useLang();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // {mode:'edit'|'students', row}

  const load = () => api.get('/admin/courses').then((r) => setRows(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const remove = async (r) => {
    if (!confirm(`Delete "${r.title}"? Student progress will be deleted too.`)) return;
    try { await api.delete(`/admin/courses/${r._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const list = rows.filter((r) => (r.level === 'ol') === (level === 'ol') && r.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-brand-900">{level === 'ol' ? t('O/L Courses') : t('Courses')}</h2>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:flex-none"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input w-full pl-9 sm:w-52" placeholder={t('Search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <button className="btn btn-primary" onClick={() => setModal({ mode: 'edit' })}><Plus size={18} /> {t('Add')}</button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        {loading ? <Spinner /> : (
          <table className="w-full">
            <thead className="bg-slate-50"><tr>{['Image', 'Course', 'Type', 'Videos', 'MCQ', 'PDFs', 'Year'].map((h) => <th key={h} className="th">{h}</th>)}<th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((r) => (
                <tr key={r._id} className="transition hover:bg-brand-50/40">
                  <td className="td">{r.image ? <img src={fileUrl(r.image)} alt="" className="h-10 w-14 rounded-lg object-cover" /> : '—'}</td>
                  <td className="td font-bold">{r.title}</td>
                  <td className="td">{r.isFree ? <span className="badge bg-emerald-100 text-emerald-700">Free</span> : <span className="badge bg-amber-100 text-amber-700">Paid · {r.price}</span>}</td>
                  <td className="td">{r.videos.length}</td>
                  <td className="td">{r.videos.reduce((n, v) => n + v.questions.length, 0)}</td>
                  <td className="td">{(r.materials || []).length}</td>
                  <td className="td">{r.alYear || 'All'}</td>
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      <button className="btn btn-outline btn-sm" title="Students & progress" onClick={() => setModal({ mode: 'students', row: r })}><Users size={15} /></button>
                      <button className="btn btn-outline btn-sm" title="Edit" onClick={() => setModal({ mode: 'edit', row: r })}><Pencil size={15} /></button>
                      <button className="btn btn-danger btn-sm" title="Delete" onClick={() => remove(r)}><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-slate-500">No courses</td></tr>}
            </tbody>
          </table>
        )}
      </div>

      <AnimatePresence>
        {modal?.mode === 'edit' && <Editor key="e" level={level} initial={modal.row} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
        {modal?.mode === 'students' && <StudentsModal key="s" course={modal.row} onClose={() => setModal(null)} onChanged={load} />}
      </AnimatePresence>
    </div>
  );
}
