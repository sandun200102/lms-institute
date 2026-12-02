import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Save } from 'lucide-react';
import api, { errMsg } from '../../api';
import FileInput from '../../components/FileInput';
import { Spinner } from '../../components/Motion';
import { TeacherProfile, hasTeacher, setTeacher } from '../../components/Teacher';

const EMPTY = { name: '', title: '', tagline: '', image: '', bio: '', experience: '', students: '', qualifications: '', achievements: '', phone: '', whatsapp: '', email: '', facebook: '', youtube: '' };

export default function AdminTeacher() {
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/admin/teacher').then((r) => setF({ ...EMPTY, ...r.data, qualifications: (r.data.qualifications || []).join('\n'), achievements: (r.data.achievements || []).join('\n') }));
  }, []);
  if (!f) return <Spinner />;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return toast.error('Teacher name is required');
    setBusy(true);
    try {
      const { data } = await api.put('/admin/teacher', f);
      setTeacher(data); // navbar, sidebar and About page update straight away
      toast.success('Teacher profile saved');
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  const preview = { ...f, qualifications: f.qualifications.split('\n').filter((x) => x.trim()), achievements: f.achievements.split('\n').filter((x) => x.trim()) };

  return (
    <div>
      <h2 className="mb-1 text-2xl font-extrabold text-brand-900">Teacher Profile</h2>
      <p className="mb-5 text-sm text-slate-500">Shown on the About Us page, the Home page, the navbar and inside every dashboard.</p>

      <form onSubmit={save} className="card space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Photo (portrait works best, e.g. 800 × 1000)</label><FileInput image accept="image/*" value={f.image} onChange={(u) => setF({ ...f, image: u })} /></div>
          <div><label className="label">Teacher name *</label><input className="input" required value={f.name} onChange={set('name')} placeholder="e.g. Mr. A. B. Perera" /></div>
          <div><label className="label">Title / degree</label><input className="input" value={f.title} onChange={set('title')} placeholder="e.g. B.Sc. (Hons) Mathematics" /></div>
          <div className="sm:col-span-2"><label className="label">Short tagline</label><input className="input" value={f.tagline} onChange={set('tagline')} placeholder="e.g. Making Combined Maths simple for every student" /></div>
          <div className="sm:col-span-2"><label className="label">About the teacher</label><textarea rows={5} className="input" value={f.bio} onChange={set('bio')} /></div>
          <div><label className="label">Experience</label><input className="input" value={f.experience} onChange={set('experience')} placeholder="e.g. 12+ Years" /></div>
          <div><label className="label">Students taught</label><input className="input" value={f.students} onChange={set('students')} placeholder="e.g. 5000+" /></div>
          <div><label className="label">Qualifications (one per line)</label><textarea rows={4} className="input" value={f.qualifications} onChange={set('qualifications')} /></div>
          <div><label className="label">Achievements (one per line)</label><textarea rows={4} className="input" value={f.achievements} onChange={set('achievements')} /></div>
        </div>

        <div>
          <div className="mb-2 font-semibold text-brand-900">Contact</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Phone</label><input className="input" value={f.phone} onChange={set('phone')} placeholder="07X XXX XXXX" /></div>
            <div><label className="label">WhatsApp number</label><input className="input" value={f.whatsapp} onChange={set('whatsapp')} placeholder="07X XXX XXXX" /></div>
            <div><label className="label">Email</label><input type="email" className="input" value={f.email} onChange={set('email')} /></div>
            <div><label className="label">Facebook link</label><input className="input" value={f.facebook} onChange={set('facebook')} placeholder="https://" /></div>
            <div className="sm:col-span-2"><label className="label">YouTube link</label><input className="input" value={f.youtube} onChange={set('youtube')} placeholder="https://" /></div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button className="btn btn-primary" disabled={busy}><Save size={16} /> {busy ? '...' : 'Save profile'}</button>
        </div>
      </form>

      {hasTeacher(preview) && (
        <div className="mt-8">
          <div className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">Live preview (About Us page)</div>
          <div className="overflow-hidden rounded-2xl border border-slate-200"><TeacherProfile t={preview} /></div>
        </div>
      )}
    </div>
  );
}
