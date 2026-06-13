import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { listRecordings } from '../services/sessionService';
import { downloadRecording } from '../services/fileService';
import { Recording } from '../types';
import { Spinner } from '../components/Spinner';
import { RecordingStatusBadge } from '../components/StatusBadge';
import { DownloadIcon, FilmIcon } from '../components/icons';
import { formatBytes, formatDateTime, formatDuration } from '../utils/format';

export default function RecordingLibraryPage() {
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);

  function refresh() {
    listRecordings()
      .then(setRecordings)
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 8000); // poll so "processing" flips to "ready"
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="mb-1 text-2xl font-bold">Recording Library</h1>
      <p className="mb-6 text-sm text-slate-500">Download recordings from your support sessions.</p>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size={28} />
        </div>
      ) : recordings.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-12 text-center text-slate-500">
          <FilmIcon width={36} height={36} />
          <p className="text-sm">No recordings yet. Start one from an active call.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recordings.map((r) => (
            <div key={r._id} className="card flex flex-col gap-3">
              <div className="flex aspect-video items-center justify-center rounded-lg bg-slate-100 text-slate-400 dark:bg-slate-800">
                <FilmIcon width={32} height={32} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{formatDateTime(r.startedAt)}</span>
                <RecordingStatusBadge status={r.status} />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{formatDuration(r.durationSeconds ?? 0)}</span>
                <span>{formatBytes(r.sizeBytes)}</span>
              </div>
              <button
                className="btn-primary w-full"
                disabled={r.status !== 'ready'}
                onClick={() => downloadRecording(r._id, r.fileName ?? 'recording.webm')}
              >
                <DownloadIcon width={16} height={16} />
                {r.status === 'ready' ? 'Download' : r.status === 'processing' ? 'Processing…' : 'Unavailable'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
