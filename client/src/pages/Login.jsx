import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LogIn } from 'lucide-react';
import api, { errMsg } from '../api';
import { dashboardPathFor, useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

export default function Login() {
  const { t } = useLang();
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ identifier: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login', f);
      login(data.token, data.user);
      toast.success(`Welcome ${data.user.name}!`);
      nav(dashboardPathFor(data.user.role));
    } catch (er) {
      const d = er.response?.data;
      toast.error(errMsg(er));
      if (d?.needsVerify) nav(`/verify?email=${encodeURIComponent(d.email)}`);
    } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <div className="card p-5 sm:p-8">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-600 text-white"><LogIn /></div>
        <h1 className="mt-4 text-center text-2xl font-extrabold text-brand-900">{t('Login')}</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="label">{t('Email or Index Number')}</label><input className="input" required value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} placeholder="AL202600001" /></div>
          <div><label className="label">{t('Password')}</label><input type="password" className="input" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? '...' : t('Login')}</button>
        </form>
        <div className="mt-5 flex justify-between text-sm">
          <Link to="/forgot-password" className="font-semibold text-brand-600 hover:underline">{t('Forgot / change password?')}</Link>
          <Link to="/signup" className="text-slate-600 hover:underline">{t('Signup')}</Link>
        </div>
      </div>
    </div>
  );
}
