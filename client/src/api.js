import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((c) => {
  const t = localStorage.getItem('token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

// Uploaded files are served by the Express server at /uploads
export const fileUrl = (u) => (!u ? '' : u.startsWith('http') ? u : (import.meta.env.VITE_FILE_URL || '') + u);
export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

export const fmtDuration = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`);

// Force a real download (falls back to opening the file when the browser/CORS blocks it)
export async function downloadFile(url, filename) {
  const href = fileUrl(url);
  try {
    const r = await fetch(href);
    if (!r.ok) throw new Error('bad response');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await r.blob());
    a.download = filename || href.split('/').pop();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } catch {
    window.open(href, '_blank');
  }
}

export default api;
