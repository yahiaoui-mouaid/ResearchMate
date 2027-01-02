import { useEffect, useState } from 'react';
import { Server } from 'lucide-react';
import { apiUrl } from '../config/api';

export type ServerHealthStatus = 'checking' | 'awake' | 'asleep';

interface ServerHealthSnapshot {
  status: ServerHealthStatus;
  latencyMs: number | null;
  checkedAt: number | null;
}

const AWAKE_POLL_MS = 60_000;
const ASLEEP_RETRY_MS = 15_000;
const REQUEST_TIMEOUT_MS = 10_000;

let sharedState: ServerHealthSnapshot = {
  status: 'checking',
  latencyMs: null,
  checkedAt: null,
};

let inFlight = false;
let pollTimer: number | null = null;
const listeners = new Set<(next: ServerHealthSnapshot) => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener(sharedState);
  }
}

function scheduleNextPoll() {
  if (pollTimer !== null) {
    window.clearTimeout(pollTimer);
    pollTimer = null;
  }
  if (listeners.size === 0) return;

  const delay = sharedState.status === 'awake' ? AWAKE_POLL_MS : ASLEEP_RETRY_MS;
  pollTimer = window.setTimeout(() => {
    void pingServerHealth(false);
  }, delay);
}

export async function pingServerHealth(showChecking = true): Promise<void> {
  if (inFlight) return;
  inFlight = true;

  if (showChecking) {
    sharedState = { ...sharedState, status: 'checking' };
    notifyListeners();
  }

  const startedAt = performance.now();
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(apiUrl('/api/health'), {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Health check failed (${res.status})`);
    }
    const data = await res.json().catch(() => null);
    if (data && data.status && data.status !== 'ok') {
      throw new Error('Unexpected health status');
    }
    sharedState = {
      status: 'awake',
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      checkedAt: Date.now(),
    };
  } catch {
    sharedState = {
      status: 'asleep',
      latencyMs: null,
      checkedAt: Date.now(),
    };
  } finally {
    window.clearTimeout(timeoutId);
    inFlight = false;
    notifyListeners();
    scheduleNextPoll();
  }
}

function useServerHealth() {
  const [snapshot, setSnapshot] = useState<ServerHealthSnapshot>(sharedState);

  useEffect(() => {
    listeners.add(setSnapshot);
    setSnapshot(sharedState);

    if (sharedState.checkedAt === null || Date.now() - sharedState.checkedAt > 30_000) {
      void pingServerHealth(sharedState.status !== 'awake');
    } else {
      scheduleNextPoll();
    }

    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        (sharedState.checkedAt === null || Date.now() - sharedState.checkedAt > 30_000)
      ) {
        void pingServerHealth(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      listeners.delete(setSnapshot);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (listeners.size === 0 && pollTimer !== null) {
        window.clearTimeout(pollTimer);
        pollTimer = null;
      }
    };
  }, []);

  return snapshot;
}

interface ServerStatusIconProps {
  compact?: boolean;
}

export function ServerStatusIcon({ compact = false }: ServerStatusIconProps) {
  const { status, latencyMs } = useServerHealth();

  const tooltip =
    status === 'awake'
      ? `Server awake${latencyMs !== null ? ` (${latencyMs}ms)` : ''} · Click to re-check`
      : status === 'checking'
        ? 'Checking server status...'
        : 'Server asleep or unreachable · Click to wake';

  const ariaLabel =
    status === 'awake'
      ? 'Server is awake'
      : status === 'checking'
        ? 'Checking server status'
        : 'Server is asleep. Click to wake.';

  const dotClass =
    status === 'awake'
      ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]'
      : status === 'checking'
        ? 'bg-brass-astrolabe animate-pulse'
        : 'bg-rose-400';

  const iconClass =
    status === 'awake'
      ? 'text-on-primary/90'
      : status === 'checking'
        ? 'text-brass-astrolabe'
        : 'text-on-primary/55';

  return (
    <button
      type="button"
      onClick={() => void pingServerHealth(true)}
      title={tooltip}
      aria-label={ariaLabel}
      className={`relative inline-flex items-center justify-center rounded-full border border-white/12 bg-white/8 hover:bg-white/15 transition-editorial cursor-pointer shrink-0 ${
        compact ? 'w-7 h-7' : 'w-9 h-9'
      }`}
    >
      <Server className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} ${iconClass} transition-colors`} />
      <span
        aria-hidden="true"
        className={`absolute ${
          compact ? 'top-1 right-1 w-1.5 h-1.5' : 'top-1.5 right-1.5 w-2 h-2'
        } rounded-full ring-2 ring-[#0D2C54] ${dotClass}`}
      />
    </button>
  );
}
