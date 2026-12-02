import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KeyRound } from 'lucide-react';
import api, { errMsg } from '../api';
import { useLang } from '../context/LangContext';

export default function ForgotPassword() {
  const { t } = useLang();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ email: '', code: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const sendCode = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { const { data } = await api.post('/auth/forgot', { email: f.email }); toast.success(data.message); setStep(2); }
    catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  const reset = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { const { data } = await api.post('/auth/reset', f); toast.success(data.message); nav('/login'); }
    catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <div className="card p-5 sm:p-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-400 text-brand-900"><KeyRound /></div>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-brand-900">{t('Change Password')}</h1>
        {step === 1 ? (
          <form onSubmit={sendCode} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">Enter your registered email. We will send a verification code.</p>
            <div><label className="label">{t('Email')}</label><input type="email" required className="input" value={f.email} onChange={set('email')} /></div>
            <button className="btn btn-primary w-full" disabled={busy}>{t('Send Code')}</button>
          </form>
        ) : (
          <form onSubmit={reset} className="mt-6 space-y-4">
            <p className="text-sm text-slate-600">Code sent to <b>{f.email}</b></p>
            <div><label className="label">{t('Verification Code')}</label><input className="input text-center text-xl font-bold tracking-[0.4em]" maxLength={6} required value={f.code} onChange={set('code')} /></div>
            <div><label className="label">{t('New Password')}</label><input type="password" minLength={6} required className="input" value={f.newPassword} onChange={set('newPassword')} /></div>
            <div><label className="label">{t('Confirm Password')}</label><input type="password" required className="input" value={f.confirmPassword} onChange={set('confirmPassword')} /></div>
            <button className="btn btn-primary w-full" disabled={busy}>{t('Update Password')}</button>
            <button type="button" className="w-full text-sm text-slate-500 hover:underline" onClick={() => setStep(1)}>← {t('Email')}</button>
          </form>
        )}
        <div className="mt-5 text-center text-sm"><Link to="/login" className="text-brand-600 hover:underline">{t('Login')}</Link></div>
      </div>
    </div>
  );
}
