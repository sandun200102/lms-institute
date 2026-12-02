import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';
import api, { fileUrl } from '../api';
import { levelLabel, levels } from '../levels';
import { Spinner } from './Motion';

export default function TeacherDirectory({ filters = false }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [level, setLevel] = useState('');
  const [subject, setSubject] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api.get('/public/teachers', { signal: controller.signal })
      .then(({ data }) => setRows(data))
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);

  const matchesLevel = (assignment) => !level || assignment.level === level;
  const subjects = [...new Set((rows || []).flatMap((row) =>
    row.assignments.filter(matchesLevel).map((item) => item.subject.trim())))].sort();
  const visibleRows = (rows || []).filter((row) => (!level && !subject) ||
    row.assignments.some((item) => matchesLevel(item) && (!subject || item.subject.trim() === subject)));

  return (
    <div>
      {filters && (
        <div className="mb-6 grid max-w-xl gap-3 sm:grid-cols-2">
          <label className="block"><span className="label">Grade / Exam Level</span>
            <select className="input" value={level} onChange={(e) => { setLevel(e.target.value); setSubject(''); }}>
              <option value="">All levels</option>
              {levels.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="block"><span className="label">Subject</span>
            <select className="input" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">All subjects</option>
              {subjects.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>
      )}
      {error && <p role="alert" className="text-red-600">Could not load teachers. Please reload the page.</p>}
      {!rows && !error && <Spinner />}
      {rows && visibleRows.length === 0 && <p className="text-slate-600">No teachers listed for this selection.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleRows.map((row) => (
          <article key={row.id} className="card min-w-0 p-5">
            <div className="flex items-center gap-4">
              {row.image
                ? <img src={fileUrl(row.image)} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                : <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><UserRound aria-hidden="true" /></div>}
              <div className="min-w-0">
                <h3 className="break-words text-lg font-bold text-brand-900">{row.name}</h3>
                <ul className="mt-1 space-y-1 text-sm text-slate-600">
                  {row.assignments.map((item, index) => <li key={index}>{item.subject} · {levelLabel(item.level)}</li>)}
                </ul>
              </div>
            </div>
            {row.bio && <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{row.bio}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
