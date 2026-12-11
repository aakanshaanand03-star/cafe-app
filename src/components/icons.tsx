/** Instagram's logo in its brand gradient (lucide-react ships no brand icons). */
export function InstagramIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <defs>
        <radialGradient id="instagram-gradient" cx="0.3" cy="1.07" r="1.2">
          <stop offset="0" stopColor="#feda75" />
          <stop offset="0.25" stopColor="#fa7e1e" />
          <stop offset="0.5" stopColor="#d62976" />
          <stop offset="0.75" stopColor="#962fbf" />
          <stop offset="1" stopColor="#4f5bd5" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#instagram-gradient)" />
      <rect x="5.6" y="5.6" width="12.8" height="12.8" rx="3.8" stroke="#fff" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="3.1" stroke="#fff" strokeWidth="1.7" />
      <circle cx="16.2" cy="7.8" r="0.95" fill="#fff" />
    </svg>
  );
}
