import { useEffect, useState } from 'react';
import { fileUrl } from '../api';

// Profile picture with a safe fallback: if the image is missing or fails to load, the first letter of the name is shown
export default function Avatar({ src, name = '', className = 'h-10 w-10', text = 'text-base', rounded = 'rounded-full', fallback = 'bg-brand-100 text-brand-700', ring = '' }) {
  const [bad, setBad] = useState(false);
  useEffect(() => { setBad(false); }, [src]);

  if (src && !bad) {
    return <img src={fileUrl(src)} alt="" onError={() => setBad(true)} className={`${className} ${rounded} ${ring} shrink-0 object-cover`} />;
  }
  return (
    <span className={`${className} ${text} ${rounded} ${fallback} ${ring} grid shrink-0 place-items-center font-bold`}>
      {((name || '?').trim()[0] || '?').toUpperCase()}
    </span>
  );
}
