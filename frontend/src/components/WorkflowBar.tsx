import { CheckCircle2, ChevronRight } from 'lucide-react';
import { AppRoute } from '../types';

interface WorkflowBarProps {
  currentStep: 1 | 2 | 3 | 4;
  onNavigate: (route: AppRoute) => void;
}

const STEPS: Array<{ step: 1 | 2 | 3 | 4; label: string; route: AppRoute }> = [
  { step: 1, label: 'Research Topic', route: 'new-research' },
  { step: 2, label: 'Select Papers', route: 'discovery' },
  { step: 3, label: 'Compare Papers', route: 'compare' },
  { step: 4, label: 'Comprehensive Report', route: 'reports' },
];

export function WorkflowBar({ currentStep, onNavigate }: WorkflowBarProps) {
  return (
    <nav
      aria-label="Research workflow steps"
      className="no-print flex flex-wrap items-center gap-2 sm:gap-3 p-3 rounded-[10px] bg-surface-container-low border border-outline"
    >
      {STEPS.map((item, idx) => {
        const isCurrent = item.step === currentStep;
        const isCompleted = item.step < currentStep;
        return (
          <div key={item.step} className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate(item.route)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md font-label text-[12px] font-medium transition-editorial whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-astrolabe ${
                isCurrent
                  ? 'bg-primary/10 text-primary border border-primary/25'
                  : 'text-on-surface-variant hover:text-primary hover:bg-surface-container'
              }`}
            >
              {isCompleted ? (
                <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
              ) : (
                <span className="font-mono text-[12px] tabular-nums">{item.step}</span>
              )}
              <span>
                {isCompleted ? `${item.step}. ` : ''}
                {item.label}
              </span>
            </button>
            {idx < STEPS.length - 1 && (
              <ChevronRight
                className="w-4 h-4 text-on-surface-variant/70 shrink-0 hidden sm:block"
                aria-hidden="true"
              />
            )}
          </div>
        );
      })}
    </nav>
  );
}
