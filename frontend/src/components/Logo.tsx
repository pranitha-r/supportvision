import { VideoIcon } from './icons';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
        <VideoIcon width={20} height={20} />
      </span>
      {!compact && (
        <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
          Support<span className="text-brand-500">Vision</span>
        </span>
      )}
    </div>
  );
}
