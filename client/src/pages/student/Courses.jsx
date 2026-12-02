import { useEffect, useState } from 'react';
import api from '../../api';
import { useLang } from '../../context/LangContext';
import { Empty, Spinner } from '../../components/Motion';
import CourseCard from '../../components/CourseCard';

export default function StudentCourses() {
  const { t } = useLang();
  const [list, setList] = useState(null);
  useEffect(() => { api.get('/student/courses').then((r) => setList(r.data)); }, []);
  if (!list) return <Spinner />;
  return (
    <div>
      <h2 className="mb-5 text-2xl font-extrabold text-brand-900">{t('My Courses')}</h2>
      {list.length === 0 ? <Empty>{t('No courses yet')}</Empty> : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => <CourseCard key={c._id} c={c} to={`/student/courses/${c._id}`} />)}
        </div>
      )}
    </div>
  );
}
