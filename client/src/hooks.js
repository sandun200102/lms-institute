import { useEffect, useState } from 'react';
import api from './api';

export function useOptions() {
  const [o, setO] = useState({ years: [], provinces: [], districts: [] });
  useEffect(() => { api.get('/public/options').then((r) => setO(r.data)).catch(() => {}); }, []);
  return o;
}

export function downloadCSV(filename, rows, cols) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.map((c) => esc(c.label)).join(','), ...rows.map((r) => cols.map((c) => esc(c.get(r))).join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename;
  a.click();
}
