import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api';
import { Modal } from '../../components/AdminCrud';
import FileInput from '../../components/FileInput';
import { Spinner } from '../../components/Motion';
import { levelLabel } from '../../levels';
import { teacherModules } from '../teacher/modules';

const empty = { name: '', email: '', image: '', bio: '', blocked: false, teacherModules: [] };

function TeacherForm({ teacher, onClose, onSaved }) {
  const [form, setForm] = useState({ ...empty, ...teacher, password: '' });
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    const { name, email, image, bio, blocked, teacherModules, password } = form;
    const payload = { name, email, image, bio, blocked, teacherModules, password };
    try {
      if (teacher?._id) await api.put(`/admin/teacher-accounts/${teacher._id}`, payload);
      else await api.post('/admin/teacher-accounts', payload);
      toast.success('Teacher saved');
      onSaved();
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={teacher ? 'Edit Teacher Account' : 'New Teacher Account'} onClose={() => { if (!busy) onClose(); }}>
      <form onSubmit={save} className="space-y-4">
        <label className="block"><span className="label">Full name</span><input className="input" autoComplete="name" required maxLength={120} value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
        <label className="block"><span className="label">Login email</span><input type="email" className="input" required maxLength={254} value={form.email} onChange={(e) => set('email', e.target.value)} /></label>
        <label className="block"><span className="label">{teacher ? 'New password (optional)' : 'Password'}</span><input type="password" className="input" required={!teacher} minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} /></label>
        <div><p className="label">Profile photo</p><FileInput image accept="image/png,image/jpeg,image/webp,image/gif" value={form.image} onChange={(url) => set('image', url)} /></div>
        <label className="block"><span className="label">Public bio</span><textarea className="input" rows={4} maxLength={4000} value={form.bio} onChange={(e) => set('bio', e.target.value)} /></label>
        <fieldset className="rounded-xl border border-slate-200 p-3">
          <legend className="px-1 font-semibold">Module access</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {teacherModulesList(form.teacherModules, set)}
          </div>
        </fieldset>
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.blocked} onChange={(e) => set('blocked', e.target.checked)} />Disable login and hide public profile</label>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save Teacher'}</button>
      </form>
    </Modal>
  );
}

function teacherModulesList(enabled, set) {
  return teacherModules.map(({ key, label }) => (
    <label key={key} className="flex items-center gap-2">
      <input type="checkbox" checked={enabled.includes(key)} onChange={(e) => set('teacherModules', e.target.checked ? [...enabled, key] : enabled.filter((item) => item !== key))} />
      {label}
    </label>
  ));
}

export default function TeacherAccounts() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState(null);
  const load = () => {
    setError('');
    api.get('/admin/teacher-accounts').then(({ data }) => setRows(data)).catch((e) => setError(errMsg(e)));
  };
  useEffect(load, []);

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold text-brand-900">Teacher Accounts</h2>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/teaching-assignments" className="btn btn-outline">Manage Teaching Assignments</Link>
          <button type="button" className="btn btn-primary" onClick={() => setEditor({})}>Add Teacher</button>
        </div>
      </div>
      {error && <p role="alert" className="text-red-600">{error} <button type="button" className="underline" onClick={load}>Retry</button></p>}
      {!rows && !error && <Spinner />}
      {rows?.length === 0 && <p className="text-slate-600">No teacher accounts yet.</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {rows?.map((teacher) => (
          <article key={teacher._id} className="card p-4 sm:p-5">
            <h3 className="break-words font-bold text-brand-900">{teacher.name}{teacher.blocked && ' (disabled)'}</h3>
            <p className="break-all text-sm text-slate-600">{teacher.email}</p>
            <p className="mt-3 text-sm">{teacher.assignments.map(({ level, subject }) => `${levelLabel(level)} · ${subject}`).join(', ') || 'No teaching assignments'}</p>
            <p className="mt-1 text-sm text-slate-600">{teacherModules.filter(({ key }) => teacher.teacherModules.includes(key)).map(({ label }) => label).join(', ') || 'No modules enabled'}</p>
            <button type="button" onClick={() => setEditor({ teacher })} className="btn btn-outline btn-sm mt-4">Edit account</button>
          </article>
        ))}
      </div>
      {editor && <TeacherForm teacher={editor.teacher} onClose={() => setEditor(null)} onSaved={() => { setEditor(null); load(); }} />}
    </section>
  );
}
