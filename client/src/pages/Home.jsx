import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Video, FileText, LayoutDashboard, CalendarCheck, ArrowRight, BookOpen } from 'lucide-react';
import HeroSlider from '../components/HeroSlider';
import MathSurface from '../components/MathSurface';
import CourseCard from '../components/CourseCard';
import StatsBar from '../components/StatsBar';
import AboutSection from '../components/AboutSection';
import ConnectNow from '../components/ConnectNow';
import { Empty, Reveal, Spinner } from '../components/Motion';
import api from '../api';
import { useLang } from '../context/LangContext';

export default function Home() {
  const { t } = useLang();
  const [courses, setCourses] = useState([]);
  const [cats, setCats] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState(false);
  const loadCourses = () => {
    setCoursesLoading(true);
    setCoursesError(false);
    api.get('/public/courses', { params: { level: 'all' } }).then((r) => {
      if (!Array.isArray(r.data)) throw new Error('Invalid course list');
      setCourses(r.data.slice(0, 6));
    }).catch(() => setCoursesError(true)).finally(() => setCoursesLoading(false));
  };

  useEffect(() => {
    loadCourses();
    api.get('/public/categories').then((r) => setCats(r.data)).catch(() => {});
  }, []);

  const features = [
    [Video, 'Live Zoom Classes', 'Join live classes and revisit every lesson from your dashboard.'],
    [FileText, 'Papers & Notes', 'Past papers, model papers, term tests and short notes by category.'],
    [LayoutDashboard, 'Student Dashboard', 'Schedules, notes, materials and your profile in one clean place.'],
    [CalendarCheck, 'Monthly access control', 'Class access is managed monthly and ends automatically on month end.'],
  ];

  return (
    <>
      <HeroSlider />
      <MathSurface><AboutSection /></MathSurface>
      <StatsBar />

      <MathSurface>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:py-20">
        <Reveal><h2 className="section-title text-center">{t('Why choose us')}</h2></Reveal>
        <div className="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {features.map(([Icon, title, text], i) => (
            <Reveal key={title} delay={i * 0.1}>
              <div className="card card-hover h-full p-6 text-center">
                <motion.div whileHover={{ rotate: 360 }} transition={{ duration: 0.7 }} className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                  <Icon />
                </motion.div>
                <h3 className="mt-4 text-lg font-bold text-brand-900">{t(title)}</h3>
                <p className="mt-2 text-sm text-slate-600">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
      </MathSurface>

      {cats.length > 0 && (
        <section className="bg-gradient-to-r from-brand-800 to-brand-900 py-12 sm:py-20">
          <div className="mx-auto max-w-7xl px-4">
            <Reveal><h2 className="section-title text-center text-white">{t('Paper Categories')}</h2></Reveal>
            <div className="mt-8 flex flex-wrap justify-center gap-3 sm:mt-10 sm:gap-4">
              {cats.map((c, i) => (
                <Reveal key={c._id} delay={i * 0.07}>
                  <Link to={`/papers?category=${c._id}`} className="card card-hover flex items-center gap-3 px-4 py-3 text-sm font-semibold text-brand-800 sm:px-6 sm:py-4 sm:text-base">
                    <BookOpen size={20} className="text-amber-500" /> {c.name}
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <MathSurface>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:py-20" aria-labelledby="latest-courses-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="latest-courses-heading" className="section-title">{t('Latest Courses')}</h2>
          <Link to="/courses" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-600 hover:underline sm:text-base">{t('View Courses')} <ArrowRight size={16} /></Link>
        </div>
        {coursesLoading ? <Spinner /> : coursesError ? (
          <div className="mt-8 rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-slate-600">Courses could not be loaded.</p>
            <button type="button" className="btn btn-outline mt-4" onClick={loadCourses}>Retry</button>
          </div>
        ) : courses.length === 0 ? <div className="mt-8"><Empty>{t('No courses yet')}</Empty></div> : (
          <div className="mt-8 grid gap-5 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {courses.map((c) => <CourseCard key={c._id} c={c} />)}
          </div>
        )}
      </section>
      </MathSurface>

      <ConnectNow />

      
<section className="mx-auto max-w-7xl px-4 pb-4">
  <Reveal>
    <MathSurface className="rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-sm sm:p-10 md:p-16">

      <h2 className="relative text-2xl font-bold text-slate-900 sm:text-3xl md:text-4xl">
        {t('Start learning today')}
      </h2>

      <p className="relative mt-3 text-sm text-gray-600 sm:text-base">
        {t('Create your free account')}
      </p>

      <Link
        to="/signup"
        className="relative mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3 font-semibold text-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:bg-blue-700"
      >
        {t('Signup')}
        <ArrowRight size={18} />
      </Link>

    </MathSurface>
  </Reveal>
</section>

    </>
  );
}
