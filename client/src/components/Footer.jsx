import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, Mail, MapPin, Phone } from 'lucide-react';
import api from '../api';
import { useLang } from '../context/LangContext';
import { SiteLogo, useSite } from './Site';
import { PLATFORMS, socialHref } from './ConnectNow';

// Aurevix Solutions website link (e.g. 'https://aurevix.lk'). Leave empty to show plain text.
const AUREVIX_URL = '';

const quickLinks = [
  ['/', 'Home'],
  ['/papers', 'Papers'],
  ['/courses', 'Maths Courses'],
  ['/ol-maths', 'O/L Maths'],
  ['/about', 'About Us'],
  ['/contact', 'Contact Us'],
];

const paperLinks = [
  ['Past', 'Past Papers'],
  ['Model', 'Model Papers'],
  ['Revision', 'Revision Papers'],
];

function FooterLink({ to, children }) {
  return (
    <Link to={to} className="group flex items-center gap-1.5 text-brand-200 transition hover:text-white">
      <ChevronRight size={14} className="text-amber-400 transition-transform group-hover:translate-x-0.5" />
      {children}
    </Link>
  );
}

export default function Footer() {
  const { t } = useLang();
  const site = useSite();
  const [socials, setSocials] = useState([]);
  useEffect(() => { api.get('/public/socials').then((r) => setSocials(r.data)).catch(() => {}); }, []);

  return (
    <footer className="mt-12 sm:mt-20 bg-gradient-to-b from-brand-900 to-[#14123a] text-brand-100">
      <div className="h-1 bg-gradient-to-r from-amber-400 via-brand-400 to-brand-600" />

      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-10 sm:grid-cols-2 sm:px-4 sm:py-14 lg:grid-cols-12">
        {/* Brand */}
        <div className="lg:col-span-4">
          <div className="flex items-center gap-3 text-xl font-bold text-white">
            {site.logo
              ? <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white p-1"><SiteLogo className="h-full w-full" rounded="rounded-lg" /></span>
              : <SiteLogo className="h-11 w-11" rounded="rounded-xl" text="text-lg" />}
            <span className="min-w-0 truncate">{site.name}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-200">
            {t('Island-wide A/L classes, papers and notes in one place')}
          </p>

          {socials.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2.5">
              {socials.map((l) => {
                const p = PLATFORMS[l.platform] || PLATFORMS.website;
                const Icon = p.icon;
                const href = socialHref(l);
                return (
                  <a
                    key={l._id}
                    href={href}
                    target={/^https?:/i.test(href) ? '_blank' : undefined}
                    rel="noreferrer"
                    aria-label={p.label}
                    title={p.label}
                    className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition hover:-translate-y-1 hover:ring-white/40"
                    onMouseEnter={(e) => { e.currentTarget.style.background = p.bg; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = ''; }}
                  >
                    <Icon size={18} />
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick links */}
        <div className="lg:col-span-2">
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{t('Quick Links')}</h4>
          <div className="flex flex-col gap-2.5 text-sm">
            {quickLinks.map(([to, label]) => <FooterLink key={to} to={to}>{t(label)}</FooterLink>)}
          </div>
        </div>

        {/* Papers */}
        <div className="lg:col-span-3">
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{t('Papers')}</h4>
          <div className="flex flex-col gap-2.5 text-sm">
            {paperLinks.map(([cat, label]) => (
              <FooterLink key={cat} to={`/papers?category=${encodeURIComponent(cat)}`}>{t(label)}</FooterLink>
            ))}
            <FooterLink to="/login">{t('Login')}</FooterLink>
            <FooterLink to="/signup">{t('Signup')}</FooterLink>
          </div>
        </div>

        {/* Contact */}
        <div className="lg:col-span-3">
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{t('Contact Us')}</h4>
          <ul className="space-y-3 text-sm text-brand-200">
            {site.phone && (
              <li className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-amber-400"><Phone size={15} /></span>
                <a href={`tel:${site.phone.replace(/\s/g, '')}`} className="pt-1 hover:text-white">{site.phone}</a>
              </li>
            )}
            {site.email && (
              <li className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-amber-400"><Mail size={15} /></span>
                <a href={`mailto:${site.email}`} className="min-w-0 break-all pt-1 hover:text-white">{site.email}</a>
              </li>
            )}
            {site.address && (
              <li className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-amber-400"><MapPin size={15} /></span>
                <span className="pt-1">{site.address}</span>
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-brand-300 sm:flex-row">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Design and developed by
            {AUREVIX_URL ? (
              <a
                href={AUREVIX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold text-amber-400 transition hover:text-amber-300 hover:underline"
              >
                Aurevix Solutions <ArrowUpRight size={12} />
              </a>
            ) : (
              <span className="inline-flex items-center gap-0.5 font-semibold text-amber-400">Aurevix Solutions</span>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
