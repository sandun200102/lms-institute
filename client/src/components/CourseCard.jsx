import { Link } from 'react-router-dom';
import { Clock, GraduationCap, PlayCircle, Lock, BadgeCheck } from 'lucide-react';
import { fileUrl } from '../api';
import { useLang } from '../context/LangContext';
import MathText from './MathText';

export const PriceBadge = ({ c }) => {
  const { t } = useLang();
  return c.isFree
    ? <span className="badge bg-emerald-100 text-emerald-700">{t('Free')}</span>
    : <span className="badge bg-amber-100 text-amber-700">{t('Paid')}{c.price ? ` · ${c.price}` : ''}</span>;
};

/** Course card used on Home + Courses pages */
export default function CourseCard({ c, to }) {
  const { t } = useLang();
  return (
    <Link to={to || `/courses/${c._id}`} className="card card-hover flex h-full flex-col overflow-hidden">
      <div className="relative h-44 bg-gradient-to-br from-brand-600 to-brand-900 bg-cover bg-center" style={c.image ? { backgroundImage: `url(${fileUrl(c.image)})` } : {}}>
        <div className="absolute left-3 top-3"><PriceBadge c={c} /></div>
        {c.locked && <div className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"><Lock size={15} /></div>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold text-brand-900">{c.title}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-600"><MathText>{c.description}</MathText></p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <span className="flex items-center gap-1"><PlayCircle size={16} /> {c.videoCount} {t('videos')}</span>
          {c.alYear && <span className="flex items-center gap-1"><GraduationCap size={16} /> A/L {c.alYear}</span>}
          {c.duration && <span className="flex items-center gap-1"><Clock size={16} /> {c.duration}</span>}
        </div>
        {typeof c.done === 'number' && !c.locked && c.videoCount > 0 && (
          <div className="mt-4">
            {c.completed ? (
              <div className="flex items-center justify-between text-sm font-semibold text-emerald-600">
                <span className="flex items-center gap-1"><BadgeCheck size={16} /> {t('Completed')}</span>
                {c.total > 0 && <span>{c.score}/{c.total}</span>}
              </div>
            ) : (
              <>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${(c.done / c.videoCount) * 100}%` }} /></div>
                <div className="mt-1 text-xs text-slate-500">{c.done}/{c.videoCount} {t('videos')}</div>
              </>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
