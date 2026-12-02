const SYMBOLS = ['∑', '∫', 'π', '√', '∞', 'Δ', 'θ', 'x²', 'dy/dx'];

// Decorative symbols stay behind content and never intercept links or scrolling.
export default function MathSurface({ children, className = '' }) {
  return (
    <div className={`relative isolate overflow-hidden ${className}`}>
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden" aria-hidden="true">
        {SYMBOLS.map((symbol, index) => (
          <span key={symbol} className="absolute animate-float font-bold text-indigo-600/[0.09] motion-reduce:animate-none"
            style={{ left: `${5 + (index * 17) % 87}%`, top: `${10 + (index * 29) % 70}%`, fontSize: `clamp(${24 + index % 3 * 8}px, ${4 + index % 3}vw, ${48 + index % 3 * 18}px)`, animationDelay: `${index * -0.9}s`, animationDuration: `${7 + index % 4}s` }}>
            {symbol}
          </span>
        ))}
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );
}
