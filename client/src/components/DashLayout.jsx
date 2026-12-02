import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, X, Home } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { LangSwitch } from './Navbar';
import { PageTransition } from './Motion';
import Avatar from './Avatar';
import { TeacherMini } from './Teacher';
import { SiteLogo, useSite } from './Site';

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-300 ${
    isActive ? 'bg-white/15 text-white shadow-inner' : 'text-brand-200 hover:translate-x-1 hover:bg-white/10 hover:text-white'
  }`;

// A main category that expands / collapses and holds its pages
function NavGroup({ g, open, onToggle, onNavigate, t }) {
  const Icon = g.icon;
  return (
    <div>
      <button onClick={onToggle} className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-brand-300 transition hover:bg-white/5 hover:text-white">
        {Icon && <Icon size={16} />}
        <span className="flex-1 text-left">{t(g.group)}</span>
        <ChevronDown size={15} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="ml-4 mt-1 space-y-1 border-l border-white/10 pl-2">
              {g.items.map(({ to, label, icon: I, end }) => (
                <NavLink key={to} to={to} end={end} onClick={onNavigate} className={linkCls}>
                  <I size={17} /> {t(label)}
                </NavLink>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DashLayout({ links, title, admin = false, teacherPortal = false, outletContext }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { t } = useLang();
  const site = useSite();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const groups = links.filter((l) => l.group);
  const [openG, setOpenG] = useState(() => new Set(groups.filter((g) => g.items.some((i) => pathname.startsWith(i.to))).map((g) => g.group)));
  // always open the category of the page we are on
  useEffect(() => {
    const g = groups.find((x) => x.items.some((i) => pathname.startsWith(i.to)));
    if (g) setOpenG((p) => (p.has(g.group) ? p : new Set(p).add(g.group)));
  }, [pathname]);
  // phone drawer: close on navigation, lock page scroll while open
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  const toggle = (name) => setOpenG((p) => { const n = new Set(p); n.has(name) ? n.delete(name) : n.add(name); return n; });

  const sidebar = (
    <div className="flex h-full flex-col overflow-hidden bg-gradient-to-b from-brand-900 to-brand-800 text-white">
      <div className="flex items-center gap-3 px-5 py-5 text-lg font-bold">
        {site.logo
          ? <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ffffff] p-1"><SiteLogo className="h-full w-full" rounded="rounded-lg" /></span>
          : <SiteLogo className="h-9 w-9" rounded="rounded-lg" text="text-base" />}
        <span className="min-w-0 truncate">{site.name}</span>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {links.map((l) => l.group ? (
          <NavGroup key={l.group} g={l} t={t} open={openG.has(l.group)} onToggle={() => toggle(l.group)} onNavigate={() => setOpen(false)} />
        ) : (
          <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setOpen(false)} className={linkCls}>
            <l.icon size={18} /> {t(l.label)}
          </NavLink>
        ))}
      </nav>
      {!teacherPortal && <TeacherMini admin={admin} to={admin ? '/admin/teacher' : '/about'} onNavigate={() => setOpen(false)} />}
      <div className="space-y-2 border-t border-white/10 p-4">
        <button onClick={() => nav('/')} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-brand-200 transition hover:bg-white/10 hover:text-white"><Home size={18} /> Website</button>
        <button onClick={() => { logout(); nav('/login'); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-brand-200 transition hover:bg-white/10 hover:text-white"><LogOut size={18} /> {t('Logout')}</button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{sidebar}</aside>

      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.3 }} className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] lg:hidden">{sidebar}</motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-100 bg-white/90 px-3 py-2.5 backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button aria-label="Menu" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl hover:bg-slate-100 lg:hidden" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
            <h1 className="truncate text-base font-extrabold text-brand-900 sm:text-lg">{t(title)}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
<LangSwitch />
            <div className="hidden items-center gap-2 md:flex">
              <Avatar src={user?.image} name={user?.name} className="h-9 w-9" text="text-sm" ring="ring-2 ring-brand-100" />
              <div className="max-w-[160px] text-sm leading-tight">
                <div className="truncate font-semibold">{user?.name}</div>
                <div className="truncate text-xs text-slate-500">{admin ? 'Administrator' : teacherPortal ? 'Teacher' : user?.indexNumber}</div>
              </div>
            </div>
          </div>
        </header>
        <main className="min-w-0 p-3 sm:p-4 md:p-6">
          <PageTransition key={pathname}><Outlet context={outletContext} /></PageTransition>
        </main>
      </div>
    </div>
  );
}
