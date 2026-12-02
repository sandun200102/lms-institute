import { levelLabel, levels } from '../../levels';
import { useEffect, useState } from 'react';
import AdminCrud from '../../components/AdminCrud';
import api, { fileUrl, fmtDate } from '../../api';
import { useOptions } from '../../hooks';
import { PLATFORMS, platformOptions, socialHref } from '../../components/ConnectNow';

const yearOpts = (years) => years.map((y) => ({ value: Number(y), label: `A/L ${y}` }));
const FileLink = ({ url }) => (url ? <a href={fileUrl(url)} target="_blank" rel="noreferrer" className="text-brand-600 underline">Open</a> : '—');
const Thumb = ({ url }) => (url ? <img src={fileUrl(url)} alt="" className="h-10 w-14 rounded-lg object-cover" /> : '—');

export function AdminCategories() {
  return (
    <AdminCrud title="Paper Categories" entityLabel="Category" endpoint="categories"
      fields={[{ name: 'name', label: 'Category name', required: true }]}
      columns={[{ label: 'Name', render: (r) => <b>{r.name}</b> }, { label: 'Created', render: (r) => fmtDate(r.createdAt) }]} />
  );
}

export function AdminPapers() {
  const { years } = useOptions();
  const [cats, setCats] = useState([]);
  useEffect(() => { api.get('/admin/categories').then((r) => setCats(r.data)); }, []);
  return (
    <AdminCrud title="Paper Uploads" entityLabel="Paper" endpoint="papers" rowFilter={(r) => r.level !== 'ol'} extra={{ level: 'al' }}
      fields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'category', label: 'Category', type: 'select', required: true, options: cats.map((c) => ({ value: c._id, label: c.name })) },
        { name: 'alYear', label: 'A/L Year', type: 'select', options: yearOpts(years) },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'appliedFile', label: 'Applied Paper file (PDF / any)', type: 'file', half: true },
        { name: 'appliedMarkingScheme', label: 'Applied marking scheme (optional)', type: 'file', half: true },
        { name: 'pureFile', label: 'Pure Paper file (PDF / any)', type: 'file', half: true },
        { name: 'pureMarkingScheme', label: 'Pure marking scheme (optional)', type: 'file', half: true },
        { name: 'markingScheme', label: 'General marking scheme (optional)', type: 'file' },
      ]}
      validate={(v, old) => (v.appliedFile || v.pureFile || old?.file ? null : 'Upload at least one paper – Applied, Pure or both')}
      columns={[
        { label: 'Title', render: (r) => <b>{r.title}</b> },
        { label: 'Category', render: (r) => r.category?.name || '—' },
        { label: 'Year', render: (r) => r.alYear || '—' },
        {
          label: 'Files',
          render: (r) => {
            const l = [['Applied', r.appliedFile], ['Pure', r.pureFile], ['File', r.file], ['Applied scheme', r.appliedMarkingScheme], ['Pure scheme', r.pureMarkingScheme], ['Marking scheme', r.markingScheme]].filter(([, u]) => u);
            return l.length
              ? <div className="flex flex-wrap gap-x-3">{l.map(([n, u]) => <a key={n} href={fileUrl(u)} target="_blank" rel="noreferrer" className="text-brand-600 underline">{n}</a>)}</div>
              : '—';
          },
        },
        { label: 'Uploaded', render: (r) => fmtDate(r.createdAt) },
      ]} />
  );
}

