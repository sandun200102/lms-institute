import { useEffect, useState } from 'react';
import api from '../api';
import { useLang } from '../context/LangContext';
import { Empty, Reveal, Spinner } from '../components/Motion';
import CourseCard from '../components/CourseCard';

export default function Courses() {
  const { t } = useLang();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/public/courses').then((r) => setList(r.data)).finally(() => setLoading(false)); }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <h1 className="section-title">{t('Maths Courses')}</h1>
      {loading ? <Spinner /> : list.length === 0 ? <div className="mt-8"><Empty>{t('No courses yet')}</Empty></div> : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c, i) => <Reveal key={c._id} delay={(i % 3) * 0.1}><CourseCard c={c} /></Reveal>)}
        </div>
      )}
    </div>
  );
}
