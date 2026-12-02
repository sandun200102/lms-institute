import { levelLabel, levels } from '../../levels';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import AdminCrud, { Modal } from '../../components/AdminCrud';
import api, { errMsg, fileUrl, fmtDate } from '../../api';
import { useOptions } from '../../hooks';

export default function AdminSchedules() {
  const { years } = useOptions();
  return (
    <AdminCrud title="Class Schedules" entityLabel="Class" endpoint="schedules"
      fields={[
        { name: 'title', label: 'Class title', required: true },
        { name: 'image', label: 'Card image', type: 'image' },
        { name: 'entryLevel', label: 'Grade / Exam Level (empty = all levels)', type: 'select', options: levels },
        { name: 'alYear', label: 'A/L Year (optional, for A/L classes)', type: 'select', options: years.map((y) => ({ value: Number(y), label: `A/L ${y}` })) },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'time', label: 'Time (e.g. 4:00 PM - 6:00 PM)' },
        { name: 'zoomLink', label: 'Zoom link', type: 'url' },
        { name: 'recordingLink', label: 'Recording link (YouTube / Drive / Zoom recording – students can watch it)', type: 'url' },
        { name: 'description', label: 'Short description (shown on card)', type: 'textarea' },
        { name: 'text', label: 'Class text / instructions (shown inside)', type: 'textarea' },
        { name: 'attachments', label: 'Notes, papers, materials & links', type: 'attachments' },
      ]}
      columns={[
        { label: 'Image', render: (r) => (r.image ? <img src={fileUrl(r.image)} alt="" className="h-10 w-14 rounded-lg object-cover" /> : '—') },
        { label: 'Title', render: (r) => <b>{r.title}</b> },
        { label: 'Level', render: (r) => r.entryLevel || r.alYear ? levelLabel(r.entryLevel, r.alYear) : 'All' },
        { label: 'Date', render: (r) => `${fmtDate(r.date)} ${r.time || ''}` },
        { label: 'Recording', render: (r, { updateRow }) => <RecordingLink row={r} onSaved={updateRow} /> },
        { label: 'Files', render: (r) => (r.attachments || []).length },
      ]} />
  );
}


function RecordingLink({ row, onSaved }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(row.recordingLink || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setUrl(row.recordingLink || ''); }, [row.recordingLink]);
  const close = () => { if (!busy) setOpen(false); };
  const save = async (e) => {
    e.preventDefault();
    const link = url.trim();
    if (link) {
      try { const parsed = new URL(link); if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error(); }
      catch { return toast.error('Enter a valid https:// recording link'); }
    }
    setBusy(true);
    try {
      const { data } = await api.put(`/admin/schedules/${row._id}`, { recordingLink: link });
      onSaved({ recordingLink: data.recordingLink || '' });
      toast.success(link ? 'Recording link saved' : 'Recording link removed');
      setOpen(false);
    } catch (e) { toast.error(errMsg(e)); }
    finally { setBusy(false); }
  };
  return <>
    <div className="flex flex-wrap items-center gap-2">
      {row.recordingLink && <a href={row.recordingLink} target="_blank" rel="noreferrer" className="text-brand-600 underline">Open</a>}
      <button type="button" className="btn btn-outline btn-sm whitespace-nowrap" onClick={() => { setUrl(row.recordingLink || ''); setOpen(true); }}>{row.recordingLink ? 'Edit recording' : '+ Add recording'}</button>
    </div>
    {open && <Modal title={`${row.recordingLink ? 'Edit' : 'Add'} recording link`} onClose={close}>
      <form onSubmit={save} className="space-y-4">
        <p className="break-words font-semibold text-brand-900">{row.title}</p>
        <div><label className="label" htmlFor={`recording-${row._id}`}>Recording link (YouTube / Drive / Zoom)</label>
          <input id={`recording-${row._id}`} type="url" autoFocus className="input" placeholder="https://..." value={url} disabled={busy} onChange={(e) => setUrl(e.target.value)} />
          <p className="mt-2 text-xs text-slate-500">Students can watch this from their class page. Leave empty to remove the link.</p>
        </div>
        <div className="flex justify-end gap-2"><button type="button" className="btn btn-outline" disabled={busy} onClick={close}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button></div>
      </form>
    </Modal>}
  </>;
}
