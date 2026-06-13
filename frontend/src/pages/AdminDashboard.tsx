import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  forceEndSession,
  getAllSessions,
  getAnalytics,
  getSessionLogs,
} from '../services/adminService';
import { Analytics, Session, SessionEvent, User } from '../types';
import { Spinner } from '../components/Spinner';
import { SessionStatusBadge } from '../components/StatusBadge';
import { formatDateTime, formatDuration } from '../utils/format';

function personName(p?: User | string): string {
  if (!p) return '—';
  return typeof p === 'string' ? p : p.name;
}

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [logsFor, setLogsFor] = useState<string | null>(null);
  const [logs, setLogs] = useState<SessionEvent[]>([]);

  async function refresh() {
    try {
      const [a, s] = await Promise.all([getAnalytics(), getAllSessions()]);
      setAnalytics(a);
      setSessions(s);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 10000);
    return () => clearInterval(id);
  }, []);

  async function handleForceEnd(sessionId: string) {
    try {
      await forceEndSession(sessionId);
      toast.success('Session force-ended');
      await refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function viewLogs(sessionId: string) {
    setLogsFor(sessionId);
    setLogs([]);
    try {
      setLogs(await getSessionLogs(sessionId));
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  const live = sessions.filter((s) => s.status !== 'ended');

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>
        <p className="text-sm text-slate-500">Monitor live sessions and platform analytics.</p>
      </div>

      {/* Analytics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active sessions" value={analytics?.activeSessions ?? 0} accent="emerald" />
        <Stat label="Completed sessions" value={analytics?.completedSessions ?? 0} accent="brand" />
        <Stat
          label="Avg. duration"
          value={formatDuration(analytics?.averageDurationSeconds ?? 0)}
          accent="amber"
        />
        <Stat label="Live media rooms" value={analytics?.liveMediaRooms ?? 0} accent="violet" />
      </div>

      {/* Live sessions */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">
          Live sessions <span className="text-sm font-normal text-slate-400">({live.length})</span>
        </h2>
        {live.length === 0 ? (
          <p className="card text-sm text-slate-500">No live sessions right now.</p>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Session ID</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody>
                {live.map((s) => (
                  <tr key={s._id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="px-4 py-3 font-mono text-xs">{s.sessionId.slice(0, 8)}…</td>
                    <td className="px-4 py-3">{personName(s.agentId)}</td>
                    <td className="px-4 py-3">{personName(s.customerId)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(s.startTime ?? s.createdAt)}</td>
                    <td className="px-4 py-3">
                      <SessionStatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button className="btn-secondary !py-1 !text-xs" onClick={() => viewLogs(s.sessionId)}>
                          Logs
                        </button>
                        <button className="btn-danger !py-1 !text-xs" onClick={() => handleForceEnd(s.sessionId)}>
                          Force end
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All sessions */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">All sessions</h2>
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Logs</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s._id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3 font-medium">{s.title}</td>
                  <td className="px-4 py-3 text-slate-500">{personName(s.agentId)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDuration(s.duration)}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(s.createdAt)}</td>
                  <td className="px-4 py-3">
                    <SessionStatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button className="btn-ghost !py-1 !text-xs" onClick={() => viewLogs(s.sessionId)}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Logs modal */}
      {logsFor && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4" onClick={() => setLogsFor(null)}>
          <div
            className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl dark:bg-slate-900 scroll-thin"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Session logs</h3>
              <button className="text-slate-400 hover:text-slate-700" onClick={() => setLogsFor(null)}>
                ✕
              </button>
            </div>
            {logs.length === 0 ? (
              <p className="text-sm text-slate-500">No events recorded.</p>
            ) : (
              <ol className="space-y-2">
                {logs.map((e) => (
                  <li key={e._id} className="flex items-center gap-2 text-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                    <span className="font-medium capitalize">{e.eventType.replace(/_/g, ' ')}</span>
                    <span className="ml-auto text-xs text-slate-500">{formatDateTime(e.timestamp)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const accents: Record<string, string> = {
  emerald: 'text-emerald-600 dark:text-emerald-400',
  brand: 'text-brand-600 dark:text-brand-400',
  amber: 'text-amber-600 dark:text-amber-400',
  violet: 'text-violet-600 dark:text-violet-400',
};

function Stat({ label, value, accent }: { label: string; value: string | number; accent: string }) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold ${accents[accent]}`}>{value}</p>
    </div>
  );
}
