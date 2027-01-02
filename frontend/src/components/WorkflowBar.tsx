import { Check } from 'lucide-react';
import { AppRoute, WorkflowStepCompletion } from '../types';

interface WorkflowBarProps {
  currentStep: 1 | 2 | 3 | 4;
  completedSteps: WorkflowStepCompletion;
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

export function WorkflowBar({ currentStep, completedSteps, onNavigate }: WorkflowBarProps) {
  return (
    <nav
      aria-label="Research workflow steps"
      className="no-print surface-ivory rounded-2xl px-4 sm:px-6 py-4"
    >
      <div className="flex items-start justify-between gap-1 sm:gap-2">
        {STEPS.map((item, idx) => {
          const isCurrent = item.step === currentStep;
          const isCompleted = Boolean(completedSteps[item.step]);
          const nextConnectorDone =
            idx < STEPS.length - 1 &&
            Boolean(completedSteps[item.step]) &&
            Boolean(completedSteps[STEPS[idx + 1].step]);
          const nextConnectorPartial =
            idx < STEPS.length - 1 && Boolean(completedSteps[item.step]) && !nextConnectorDone;

          return (
            <div key={item.step} className="flex items-start flex-1 last:flex-none sm:last:flex-1">
              <button
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={isCurrent ? 'step' : undefined}
                className="relative z-10 flex flex-col items-center gap-1.5 group cursor-pointer w-full text-center"
              >
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-[12px] font-semibold transition-editorial ${
                    isCompleted && isCurrent
                      ? 'bg-success text-on-primary ring-4 ring-brass-astrolabe/45 shadow-sm'
                      : isCompleted
                        ? 'bg-success text-on-primary shadow-xs group-hover:ring-4 group-hover:ring-success/20'
                        : isCurrent
                          ? 'bg-primary text-on-primary ring-4 ring-brass-astrolabe/35 shadow-sm'
                          : 'bg-surface-container text-on-surface-variant border border-outline group-hover:border-primary group-hover:text-primary'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[2.5]" /> : item.step}
                </span>

                <div className="flex flex-col items-center">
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

              {/* Individual Segment Connector (fills ONLY when this step is actually completed) */}
              {idx < STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden sm:flex items-center flex-1 pt-4 -mx-4"
                >
                  <div
                    className={`h-[2px] w-full rounded-full transition-all duration-300 ${
                      nextConnectorDone
                        ? 'bg-success'
                        : nextConnectorPartial
                          ? 'bg-gradient-to-r from-success via-brass-astrolabe to-outline'
                          : 'bg-outline'
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
