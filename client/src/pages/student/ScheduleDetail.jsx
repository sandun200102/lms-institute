import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, ExternalLink, FileText, Lock, PlayCircle, Video } from 'lucide-react';
import api, { errMsg, fileUrl, fmtDate } from '../../api';
import { useLang } from '../../context/LangContext';
import { Spinner } from '../../components/Motion';
import MathText from '../../components/MathText';

const kinds = { Notes: 'Notes', Paper: 'Papers', Material: 'Materials', Recording: 'Recordings', Link: 'Links' };

export default function ScheduleDetail() {
  const { t } = useLang();
  const { id } = useParams();
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get(`/student/schedules/${id}`).then((r) => setS(r.data)).catch((e) => setErr(errMsg(e))); }, [id]);

  if (err) return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      <Lock className="mx-auto text-red-500" size={40} />
      <p className="mt-4 text-slate-700">{err}</p>
      <Link to="/student/schedules" className="btn btn-outline mt-5">← {t('Class Schedule')}</Link>
    </div>
  );
  if (!s) return <Spinner />;

  const groups = Object.keys(kinds).map((k) => [k, (s.attachments || []).filter((a) => a.kind === k)]).filter(([, l]) => l.length);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/student/schedules" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><ArrowLeft size={16} /> {t('Class Schedule')}</Link>
      <div className="card overflow-hidden">
        <div className="h-56 bg-gradient-to-br from-brand-600 to-brand-900 bg-cover bg-center" style={s.image ? { backgroundImage: `url(${fileUrl(s.image)})` } : {}} />
        <div className="p-6">
          <h1 className="text-2xl font-extrabold text-brand-900">{s.title}</h1>
          <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-500">
            {s.date && <span className="flex items-center gap-1"><CalendarDays size={16} /> {fmtDate(s.date)}</span>}
            {s.time && <span className="flex items-center gap-1"><Clock size={16} /> {s.time}</span>}
          </div>
          {s.description && <p className="mt-4 text-slate-600"><MathText>{s.description}</MathText></p>}
          <div className="mt-5 flex flex-wrap gap-3">
            {s.zoomLink && <a href={s.zoomLink} target="_blank" rel="noreferrer" className="btn btn-primary"><Video size={18} /> {t('Join Zoom')}</a>}
            {s.recordingLink && <a href={s.recordingLink} target="_blank" rel="noreferrer" className="btn btn-accent"><PlayCircle size={18} /> {t('Watch Recording')}</a>}
          </div>
        </div>
      </div>

      {s.text && <div className="card p-6 text-slate-700"><MathText>{s.text}</MathText></div>}

      {groups.map(([k, list]) => (
        <div key={k} className="card p-6">
          <h3 className="mb-3 text-lg font-bold text-brand-900">{kinds[k]}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {list.map((a, i) => (
              <a key={i} href={a.url?.startsWith('/') ? fileUrl(a.url) : a.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-brand-500 hover:bg-brand-50">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-100 text-brand-600">{k === 'Link' || k === 'Recording' ? <ExternalLink size={18} /> : <FileText size={18} />}</div>
                <span className="font-medium text-slate-800">{a.title || a.url}</span>
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
