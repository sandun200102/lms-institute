import { useEffect, useState } from 'react';
import api, { fileUrl } from '../api';

/* ---------- Website name + logo (Admin > Website > Website Settings) ----------
   Fetched once and shared by the navbar, footer, dashboards and the browser tab. */
const DEFAULT = { name: 'Mathosophy', tagline: 'Learning Academy', phone: '+94 77 123 4567', whatsapp: '+94 77 123 4567', email: 'info@combinedmaths.lk', address: 'Sri Lanka' };
// contact fields: show the defaults until the admin saves once; after that blank = hidden
const contact = (s, k) => (typeof s?.[k] === 'string' ? s[k].trim() : DEFAULT[k]);

let cache = null;
let inflight = null;
const subs = new Set();
const publish = (d) => { cache = d; subs.forEach((f) => f(d)); };
export const setSite = (d) => publish(d || {});

export function useSite() {
  const [s, setS] = useState(cache);
  useEffect(() => {
    subs.add(setS);
    if (!cache && !inflight) {
      inflight = api.get('/public/site').then((r) => publish(r.data || {})).catch(() => publish({})).finally(() => { inflight = null; });
    }
    return () => { subs.delete(setS); };
  }, []);
  const saved = !!s?.name?.trim();
  return {
    loaded: s !== null,
    aboutInstitute: s?.aboutInstitute || '',
    name: saved ? s.name.trim() : DEFAULT.name,
    tagline: saved ? (s.tagline || '').trim() : DEFAULT.tagline,
    logo: s?.logo || '',
    phone: contact(s, 'phone'),
    whatsapp: contact(s, 'whatsapp'),
    studentWhatsapp: (s?.whatsapp || '').trim(),
    email: contact(s, 'email'),
    address: contact(s, 'address'),
  };
}

// Uploaded logo, or the first letter of the website name when no logo has been uploaded yet
export function SiteLogo({ className = 'h-11 w-11 xl:h-12 xl:w-12', rounded = 'rounded-2xl', text = 'text-xl' }) {
  const site = useSite();
  if (site.logo) {
    return <img src={fileUrl(site.logo)} alt={site.name} className={`${className} ${rounded} shrink-0 object-contain`} />;
  }
  return (
    <span className={`${className} ${rounded} ${text} grid shrink-0 place-items-center bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-800 font-extrabold text-white shadow-lg shadow-blue-500/20`}>
      {(site.name || '?').charAt(0).toUpperCase()}
    </span>
  );
}

// Keeps the browser tab title and icon in sync with the website settings (render once, e.g. in App)
export function SiteHead() {
  const site = useSite();
  useEffect(() => {
    if (!site.loaded) return;
    document.title = site.tagline ? `${site.name} ${site.tagline}` : site.name;
    if (site.logo) {
      let link = document.querySelector('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = fileUrl(site.logo);
    }
  }, [site.loaded, site.name, site.tagline, site.logo]);
  return null;
}
