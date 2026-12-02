import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import api, { errMsg } from '../api';
import { useLang } from '../context/LangContext';
import { useOptions } from '../hooks';
import { levels } from '../levels';
import FileInput from '../components/FileInput';

export default function Signup() {
  const { t } = useLang();
  const nav = useNavigate();
  const { years, provinces, districts } = useOptions();
  const [f, setF] = useState({ entryLevel: '', alYear: '', name: '', email: '', phone: '', province: '', district: '', school: '', image: '', gender: '', password: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, ...(k === 'province' ? { district: '' } : {}), ...(k === 'entryLevel' ? { alYear: '' } : {}) });
  const dList = useMemo(() => districts.filter((d) => d.province === f.province), [districts, f.province]);

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirmPassword) return toast.error('Passwords do not match');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/signup', f);
      toast.success(data.message);
      nav(`/verify?email=${encodeURIComponent(data.email)}`);
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <div className="card p-5 sm:p-6 md:p-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-white"><UserPlus /></div>
          <h1 className="text-2xl font-extrabold text-brand-900">{t('Create Account')}</h1>
        </div>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="entry-level">{t('Grade / Exam Level')} *</label>
            <select id="entry-level" className="input" required value={f.entryLevel} onChange={set('entryLevel')}>
              <option value="">Select</option>
              {levels.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          {f.entryLevel === 'AL' && (
            <div>
              <label className="label" htmlFor="al-year">{t('A/L Year')} *</label>
              <select id="al-year" className="input" required value={f.alYear} onChange={set('alYear')}>
                <option value="">Select</option>{years.map((y) => <option key={y}>{y}</option>)}
              </select>
            </div>
          )}
          <div><label className="label">{t('Name')} *</label><input className="input" required value={f.name} onChange={set('name')} /></div>
          <div><label className="label">{t('Email')} *</label><input type="email" className="input" required value={f.email} onChange={set('email')} /></div>
          <div><label className="label">{t('Contact Number')} *</label><input className="input" required value={f.phone} onChange={set('phone')} placeholder="07XXXXXXXX" /></div>
          <div>
            <label className="label">{t('Province')} *</label>
            <select className="input" required value={f.province} onChange={set('province')}>
              <option value="">Select</option>{provinces.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t('District')} *</label>
            <select className="input" required value={f.district} onChange={set('district')} disabled={!f.province}>
              <option value="">Select</option>{dList.map((d) => <option key={d.value}>{d.value}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2"><label className="label">{t('School Name')} *</label><input className="input" required value={f.school} onChange={set('school')} /></div>
          <div>
            <label className="label">{t('Profile Image (Optional)')}</label>
            <FileInput admin={false} image accept="image/*" value={f.image} onChange={(u) => setF({ ...f, image: u })} />
          </div>
          <div>
            <label className="label">{t('Gender')} *</label>
            <select className="input" required value={f.gender} onChange={set('gender')}>
              <option value="">Select</option><option value="Male">{t('Male')}</option><option value="Female">{t('Female')}</option><option value="Other">{t('Other')}</option>
            </select>
          </div>
          <div><label className="label">{t('Password')} *</label><input type="password" minLength={6} className="input" required value={f.password} onChange={set('password')} /></div>
          <div><label className="label">{t('Confirm Password')} *</label><input type="password" className="input" required value={f.confirmPassword} onChange={set('confirmPassword')} /></div>
          <button className="btn btn-primary sm:col-span-2" disabled={busy}>{busy ? '...' : t('Signup')}</button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account? <Link to="/login" className="font-semibold text-brand-600 hover:underline">{t('Login')}</Link>
        </p>
      </div>
    </div>
  );
}
