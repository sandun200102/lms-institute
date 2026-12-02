
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, LogOut, LayoutDashboard,
  ChevronDown, Home, FileText, BookOpen,
  Mail, Users, GraduationCap, LogIn,
  UserPlus, UserRound, ArrowUpRight,
  ShieldCheck, Sparkles, ChevronRight, Calculator
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { dashboardPathFor, useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { SiteLogo, useSite } from './Site';
import api from '../api';

/* Language Switch */
export function LangSwitch({ dark = false }) {
  const { lang, setLang } = useLang();

  const languages = [
    ['en', 'EN'],
    ['si', 'සිං'],
    ['ta', 'தமிழ்']
  ];

  return (
    <div className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border p-1 ${
      dark
        ? 'border-white/15 bg-white/10'
        : 'border-slate-200 bg-slate-100'
    }`}>
      {languages.map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={lang === key}
          onClick={() => setLang(key)}
          className={`rounded-full px-2 py-1.5 text-xs font-bold transition-all duration-300 min-[380px]:px-2.5 sm:px-3 ${
            lang === key
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : dark
                ? 'text-white/80 hover:text-white'
                : 'text-slate-500 hover:bg-white hover:text-blue-600'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/papers', label: 'A/L Papers', icon: FileText },
  { to: '/courses', label: 'A/L Maths Courses', icon: BookOpen },
  { to: '/ol-maths', label: 'O/L Maths', icon: Calculator },
  { to: '/teachers', label: 'Teachers', icon: GraduationCap },
  { to: '/about', label: 'About Us', icon: Users },
  { to: '/contact', label: 'Contact Us', icon: Mail }
];

export default function Navbar() {
  const { t, lang } = useLang();
  const { user, logout } = useAuth();
  const site = useSite();
  const navigate = useNavigate();
  const location = useLocation();

  const [categoryRows, setCategoryRows] = useState([]);
  const [categoriesError, setCategoriesError] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryRetry, setCategoryRetry] = useState(0);
  const categories = categoryRows.map((row) => ({
    title: row.name, category: row._id || row.id, icon: FileText,
    description: `Browse ${row.name}`,
  }));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [papersOpen, setPapersOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setCategoriesLoading(true);
    setCategoriesError(false);
    api.get('/public/categories', { signal: controller.signal }).then(({ data }) => {
      if (!Array.isArray(data)) throw new Error('Invalid categories');
      setCategoryRows(data);
    }).catch(() => { if (!controller.signal.aborted) setCategoriesError(true); })
      .finally(() => { if (!controller.signal.aborted) setCategoriesLoading(false); });
    return () => controller.abort();
  }, [papersOpen, mobileOpen, categoryRetry]);

  const categoryStatus = categoriesError
    ? <button type="button" onClick={() => setCategoryRetry((v) => v + 1)} className="px-3 py-2 text-sm text-blue-600 underline">Could not load categories. Retry</button>
    : categoriesLoading && !categories.length
      ? <p className="px-3 py-2 text-sm text-slate-500">Loading categories…</p>
      : !categories.length ? <p className="px-3 py-2 text-sm text-slate-500">No paper categories yet.</p> : null;

  const headerRowRef = useRef(null);
  const brandRef = useRef(null);
  const desktopNavRef = useRef(null);
  const desktopActionsRef = useRef(null);
  const [compactNavigation, setCompactNavigation] = useState(false);
  useLayoutEffect(() => {
    const row = headerRowRef.current, nav = desktopNavRef.current;
    const brand = brandRef.current, actions = desktopActionsRef.current;
    if (!row || !nav || !brand || !actions) return;
    let active = true;
    const measure = () => {
      if (!active || !nav.offsetWidth) return;
      const rowStyle = getComputedStyle(row), navStyle = getComputedStyle(nav);
      const available = row.clientWidth - parseFloat(rowStyle.paddingLeft) - parseFloat(rowStyle.paddingRight);
      const gap = parseFloat(navStyle.columnGap) || 0;
      const children = [...nav.children];
      const required = children.reduce((sum, node) => sum + node.getBoundingClientRect().width, 0) + gap * Math.max(0, children.length - 1);
      setCompactNavigation(brand.getBoundingClientRect().width + actions.getBoundingClientRect().width + required + 48 > available);
    };
    const observer = new ResizeObserver(measure);
    [row, brand, nav, actions].forEach((node) => observer.observe(node));
    measure();
    document.fonts?.ready.then(measure);
    return () => { active = false; observer.disconnect(); };
  }, [lang, user, site.name]);

  const papersRef = useRef(null);
  const profileRef = useRef(null);

  const dashboardPath =
    dashboardPathFor(user?.role);

  // Replace with your actual profile route if available.
  const profilePath = dashboardPath;

  const closeAll = () => {
    setMobileOpen(false);
    setPapersOpen(false);
    setProfileOpen(false);
  };

  useEffect(() => {
    setMobileOpen(false);
    setPapersOpen(false);
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 15);
    onScroll();

    window.addEventListener('scroll', onScroll, {
      passive: true
    });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handlePointer = (event) => {
      if (papersRef.current &&
          !papersRef.current.contains(event.target)) {
        setPapersOpen(false);
      }

      if (profileRef.current &&
          !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setPapersOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleLogout = () => {
    closeAll();
    logout();
    navigate('/');
  };

  const shortLabels = {
    si: { Teachers: 'ගුරුවරු', Home: 'මුල් පිටුව', Papers: 'ප්‍රශ්න පත්‍ර', 'Maths Courses': 'පාඨමාලා', 'O/L Maths': 'සා/පෙළ', 'About Us': 'අප ගැන', 'Contact Us': 'අමතන්න' },
    ta: { Teachers: 'ஆசிரியர்கள்', Home: 'முகப்பு', Papers: 'வினாத்தாள்கள்', 'Maths Courses': 'பாடநெறிகள்', 'O/L Maths': 'சா/த கணிதம்', 'About Us': 'எம்மைப் பற்றி', 'Contact Us': 'தொடர்பு' },
  };
  const desktopLabel = (label) => shortLabels[lang]?.[label] || t(label);

  const overHero = location.pathname === '/';
  const atHeroTop = overHero && !scrolled;

  const desktopClass = ({ isActive }) =>
    `group relative inline-flex items-center gap-1.5 whitespace-nowrap
     rounded-xl px-2 py-2.5 text-[13px] font-semibold
     transition-all duration-300 ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : atHeroTop
          ? 'text-white hover:bg-white/15'
          : 'text-slate-600 hover:bg-blue-50 hover:text-blue-600'
    }`;

  const mobileClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm
     font-semibold transition-all ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:bg-slate-50 hover:text-blue-600'
    }`;

  return (
    <header
      className={`${overHero ? 'fixed inset-x-0' : 'sticky'} top-0 z-50 w-full
        border-b transition-all duration-300 motion-reduce:transition-none ${
          scrolled
            ? `border-slate-200/80 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,23,42,0.08)] ${overHero ? 'bg-white/85' : 'bg-white/95'}`
            : overHero
              ? 'border-white/25 bg-slate-950/65 backdrop-blur-[3px]'
              : 'border-slate-200/80 bg-white/95 backdrop-blur-xl shadow-sm'
        }`}
    >
      {/* Full-width container */}
      <div
        ref={headerRowRef}
        className={`relative flex w-full flex-nowrap items-center justify-between
          gap-3 px-4 transition-all duration-300
          sm:px-6 lg:px-8 2xl:px-12 ${
            scrolled ? 'py-2' : 'py-3'
          }`}
      >
        {/* Logo + Teacher */}
        <Link
          ref={brandRef}
          to="/"
          onClick={closeAll}
          className="group flex min-w-0 shrink items-center gap-2.5 sm:gap-3 lg:shrink-0"
        >
          <motion.div
            whileHover={{ rotate: -6, scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 300 }}
            className={`shrink-0 transition-opacity duration-300 ${site.loaded ? 'opacity-100' : 'opacity-0'}`}
          >
            <SiteLogo />
          </motion.div>

          <div className={`min-w-0 leading-tight transition-opacity duration-300 ${site.loaded ? 'opacity-100' : 'opacity-0'}`}>
            <div className={`max-w-[150px] truncate whitespace-nowrap text-base font-extrabold
              tracking-tight min-[400px]:max-w-[200px] min-[400px]:text-[17px] sm:max-w-[260px] xl:text-xl
              ${atHeroTop ? 'text-white' : 'text-slate-900'}`}>
              {site.name}
            </div>

            {site.tagline ? (
              <p className={`mt-1 max-w-[150px] truncate text-[10px] font-semibold uppercase
                tracking-[0.17em] min-[400px]:max-w-[200px] sm:max-w-[260px]
                ${atHeroTop ? 'text-white' : 'text-slate-500'}`}>
                {site.tagline}
              </p>
            ) : null}
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav
          ref={desktopNavRef}
          aria-label="Main navigation"
          className={`hidden items-center justify-center xl:flex ${lang === 'en' ? 'gap-3 2xl:gap-5' : 'gap-1'} ${compactNavigation ? 'invisible pointer-events-none absolute left-0 top-0 w-max'  : 'min-w-0 flex-1'}`}
        >
          {links.map(({ to, label, icon: Icon }) => {
            if (to === '/papers') {
              return (
                <div key={to} ref={papersRef} className="relative flex items-center">
                  <NavLink
                    to={to}
                    onClick={closeAll}
                    className={desktopClass}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={17} className="hidden xl:block" />
                        {desktopLabel(label)}
                        {isActive && (
                          <motion.span
                            layoutId="light-active-nav"
                            className="absolute bottom-0 left-3 right-3
                              h-[2px] rounded-full bg-blue-600"
                          />
                        )}
                      </>
                    )}
                  </NavLink>

                  <button
                    type="button"
                    aria-label="Paper categories"
                    aria-expanded={papersOpen}
                    onClick={() => {
                      setPapersOpen(!papersOpen);
                      setProfileOpen(false);
                    }}
                    className={`rounded-lg p-1.5 transition ${atHeroTop
                      ? 'text-white hover:bg-white/15'
                      : 'text-slate-500 hover:bg-blue-50 hover:text-blue-600'}`}
                  >
                    <ChevronDown
                      size={15}
                      className={`transition-transform duration-300 ${
                        papersOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {papersOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 12, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.97 }}
                        transition={{ duration: 0.2 }}
                        className="absolute left-0 top-full mt-4 w-80
                          max-h-[calc(100dvh-110px)] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200
                          bg-white p-2 shadow-2xl shadow-slate-900/10"
                      >
                        <div className="flex items-center gap-2 px-3 pb-2 pt-3
                          text-[11px] font-bold uppercase tracking-widest text-blue-600">
                          <Sparkles size={14} />
                          Mathematics Resources
                        </div>

                        {categoryStatus}
                        {categories.map((item) => {
                          const CategoryIcon = item.icon;

                          return (
                            <Link
                              key={item.category}
                              to={`/papers?category=${encodeURIComponent(item.category)}`}
                              onClick={closeAll}
                              className="group/item flex items-center gap-3
                                rounded-xl p-3 transition hover:bg-blue-50"
                            >
                              <span className="grid h-10 w-10 shrink-0
                                place-items-center rounded-xl bg-blue-50
                                text-blue-600">
                                <CategoryIcon size={19} />
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold
                                  text-slate-900">
                                  {t(item.title)}
                                </span>
                                <span className="mt-0.5 block text-xs
                                  text-slate-500">
                                  {item.description}
                                </span>
                              </span>

                              <ArrowUpRight
                                size={16}
                                className="text-slate-400
                                  group-hover/item:text-blue-600"
                              />
                            </Link>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            }

            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={closeAll}
                className={desktopClass}
              >
                {({ isActive }) => (
                  <>
                    <Icon size={17} className="hidden xl:block" />
                    {desktopLabel(label)}
                    {isActive && (
                      <motion.span
                        layoutId="light-active-nav"
                        className="absolute bottom-0 left-3 right-3
                          h-[2px] rounded-full bg-blue-600"
                      />
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Desktop actions */}
        <div ref={desktopActionsRef} className={`ml-auto hidden shrink-0 items-center gap-2 xl:flex ${compactNavigation ? 'invisible pointer-events-none absolute right-0 top-0' : ''}`}>
          <LangSwitch dark={atHeroTop} />

          {user ? (
            <>
              <Link
                to={dashboardPath}
                aria-label={t('Dashboard')}
                title={t('Dashboard')}
                onClick={closeAll}
                className="inline-flex items-center gap-2 whitespace-nowrap
                  rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold
                  text-white shadow-lg shadow-blue-500/20
                  transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                <LayoutDashboard size={17} />
              </Link>

              {/* Profile dropdown */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  aria-label="Open profile menu"
                  aria-expanded={profileOpen}
                  onClick={() => {
                    setProfileOpen(!profileOpen);
                    setPapersOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl
                    border border-slate-200 bg-slate-50 p-1.5
                    transition hover:border-blue-300 hover:bg-blue-50"
                >
                  <span className="grid h-9 w-9 place-items-center
                    rounded-lg bg-gradient-to-br from-blue-500
                    to-indigo-700 text-sm font-bold text-white">
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </span>
                  <ChevronDown
                    size={15}
                    className={`hidden text-slate-500 transition-transform
                      xl:block ${profileOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.97 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 top-full mt-4 w-64
                        overflow-hidden rounded-2xl border border-slate-200
                        bg-white p-2 shadow-2xl shadow-slate-900/10"
                    >
                      <div className="border-b border-slate-100 px-3 py-3">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {user.name || 'User'}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {user.email}
                        </p>
                        <span className="mt-2 inline-flex items-center gap-1
                          rounded-full bg-blue-50 px-2 py-1 text-[10px]
                          font-bold uppercase text-blue-700">
                          <ShieldCheck size={12} />
                          {user.role === 'admin' ? 'Administrator' : user.role === 'teacher' ? 'Teacher' : 'Student'}
                        </span>
                      </div>

                      <Link
                        to={dashboardPath}
                        onClick={closeAll}
                        className="mt-2 flex items-center gap-3 rounded-xl
                          px-3 py-3 text-sm text-slate-700
                          transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <LayoutDashboard size={17} />
                        {t('Dashboard')}
                      </Link>

                      <Link
                        to={profilePath}
                        onClick={closeAll}
                        className="flex items-center gap-3 rounded-xl
                          px-3 py-3 text-sm text-slate-700
                          transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <UserRound size={17} />
                        {t('Profile')}
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl
                          px-3 py-3 text-left text-sm text-red-600
                          transition hover:bg-red-50"
                      >
                        <LogOut size={17} />
                        {t('Logout')}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={closeAll}
                className="inline-flex items-center gap-2 rounded-xl
                  border border-blue-200 bg-white px-4 py-2.5
                  text-sm font-semibold text-blue-700
                  transition hover:border-blue-400 hover:bg-blue-50"
              >
                <LogIn size={17} />
                {t('Login')}
              </Link>

              <Link
                to="/signup"
                onClick={closeAll}
                className="inline-flex items-center gap-2 rounded-xl
                  bg-blue-600 px-4 py-2.5 text-sm font-bold text-white
                  shadow-lg shadow-blue-500/20
                  transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                <UserPlus size={17} />
                {t('Signup')}
              </Link>
            </>
          )}
        </div>

        {/* Mobile: menu button */}
        <div className={`flex shrink-0 items-center gap-2 ${compactNavigation ? '' : 'xl:hidden'}`}>
          <button
            type="button"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="grid h-11 w-11 shrink-0 place-items-center
              rounded-xl border border-slate-200 bg-slate-50
              text-slate-800 transition hover:bg-blue-50"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className={`overflow-hidden border-t border-slate-100 bg-white ${compactNavigation ? '' : 'xl:hidden'}`}
          >
            <nav
              aria-label="Mobile navigation"
              className="flex max-h-[calc(100vh-80px)] max-h-[calc(100dvh-80px)] flex-col
                gap-1 overflow-y-auto px-4 py-5 sm:px-6"
            >
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={closeAll}
                  className={mobileClass}
                >
                  <Icon size={19} />
                  {t(label)}
                </NavLink>
              ))}

              <div className="ml-5 border-l border-slate-200 pl-3">
                {categoryStatus}
                {categories.map((item) => (
                  <Link
                    key={item.category}
                    to={`/papers?category=${encodeURIComponent(item.category)}`}
                    onClick={closeAll}
                    className="block rounded-lg px-3 py-2 text-xs
                      text-slate-500 transition hover:bg-blue-50
                      hover:text-blue-600"
                  >
                    {t(item.title)}
                  </Link>
                ))}
              </div>

              <div className="my-3 h-px bg-slate-100" />

              <div className="flex flex-wrap items-center justify-between
                gap-3 pb-4">
                <span className="text-sm font-medium text-slate-600">
                  Language
                </span>
                <LangSwitch />
              </div>

              {user && (
                <div className="mb-4 flex items-center gap-3 rounded-xl
                  border border-slate-200 bg-slate-50 p-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center
                    rounded-xl bg-blue-600 font-bold text-white">
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {user.name || 'User'}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>
              )}

              {user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    to={dashboardPath}
                    onClick={closeAll}
                    className="flex items-center justify-center gap-2
                      rounded-xl bg-blue-600 px-4 py-3
                      text-sm font-bold text-white"
                  >
                    <LayoutDashboard size={17} />
                    {t('Dashboard')}
                  </Link>

                  <Link
                    to={profilePath}
                    onClick={closeAll}
                    className="flex items-center justify-center gap-2
                      rounded-xl border border-slate-200 px-4 py-3
                      text-sm font-semibold text-slate-700"
                  >
                    <UserRound size={17} />
                    {t('Profile')}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-2
                      rounded-xl border border-red-200 px-4 py-3
                      text-sm font-semibold text-red-600"
                  >
                    <LogOut size={17} />
                    {t('Logout')}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={closeAll}
                    className="flex flex-1 items-center justify-center
                      gap-2 rounded-xl border border-blue-200
                      px-4 py-3 text-sm font-semibold text-blue-700"
                  >
                    <LogIn size={17} />
                    {t('Login')}
                  </Link>

                  <Link
                    to="/signup"
                    onClick={closeAll}
                    className="flex flex-1 items-center justify-center
                      gap-2 rounded-xl bg-blue-600 px-4 py-3
                      text-sm font-bold text-white"
                  >
                    <UserPlus size={17} />
                    {t('Signup')}
                  </Link>
                </div>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom accent */}
      <div className="h-[2px] w-full bg-gradient-to-r
        from-transparent via-blue-500/70 to-transparent" />
    </header>
  );
}
