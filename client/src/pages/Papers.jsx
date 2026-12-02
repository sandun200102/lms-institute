import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, FileText, Search } from 'lucide-react';
import api, { fileUrl, fmtDate } from '../api';
import { useLang } from '../context/LangContext';
import { useOptions } from '../hooks';
import { Empty, Spinner } from '../components/Motion';
import MathText from '../components/MathText';

export default function Papers() {
  const { t } = useLang();
  const [params, setParams] = useSearchParams();
  const { years } = useOptions();
  const [cats, setCats] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [alYear, setAlYear] = useState('');
  const category = params.get('category') || '';

  useEffect(() => { api.get('/public/categories').then((r) => setCats(r.data)); }, []);
  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => {
      api.get('/public/papers', { params: { category, alYear, q } }).then((r) => setPapers(r.data)).finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(id);
  }, [category, alYear, q]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <h1 className="section-title">{t('Papers')}</h1>

      <div className="mt-8 flex flex-wrap gap-2">
        {[{ _id: '', name: t('All') }, ...cats].map((c) => (
          <button
            key={c._id}
            onClick={() => setParams(c._id ? { category: c._id } : {})}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-300 sm:px-5 ${
              category === c._id ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30' : 'bg-white text-slate-600 hover:bg-brand-50 hover:text-brand-600'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <div className="relative min-w-[180px] flex-1">
          <Search size={18} className="absolute left-3 top-3 text-slate-400" />
          <input className="input pl-10" placeholder={t('Search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={alYear} onChange={(e) => setAlYear(e.target.value)}>
          <option value="">{t('Year')}: {t('All')}</option>
          {years.map((y) => <option key={y}>{y}</option>)}
        </select>
      </div>

      {loading ? <Spinner /> : papers.length === 0 ? (
        <div className="mt-8"><Empty>{t('No papers found')}</Empty></div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {papers.map((p, i) => (
              <motion.div key={p._id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.04 }} className="card card-hover flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-50 text-red-500"><FileText /></div>
                  <div className="min-w-0">
                    <h3 className="break-words font-bold text-brand-900">{p.title}</h3>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs">
                      {p.category && <span className="badge bg-brand-50 text-brand-700">{p.category.name}</span>}
                      {p.alYear && <span className="badge bg-amber-50 text-amber-700">A/L {p.alYear}</span>}
                      <span className="text-slate-400">{fmtDate(p.createdAt)}</span>
                    </div>
                  </div>
                </div>
                {p.description && <p className="mt-3 text-sm text-slate-600"><MathText>{p.description}</MathText></p>}
                <div className="mt-4 space-y-2">
                  {[['Applied', p.appliedFile], ['Pure', p.pureFile], ['', p.file], ['Applied marking scheme', p.appliedMarkingScheme], ['Pure marking scheme', p.pureMarkingScheme], ['Marking scheme', p.markingScheme]].filter(([, u]) => u).map(([label, u]) => (
                    <div key={label || 'file'} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                      <span className="text-sm font-semibold text-brand-900">{label.includes('scheme') ? label : label ? `${t(label)} Paper` : 'Paper'}</span>
                      <a href={fileUrl(u)} target="_blank" rel="noreferrer" download className="btn btn-primary btn-sm"><Download size={16} /> {t('Download')}</a>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
