import { useState } from 'react';
import { RESEARCHMATE_LOGO_URL } from '../data/seedData';

interface LogoPlaqueProps {
  compact?: boolean;
}

export function LogoPlaque({ compact = false }: LogoPlaqueProps) {
  const [imgError, setImgError] = useState(false);

  if (compact) {
    return (
      <div className="bg-ivory rounded-xl p-1.5 border border-brass-astrolabe/50 shadow-xs flex items-center justify-center shrink-0">
        {!imgError ? (
          <img
            src={RESEARCHMATE_LOGO_URL}
            alt="ResearchMate"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-6 w-6 object-contain"
          />
        ) : (
          <img
            src="/assets/logo-emblem.svg"
            alt="ResearchMate"
            className="h-6 w-6 object-contain"
          />
        )}
      </div>
    );
  }

  return (
    <div className="bg-ivory rounded-2xl px-5 py-3.5 border border-brass-astrolabe/45 shadow-sm flex items-center justify-center w-full transition-editorial">
      {!imgError ? (
        <img
          src={RESEARCHMATE_LOGO_URL}
          alt="ResearchMate logo"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-32 h-auto object-contain"
        />
      ) : (
        <div className="flex items-center justify-center gap-2.5 py-1">
          <img
            src="/assets/logo-emblem.svg"
            alt="ResearchMate emblem"
            className="h-8 w-8 object-contain"
          />
          <span className="font-headline text-[22px] leading-none font-semibold tracking-tight text-primary">
            ResearchMate
          </span>
        </div>
      )}
    </div>
  );
}
