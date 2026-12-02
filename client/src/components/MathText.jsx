import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

// Shows text exactly as typed (line breaks + spaces kept) and draws maths written as LaTeX:
//   $x^2 + \frac{1}{2}$      inline        \(...\)   inline
//   $$\int_0^1 x\,dx$$       own line      \[...\]   own line
// Plain text, unicode maths (x², √, ∫, π ...) and Sinhala / Tamil text are shown unchanged.
// "$5 and $10" is NOT treated as maths (no space after the opening $, no digit right after the closing $).
const RX = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?!\s)([^$\n]*?[^\s$\\])\$(?!\d)/g;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const draw = (tex, display) => {
  try {
    return katex.renderToString(tex.trim(), { displayMode: display, throwOnError: false, strict: 'ignore', output: 'html' });
  } catch {
    return null;
  }
};

export const hasMath = (s) => { RX.lastIndex = 0; return RX.test(String(s || '')); };

export function toHtml(text) {
  let out = '';
  let last = 0;
  let m;
  RX.lastIndex = 0;
  while ((m = RX.exec(text))) {
    out += esc(text.slice(last, m.index));
    const display = m[1] != null || m[2] != null;
    const tex = m[1] ?? m[2] ?? m[3] ?? m[4];
    out += draw(tex, display) ?? esc(m[0]);
    last = m.index + m[0].length;
  }
  return out + esc(text.slice(last));
}

export default function MathText({ children, className = '', as: Tag = 'span' }) {
  const text = children == null ? '' : String(children);
  const html = useMemo(() => toHtml(text), [text]);
  return <Tag className={`whitespace-pre-wrap ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
