import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { AlertTriangle, Award, CheckCircle2, Clock, Eye, FileText, Hourglass, ListTodo, PenLine, PlayCircle, Upload } from 'lucide-react';
import api, { errMsg, fileUrl, fmtDate, fmtDateTime, fmtDuration } from '../../api';
import { useLang } from '../../context/LangContext';
import { Empty, Spinner } from '../../components/Motion';
import MathText from '../../components/MathText';

const PARTS = [['applied', 'Applied'], ['pure', 'Pure']];
const KINDS = [['theory', 'Theory Papers'], ['revision', 'Revision Papers']];

const STATUS = {
  todo: { label: 'To-do', cls: 'bg-slate-100 text-slate-600', icon: ListTodo },
  in_progress: { label: 'In progress', cls: 'bg-amber-50 text-amber-700', icon: Hourglass },
  upload_pending: { label: 'Time up – submit now', cls: 'bg-red-50 text-red-600', icon: AlertTriangle },
  uploaded: { label: 'Uploaded', cls: 'bg-emerald-50 text-emerald-700', icon: CheckCircle2 },
  marked: { label: 'Marked', cls: 'bg-brand-50 text-brand-700', icon: Award },
  missed: { label: 'Not submitted', cls: 'bg-red-50 text-red-600', icon: AlertTriangle },
};

function PartBlock({ label, info, onOpen }) {
  const { t } = useLang();
  const st = STATUS[info.status];
  const Icon = st.icon;

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-bold text-brand-900">{t(label)} Paper</div>
        <span className={`badge ${st.cls}`}><Icon size={12} /> {st.label}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
        <span className="flex items-center gap-1"><Clock size={14} /> {t('Paper time')} {fmtDuration(info.durationMin)}</span>
        <span className="flex items-center gap-1"><Upload size={14} /> {t('Submission time')} {fmtDuration(info.submissionMin)}</span>
      </div>
      {(info.status === 'in_progress' || info.status === 'upload_pending') && (
        <div className="mt-2 space-y-0.5 text-xs text-slate-500">
          <div>{t('Paper time ends')}: <b className="text-slate-700">{fmtDateTime(info.endsAt)}</b></div>
          <div>{t('Submission closes')}: <b className="text-slate-700">{fmtDateTime(info.submitEndsAt)}</b></div>
        </div>
      )}

      {info.status === 'marked' && (
        <div className="mt-3 text-2xl font-bold text-brand-700">{info.marks}<span className="text-sm font-medium text-slate-400"> / {info.totalMarks}</span></div>
      )}
      {info.status === 'uploaded' && <p className="mt-2 text-sm text-slate-500">Waiting for marks from your teacher.</p>}
      {info.status === 'missed' && <p className="mt-2 text-sm text-red-500">The paper time and submission time have ended.</p>}

      <div className="mt-auto pt-4">
        {info.status === 'todo' && <button className="btn btn-primary btn-sm w-full" onClick={onOpen}><PlayCircle size={16} /> Start {t(label)} Paper</button>}
        {info.status === 'in_progress' && (
          <div className="space-y-2">
            <button className="btn btn-accent btn-sm w-full" onClick={onOpen}><PlayCircle size={16} /> Continue {t(label)} Paper</button>
            <button className="btn btn-outline btn-sm w-full" onClick={() => onOpen(true)}><Upload size={16} /> {t('Upload answers')}</button>
          </div>
        )}
        {info.status === 'upload_pending' && <button className="btn btn-accent btn-sm w-full" onClick={onOpen}><Upload size={16} /> Upload answers</button>}
        {(info.status === 'uploaded' || info.status === 'marked') && <button className="btn btn-outline btn-sm w-full" onClick={onOpen}><Eye size={16} /> View submission</button>}
        {/* after the paper is finished the student can open the question paper again whenever they want */}
        {info.markingScheme && <a href={fileUrl(info.markingScheme)} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm mt-2 w-full"><FileText size={16} /> Marking scheme</a>}
        {info.file && <a href={fileUrl(info.file)} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm mt-2 w-full"><FileText size={16} /> {t('View question paper')}</a>}
      </div>
    </div>
  );
}

export default function WritePapers() {
  const { t } = useLang();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [kind, setKind] = useState('theory');
  useEffect(() => { api.get('/student/written-papers').then((r) => setD(r.data)); }, []);
  if (!d) return <Spinner />;

  const open = async (paper, part, info, label, upload = false) => {
    // First click: the timer starts right away on the server. Later clicks just resume.
    if (info.status === 'todo') {
      const ok = confirm(`Start the ${label} Paper now?\n\nYou have ${fmtDuration(info.durationMin)}. The timer starts immediately and cannot be paused or restarted.`);
      if (!ok) return;
      try { await api.post(`/student/written-papers/${paper._id}/${part}/start`); } catch (e) { return toast.error(errMsg(e)); }
    }
    nav(`/student/write-papers/${paper._id}/${part}${upload ? '?upload=1' : ''}`);
  };

  const shown = d.papers.filter((p) => (p.kind || 'theory') === kind);

  return (
    <div>
      <h2 className="mb-4 text-2xl font-extrabold text-brand-900">{t('Write Papers')}</h2>
      <div className="mb-5 flex flex-wrap gap-2">
        {KINDS.map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-full px-5 py-2 text-sm font-semibold transition ${kind === k ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30' : 'bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-600'}`}>
            {t(l)} <span className={`ml-1 text-xs ${kind === k ? 'text-white/80' : 'text-slate-400'}`}>({d.papers.filter((p) => (p.kind || 'theory') === k).length})</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? <Empty>{kind === 'revision' ? 'No revision papers have been published yet' : 'No theory papers have been published yet'}</Empty> : (
        <div className="grid gap-6 lg:grid-cols-2">
          {shown.map((p, i) => (
            <motion.div key={p._id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="card p-5">
              <div className="flex items-start gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><PenLine /></div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-brand-900">{p.title}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    {p.alYear && <span className="badge bg-amber-50 text-amber-700">A/L {p.alYear}</span>}
                    <span className="text-slate-400">Published {fmtDate(p.publishAt)}</span>
                  </div>
                </div>
              </div>
              {p.description && <p className="mt-3 text-sm text-slate-600"><MathText>{p.description}</MathText></p>}

              <div className={`mt-4 grid gap-3 ${PARTS.filter(([k]) => p[k]).length > 1 ? 'sm:grid-cols-2' : ''}`}>
                {PARTS.map(([key, label]) => p[key] && <PartBlock key={key} label={label} info={p[key]} onOpen={(upload) => open(p, key, p[key], label, upload === true)} />)}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
