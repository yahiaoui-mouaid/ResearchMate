const STEPS = [
  { step: 1, label: 'Research Topic', view: 'new-research' },
  { step: 2, label: 'Select Papers', view: 'discovery' },
  { step: 3, label: 'Compare Papers', view: 'compare' },
  { step: 4, label: 'Comprehensive Report', view: 'reports' },
];

export function WorkflowBar({ currentStep, onNavigate }) {
  return (
    <nav
      aria-label="Research workflow steps"
      className="flex flex-wrap items-center gap-space-2 sm:gap-space-3 p-space-3 rounded-card bg-surface-container-low/95 border border-outline shadow-xs no-print"
    >
      {STEPS.map((item, idx) => {
        const isCurrent = item.step === currentStep;
        const isCompleted = item.step < currentStep;

        return (
          <div key={item.step} className="inline-flex items-center gap-space-2 sm:gap-space-3">
            {idx > 0 && (
              <span
                className="material-symbols-outlined text-[16px] text-on-surface-variant"
                aria-hidden="true"
              >
                chevron_right
              </span>
            )}
            {isCurrent ? (
              <span className="inline-flex items-center gap-space-2 px-space-3 py-space-1 rounded-control bg-primary/10 text-primary border border-primary/25 shadow-2xs font-label text-label-md whitespace-nowrap shrink-0">
                <span className="font-mono text-mono-sm">{item.step}</span>
                <span>{item.label}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate(item.view)}
                className="inline-flex items-center gap-space-2 px-space-3 py-space-1 rounded-control text-on-surface-variant hover:text-primary hover:bg-surface-container font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150"
              >
                {isCompleted ? (
                  <>
                    <span
                      className="material-symbols-outlined text-[16px] text-success"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>
                      {item.step}. {item.label}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-mono-sm">{item.step}</span>
                    <span>{item.label}</span>
                  </>
                )}
              </button>
            )}
          </div>
        );
      })}
    </nav>
  );
}
