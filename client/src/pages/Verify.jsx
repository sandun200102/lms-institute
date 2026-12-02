import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MailCheck } from 'lucide-react';
import api, { errMsg } from '../api';
import { useLang } from '../context/LangContext';

export default function Verify() {
  const { t } = useLang();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const email = params.get('email');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  if (!email) return <Navigate to="/signup" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/auth/verify', { email, code });
      toast.success('Email verified! Your index number has been emailed to you. Please login.', { duration: 6000 });
      nav('/login');
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  const resend = async () => {
    try { await api.post('/auth/resend', { email }); toast.success('New code sent'); setWait(60); } catch (er) { toast.error(errMsg(er)); }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <div className="card p-5 text-center sm:p-8">
        <div className="mx-auto grid h-16 w-16 animate-float place-items-center rounded-2xl bg-brand-50 text-brand-600"><MailCheck size={32} /></div>
        <h1 className="mt-4 text-2xl font-extrabold text-brand-900">{t('Verify your email')}</h1>
        <p className="mt-2 text-sm text-slate-600">We sent a 6-digit code to <b>{email}</b></p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input
            className="input text-center text-2xl font-bold tracking-[0.5em]"
            inputMode="numeric" maxLength={6} required placeholder="••••••"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          />
          <button className="btn btn-primary w-full" disabled={busy || code.length !== 6}>{t('Verify')}</button>
        </form>
        <button onClick={resend} disabled={wait > 0} className="mt-4 text-sm font-semibold text-brand-600 disabled:text-slate-400">
          {t('Resend code')} {wait > 0 && `(${wait}s)`}
        </button>
        <div className="mt-4 text-sm"><Link to="/signup" className="text-slate-500 hover:underline">← {t('Signup')}</Link></div>
      </div>
    </div>
  );
}
