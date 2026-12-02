import { useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import api, { errMsg } from '../api';
import { useLang } from '../context/LangContext';
import { Reveal } from '../components/Motion';
import { useSite } from '../components/Site';

export default function Contact() {
  const { t } = useLang();
  const [f, setF] = useState({ name: '', email: '', phone: '', message: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/public/contact', f);
      toast.success(data.message);
      setF({ name: '', email: '', phone: '', message: '' });
    } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };

  const site = useSite();
  const info = [
    [Phone, 'Phone', site.phone],
    [MessageCircle, 'WhatsApp', site.whatsapp],
    [Mail, 'Email', site.email],
    [MapPin, 'Location', site.address],
  ].filter((r) => r[2]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <h1 className="section-title">{t('Contact Us')}</h1>
      <p className="mt-2 text-slate-600">{t('Get in touch')}</p>
      <div className="mt-10 grid gap-8 md:grid-cols-5">
        <div className="space-y-4 md:col-span-2">
          {info.map(([Icon, label, val], i) => (
            <Reveal key={label} delay={i * 0.08}>
              <div className="card card-hover flex items-center gap-4 p-5">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon /></div>
                <div><div className="text-xs uppercase text-slate-400">{label}</div><div className="font-semibold text-brand-900">{val}</div></div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="md:col-span-3">
          <form onSubmit={submit} className="card space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">{t('Name')} *</label><input className="input" required value={f.name} onChange={set('name')} /></div>
              <div><label className="label">{t('Phone')}</label><input className="input" value={f.phone} onChange={set('phone')} /></div>
            </div>
            <div><label className="label">{t('Email')}</label><input type="email" className="input" value={f.email} onChange={set('email')} /></div>
            <div><label className="label">{t('Message')} *</label><textarea rows={5} required className="input" value={f.message} onChange={set('message')} /></div>
            <button className="btn btn-primary" disabled={busy}><Send size={18} /> {t('Send Message')}</button>
          </form>
        </Reveal>
      </div>
    </div>
  );
}
