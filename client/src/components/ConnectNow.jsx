import { useEffect, useState } from 'react';
import { ArrowUpRight, Facebook, Globe, Instagram, Linkedin, Mail, MessageCircle, Music2, Phone, Send, Twitter, Youtube } from 'lucide-react';
import api from '../api';
import { Reveal } from './Motion';
import { useLang } from '../context/LangContext';

const digits = (v) => String(v || '').replace(/[^\d]/g, '');
const web = (u) => (/^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`);

// platform key -> label, icon, brand colour and how the stored value becomes a link
export const PLATFORMS = {
  facebook: { label: 'Facebook', icon: Facebook, bg: '#1877F2', href: web },
  youtube: { label: 'YouTube', icon: Youtube, bg: '#FF0000', href: web },
  instagram: { label: 'Instagram', icon: Instagram, bg: 'linear-gradient(45deg,#f9a825,#e1306c 55%,#833ab4)', href: web },
  tiktok: { label: 'TikTok', icon: Music2, bg: '#111827', href: web },
  whatsapp: { label: 'WhatsApp', icon: MessageCircle, bg: '#25D366', href: (u) => { if (/^https?:/i.test(u)) return u; let d = digits(u); if (d.startsWith('0')) d = `94${d.slice(1)}`; return `https://wa.me/${d}`; } },
  telegram: { label: 'Telegram', icon: Send, bg: '#229ED9', href: (u) => (/^https?:/i.test(u) ? u : `https://t.me/${u.replace(/^@/, '')}`) },
  twitter: { label: 'X (Twitter)', icon: Twitter, bg: '#111827', href: web },
  linkedin: { label: 'LinkedIn', icon: Linkedin, bg: '#0A66C2', href: web },
  email: { label: 'Email', icon: Mail, bg: '#2563eb', href: (u) => (/^mailto:/i.test(u) ? u : `mailto:${u}`) },
  phone: { label: 'Phone', icon: Phone, bg: '#2563eb', href: (u) => (/^tel:/i.test(u) ? u : `tel:${u.replace(/\s/g, '')}`) },
  website: { label: 'Website', icon: Globe, bg: '#2563eb', href: web },
};
export const platformOptions = Object.entries(PLATFORMS).map(([value, p]) => ({ value, label: p.label }));
export const socialHref = (l) => (PLATFORMS[l.platform] || PLATFORMS.website).href(String(l.url || '').trim());

export default function ConnectNow() {
  const { t } = useLang();
  const [links, setLinks] = useState([]);
  useEffect(() => { api.get('/public/socials').then((r) => setLinks(r.data)).catch(() => {}); }, []);
  if (!links.length) return null;

  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-brand-800 to-brand-900 p-5 sm:p-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-400/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-sky-300/20 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4">
        <Reveal>
          <div className="text-center">
            <span className="badge bg-white/15 text-blue-50 ring-1 ring-white/25"><Send size={14} /> {t('Connect now')}</span>
            <h2 className="section-title mt-3 !text-white">{t('Stay connected with us')}</h2>
            <p className="mx-auto mt-3 max-w-xl text-blue-100">{t('Follow us on social media for class updates, new papers, notes and announcements.')}</p>
          </div>
        </Reveal>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          {links.map((l, i) => {
            const p = PLATFORMS[l.platform] || PLATFORMS.website;
            const Icon = p.icon;
            const href = socialHref(l);
            return (
              <Reveal key={l._id} delay={i * 0.06} className="w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]">
                <a href={href} target={/^https?:/i.test(href) ? '_blank' : undefined} rel="noreferrer" className="group flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur transition-all duration-300 hover:-translate-y-1.5 hover:bg-white/20 hover:shadow-xl hover:shadow-blue-950/30">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white shadow-lg ring-2 ring-white/30 transition-transform duration-300 group-hover:scale-110" style={{ background: p.bg }}><Icon size={26} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-white">{p.label}</span>
                    <span className="block truncate text-sm text-blue-100">{l.label || t('Follow us')}</span>
                  </span>
                  <ArrowUpRight size={18} className="shrink-0 text-blue-200 transition group-hover:text-white" />
                </a>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
