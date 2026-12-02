import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Award, CheckCircle2, ExternalLink, FileText, Loader2, Timer, Upload, X } from 'lucide-react';
import api, { errMsg, fileUrl, fmtDateTime, fmtDuration } from '../../api';
import { Spinner } from '../../components/Motion';
import { useLang } from '../../context/LangContext';

const pad = (n) => String(n).padStart(2, '0');
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};
const isPdf = (u) => /\.pdf($|\?)/i.test(u || '');
const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

// One selected file: image thumbnail (or PDF icon), name, size, open + remove
function PickedFile({ file, index, onRemove }) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  const [broken, setBroken] = useState(false); // e.g. HEIC photos cannot be previewed by every browser
  const img = file.type.startsWith('image/') && !broken;
  const tooBig = file.size > 15 * 1024 * 1024;
  return (
    <div className={`relative overflow-hidden rounded-xl border bg-white ${tooBig ? 'border-red-300' : 'border-slate-200'}`}>
      <a href={url} target="_blank" rel="noreferrer" title="Open" className="block aspect-[4/3] bg-slate-100">
        {img
          ? <img src={url} alt={file.name} onError={() => setBroken(true)} className="h-full w-full object-cover" />
          : <div className="grid h-full w-full place-items-center text-brand-500"><FileText size={42} /></div>}
      </a>
      <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-bold text-white">{index + 1}</span>
      <button type="button" onClick={onRemove} title="Remove" className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-red-500 shadow hover:bg-red-50"><X size={16} /></button>
      <div className="px-3 py-2">
        <div className="truncate text-sm font-medium text-slate-800" title={file.name}>{file.name}</div>
        <div className={`text-xs ${tooBig ? 'font-semibold text-red-500' : 'text-slate-500'}`}>{file.type === 'application/pdf' ? 'PDF' : 'Image'} · {size(file.size)}{tooBig && ' · over 15 MB'}</div>
      </div>
    </div>
  );
}

