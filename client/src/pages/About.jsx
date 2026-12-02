import { Link } from 'react-router-dom';
import { Users, BookOpen, Video, Award } from 'lucide-react';
import { Reveal } from '../components/Motion';
import { useLang } from '../context/LangContext';
import AboutSection from '../components/AboutSection';

export default function About() {
  const { t } = useLang();
  const items = [
    [Video, 'Live & recorded lessons', 'Live Zoom classes, YouTube video lessons and quizzes you can revisit any time.'],
    [BookOpen, 'Papers & notes', 'Past papers, model papers, term tests, notes and materials – organised by category.'],
    [Award, 'Instant marking', 'Finish a video, answer the MCQs and see your marks straight away.'],
    [Users, 'Island-wide students', 'Students from every district learn together, wherever they live.'],
  ];
  return (
    <div>
      <section className="bg-gradient-to-r from-brand-700 to-brand-900 py-20 text-center text-white">
        <div className="mx-auto max-w-3xl px-4">
          <h1 className="text-4xl font-bold md:text-5xl">{t('About Us')}</h1>
          <p className="mt-4 text-lg text-brand-100">{t('Tuition classes from Grade 1 to A/L')}</p>
        </div>
      </section>

      <AboutSection />

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <Reveal><h2 className="section-title text-center">{t('What we offer')}</h2></Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(([Icon, title, text], i) => (
            <Reveal key={title} delay={i * 0.08}>
              <div className="card card-hover h-full p-6 text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon /></div>
                <h3 className="mt-4 font-bold text-brand-900">{t(title)}</h3>
                <p className="mt-2 text-sm text-slate-600">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link to="/signup" className="btn btn-primary">{t('Signup')}</Link>
          <Link to="/teachers" className="btn btn-outline ml-3">{t('Teachers')}</Link>
        </div>
      </section>
    </div>
  );
}
