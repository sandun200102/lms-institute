import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, Download, FileText, Search } from 'lucide-react';
import api, { fileUrl, fmtDate } from '../api';
import { useLang } from '../context/LangContext';
import { Empty, Reveal, Spinner } from '../components/Motion';
import CourseCard from '../components/CourseCard';
import MathText from '../components/MathText';

const TABS = [
  ['courses', 'Courses', BookOpen],
  ['papers', 'Papers', FileText],
];

function OLCourses() {
  const { t } = useLang();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/public/courses', { params: { level: 'ol' } }).then((r) => setList(r.data)).finally(() => setLoading(false)); }, []);
  if (loading) return <Spinner />;
  if (!list.length) return <div className="mt-8"><Empty>{t('No courses yet')}</Empty></div>;
  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((c, i) => <Reveal key={c._id} delay={(i % 3) * 0.1}><CourseCard c={c} /></Reveal>)}
    </div>
  );
}

function OLPapers() {
  const { t } = useLang();
  const [cats, setCats] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => { api.get('/public/categories').then((r) => setCats(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => {
      api.get('/public/papers', { params: { level: 'ol', category, q } }).then((r) => setPapers(r.data)).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [category, q]);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap gap-2">
        {[{ _id: '', name: t('All') }, ...cats].map((c) => (
          <button key={c._id} onClick={() => setCategory(c._id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 sm:px-5 ${category === c._id ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30' : 'bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-600'}`}>
            {c.name}
          </button>
        ))}
      </div>
      <div className="relative mt-5 max-w-md">
        <Search size={18} className="absolute left-3 top-3 text-slate-400" />
        <input className="input pl-10" placeholder={t('Search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {loading ? <Spinner /> : papers.length === 0 ? (
        <div className="mt-8"><Empty>{t('No papers found')}</Empty></div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {papers.map((p, i) => (
            <motion.div key={p._id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="card card-hover flex flex-col p-5">
              <div className="flex items-start gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-50 text-red-500"><FileText /></div>
                <div className="min-w-0">
                  <h3 className="break-words font-bold text-brand-900">{p.title}</h3>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    {p.category && <span className="badge bg-brand-50 text-brand-700">{p.category.name}</span>}
                    {p.alYear && <span className="badge bg-amber-50 text-amber-700">{p.alYear}</span>}
                    <span className="text-slate-400">{fmtDate(p.createdAt)}</span>
                  </div>
                </div>
              </div>
              {p.description && <p className="mt-3 text-sm text-slate-600"><MathText>{p.description}</MathText></p>}
              <div className="mt-4">
                {[['Paper', p.file], ['Applied paper', p.appliedFile], ['Pure paper', p.pureFile], ['Marking scheme', p.markingScheme], ['Applied marking scheme', p.appliedMarkingScheme], ['Pure marking scheme', p.pureMarkingScheme]].filter(([, u]) => u).map(([label, u]) => (
                  <a key={u} href={fileUrl(u)} target="_blank" rel="noreferrer" download className="btn btn-primary btn-sm w-full"><Download size={16} /> {label}</a>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OLMaths() {
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'papers' ? 'papers' : 'courses';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <h1 className="section-title">{t('O/L Mathematics')}</h1>

      <div className="mt-6 inline-flex rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-slate-100">
        {TABS.map(([key, label, Icon]) => (
          <button key={key} onClick={() => setParams(key === 'courses' ? {} : { tab: key })}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-300 sm:px-8 ${tab === key ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-600'}`}>
            <Icon size={17} /> {t(label)}
          </button>
        ))}
      </div>

      {tab === 'courses' ? <OLCourses /> : <OLPapers />}
    </div>
  );
}
