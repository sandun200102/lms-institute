import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../api';
import { useLang } from '../../context/LangContext';

function Block({ title, items, onDelete, children }) {
  return (
    <div className="card p-5">
      <h3 className="mb-3 text-lg font-bold text-brand-900">{title}</h3>
      {children}
      <div className="mt-4 flex flex-wrap gap-2">
        {items.map((o) => (
          <span key={o._id} className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-800">
            {o.label && <span className="text-brand-400">{o.label} ·</span>} {o.value}
            <button onClick={() => onDelete(o)} className="text-brand-400 transition hover:text-red-500"><Trash2 size={14} /></button>
          </span>
        ))}
        {items.length === 0 && <span className="text-sm text-slate-400">Nothing added</span>}
      </div>
    </div>
  );
}

export default function AdminOptions() {
  const { t } = useLang();
  const [opts, setOpts] = useState([]);
  const [year, setYear] = useState('');
  const [prov, setProv] = useState('');
  const [dist, setDist] = useState({ value: '', parent: '' });

  const load = () => api.get('/admin/options').then((r) => setOpts(r.data));
  useEffect(() => { load(); }, []);

  const add = async (body, reset) => {
    try { await api.post('/admin/options', body); toast.success('Added'); reset(); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const del = async (o) => {
    if (!confirm(`Delete "${o.value}"?`)) return;
    try { await api.delete(`/admin/options/${o._id}`); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const years = opts.filter((o) => o.type === 'year').sort((a, b) => a.value - b.value);
  const provinces = opts.filter((o) => o.type === 'province');
  const districts = opts.filter((o) => o.type === 'district').sort((a, b) => (a.parent + a.value).localeCompare(b.parent + b.value));

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-brand-900">{t('Options')}</h2>

      <Block title="A/L Years" items={years} onDelete={del}>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add({ type: 'year', value: year }, () => setYear('')); }}>
          <input type="number" min="2020" max="2100" required className="input max-w-[180px]" placeholder="e.g. 2028" value={year} onChange={(e) => setYear(e.target.value)} />
          <button className="btn btn-primary"><Plus size={18} /> {t('Add')}</button>
        </form>
      </Block>

      <Block title="Provinces" items={provinces} onDelete={del}>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add({ type: 'province', value: prov }, () => setProv('')); }}>
          <input required className="input max-w-xs" placeholder="Province name" value={prov} onChange={(e) => setProv(e.target.value)} />
          <button className="btn btn-primary"><Plus size={18} /> {t('Add')}</button>
        </form>
      </Block>

      <Block title="Districts" items={districts.map((d) => ({ ...d, value: d.value, _id: d._id, label: d.parent }))} onDelete={del}>
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); add({ type: 'district', ...dist }, () => setDist({ ...dist, value: '' })); }}>
          <select required className="input max-w-[220px]" value={dist.parent} onChange={(e) => setDist({ ...dist, parent: e.target.value })}>
            <option value="">Province</option>{provinces.map((p) => <option key={p._id}>{p.value}</option>)}
          </select>
          <input required className="input max-w-xs" placeholder="District name" value={dist.value} onChange={(e) => setDist({ ...dist, value: e.target.value })} />
          <button className="btn btn-primary"><Plus size={18} /> {t('Add')}</button>
        </form>
      </Block>
    </div>
  );
}
