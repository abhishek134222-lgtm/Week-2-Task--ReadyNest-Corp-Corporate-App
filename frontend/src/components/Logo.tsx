export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <span className="inline-flex items-center justify-center rounded-full bg-white/95 px-2.5 py-1 shadow-sm">
        <img
          src="/readynest-logo.svg"
          alt="ReadyNest Logo"
          className="h-5 w-auto object-contain"
        />
      </span>
    </span>
  );
}
