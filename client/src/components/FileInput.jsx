import { useState } from 'react';
import { Upload, FileText, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg, fileUrl } from '../api';

// Uploads on select and returns the stored url via onChange(url, originalName)
export default function FileInput({ value, onChange, accept, admin = true, uploadEndpoint, allowLink = false, image = false }) {
  const [busy, setBusy] = useState(false);

  const pick = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const fd = new FormData();
    fd.append('file', f);
    setBusy(true);
    try {
      const { data } = await api.post(uploadEndpoint || (admin ? '/admin/upload' : '/auth/upload-avatar'), fd);
      onChange(data.url, data.name);
    } catch (er) {
      toast.error(errMsg(er));
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {image && value && <img src={fileUrl(value)} alt="" className="h-14 w-14 rounded-xl object-cover ring-2 ring-brand-100" />}
      {allowLink && (
        <input className="input min-w-[160px] flex-1" placeholder="Paste a link or upload →" value={value || ''} onChange={(e) => onChange(e.target.value)} />
      )}
      <label className="btn btn-outline btn-sm cursor-pointer">
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
        {busy ? 'Uploading…' : value && !allowLink ? 'Change' : 'Upload'}
        <input type="file" hidden accept={accept} onChange={pick} />
      </label>
      {!allowLink && !image && value && (
        <a href={fileUrl(value)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-brand-600 hover:underline">
          <FileText size={16} /> file
        </a>
      )}
    </div>
  );
}
