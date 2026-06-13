import { RecordingStatus, SessionStatus } from '../types';

const sessionStyles: Record<SessionStatus, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  ended: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const recordingStyles: Record<RecordingStatus, string> = {
  recording: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  processing: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  ready: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  failed: 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export function SessionStatusBadge({ status }: { status: SessionStatus }) {
  return (
    <span className={`badge ${sessionStyles[status]}`}>
      {status === 'active' && <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-current" />}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function RecordingStatusBadge({ status }: { status: RecordingStatus }) {
  return (
    <span className={`badge ${recordingStyles[status]}`}>
      {status === 'recording' && <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-current" />}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
