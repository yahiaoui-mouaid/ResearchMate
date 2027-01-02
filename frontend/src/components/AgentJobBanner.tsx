import { Loader2, Sparkles, AlertCircle, X, ArrowUpRight } from 'lucide-react';
import { AgentJobState, AppRoute } from '../types';

interface AgentJobBannerProps {
  job: AgentJobState | null;
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onDismiss: () => void;
}

export function AgentJobBanner({
  job,
  currentRoute,
  onNavigate,
  onDismiss,
}: AgentJobBannerProps) {
  if (!job || job.status === 'completed') return null;

  const isFailed = job.status === 'failed';
  const isRunning = job.status === 'queued' || job.status === 'running';

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-6 left-6 z-40 max-w-sm w-[calc(100%-3rem)] animate-editorial-in"
    >
      <div
        className={`rounded-2xl p-4 border shadow-xl flex flex-col gap-2.5 ${
          isFailed
            ? 'bg-surface-container border-error/40 border-l-4 border-l-error text-on-surface'
            : 'surface-ocean border-brass-astrolabe/50 text-on-primary'
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            {isRunning ? (
              <Loader2 className="w-4 h-4 animate-spin text-brass-astrolabe shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-error shrink-0" />
            )}
            <span className="font-label text-[12.5px] font-semibold truncate">
              {isFailed ? 'Agent Run Failed' : `AI Agent · Step ${job.currentStep}/${job.totalSteps}`}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {currentRoute !== 'new-research' && (
              <button
                type="button"
                onClick={() => onNavigate('new-research')}
                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-mono text-[10px] uppercase cursor-pointer transition-editorial ${
                  isFailed
                    ? 'bg-surface-container-low text-primary hover:bg-parchment'
                    : 'bg-white/12 text-brass-astrolabe-soft hover:bg-white/20'
                }`}
              >
                <span>View</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss agent status"
              className="opacity-70 hover:opacity-100 p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <p
          className={`font-body text-[12px] leading-snug truncate ${
            isFailed ? 'text-error' : 'text-on-primary/85'
          }`}
        >
          {isFailed ? job.error || 'Workflow encountered an error.' : job.stepLabel}
        </p>

        {isRunning && (
          <div className="flex items-center gap-2.5">
            <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                style={{ width: `${Math.max(6, Math.min(100, job.progress))}%` }}
                className="h-full rounded-full bg-gradient-to-r from-brass-astrolabe to-brass-astrolabe-soft transition-all duration-500"
              />
            </div>
            <span className="font-mono text-[10.5px] text-brass-astrolabe tabular-nums shrink-0">
              {job.progress}%
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono opacity-75">
          <span className="inline-flex items-center gap-1 truncate">
            <Sparkles className="w-3 h-3 text-brass-astrolabe shrink-0" />
            <span className="truncate">{job.topic}</span>
          </span>
          {isRunning && <span className="shrink-0">Safe to switch tabs</span>}
        </div>
      </div>
    </div>
  );
}
