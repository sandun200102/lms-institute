import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Reveal } from './Motion';
import { useLang } from '../context/LangContext';
import { useSite } from './Site';
import TeacherDirectory from './TeacherDirectory';

export const defaultAbout = 'Find tuition classes for Grade 1 through Grade 11, O/L and A/L. Browse our teachers by subject and level, and use your student dashboard to check class schedules, notes and learning materials.';

export default function AboutSection() {
  const { t } = useLang();
  const site = useSite();
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20">
      <Reveal className="max-w-3xl">
        <h2 className="section-title">About {site.name}</h2>
        <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-700 sm:text-lg">{site.aboutInstitute || t(defaultAbout)}</p>
      </Reveal>
      <div className="mb-5 mt-12 flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Meet Our Teachers</h2>
        <Link to="/teachers" className="btn btn-outline btn-sm">{t('Teachers')} <ArrowRight size={16} /></Link>
      </div>
      <TeacherDirectory />
    </section>
  );
}
