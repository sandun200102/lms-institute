import { levelLabel } from '../../levels';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, FileText } from 'lucide-react';
import api, { fileUrl, fmtDate } from '../../api';
import { useLang } from '../../context/LangContext';
import { Empty, Spinner } from '../../components/Motion';
import MathText from '../../components/MathText';

export default function Resources({ kind, title }) {
  const { t } = useLang();
  const [list, setList] = useState(null);
  useEffect(() => { setList(null); api.get('/student/materials', { params: { kind } }).then((r) => setList(r.data)); }, [kind]);
  if (!list) return <Spinner />;

  return (
    <div>
      <h2 className="mb-5 text-2xl font-extrabold text-brand-900">{t(title)}</h2>
      {list.length === 0 ? <Empty>Nothing uploaded yet</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((m, i) => (
            <motion.div key={m._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="card card-hover p-5">
              <div className="flex items-start gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><FileText /></div>
                <div className="min-w-0">
                  <h3 className="font-bold text-brand-900">{m.title}</h3>
                  {m.subject && <p className="text-sm text-slate-600">{[m.subject, m.teacherName].filter(Boolean).join(' · ')}</p>}
                  <p className="text-xs text-slate-400">{fmtDate(m.createdAt)} {(m.entryLevel || m.alYear) && `· ${levelLabel(m.entryLevel, m.alYear)}`}</p>
                </div>
              </div>
              {m.description && <p className="mt-3 text-sm text-slate-600"><MathText>{m.description}</MathText></p>}
              <a href={fileUrl(m.file)} target="_blank" rel="noreferrer" download className="btn btn-primary btn-sm mt-4"><Download size={16} /> {t('Download')}</a>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
