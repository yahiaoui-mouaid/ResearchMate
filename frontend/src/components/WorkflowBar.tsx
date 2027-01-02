import { Check } from 'lucide-react';
import { AppRoute } from '../types';

interface WorkflowBarProps {
  currentStep: 1 | 2 | 3 | 4;
  onNavigate: (route: AppRoute) => void;
}

const STEPS: Array<{
  step: 1 | 2 | 3 | 4;
  label: string;
  caption: string;
  route: AppRoute;
}> = [
  { step: 1, label: 'Formulate', caption: 'Topic & Plan', route: 'new-research' },
  { step: 2, label: 'Discover', caption: 'Select Papers', route: 'discovery' },
  { step: 3, label: 'Synthesize', caption: 'Compare Matrix', route: 'compare' },
  { step: 4, label: 'Publish', caption: 'Final Report', route: 'reports' },
];

export function WorkflowBar({ currentStep, onNavigate }: WorkflowBarProps) {
  const progressWidth = `${((currentStep - 1) / (STEPS.length - 1)) * 100}%`;

  return (
    <nav
      aria-label="Research workflow steps"
      className="no-print surface-ivory rounded-2xl px-5 py-4"
    >
      <div className="relative flex items-center justify-between gap-2">
        {/* Background Connecting Rail */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-8 right-8 top-4 h-[2px] bg-outline rounded-full"
        />
        {/* Active Progress Rail */}
        <div
          aria-hidden="true"
          style={{ width: progressWidth }}
          className="hidden sm:block absolute left-8 top-4 h-[2px] bg-gradient-to-r from-primary via-brass-astrolabe to-primary rounded-full transition-all duration-300"
        />

        {STEPS.map((item) => {
          const isCurrent = item.step === currentStep;
          const isCompleted = item.step < currentStep;

          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onNavigate(item.route)}
              aria-current={isCurrent ? 'step' : undefined}
              className="relative z-10 flex flex-col sm:items-center gap-1.5 group cursor-pointer flex-1 text-left sm:text-center"
            >
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-[12px] font-semibold transition-editorial ${
                  isCurrent
                    ? 'bg-primary text-on-primary ring-4 ring-brass-astrolabe/35 shadow-sm'
                    : isCompleted
                      ? 'bg-success text-on-primary shadow-xs'
                      : 'bg-surface-container text-on-surface-variant border border-outline group-hover:border-primary group-hover:text-primary'
                }`}
              >
                {isCompleted ? <Check className="w-4 h-4 stroke-[2.5]" /> : item.step}
              </span>
              <div className="flex flex-col">
                <span
                  className={`font-label text-[12px] font-semibold leading-tight transition-editorial ${
                    isCurrent
                      ? 'text-primary'
                      : isCompleted
                        ? 'text-on-surface'
                        : 'text-on-surface-variant group-hover:text-primary'
                  }`}
                >
                  {item.label}
                </span>
                <span className="hidden md:block font-mono text-[10px] text-on-surface-variant mt-0.5">
                  {item.caption}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