// O/L Maths papers (shown on the public "O/L Maths" page -> Papers section)
export function AdminOLPapers() {
  const [cats, setCats] = useState([]);
  useEffect(() => { api.get('/admin/categories').then((r) => setCats(r.data)); }, []);
  return (
    <AdminCrud title="O/L Papers" entityLabel="O/L Paper" endpoint="papers" rowFilter={(r) => r.level === 'ol'} extra={{ level: 'ol' }}
      fields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'category', label: 'Category', type: 'select', options: cats.map((c) => ({ value: c._id, label: c.name })) },
        { name: 'alYear', label: 'Exam year (e.g. 2023)', type: 'number' },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'file', label: 'Paper file (PDF / any)', type: 'file', required: true },
        { name: 'markingScheme', label: 'Marking scheme (optional)', type: 'file' },
      ]}
      columns={[
        { label: 'Title', render: (r) => <b>{r.title}</b> },
        { label: 'Category', render: (r) => r.category?.name || '—' },
        { label: 'Year', render: (r) => r.alYear || '—' },
        { label: 'File', render: (r) => <FileLink url={r.file} /> },
        { label: 'Uploaded', render: (r) => fmtDate(r.createdAt) },
      ]} />
  );
}

export function AdminMaterials() {
  const { years } = useOptions();
  return (
    <AdminCrud title="Notes & Materials" entityLabel="Note / Material" endpoint="materials"
      fields={[
        { name: 'title', label: 'Title', required: true },
        { name: 'kind', label: 'Type', type: 'select', required: true, options: [{ value: 'note', label: 'Note' }, { value: 'material', label: 'Material' }] },
        { name: 'alYear', label: 'A/L Year (empty = all years)', type: 'select', options: yearOpts(years) },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'file', label: 'File', type: 'file', required: true },
      ]}
      columns={[
        { label: 'Title', render: (r) => <b>{r.title}</b> },
        { label: 'Type', render: (r) => <span className="badge bg-brand-50 capitalize text-brand-700">{r.kind}</span> },
        { label: 'Year', render: (r) => r.alYear || 'All' },
        { label: 'File', render: (r) => <FileLink url={r.file} /> },
      ]} />
  );
}

export function AdminSlides() {
  return (
    <AdminCrud title="Hero Slides" entityLabel="Slide" endpoint="slides"
      fields={[
        { name: 'title', label: 'Heading text', required: true },
        { name: 'subtitle', label: 'Sub text', type: 'textarea' },
        { name: 'image', label: 'Background image / video poster (optional)', type: 'image' },
        { name: 'video', label: 'Hero video (MP4 / WebM, optional; plays instead of image)', type: 'file', accept: 'video/mp4,video/webm', clearable: true },
        { name: 'order', label: 'Order (1,2,3…)', type: 'number' },
      ]}
      columns={[
        { label: 'Image', render: (r) => <Thumb url={r.image} /> },
        { label: 'Video', render: (r) => <FileLink url={r.video} /> },
        { label: 'Heading', render: (r) => <b>{r.title}</b> },
        { label: 'Sub text', render: (r) => <span className="line-clamp-1">{r.subtitle}</span> },
        { label: 'Order', render: (r) => r.order },
      ]} />
  );
}

export function AdminMobileSlides() {
  return (
    <AdminCrud title="Mobile Hero Images & Videos" entityLabel="Mobile media" endpoint="mobile-slides" validate={(v) => v.image || v.video ? null : 'Upload an image or video'}
      fields={[
        { name: 'image', label: 'Mobile hero image / video poster (portrait, e.g. 1080 × 1920)', type: 'image' },
        { name: 'video', label: 'Mobile hero video (MP4 / WebM, optional)', type: 'file', accept: 'video/mp4,video/webm', clearable: true },
        { name: 'title', label: 'Heading text (optional – leave empty to show only the picture)' },
        { name: 'subtitle', label: 'Sub text (optional)', type: 'textarea' },
        { name: 'order', label: 'Order (1,2,3…)', type: 'number' },
      ]}
      columns={[
        { label: 'Image', render: (r) => <Thumb url={r.image} /> },
        { label: 'Video', render: (r) => <FileLink url={r.video} /> },
        { label: 'Heading', render: (r) => <b>{r.title || '—'}</b> },
        { label: 'Sub text', render: (r) => <span className="line-clamp-1">{r.subtitle || '—'}</span> },
        { label: 'Order', render: (r) => r.order },
      ]} />
  );
}

