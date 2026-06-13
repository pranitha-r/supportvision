import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getSession, listRecordings, listSessions } from '../services/sessionService';
import { listSessionFiles, downloadFile, downloadRecording, SessionFile } from '../services/fileService';
import { Recording, Session, SessionEvent, User } from '../types';
import { Spinner } from '../components/Spinner';
import { RecordingStatusBadge, SessionStatusBadge } from '../components/StatusBadge';
import { DownloadIcon } from '../components/icons';
import { formatBytes, formatDateTime, formatDuration } from '../utils/format';

function personName(p?: User | string): string {
  if (!p) return '—';
  return typeof p === 'string' ? p : p.name;
}

export default function SessionHistoryPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Session | null>(null);
  const [detail, setDetail] = useState<{
    events: SessionEvent[];
    files: SessionFile[];
    recordings: Recording[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    listSessions()
      .then(setSessions)
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  async function openDetail(s: Session) {
    setSelected(s);
    setDetail(null);
    setDetailLoading(true);
    try {
      const [{ events }, files, recordings] = await Promise.all([
        getSession(s.sessionId),
        listSessionFiles(s.sessionId),
        listRecordings(s.sessionId),
      ]);
      setDetail({ events, files, recordings });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="mb-1 text-2xl font-bold">Session History</h1>
      <p className="mb-6 text-sm text-slate-500">Review past and ongoing sessions, files and recordings.</p>

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner size={28} />
        </div>
      ) : sessions.length === 0 ? (
        <p className="card text-sm text-slate-500">No sessions found.</p>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr
                  key={s._id}
                  className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  onClick={() => openDetail(s)}
                >
                  <td className="px-4 py-3 font-medium">{s.title}</td>
                  <td className="px-4 py-3 text-slate-500">{personName(s.agentId)}</td>
                  <td className="px-4 py-3 text-slate-500">{personName(s.customerId)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(s.createdAt)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDuration(s.duration)}</td>
                  <td className="px-4 py-3">
                    <SessionStatusBadge status={s.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/40"
          onClick={() => setSelected(null)}
        >
          <div
            className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl dark:bg-slate-900 scroll-thin"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">{selected.title}</h2>
                <p className="text-xs text-slate-500">{formatDateTime(selected.createdAt)}</p>
              </div>
              <button className="text-slate-400 hover:text-slate-700" onClick={() => setSelected(null)}>
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <Info label="Status" value={<SessionStatusBadge status={selected.status} />} />
              <Info label="Duration" value={formatDuration(selected.duration)} />
              <Info label="Agent" value={personName(selected.agentId)} />
              <Info label="Customer" value={personName(selected.customerId)} />
            </div>

            {detailLoading && (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            )}

            {detail && (
              <>
                <Section title={`Recordings (${detail.recordings.length})`}>
                  {detail.recordings.length === 0 && <Empty>No recordings.</Empty>}
                  {detail.recordings.map((r) => (
                    <div
                      key={r._id}
                      className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800"
                    >
                      <div>
                        <p className="font-medium">{formatDateTime(r.startedAt)}</p>
                        <p className="text-xs text-slate-500">{formatDuration(r.durationSeconds ?? 0)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <RecordingStatusBadge status={r.status} />
                        {r.status === 'ready' && (
                          <button
                            className="btn-ghost !p-1.5"
                            onClick={() => downloadRecording(r._id, r.fileName ?? 'recording.webm')}
                          >
                            <DownloadIcon width={16} height={16} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </Section>

                <Section title={`Shared files (${detail.files.length})`}>
                  {detail.files.length === 0 && <Empty>No files shared.</Empty>}
                  {detail.files.map((f) => (
                    <button
                      key={f._id}
                      onClick={() => downloadFile(f._id, f.fileName)}
                      className="flex w-full items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-left text-sm hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                    >
                      <DownloadIcon width={16} height={16} />
                      <span className="flex-1 truncate">{f.fileName}</span>
                      <span className="text-xs text-slate-500">{formatBytes(f.sizeBytes)}</span>
                    </button>
                  ))}
                </Section>

                <Section title={`Activity log (${detail.events.length})`}>
                  <ol className="space-y-2">
                    {detail.events.map((e) => (
                      <li key={e._id} className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {e.eventType.replace(/_/g, ' ')}
                        </span>
                        <span className="ml-auto">{formatDateTime(e.timestamp)}</span>
                      </li>
                    ))}
                  </ol>
                </Section>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-slate-400">{children}</p>;
}
