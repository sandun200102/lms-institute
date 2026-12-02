const COLORS = ['#6366f1', '#06b6d4', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6'];

export default function MarksChart({ papers = [] }) {
  const rows = [...papers].filter((p) => p.marks != null && Number.isFinite(Number(p.marks))).reverse();
  const max = Math.ceil(Math.max(100, ...rows.map((p) => Math.max(Number(p.marks), Number(p.totalMarks) || 0))) / 20) * 20;
  const width = Math.max(600, rows.length * 130 + 90);
  const left = 60, top = 30, height = 230, bottom = top + height;
  const step = (width - left - 25) / Math.max(1, rows.length);
  return (
    <section className="card min-w-0 p-4 sm:p-5">
      <h3 className="text-lg font-bold text-brand-900">Paper marks</h3>
      <p className="mt-1 text-sm text-slate-500">Your marks for each paper · scroll sideways to see all papers.</p>
      {!rows.length ? <p className="py-8 text-center text-slate-500">Your graph will appear when your teacher adds marks.</p> : <div className="mt-4 overflow-x-auto">
        <svg viewBox={`0 0 ${width} 375`} style={{ width, minWidth: '100%' }} role="img" aria-label="Paper marks bar chart. X axis: paper name. Y axis: marks.">
          <text x="16" y="150" transform="rotate(-90 16 150)" textAnchor="middle" fontSize="13" fill="#64748b">Marks</text>
          {Array.from({ length: 6 }, (_, i) => {
            const y = bottom - i * height / 5;
            return <g key={i}><line x1={left} x2={width - 20} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" /><text x={left - 10} y={y + 4} textAnchor="end" fontSize="12" fill="#64748b">{max * i / 5}</text></g>;
          })}
          <line x1={left} x2={left} y1={top} y2={bottom} stroke="#94a3b8" />
          {rows.map((p, i) => {
            const x = left + step * (i + 0.5), h = Number(p.marks) / max * height;
            return <g key={p._id} tabIndex="0"><title>{p.title} ({p.part}): {p.marks} / {p.totalMarks}</title>
              <rect x={x - Math.min(30, step / 3)} y={bottom - h} width={Math.min(60, step * 2 / 3)} height={h} rx="7" fill={COLORS[i % COLORS.length]} />
              <text x={x} y={bottom - h - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill={COLORS[i % COLORS.length]}>{p.marks}</text>
              <text x={x} y={bottom + 22} textAnchor="middle" fontSize="11" fill="#475569">{p.title.length > 17 ? `${p.title.slice(0, 16)}…` : p.title}</text>
              <text x={x} y={bottom + 39} textAnchor="middle" fontSize="11" fill="#64748b">{p.part === 'applied' ? 'Applied' : 'Pure'}</text>
            </g>;
          })}
          <text x={width / 2} y="350" textAnchor="middle" fontSize="13" fill="#64748b">Paper name</text>
        </svg>
      </div>}
    </section>
  );
}
