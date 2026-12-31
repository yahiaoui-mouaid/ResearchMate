import { useState } from 'react';
import { RESEARCHMATE_LOGO_URL } from '../../data/seedData';

export function Logo({ compact = false }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className={`flex items-center justify-center gap-2 ${compact ? 'h-8' : 'py-2'}`}>
        <img
          src="/assets/logo-emblem.svg"
          alt={compact ? 'ResearchMate' : 'ResearchMate emblem'}
          className={compact ? 'h-7 w-7 object-contain' : 'h-9 w-9 object-contain'}
        />
        {!compact && (
          <span className="font-headline text-headline-sm text-primary tracking-tight">
            ResearchMate
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={RESEARCHMATE_LOGO_URL}
      alt={compact ? 'ResearchMate' : 'ResearchMate logo'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={compact ? 'h-8 w-8 object-contain' : 'w-36 h-auto object-contain'}
    />
  );
}
