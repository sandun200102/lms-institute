import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, BadgeCheck, CheckCircle2, Download, FileText, Lock, PlayCircle, RotateCcw, XCircle, PartyPopper } from 'lucide-react';
import api, { downloadFile, errMsg, fileUrl } from '../../api';
import { useLang } from '../../context/LangContext';
import { Spinner } from '../../components/Motion';
import YouTubePlayer from '../../components/YouTubePlayer';
import MathText from '../../components/MathText';

const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function QuestionImage({ src, number }) {
  return <a href={fileUrl(src)} target="_blank" rel="noreferrer" className="mt-3 block" title="Open question image full size">
    <img src={fileUrl(src)} alt={`Question ${number}`} className="max-h-[32rem] max-w-full rounded-xl border border-slate-200 bg-white object-contain" />
  </a>;
}

function QuestionContent({ question, number }) {
  return <div><p className="font-semibold text-slate-800">{number}. {question.question && <MathText>{question.question}</MathText>}</p>
    {question.image && <QuestionImage src={question.image} number={number} />}
  </div>;
}

function Quiz({ video, onSubmit, busy }) {
  const { t } = useLang();
  const [ans, setAns] = useState(() => video.questions.map(() => -1));
  const left = ans.filter((a) => a < 0).length;
  return (
    <div className="card p-5 md:p-6">
      <h3 className="text-lg font-bold text-brand-900">{t('Quiz')} – {video.title}</h3>
      <p className="text-sm text-slate-500">{t('Answer all questions to complete this video')}</p>
      <div className="mt-5 space-y-6">
        {video.questions.map((q, i) => (
          <div key={q._id}>
            <QuestionContent question={q} number={i + 1} />
            <div className="mt-2 grid gap-2">
              {q.options.map((o, k) => (
                <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition ${ans[i] === k ? 'border-brand-500 bg-brand-50 text-brand-900' : 'border-slate-200 hover:border-brand-300'}`}>
                  <input type="radio" className="accent-indigo-600" name={`${video._id}-${q._id}`} checked={ans[i] === k} onChange={() => setAns(ans.map((a, x) => (x === i ? k : a)))} />
                  <MathText>{o}</MathText>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button className="btn btn-primary mt-6" disabled={busy || left > 0} onClick={() => onSubmit(ans)}>
        {busy ? '...' : left > 0 ? `${t('Answer all questions')} (${left})` : t('Submit answers')}
      </button>
    </div>
  );
}

function Review({ video, onRetake }) {
  const { t } = useLang();
  const r = video.review;
  return (
    <div className="card p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-brand-900">{t('Your marks')}</h3>
          <p className="text-3xl font-bold text-brand-600">{r.score} / {r.total} <span className="text-base font-semibold text-slate-400">({pct(r.score, r.total)}%)</span></p>
        </div>
        {video.questions.length > 0 && <button className="btn btn-outline btn-sm" onClick={onRetake}><RotateCcw size={15} /> {t('Retake quiz')}</button>}
      </div>
      <div className="mt-5 space-y-5">
        {video.questions.map((q, i) => {
          const res = r.results[i] || {};
          const ok = res.yours === res.correct;
          return (
            <div key={q._id}>
              <p className="flex items-start gap-2 font-semibold text-slate-800">
                {ok ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" /> : <XCircle size={18} className="mt-0.5 shrink-0 text-red-500" />}
                <span>{i + 1}. {q.question && <MathText>{q.question}</MathText>}</span>
              </p>
              {q.image && <QuestionImage src={q.image} number={i + 1} />}
              <div className="mt-2 grid gap-1.5 pl-6">
                {q.options.map((o, k) => (
                  <div key={k} className={`rounded-lg px-3 py-1.5 text-sm ${k === res.correct ? 'bg-emerald-50 font-semibold text-emerald-700' : k === res.yours ? 'bg-red-50 text-red-600 line-through' : 'text-slate-500'}`}>
                    <MathText>{o}</MathText>{k === res.correct && ` ✓`}{k === res.yours && k !== res.correct && ` (${t('Your answer')})`}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CoursePlayer() {
  const { id } = useParams();
  const { t } = useLang();
  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');
  const [idx, setIdx] = useState(null);
  const [retake, setRetake] = useState(false);
  const [busy, setBusy] = useState(false);
  const autoplay = useRef({});
  const quizRef = useRef(null);

  const load = useCallback(async (select) => {
    try {
      const { data } = await api.get(`/student/courses/${id}`);
      setCourse(data);
      setIdx((cur) => {
        if (select !== undefined) return select;
        if (cur !== null) return cur;
        // start where the student left off (first unfinished video), or the first video when everything is done
        const next = data.videos.findIndex((v) => !v.completed && !v.locked);
        return next >= 0 ? next : 0;
      });
    } catch (e) { setError(errMsg(e)); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (error) return <div className="card mx-auto max-w-lg p-8 text-center"><Lock className="mx-auto text-slate-400" /><p className="mt-3 text-slate-700">{error}</p><Link to="/student/courses" className="btn btn-outline btn-sm mt-5">{t('My Courses')}</Link></div>;
  if (!course || idx === null) return <Spinner />;

  const v = course.videos[idx];
  const next = course.videos[idx + 1];
  const p = course.progress;

  if (!v) return <div className="card p-8 text-center text-slate-500">{t('No videos in this course yet')}</div>;
  if (!(v._id in autoplay.current)) autoplay.current[v._id] = !(v.watched || v.completed); // fixed per video, so finishing it never restarts the player

  const select = (i) => { if (course.videos[i].locked) return; setIdx(i); setRetake(false); };

  const ended = async () => {
    if (v.watched || v.completed) return;
    try {
      await api.post(`/student/courses/${id}/videos/${v._id}/watched`);
      await load(idx);
      setTimeout(() => quizRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const submit = async (answers) => {
    setBusy(true);
    try {
      const { data } = await api.post(`/student/courses/${id}/videos/${v._id}/submit`, { answers });
      setRetake(false);
      await load(idx);
      toast.success(`${t('Your marks')}: ${data.score}/${data.total}`);
      if (data.courseCompleted) toast.success(t('Course completed!'), { icon: '🎉', duration: 5000 });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const showQuiz = v.questions.length > 0 && (retake || (v.watched && !v.completed));
  const showReview = v.completed && v.review && v.questions.length > 0 && !retake;

  return (
    <div className="space-y-5">
      <Link to="/student/courses" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><ArrowLeft size={16} /> {t('My Courses')}</Link>

      {p.completed && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 p-5 text-white shadow-lg">
          <PartyPopper size={32} />
          <div className="flex-1">
            <div className="text-lg font-bold">{t('Course completed!')}</div>
            <div className="text-emerald-50">{t('Total marks')}: <b>{p.score} / {p.total}</b> ({pct(p.score, p.total)}%) · {t('You can watch the videos again any time')}</div>
          </div>
          <BadgeCheck size={36} className="opacity-80" />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <div>
            <h2 className="mb-3 break-words text-lg font-extrabold text-brand-900 sm:text-xl">{course.title} <span className="text-slate-400">/</span> <span className="text-brand-600">{v.title}</span></h2>
            <YouTubePlayer key={v._id} videoId={v.youtubeId} autoplay={autoplay.current[v._id]} onEnded={ended} />
            {!v.watched && !v.completed && <p className="mt-2 text-sm text-slate-500">{t('Watch the video to the end to unlock the quiz')}</p>}
          </div>

          <div ref={quizRef}>
            {showQuiz && <Quiz key={`${v._id}-${retake}`} video={v} onSubmit={submit} busy={busy} />}
            {showReview && <Review video={v} onRetake={() => setRetake(true)} />}
          </div>

          {v.completed && !retake && (
            <div className="flex flex-wrap gap-3">
              {next && !next.locked && <button className="btn btn-primary" onClick={() => select(idx + 1)}>{t('Next video')} <ArrowRight size={17} /></button>}
              {!next && !p.completed && <span className="text-sm text-slate-500">{t('Complete all videos to finish the course')}</span>}
            </div>
          )}
        </div>

        <aside className="space-y-5">
          <div className="card p-4">
            <div className="mb-1 flex items-center justify-between text-sm font-semibold text-brand-900"><span>{t('Progress')}</span><span>{p.done}/{p.count}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct(p.done, p.count)}%` }} /></div>
            <ol className="mt-4 space-y-1">
              {course.videos.map((x, i) => (
                <li key={x._id}>
                  <button disabled={x.locked} onClick={() => select(i)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${i === idx ? 'bg-brand-50 font-semibold text-brand-900' : 'hover:bg-slate-50'} ${x.locked ? 'cursor-not-allowed text-slate-400' : 'text-slate-700'}`}>
                    {x.completed ? <CheckCircle2 size={18} className="shrink-0 text-emerald-500" /> : x.locked ? <Lock size={16} className="shrink-0" /> : <PlayCircle size={18} className="shrink-0 text-brand-500" />}
                    <span className="min-w-0 flex-1 break-words">{i + 1}. {x.title}</span>
                    {x.review && x.review.total > 0 && <span className="text-xs font-semibold text-slate-500">{x.review.score}/{x.review.total}</span>}
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {course.materials.length > 0 && (
            <div className="card p-4">
              <h3 className="mb-3 text-sm font-bold text-brand-900">{t('Course materials')}</h3>
              <div className="space-y-2">
                {course.materials.map((m, i) => (
                  <button key={i} onClick={() => downloadFile(m.url, m.title)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 px-3 py-2 text-left text-sm transition hover:border-brand-400">
                    <FileText size={18} className="shrink-0 text-brand-600" /><span className="flex-1 truncate">{m.title}</span><Download size={16} className="text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
