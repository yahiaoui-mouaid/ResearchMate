interface LogoPlaqueProps {
  compact?: boolean;
}

function ResearchMateMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Minimal Open Scholarly Folio */}
      <path
        d="M6.5 23V11.75C6.5 10.78 7.28 10 8.25 10H13.25C14.77 10 16 11.23 16 12.75V23.5C16 22.4 15.1 21.5 14 21.5H8.25C7.28 21.5 6.5 22.17 6.5 23Z"
        stroke="#0D2C54"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25.5 23V11.75C25.5 10.78 24.72 10 23.75 10H18.75C17.23 10 16 11.23 16 12.75V23.5C16 22.4 16.9 21.5 18 21.5H23.75C24.72 21.5 25.5 22.17 25.5 23Z"
        stroke="#0D2C54"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Brass Astrolabe Precision Star */}
      <path
        d="M16 4.2L17.25 7.25L20.3 8.5L17.25 9.75L16 12.8L14.75 9.75L11.7 8.5L14.75 7.25L16 4.2Z"
        fill="#CCAC59"
      />
    </svg>
  );
}

export function LogoPlaque({ compact = false }: LogoPlaqueProps) {
  if (compact) {
    return (
      <div className="w-9 h-9 rounded-xl bg-ivory border border-brass-astrolabe/50 shadow-xs flex items-center justify-center shrink-0">
        <ResearchMateMark className="w-6 h-6" />
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-3 bg-ivory rounded-2xl px-4 py-2.5 border border-brass-astrolabe/45 shadow-xs">
      <ResearchMateMark className="w-7 h-7 shrink-0" />
      <div className="flex flex-col text-left leading-none">
        <span className="font-headline text-[21px] font-semibold tracking-tight text-primary">
          ResearchMate
        </span>
        <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-walnut-desk mt-0.5">
          Scholarly AI
        </span>
      </div>
    </div>
  );
}
