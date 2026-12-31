export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-8 h-8 shrink-0"
      >
        <defs>
          <linearGradient id="rnc-grad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="32" height="32" rx="10" fill="url(#rnc-grad)" />
        <path
          d="M11 23V14.5L18 10L25 14.5V23"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15 23V18.2C15 16.98 15.98 16 17.2 16H18.8C20.02 16 21 16.98 21 18.2V23"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="18" cy="13.2" r="1.4" fill="#BAE6FD" />
      </svg>
      <span className="font-bold tracking-tight text-slate-900 dark:text-white text-lg">
        ReadyNest<span className="text-indigo-600 dark:text-sky-400">Corp</span>
      </span>
    </span>
  );
}
