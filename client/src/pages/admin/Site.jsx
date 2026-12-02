import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Save, Trash2 } from 'lucide-react';
import api, { errMsg, fileUrl } from '../../api';
import FileInput from '../../components/FileInput';
import { Spinner } from '../../components/Motion';
import { useOptions } from '../../hooks';
import { setSite } from '../../components/Site';

const EMPTY = { whatsappGroups: {}, aboutInstitute: '', name: '', tagline: '', logo: '', phone: '+94 77 123 4567', whatsapp: '+94 77 123 4567', email: 'info@combinedmaths.lk', address: 'Sri Lanka' };

// Admin > Website > Website Name & Logo
export default function AdminSite() {
  const { years } = useOptions();
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/admin/site').then((r) => setF({ ...EMPTY, ...r.data })).catch((e) => { toast.error(errMsg(e)); setF({ ...EMPTY }); });
  }, []);
  if (!f) return <Spinner />;

  const save = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return toast.error('Website name is required');
    setBusy(true);
    try {
      const { data } = await api.put('/admin/site', f);
      setSite(data); // navbar, footer, dashboards and the browser tab update straight away
      toast.success('Website settings saved');
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  const initial = (f.name.trim() || '?').charAt(0).toUpperCase();

  return (
    <div>
      <h2 className="mb-1 text-2xl font-extrabold text-brand-900">Website Name, Logo & Contact Details</h2>
      <p className="mb-5 text-sm text-slate-500">Name and logo show in the navbar, footer, dashboards and browser tab. Contact details show in the footer and the Contact Us page.</p>

      <form onSubmit={save} className="card max-w-3xl space-y-5 p-5">
        <div>
          <label className="label">Logo (square PNG / SVG / WebP with a transparent background works best)</label>
          <div className="flex flex-wrap items-center gap-3">
            <FileInput image accept="image/*" value={f.logo} onChange={(u) => setF({ ...f, logo: u })} />
            {f.logo && (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setF({ ...f, logo: '' })}><Trash2 size={15} /> Remove logo</button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Website name *</label>
            <input className="input" required maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Mathosophy" />
          </div>
          <div>
            <label className="label">Small text under the name (optional)</label>
            <input className="input" maxLength={80} value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} placeholder="e.g. Learning Academy" />
          </div>
        </div>

        <div>
          <div className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">Contact details (footer &amp; Contact Us page)</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Phone</label>
              <input className="input" maxLength={40} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="e.g. +94 77 123 4567" />
            </div>
            <div>
              <label className="label">WhatsApp contact number</label>
              <input className="input" maxLength={40} value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} placeholder="e.g. +94 77 123 4567" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" maxLength={120} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="e.g. info@yourwebsite.lk" />
            </div>
            <div>
              <label className="label">Address / Location</label>
              <input className="input" maxLength={200} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="e.g. Colombo, Sri Lanka" />
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-500">Leave a field empty to hide it from the website.</p>
        </div>

        <label className="block"><span className="label">About the Institute (Home and About pages)</span>
          <textarea className="input" rows={5} maxLength={4000} value={f.aboutInstitute || ''} onChange={(e) => setF({ ...f, aboutInstitute: e.target.value })} />
        </label>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
          <h3 className="font-bold text-brand-900">Student WhatsApp groups by A/L year</h3>
          <p className="mt-1 text-sm text-slate-500">Each student sees only their own year's group on the dashboard. Leave empty to hide the button. Add years in Admin Options.</p>
          <div className="mt-4 space-y-3">
            {[...new Set([...years.map(String), ...Object.keys(f.whatsappGroups || {})])].sort().map((year) => (
              <div key={year}><label className="label" htmlFor={`whatsapp-${year}`}>A/L {year} group link (optional)</label>
                <input id={`whatsapp-${year}`} type="url" className="input" maxLength={500} placeholder="https://chat.whatsapp.com/..." value={f.whatsappGroups?.[year] || ''} onChange={(e) => setF({ ...f, whatsappGroups: { ...(f.whatsappGroups || {}), [year]: e.target.value } })} />
              </div>
            ))}
            {!years.length && !Object.keys(f.whatsappGroups || {}).length && <p className="text-sm text-slate-500">Add an A/L year in Admin Options first.</p>}
          </div>
        </section>

        <div>
          <div className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">Live preview (navbar)</div>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            {f.logo
              ? <img src={fileUrl(f.logo)} alt="" className="h-12 w-12 rounded-2xl object-contain" />
              : <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-800 text-xl font-extrabold text-white">{initial}</span>}
            <div className="min-w-0 leading-tight">
              <div className="truncate text-xl font-extrabold tracking-tight text-slate-900">{f.name.trim() || 'Website name'}</div>
              {f.tagline.trim() && <div className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.17em] text-slate-500">{f.tagline}</div>}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button className="btn btn-primary" disabled={busy}><Save size={16} /> {busy ? '...' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
