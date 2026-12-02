import { motion } from 'framer-motion';
import { Crown, Medal, Trophy } from 'lucide-react';
import Avatar from './Avatar';
import { useLang } from '../context/LangContext';

const MEDAL = ['text-amber-500 bg-amber-50', 'text-slate-500 bg-slate-100', 'text-orange-600 bg-orange-50'];

function Block({ title, tone, d, year }) {
  const { t } = useLang();
  return (
    <div className="card overflow-hidden">
      <div className={`flex items-center justify-between gap-2 px-5 py-3 text-white ${tone}`}>
        <div className="flex items-center gap-2 font-bold"><Trophy size={18} /> {t(title)}</div>
        <span className="text-xs text-white/80">A/L {year}</span>
      </div>

      <div className="p-3 sm:p-5">
        {/* my average + rank + papers done */}
        {d.ranked ? (
          <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
            <div className="min-w-0 rounded-xl bg-slate-50 p-2 sm:p-3">
              <div className="break-words text-[10px] font-semibold uppercase leading-tight text-slate-400 sm:text-xs">{t('My average')}</div>
              <div className="mt-1 text-lg font-bold text-brand-700 sm:text-2xl">{d.average}%</div>
            </div>
            <div className="min-w-0 rounded-xl bg-slate-50 p-2 sm:p-3">
              <div className="break-words text-[10px] font-semibold uppercase leading-tight text-slate-400 sm:text-xs">{t('My rank')}</div>
              <div className="mt-1 text-lg font-bold text-brand-700 sm:text-2xl">#{d.rank}<span className="text-xs font-medium text-slate-400 sm:text-sm"> / {d.outOf}</span></div>
            </div>
            <div className="min-w-0 rounded-xl bg-slate-50 p-2 sm:p-3">
              <div className="break-words text-[10px] font-semibold uppercase leading-tight text-slate-400 sm:text-xs">{t('Papers done')}</div>
              <div className="mt-1 text-lg font-bold text-brand-700 sm:text-2xl">{d.done}<span className="text-xs font-medium text-slate-400 sm:text-sm"> / {d.total}</span></div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            <div className="font-semibold text-slate-700">{t('You are not ranked yet.')}</div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>{t('Papers done')}: <b className="text-slate-700">{d.done} / {d.total}</b> ({d.percent}%)</span>
              {d.minPercent > 0 && <span>{t('Required')}: <b className="text-slate-700">{d.minPercent}%</b></span>}
            </div>
            <div className="relative mt-1.5 h-2 rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, d.percent)}%` }} />
              {d.minPercent > 0 && <div className="absolute -top-1 h-4 w-0.5 bg-red-500" style={{ left: `${Math.min(100, d.minPercent)}%` }} title={`${d.minPercent}%`} />}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {d.minPercent > 0
                ? `${t('You need to finish at least')} ${d.minPercent}% ${t('of the papers (marked) to join the ranking.')}`
                : t('Write a paper and once it is marked you will join the ranking.')}
            </p>
          </div>
        )}

        {/* top 3 */}
        <div className="mb-2 mt-5 flex items-center gap-2 text-sm font-semibold text-brand-900"><Crown size={16} className="text-amber-500" /> {t('Top 3 students')}</div>
        {d.top.length === 0 ? <p className="text-sm text-slate-500">—</p> : (
          <div className="space-y-2">
            {d.top.map((r, i) => (
              <motion.div key={`${r.rank}-${r.name}-${i}`} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                className={`flex items-center gap-2 rounded-xl border p-2.5 sm:gap-3 sm:p-3 ${r.isMe ? 'border-brand-300 bg-brand-50/60' : 'border-slate-100'}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold ${MEDAL[Math.min(r.rank, 3) - 1] || 'bg-slate-100 text-slate-500'}`}>{r.rank <= 3 ? <Medal size={18} /> : r.rank}</span>
                <Avatar src={r.image} name={r.name} className="h-9 w-9" text="text-sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-800">#{r.rank} {r.name}{r.isMe && <span className="badge ml-2 bg-brand-100 text-brand-700">{t('You')}</span>}</div>
                  {r.school && <div className="truncate text-xs text-slate-400">{r.school}</div>}
                </div>
                <div className="text-right"><div className="font-bold text-brand-700">{r.average}%</div><div className="text-[11px] text-slate-400">{r.papers} {t('Papers')}</div></div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Theory + Revision ranking side by side (student dashboard)
export default function RankCards({ data }) {
  if (!data?.theory || !data?.revision) return null;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Block title="Theory Paper Ranking" tone="bg-gradient-to-r from-brand-600 to-brand-800" d={data.theory} year={data.alYear} />
      <Block title="Revision Paper Ranking" tone="bg-gradient-to-r from-emerald-600 to-emerald-800" d={data.revision} year={data.alYear} />
    </div>
  );
}
