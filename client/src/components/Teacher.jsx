import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, CheckCircle2, Facebook, GraduationCap, Mail, MessageCircle, Phone, Star, Users, Youtube } from 'lucide-react';
import api, { fileUrl } from '../api';
import { useLang } from '../context/LangContext';

/* ---------- shared data (fetched once, shared by navbar, pages and dashboards) ---------- */
let cache = null;
let inflight = null;
const subs = new Set();
const publish = (d) => { cache = d; subs.forEach((f) => f(d)); };
export const setTeacher = (d) => publish(d || {});

// null while loading, {} when the admin has not added a teacher yet
export function useTeacher() {
  const [t, setT] = useState(cache);
  useEffect(() => {
    subs.add(setT);
    if (!cache && !inflight) {
      inflight = api.get('/public/teacher').then((r) => publish(r.data || {})).catch(() => publish({})).finally(() => { inflight = null; });
    }
    return () => { subs.delete(setT); };
  }, []);
  return t;
}
export const hasTeacher = (t) => !!(t && t.name);

const digits = (v) => String(v || '').replace(/[^\d]/g, '');
const waLink = (v) => { let d = digits(v); if (d.startsWith('0')) d = `94${d.slice(1)}`; return `https://wa.me/${d}`; };

export function TeacherAvatar({ t, className = 'h-10 w-10', text = 'text-base' }) {
  return t?.image
    ? <img src={fileUrl(t.image)} alt={t.name} className={`${className} rounded-full object-cover ring-2 ring-white/40`} />
    : <span className={`${className} ${text} grid place-items-center rounded-full bg-amber-400 font-bold text-brand-900`}>{(t?.name || '?')[0]}</span>;
}

function ContactButtons({ t, dark = false }) {
  const btn = dark ? 'bg-white/10 text-white hover:bg-white/20' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-500 hover:text-brand-600';
  const items = [
    [t.phone, Phone, `tel:${t.phone}`, 'Call'],
    [t.whatsapp, MessageCircle, waLink(t.whatsapp), 'WhatsApp'],
    [t.email, Mail, `mailto:${t.email}`, 'Email'],
    [t.facebook, Facebook, t.facebook, 'Facebook'],
    [t.youtube, Youtube, t.youtube, 'YouTube'],
  ].filter(([v]) => v);
  return (
    <>
      {items.map(([, Icon, href, label]) => (
        <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" title={label} aria-label={label}
          className={`grid h-10 w-10 place-items-center rounded-xl transition ${btn}`}><Icon size={18} /></a>
      ))}
    </>
  );
}