export function AdminPromos() {
  return (
    <AdminCrud title="Ad" entityLabel="Ad" endpoint="promos"
      fields={[
        { name: 'image', label: 'Image / poster (portrait works best, e.g. 800 × 1000)', type: 'image', required: true },
        { name: 'title', label: 'Caption (optional)' },
        { name: 'link', label: 'Link when clicked (optional, e.g. /courses or https://…)' },
        { name: 'order', label: 'Order (1,2,3…)', type: 'number' },
      ]}
      columns={[
        { label: 'Image', render: (r) => <Thumb url={r.image} /> },
        { label: 'Caption', render: (r) => <b>{r.title || '—'}</b> },
        { label: 'Link', render: (r) => <span className="line-clamp-1">{r.link || '—'}</span> },
        { label: 'Order', render: (r) => r.order },
      ]} />
  );
}

export function AdminSocials() {
  return (
    <AdminCrud title="Connect Now – Social Links" entityLabel="Link" endpoint="socials"
      fields={[
        { name: 'platform', label: 'Platform', type: 'select', required: true, options: platformOptions },
        { name: 'url', label: 'Link (page URL, WhatsApp / phone number or email)', required: true },
        { name: 'label', label: 'Text under the name (optional, e.g. @combinedmaths)' },
        { name: 'order', label: 'Order (1,2,3…)', type: 'number' },
      ]}
      columns={[
        { label: 'Platform', render: (r) => <b>{PLATFORMS[r.platform]?.label || r.platform}</b> },
        { label: 'Link', render: (r) => <a href={socialHref(r)} target="_blank" rel="noreferrer" className="line-clamp-1 max-w-xs text-brand-600 underline">{r.url}</a> },
        { label: 'Text', render: (r) => r.label || '—' },
        { label: 'Order', render: (r) => r.order },
      ]} />
  );
}

export function AdminMessages() {
  return (
    <AdminCrud title="Messages" entityLabel="Message" endpoint="messages" noAdd noEdit
      fields={[
        { name: 'name', label: 'Name' }, { name: 'email', label: 'Email' },
        { name: 'phone', label: 'Phone' }, { name: 'message', label: 'Message', type: 'textarea' },
      ]}
      columns={[
        { label: 'Name', render: (r) => <b>{r.name}</b> },
        { label: 'Contact', render: (r) => r.email || r.phone || '—' },
        { label: 'Message', render: (r) => <span className="line-clamp-1 max-w-xs">{r.message}</span> },
        { label: 'Date', render: (r) => fmtDate(r.createdAt) },
      ]} />
  );
}

export function AdminTeachingAssignments() {
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    api.get('/admin/teacher-accounts').then(({ data }) => setTeachers(data)).catch(() => setError(true));
  }, []);
  const options = teachers.map((teacher) => ({ value: teacher._id, label: teacher.name + ' · ' + teacher.email }));
  if (error) return <p role="alert">Could not load teacher accounts. Reload the page.</p>;
  return (
    <AdminCrud title="Teaching Assignments" entityLabel="Teaching Assignment" endpoint="teaching-assignments"
      fields={[
        { name: 'teacherId', label: 'Teacher account (select to enable class management)', type: 'select', options },
        { name: 'name', label: 'Name for profile-only entries' },
        { name: 'subject', label: 'Subject', required: true },
        { name: 'level', label: 'Grade / Exam Level', type: 'select', required: true, options: levels },
        { name: 'image', label: 'Photo for profile-only entries', type: 'image' },
      ]}
      validate={(row) => row.teacherId || row.name.trim() ? null : 'Select a teacher account or enter a name'}
      columns={[
        { label: 'Photo', render: (row) => <Thumb url={row.image} /> },
        { label: 'Teacher', render: (row) => teachers.find((t) => t._id === row.teacherId)?.name || row.name },
        { label: 'Subject', render: (row) => row.subject },
        { label: 'Grade / Exam Level', render: (row) => levelLabel(row.level) },
      ]} />
  );
}
