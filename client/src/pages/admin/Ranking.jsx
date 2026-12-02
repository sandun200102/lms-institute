import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Crown, Download, RotateCcw, Save, Search, Trophy } from 'lucide-react';
import api, { errMsg, fileUrl } from '../../api';
import { downloadCSV, useOptions } from '../../hooks';
import { useLang } from '../../context/LangContext';
import { Spinner } from '../../components/Motion';

const EMPTY = { alYear: '', kind: '', part: '', paper: '', province: '', district: '', q: '', includeAll: false };
const rankCls = (r) => (r === 1 ? 'bg-amber-100 text-amber-700' : r === 2 ? 'bg-slate-200 text-slate-700' : r === 3 ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-500');

export default function AdminRanking() {
  const { t } = useLang();
  const { years, provinces, districts } = useOptions();
  const [flt, setFlt] = useState(EMPTY);
  const [rows, setRows] = useState([]);
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rule, setRule] = useState({ theory: '0', revision: '0' }); // minimum % of papers done
  const [saved, setSaved] = useState({ theory: 0, revision: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get('/admin/written-papers').then((r) => setPapers(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    api.get('/admin/ranking-settings').then((r) => { setSaved(r.data); setRule({ theory: String(r.data.theory), revision: String(r.data.revision) }); }).catch(() => {});
  }, []);
  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => api.get('/admin/ranking', { params: flt }).then((r) => setRows(r.data.rows)).finally(() => setLoading(false)), 250);
    return () => clearTimeout(id);
  }, [flt, saved]);

  const dirty = String(saved.theory) !== String(Number(rule.theory)) || String(saved.revision) !== String(Number(rule.revision));
  const saveRule = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/admin/ranking-settings', { theory: Number(rule.theory), revision: Number(rule.revision) });
      setSaved(data);
      toast.success('Ranking rule saved');
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const set = (k) => (e) => setFlt({ ...flt, [k]: e.target.value });
  const dList = useMemo(() => districts.filter((d) => !flt.province || d.province === flt.province), [districts, flt.province]);
  const pList = useMemo(() => papers.filter((p) => (!flt.kind || (p.kind || 'theory') === flt.kind) && (!flt.alYear || !p.alYear || String(p.alYear) === String(flt.alYear))), [papers, flt.kind, flt.alYear]);
  const label = (p) => `${p.title}${p.kind === 'revision' ? ' (Revision)' : ' (Theory)'}`;

  // group by A/L year – ranks are given inside each year
  const groups = useMemo(() => {
    const g = new Map();
    rows.forEach((r) => g.set(r.alYear, [...(g.get(r.alYear) || []), r]));
    return [...g.entries()];
  }, [rows]);

  const exportCsv = () => downloadCSV('ranking.csv', rows, [
    { label: 'A/L Year', get: (r) => r.alYear }, { label: 'Rank', get: (r) => r.rank ?? '' }, { label: 'Index', get: (r) => r.indexNumber },
    { label: 'Name', get: (r) => r.name }, { label: 'School', get: (r) => r.school }, { label: 'District', get: (r) => r.district },
    { label: 'Qualified', get: (r) => (r.qualified ? 'Yes' : 'No') }, { label: 'Papers counted', get: (r) => r.papers }, { label: 'Average %', get: (r) => r.average },
    { label: 'Theory done', get: (r) => `${r.theoryDone}/${r.theoryTotal}` }, { label: 'Revision done', get: (r) => `${r.revisionDone}/${r.revisionTotal}` },
    { label: 'Theory avg %', get: (r) => r.theoryAverage ?? '' }, { label: 'Revision avg %', get: (r) => r.revisionAverage ?? '' },
  ]);

  const filtered = JSON.stringify(flt) !== JSON.stringify(EMPTY);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-2xl font-extrabold text-brand-900"><Trophy className="text-amber-500" /> {t('Ranking')}</h2>
        <div className="flex gap-2">
          {filtered && <button className="btn btn-outline btn-sm" onClick={() => setFlt(EMPTY)}><RotateCcw size={15} /> Reset</button>}
          <button className="btn btn-outline btn-sm" onClick={exportCsv} disabled={!rows.length}><Download size={15} /> CSV</button>
        </div>
      </div>

      {/* ranking rule */}
      <div className="card mb-4 p-5">
        <div className="font-semibold text-brand-900">Minimum papers done to be ranked</div>
        <p className="mt-1 text-sm text-slate-500">
          A student is added to the ranking only when the papers they have done (marked) are at least this % of the papers published for their A/L year.
          Ranked students are ordered by the <b>average</b> of their marks percentages. Set Theory and Revision separately.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          {[['theory', 'Theory papers (%)'], ['revision', 'Revision papers (%)']].map(([k, l]) => (
            <div key={k}>
              <label className="label">{l}</label>
              <div className="relative">
                <input type="number" min="0" max="100" step="1" className="input pr-8" value={rule[k]} onChange={(e) => setRule({ ...rule, [k]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && dirty && saveRule()} />
                <span className="absolute right-3 top-2.5 text-slate-400">%</span>
              </div>
            </div>
          ))}
          <button className="btn btn-primary" disabled={!dirty || saving} onClick={saveRule}><Save size={16} /> {saving ? '...' : 'Save'}</button>
        </div>
        <p className="mt-2 text-xs text-slate-400">Example: 60% with 10 published papers → a student needs at least 6 marked papers. 0% = everyone with a marked paper is ranked.</p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select className="input" value={flt.alYear} onChange={(e) => setFlt({ ...flt, alYear: e.target.value, paper: '' })}><option value="">All A/L years</option>{years.map((y) => <option key={y} value={y}>A/L {y}</option>)}</select>
        <select className="input" value={flt.kind} onChange={(e) => setFlt({ ...flt, kind: e.target.value, paper: '' })}><option value="">Theory & Revision</option><option value="theory">Theory papers</option><option value="revision">Revision papers</option></select>
        <select className="input" value={flt.part} onChange={set('part')}><option value="">Applied & Pure</option><option value="applied">Applied only</option><option value="pure">Pure only</option></select>
        <select className="input" value={flt.paper} onChange={set('paper')}><option value="">All papers</option>{pList.map((p) => <option key={p._id} value={p._id}>{label(p)}</option>)}</select>
        <select className="input" value={flt.province} onChange={(e) => setFlt({ ...flt, province: e.target.value, district: '' })}><option value="">All provinces</option>{provinces.map((p) => <option key={p}>{p}</option>)}</select>
        <select className="input" value={flt.district} onChange={set('district')}><option value="">All districts</option>{dList.map((d) => <option key={d.value}>{d.value}</option>)}</select>
        <div className="relative sm:col-span-2"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-9" placeholder="Student name, index or school…" value={flt.q} onChange={set('q')} /></div>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 sm:col-span-2 lg:col-span-1">
          <input type="checkbox" checked={flt.includeAll} onChange={(e) => setFlt({ ...flt, includeAll: e.target.checked })} /> Show students who are not qualified
        </label>
      </div>

      {loading ? <Spinner /> : groups.length === 0 ? (
        <div className="card py-12 text-center text-slate-500">No ranked students found. Students appear here once their submitted papers are marked.</div>
      ) : groups.map(([year, list]) => (
        <div key={year ?? 'none'} className="card mb-5 overflow-x-auto">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-2 font-bold text-brand-900"><Crown size={18} className="text-amber-500" /> {year ? `A/L ${year}` : 'No A/L year'}</div>
            <span className="text-sm text-slate-500">{list.filter((r) => r.qualified).length} ranked{list.some((r) => !r.qualified) && ` · ${list.filter((r) => !r.qualified).length} not qualified`}</span>
          </div>
          <table className="w-full">
            <thead className="bg-slate-50"><tr>{['Rank', 'Student', 'Index', 'School / District', 'Papers done', 'Theory avg', 'Revision avg', 'Average'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((r) => (
                <tr key={r.studentId} className={`transition hover:bg-brand-50/40 ${r.qualified ? '' : 'bg-slate-50/70 text-slate-400'}`}>
                  <td className="td"><span className={`grid h-9 w-9 place-items-center rounded-full font-bold ${rankCls(r.rank)}`}>{r.rank ?? '—'}</span></td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      {r.image ? <img src={fileUrl(r.image)} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{(r.name || '?')[0]}</span>}
                      <span className="font-semibold">{r.name}</span>
                    </div>
                  </td>
                  <td className="td font-mono text-xs">{r.indexNumber || '—'}</td>
                  <td className="td text-sm"><div>{r.school || '—'}</div><div className="text-xs text-slate-400">{r.district}</div></td>
                  <td className="td whitespace-nowrap text-xs">
                    <div className={r.theoryQualified ? 'text-emerald-700' : ''}>Theory {r.theoryDone}/{r.theoryTotal} <span className="text-slate-400">({r.theoryPercent}%)</span></div>
                    <div className={r.revisionQualified ? 'text-emerald-700' : ''}>Revision {r.revisionDone}/{r.revisionTotal} <span className="text-slate-400">({r.revisionPercent}%)</span></div>
                  </td>
                  <td className="td">{r.theoryAverage != null ? `${r.theoryAverage}%` : <span className="text-slate-300">—</span>}</td>
                  <td className="td">{r.revisionAverage != null ? `${r.revisionAverage}%` : <span className="text-slate-300">—</span>}</td>
                  <td className="td"><span className={`text-lg font-bold ${r.qualified ? 'text-brand-700' : 'text-slate-400'}`}>{r.average}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
