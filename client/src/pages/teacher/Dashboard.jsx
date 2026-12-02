import { useEffect, useState } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../../api';
import AdminCrud from '../../components/AdminCrud';
import DashLayout from '../../components/DashLayout';
import FileInput from '../../components/FileInput';
import { Spinner } from '../../components/Motion';
import { useOptions } from '../../hooks';
import { levelLabel } from '../../levels';
import { teacherModules } from './modules';

const assignmentLabel = ({ level, subject }) => `${levelLabel(level)} · ${subject}`;

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/teacher/dashboard').then(({ data }) => setData(data)).catch((e) => setError(errMsg(e)));
  }, []);
  if (!data) return error ? <p role="alert" className="p-6 text-red-600">{error}</p> : <Spinner full />;
  const links = [
    { to: '/teacher', label: 'Overview', icon: LayoutDashboard, end: true },
    ...teacherModules.filter(({ key }) => data.user.teacherModules.includes(key)).map(({ key, label, icon }) => ({ to: `/teacher/${key}`, label, icon })),
  ];
  return <DashLayout links={links} title="Teacher Dashboard" teacherPortal outletContext={{ ...data, updateProfile: (profile) => setData((current) => ({ ...current, user: { ...current.user, ...profile } })) }} />;
}

export function TeacherOverview() {
  const { user, assignments } = useOutletContext();
  return (
    <section>
      <h2 className="text-2xl font-extrabold text-brand-900">Welcome, {user.name}</h2>
      <h3 className="mb-3 mt-6 text-lg font-bold">My Classes</h3>
      {assignments.length === 0 && <p className="text-slate-600">Your institute has not assigned any classes yet.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {assignments.map((item) => <li className="card p-4 font-semibold" key={item.id}>{assignmentLabel(item)}</li>)}
      </ul>
    </section>
  );
}

export function TeacherClassContent({ module }) {
  const { user, assignments } = useOutletContext();
  const { years } = useOptions();
  if (!user.teacherModules.includes(module)) return <p role="alert">This module has not been enabled for your account.</p>;

  const isSchedule = module === 'schedules';
  const assignmentOptions = assignments.map((a) => ({ value: a.id, label: assignmentLabel(a) }));
  const fields = [
    { name: 'assignmentId', label: 'Class', type: 'select', required: true, options: assignmentOptions },
    { name: 'title', label: 'Title', required: true },
    { name: 'alYear', label: 'A/L Year (optional, for A/L classes)', type: 'select', options: years.map((year) => ({ value: year, label: year })) },
    { name: 'description', label: 'Description', type: 'textarea' },
    ...(isSchedule ? [
      { name: 'date', label: 'Date', type: 'date', half: true },
      { name: 'time', label: 'Time', half: true },
      { name: 'zoomLink', label: 'Live class link', type: 'url' },
      { name: 'recordingLink', label: 'Recording link', type: 'url' },
      { name: 'image', label: 'Class photo', type: 'image' },
      { name: 'text', label: 'Class instructions', type: 'textarea' },
      { name: 'attachments', label: 'Class attachments', type: 'attachments' },
    ] : [{ name: 'file', label: 'File', type: 'file', required: true }]),
  ];
  return (
    <AdminCrud key={module} area="teacher" endpoint={module}
      title={teacherModules.find(({ key }) => key === module).label} noAdd={!assignments.length}
      fields={fields} columns={[
        { label: 'Title', render: (item) => item.title },
        { label: 'Class', render: (item) => assignmentOptions.find(({ value }) => value === item.assignmentId)?.label || levelLabel(item.entryLevel) },
      ]} />
  );
}

export function TeacherProfileEditor() {
  const { user, updateProfile } = useOutletContext();
  const [form, setForm] = useState({ bio: user.bio || '', image: user.image || '' });
  const [busy, setBusy] = useState(false);
  if (!user.teacherModules.includes('profile')) return <p role="alert">This module has not been enabled for your account.</p>;

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/teacher/profile', form);
      updateProfile(data);
      setForm(data);
      toast.success('Profile saved');
    } catch (error) {
      toast.error(errMsg(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="card max-w-xl space-y-4 p-5">
      <h2 className="text-xl font-bold text-brand-900">Edit Public Profile</h2>
      <FileInput image uploadEndpoint="/teacher/profile/upload" accept="image/png,image/jpeg,image/webp,image/gif" value={form.image} onChange={(image) => setForm((current) => ({ ...current, image }))} />
      <label className="block"><span className="label">Bio</span><textarea rows={6} maxLength={4000} className="input" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save Profile'}</button>
    </form>
  );
}
