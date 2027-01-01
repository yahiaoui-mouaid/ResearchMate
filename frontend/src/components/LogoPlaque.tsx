import { useState } from 'react';
import { Compass } from 'lucide-react';

const LOGO_URL = '/assets/aistudio/image_895318e8.png';

interface LogoPlaqueProps {
  compact?: boolean;
}

export function LogoPlaque({ compact = false }: LogoPlaqueProps) {
  const [imgError, setImgError] = useState(false);

  if (compact) {
    return (
      <div className="bg-[#EFE8D8] rounded-md overflow-hidden flex items-center justify-center shrink-0 border border-brass-astrolabe/35">
        {!imgError ? (
          <img
            src={LOGO_URL}
            alt="ResearchMate"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-9 w-9 object-cover scale-125"
          />
        ) : (
          <div className="h-9 w-9 flex items-center justify-center text-primary">
            <Compass className="w-5 h-5" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#ECE5D5] rounded-[10px] overflow-hidden border border-brass-astrolabe/40 flex items-center justify-center aspect-[16/10] w-full">
      {!imgError ? (
        <img
          src={LOGO_URL}
          alt="ResearchMate"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-center scale-115"
        />
      ) : (
        <div className="w-full py-6 flex flex-col items-center justify-center gap-2 text-primary">
          <Compass className="w-8 h-8 text-brass-astrolabe" />
          <span className="font-headline text-[22px] leading-none font-semibold tracking-tight text-primary">
            ResearchMate
          </span>
        </div>
      )}
    </div>
  );
}
