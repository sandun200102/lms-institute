import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ListChecks, PlayCircle } from 'lucide-react';
import api, { fileUrl } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { Spinner } from '../components/Motion';
import { PriceBadge } from '../components/CourseCard';
import MathText from '../components/MathText';

export default function CourseDetail() {
  const { id } = useParams();
  const { t } = useLang();
  const { user } = useAuth();
  const nav = useNavigate();
  const [c, setC] = useState(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => { api.get(`/public/courses/${id}`).then((r) => setC(r.data)).catch(() => setMissing(true)); }, [id]);

  if (missing) return <div className="py-32 text-center text-xl font-bold text-brand-900">{t('Course not found')}</div>;
  if (!c) return <Spinner />;

  const start = () => {
    if (!user) return nav('/login');
    nav(user.role === 'admin' ? '/admin/courses' : `/student/courses/${c._id}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <Link to="/courses" className="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><ArrowLeft size={16} /> {t('Maths Courses')}</Link>
      <div className="card overflow-hidden">
        <div className="h-44 bg-gradient-to-br from-brand-600 to-brand-900 bg-cover bg-center md:h-72" style={c.image ? { backgroundImage: `url(${fileUrl(c.image)})` } : {}} />
        <div className="p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-3"><PriceBadge c={c} />{c.alYear && <span className="badge bg-brand-50 text-brand-700">A/L {c.alYear}</span>}{c.duration && <span className="badge bg-slate-100 text-slate-600">{c.duration}</span>}</div>
          <h1 className="mt-3 break-words text-2xl font-extrabold text-brand-900 sm:text-3xl">{c.title}</h1>
          <p className="mt-3 text-slate-600"><MathText>{c.description}</MathText></p>

          <h2 className="mb-3 mt-8 text-lg font-extrabold text-brand-900">{t('Course content')} · {c.videos.length} {t('videos')}</h2>
          <ol className="divide-y divide-slate-100 rounded-2xl border border-slate-100">
            {c.videos.map((v, i) => (
              <li key={v._id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-600">{i + 1}</span>
                <span className="flex min-w-0 flex-1 items-center gap-2 font-medium text-slate-800"><PlayCircle size={16} className="text-slate-400" /> {v.title}</span>
                {v.questionCount > 0 && <span className="flex items-center gap-1 text-xs text-slate-500"><ListChecks size={14} /> {v.questionCount} MCQ</span>}
              </li>
            ))}
          </ol>
          <button className="btn btn-primary mt-8" onClick={start}>{user ? t('Start course') : t('Login to start')}</button>
          {!c.isFree && <p className="mt-3 text-sm text-slate-500">{t('This is a paid course. After you pay, the admin will unlock it for your account.')}</p>}
        </div>
      </div>
    </div>
  );
}