/* ---------- About Us page: full profile ---------- */
export function TeacherProfile({ t }) {
  const { t: tr } = useLang();
  const stats = [
    [t.experience, 'Experience', Award],
    [t.students, 'Students', Users],
  ].filter(([v]) => v);

  return (
    <section className="bg-white py-16 md:py-20">
      <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 lg:grid-cols-5 lg:gap-14">
        {/* photo */}
        <div className="mx-auto w-full max-w-sm lg:col-span-2 lg:max-w-none">
          <div className="relative">
            <div className="absolute -bottom-4 -right-4 h-full w-full rounded-3xl bg-gradient-to-br from-brand-500 to-brand-800 opacity-90" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-gradient-to-br from-brand-100 to-brand-200 shadow-xl">
              {t.image
                ? <img src={fileUrl(t.image)} alt={t.name} className="h-full w-full object-cover" />
                : <div className="grid h-full w-full place-items-center text-8xl font-bold text-brand-400">{t.name[0]}</div>}
            </div>
            {t.experience && (
              <div className="absolute -left-3 bottom-8 rounded-2xl bg-amber-400 px-4 py-3 text-brand-900 shadow-xl sm:-left-6">
                <div className="text-2xl font-extrabold leading-none">{t.experience}</div>
                <div className="mt-1 text-xs font-semibold uppercase tracking-wide">{tr('Experience')}</div>
              </div>
            )}
          </div>
        </div>

        {/* details */}
        <div className="lg:col-span-3">
          <span className="badge bg-brand-50 text-brand-700"><GraduationCap size={14} /> {tr('Meet your teacher')}</span>
          <h2 className="mt-3 text-3xl font-extrabold text-brand-900 md:text-5xl">{t.name}</h2>
          {t.title && <p className="mt-2 text-lg font-semibold text-brand-600">{t.title}</p>}
          {t.tagline && <p className="mt-2 border-l-4 border-amber-400 pl-3 italic text-slate-500">{t.tagline}</p>}
          {t.bio && <p className="mt-5 whitespace-pre-line leading-relaxed text-slate-600">{t.bio}</p>}

          {stats.length > 0 && (
            <div className="mt-6 grid max-w-md grid-cols-2 gap-3">
              {stats.map(([v, l, Icon]) => (
                <div key={l} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon size={20} /></span>
                  <div><div className="text-xl font-bold text-brand-900">{v}</div><div className="text-xs text-slate-500">{tr(l)}</div></div>
                </div>
              ))}
            </div>
          )}

          {(t.qualifications?.length > 0 || t.achievements?.length > 0) && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[['Qualifications', t.qualifications, GraduationCap], ['Achievements', t.achievements, Star]].map(([title, list, Icon]) => list?.length > 0 && (
                <div key={title} className="rounded-2xl border border-slate-100 p-5 shadow-sm">
                  <h3 className="flex items-center gap-2 font-bold text-brand-900"><Icon size={18} className="text-amber-500" /> {tr(title)}</h3>
                  <ul className="mt-3 space-y-2 text-sm text-slate-600">
                    {list.map((x) => <li key={x} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-500" /> <span>{x}</span></li>)}
                  </ul>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <ContactButtons t={t} />
            <Link to="/contact" className="btn btn-primary ml-1">{tr('Contact Us')} <ArrowRight size={18} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Home page: teacher feature card ---------- */
export function TeacherFeature({ t }) {
  const { t: tr } = useLang();
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div className="absolute -right-3 -top-3 h-full w-full rounded-3xl bg-gradient-to-br from-amber-300 to-amber-500" />
      <div className="relative overflow-hidden rounded-3xl bg-brand-900 shadow-2xl">
        <div className="aspect-[4/5]">
          {t.image
            ? <img src={fileUrl(t.image)} alt={t.name} className="h-full w-full object-cover" />
            : <div className="grid h-full w-full place-items-center bg-gradient-to-br from-brand-600 to-brand-900 text-8xl font-bold text-white/30">{t.name[0]}</div>}
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-900 via-brand-900/85 to-transparent p-5 pt-16 text-white">
          <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">{tr('Your teacher')}</div>
          <div className="text-2xl font-bold">{t.name}</div>
          {t.title && <div className="mt-0.5 text-sm text-brand-100">{t.title}</div>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {t.experience && <span className="rounded-full bg-white/15 px-3 py-1 font-semibold">{t.experience} {tr('Experience')}</span>}
            {t.students && <span className="rounded-full bg-white/15 px-3 py-1 font-semibold">{t.students} {tr('Students')}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Dashboards: compact card at the bottom of the sidebar ---------- */
export function TeacherMini({ to, onNavigate, admin = false }) {
  const { t: tr } = useLang();
  const t = useTeacher();
  if (!hasTeacher(t)) {
    return admin ? <Link to="/admin/teacher" onClick={onNavigate} className="mx-3 mb-3 block rounded-xl border border-dashed border-white/25 p-3 text-center text-xs text-brand-200 transition hover:bg-white/10">+ Add teacher profile</Link> : null;
  }
  return (
    <div className="mx-3 mb-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
      <Link to={to} onClick={onNavigate} className="flex items-center gap-3">
        <TeacherAvatar t={t} className="h-11 w-11 shrink-0" />
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">{admin ? tr('Teacher profile') : tr('Your teacher')}</div>
          <div className="truncate text-sm font-semibold text-white">{t.name}</div>
          {t.title && <div className="truncate text-[11px] text-brand-200">{t.title}</div>}
        </div>
      </Link>
      {!admin && (t.phone || t.whatsapp) && (
        <div className="mt-3 flex gap-2">
          {t.phone && <a href={`tel:${t.phone}`} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/10 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"><Phone size={14} /> {tr('Call')}</a>}
          {t.whatsapp && <a href={waLink(t.whatsapp)} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500/30 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500/50"><MessageCircle size={14} /> WhatsApp</a>}
        </div>
      )}
    </div>
  );
}