export default function WritePaperExam() {
  const { id, part } = useParams();
  const nav = useNavigate();
  const { t } = useLang();
  const { search } = useLocation();
  const uploadRef = useRef(null);
  const base = `/student/written-papers/${id}/${part}`;

  const [s, setS] = useState(null);
  const [offset, setOffset] = useState(0); // server time - device time, so a wrong phone clock can't change the timer
  const [tick, setTick] = useState(Date.now());
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const warned = useRef({ five: false, up: false, one: false });

  const goUpload = () => uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const apply = (d) => { setS(d); setOffset(new Date(d.now).getTime() - Date.now()); };

  useEffect(() => {
    api.get(`${base}/session`)
      .then((r) => apply(r.data))
      .catch((e) => { toast.error(errMsg(e)); nav('/student/write-papers', { replace: true }); });
  }, [base]);

  useEffect(() => { const t = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(t); }, []);

  const endsAt = s ? new Date(s.endsAt).getTime() : 0;
  const remaining = s ? endsAt - (tick + offset) : 0;
  const timeUp = !!s && remaining <= 0;
  // submission time: calculated from the moment the paper time ends
  const subEndsAt = s ? new Date(s.submitEndsAt).getTime() : 0;
  const subRemaining = s ? subEndsAt - (tick + offset) : 0;
  const closed = !!s && subRemaining <= 0;
  const submitted = !!s?.submittedAt;
  const marked = s?.marks != null;
  const canUpload = !!s && !marked && !closed; // allowed any time: before the paper time ends, during it, or in the submission time
  useEffect(() => { if (s && search.includes('upload=1')) setTimeout(goUpload, 400); }, [!!s]);

  useEffect(() => {
    if (!s || submitted) return;
    if (remaining <= 5 * 60000 && remaining > 0 && !warned.current.five) { warned.current.five = true; toast('5 minutes left!', { icon: '⏰' }); }
    if (timeUp && !closed && !warned.current.up) { warned.current.up = true; toast.error(`Paper time is up! Submission time started – upload your answers within ${s.submissionMin} minutes.`, { duration: 8000 }); }
    if (timeUp && subRemaining <= 60000 && subRemaining > 0 && !warned.current.one) { warned.current.one = true; toast.error('Less than 1 minute left to submit!'); }
  }, [remaining, timeUp, closed, subRemaining, submitted, s]);

  const addFiles = (e) => {
    // copy the FileList BEFORE clearing the input – the state updater runs later, when the list would already be empty
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (!picked.length) return;
    setFiles((prev) => [...prev, ...picked].slice(0, 20));
  };

  const submit = async () => {
    if (!files.length) return toast.error('Select at least one file');
    if (files.some((f) => f.size > 15 * 1024 * 1024)) return toast.error('Remove the files that are over 15 MB');
    if (!timeUp && !submitted && !confirm(`You still have ${clock(remaining)} of paper time left.\n\nSubmit your answers now? You can replace them later until the submission time ends.`)) return;
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    setBusy(true);
    try {
      const { data } = await api.post(`${base}/submit`, fd);
      apply(data);
      setFiles([]);
      toast.success('Answers uploaded successfully');
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  if (!s) return <Spinner />;

  const label = part === 'applied' ? 'Applied' : 'Pure';
  const showUpload = canUpload; // upload box is always open – no need to wait for the timer
  const danger = !submitted && remaining <= 5 * 60000;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link to="/student/write-papers" className="inline-flex items-center gap-1 text-sm text-brand-600 hover:underline"><ArrowLeft size={16} /> Back to Write Papers</Link>

      {/* Header + timer */}
      <div className={`card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 ${danger && !timeUp ? 'ring-2 ring-red-300' : ''}`}>
        <div>
          <div className="text-xs font-semibold uppercase text-slate-400">{label} Paper · {fmtDuration(s.durationMin)} · {s.totalMarks} marks</div>
          <h2 className="break-words text-lg font-extrabold text-brand-900 sm:text-xl">{s.title}</h2>
          <div className="text-sm text-slate-500">Started {fmtDateTime(s.startedAt)}</div>
        </div>
        {submitted ? (
          <div className="rounded-2xl bg-emerald-50 px-5 py-3 text-emerald-700"><div className="flex items-center gap-2 font-bold"><CheckCircle2 size={20} /> Uploaded</div></div>
        ) : (
          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            {canUpload && <button className="btn btn-accent w-full self-center sm:w-auto" onClick={goUpload}><Upload size={18} /> {t('Upload answers')}</button>}
            {/* 1) paper time */}
            <div className={`min-w-0 flex-1 rounded-2xl px-3 py-3 text-center sm:flex-none sm:px-5 ${timeUp ? 'bg-slate-100 text-slate-400' : danger ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-700'}`}>
              <div className="flex items-center justify-center gap-1 text-xs font-semibold uppercase"><Timer size={14} /> {timeUp ? t('Paper time ended') : t('Paper time left')}</div>
              <div className="font-mono text-2xl font-bold tabular-nums sm:text-3xl md:text-4xl">{clock(remaining)}</div>
            </div>
            {/* 2) submission time – waits until the paper time is over, then counts down */}
            <div className={`min-w-0 flex-1 rounded-2xl px-3 py-3 text-center sm:flex-none sm:px-5 ${closed ? 'bg-red-50 text-red-600' : timeUp ? (subRemaining <= 60000 ? 'bg-red-50 text-red-600 ring-2 ring-red-300' : 'bg-amber-50 text-amber-700') : 'bg-slate-50 text-slate-400'}`}>
              <div className="flex items-center justify-center gap-1 text-xs font-semibold uppercase"><Upload size={14} /> {closed ? t('Submission closed') : timeUp ? t('Submission time left') : t('Submission time')}</div>
              <div className="font-mono text-2xl font-bold tabular-nums sm:text-3xl md:text-4xl">{clock(timeUp ? subRemaining : s.submissionMin * 60000)}</div>
              {!timeUp && <div className="text-[11px]">{t('starts when paper time ends')}</div>}
            </div>
          </div>
        )}
      </div>

      {/* Marks */}
      {marked && (
        <div className="card flex items-center gap-4 bg-brand-50 p-5">
          <Award className="text-brand-600" size={32} />
          <div><div className="text-sm text-slate-500">Your marks</div><div className="text-3xl font-bold text-brand-700">{s.marks}<span className="text-base font-medium text-slate-400"> / {s.totalMarks}</span></div></div>
        </div>
      )}

      {/* Question paper */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2 font-semibold text-brand-900"><FileText size={18} /> Question paper</div>
          <a href={fileUrl(s.file)} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><ExternalLink size={15} /> Open in new tab</a>
        </div>
        {isPdf(s.file)
          ? (
            <>
              <iframe title="Question paper" src={fileUrl(s.file)} className="hidden h-[75vh] w-full bg-slate-100 md:block" />
              <div className="bg-slate-50 p-6 text-center md:hidden">
                <FileText className="mx-auto text-brand-500" size={40} />
                <p className="mt-2 text-sm text-slate-500">Open the question paper in your phone's PDF viewer.</p>
                <a href={fileUrl(s.file)} target="_blank" rel="noreferrer" className="btn btn-primary mt-4 w-full"><ExternalLink size={16} /> Open question paper</a>
              </div>
            </>
          )
          : <div className="bg-slate-100 p-3"><img src={fileUrl(s.file)} alt="Question paper" className="mx-auto max-w-full rounded-lg" /></div>}
      </div>

      {submitted && (
        <div className="card p-5">
          <div className="flex items-center gap-2 font-bold text-emerald-700"><CheckCircle2 size={18} /> Answers uploaded {fmtDateTime(s.submittedAt)}{s.late && <span className="badge bg-amber-50 text-amber-700">Late</span>}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {s.files.map((f, i) => <a key={f} href={fileUrl(f)} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm"><FileText size={15} /> File {i + 1}</a>)}
          </div>
        </div>
      )}

      {showUpload && (
        <div ref={uploadRef} className="card p-4 ring-2 ring-brand-100 sm:p-5">
          <h3 className="text-base font-bold text-brand-900 sm:text-lg">{submitted ? 'Replace your answers' : 'Upload your answers'} <span className="text-sm font-normal text-slate-400">– {t('you can upload at any time, even before the paper time ends')}</span></h3>
          <p className="mt-1 text-sm text-slate-500">
            Photos (JPG / PNG) or a PDF of your answer sheets – up to 20 files, 15 MB each.
            {timeUp && ` Submission time is running – you can upload until ${fmtDateTime(s.submitEndsAt)}. Uploads after the paper time are marked late.`}
          </p>

          {files.length > 0 && (
            <>
              <div className="mt-4 text-sm font-semibold text-brand-900">{files.length} {files.length === 1 ? 'file' : 'files'} selected</div>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {files.map((f, i) => <PickedFile key={`${f.name}-${f.size}-${f.lastModified}-${i}`} file={f} index={i} onRemove={() => setFiles(files.filter((_, k) => k !== i))} />)}
              </div>
            </>
          )}

          {files.length === 0 && <p className="mt-3 text-sm text-slate-500">{t('Select at least one file to enable the Submit button.')}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <label className="btn btn-outline cursor-pointer">
              <Upload size={18} /> {files.length ? 'Add more files' : 'Choose files'}
              <input type="file" hidden multiple accept="image/*,application/pdf" onChange={addFiles} />
            </label>
            <button className="btn btn-primary" disabled={busy || files.length === 0} onClick={submit} title={files.length === 0 ? 'Select a file first' : ''}>
              {busy ? <><Loader2 size={18} className="animate-spin" /> Uploading…</> : <><CheckCircle2 size={18} /> Submit answers</>}
            </button>
          </div>
        </div>
      )}

      {canUpload && !submitted && !timeUp && (
        <div className="sticky bottom-3 z-20 flex justify-center px-1">
          <button className="btn btn-primary max-w-full px-4 text-sm shadow-xl sm:text-base" onClick={goUpload}><Upload size={18} /> {t('Finished? Upload my answers')} · {clock(remaining)}</button>
        </div>
      )}

      {!submitted && closed && (
        <div className="card border-red-200 bg-red-50 p-5 text-red-600">The paper time and the submission time for this paper have ended, so answers can no longer be uploaded. Please contact your teacher.</div>
      )}
    </div>
  );
}
