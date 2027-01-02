interface LogoPlaqueProps {
  compact?: boolean;
}

const LOGO_URL = '/assets/logo.png';

export function LogoPlaque({ compact = false }: LogoPlaqueProps) {
  if (compact) {
    return (
      <div className="w-9 h-9 rounded-xl bg-ivory border border-brass-astrolabe/50 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
        <img
          src={LOGO_URL}
          alt="ResearchMate"
          className="w-full h-full object-contain p-0.5"
        />
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-3 bg-ivory rounded-2xl px-4 py-2.5 border border-brass-astrolabe/45 shadow-xs">
      <img
        src={LOGO_URL}
        alt="ResearchMate"
        className="w-8 h-8 object-contain shrink-0 rounded-md"
      />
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
