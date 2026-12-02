import { levelLabel } from '../../levels';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLang } from '../../context/LangContext';
import { useOptions } from '../../hooks';
import FileInput from '../../components/FileInput';

export default function Profile() {
  const { t } = useLang();
  const { user, setUser } = useAuth();
  const { provinces, districts } = useOptions();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', school: user.school || '', province: user.province || '', district: user.district || '', gender: user.gender || '', image: user.image || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const dList = useMemo(() => districts.filter((d) => d.province === f.province), [districts, f.province]);

  const saveProfile = async (e) => {
    e.preventDefault();
    try { const { data } = await api.put('/student/profile', f); setUser(data); toast.success('Profile updated'); } catch (er) { toast.error(errMsg(er)); }
  };
  const savePw = async (e) => {
    e.preventDefault();
    try { await api.put('/student/password', pw); toast.success('Password updated'); setPw({ currentPassword: '', newPassword: '', confirmPassword: '' }); } catch (er) { toast.error(errMsg(er)); }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <form onSubmit={saveProfile} className="card grid gap-4 p-6 sm:grid-cols-2">
        <h2 className="text-xl font-extrabold text-brand-900 sm:col-span-2">{t('Profile & Settings')}</h2>
        <div><label className="label">{t('Index Number')}</label><input className="input bg-slate-50" disabled value={user.indexNumber} /></div>
        <div><label className="label">{t('Email')}</label><input className="input bg-slate-50" disabled value={user.email} /></div>
        <div><label className="label">{t('Grade / Exam Level')}</label><input className="input bg-slate-50" disabled value={levelLabel(user.entryLevel, user.alYear)} /></div>
        <div><label className="label">{t('Name')}</label><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">{t('Contact Number')}</label><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        <div><label className="label">{t('School Name')}</label><input className="input" value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} /></div>
        <div>
          <label className="label">{t('Province')}</label>
          <select className="input" value={f.province} onChange={(e) => setF({ ...f, province: e.target.value, district: '' })}><option value="">Select</option>{provinces.map((p) => <option key={p}>{p}</option>)}</select>
        </div>
        <div>
          <label className="label">{t('District')}</label>
          <select className="input" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })}><option value="">Select</option>{dList.map((d) => <option key={d.value}>{d.value}</option>)}</select>
        </div>
        <div>
          <label className="label">{t('Gender')}</label>
          <select className="input" value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option>Male</option><option>Female</option><option>Other</option></select>
        </div>
        <div className="sm:col-span-2"><label className="label">{t('Profile Image (Optional)')}</label><FileInput admin={false} image accept="image/*" value={f.image} onChange={(u) => setF({ ...f, image: u })} /></div>
        <button className="btn btn-primary sm:col-span-2">{t('Save')}</button>
      </form>

      <form onSubmit={savePw} className="card grid gap-4 p-6 sm:grid-cols-3">
        <h2 className="text-xl font-extrabold text-brand-900 sm:col-span-3">{t('Change Password')}</h2>
        <div><label className="label">{t('Current Password')}</label><input type="password" required className="input" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
        <div><label className="label">{t('New Password')}</label><input type="password" minLength={6} required className="input" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
        <div><label className="label">{t('Confirm Password')}</label><input type="password" required className="input" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} /></div>
        <button className="btn btn-primary sm:col-span-3">{t('Update Password')}</button>
      </form>
    </div>
  );
}
