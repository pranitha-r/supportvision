import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  createSession,
  endSession,
  listSessions,
} from '../services/sessionService';
import { Session } from '../types';
import { Spinner } from '../components/Spinner';
import { SessionStatusBadge } from '../components/StatusBadge';
import { CopyIcon, PlusIcon, VideoIcon } from '../components/icons';
import { formatDateTime, formatDuration } from '../utils/format';

export default function AgentDashboard() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');

  async function refresh() {
    try {
      const data = await listSessions();
      setSessions(data);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleCreate() {
    setCreating(true);
    try {
      const { inviteUrl } = await createSession(title.trim() || 'Support Session');
      toast.success('Session created');
      setTitle('');
      await navigator.clipboard?.writeText(inviteUrl).catch(() => undefined);
      await refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  function inviteUrlFor(token: string) {
    return `${window.location.origin}/join/${token}`;
  }

  async function copyInvite(token: string) {
    await navigator.clipboard?.writeText(inviteUrlFor(token));
    toast.success('Invite link copied');
  }

  async function handleEnd(sessionId: string) {
    try {
      await endSession(sessionId);
      toast.success('Session ended');
      await refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  const active = sessions.filter((s) => s.status !== 'ended');
  const previous = sessions.filter((s) => s.status === 'ended');

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Agent Dashboard</h1>
        <p className="text-sm text-slate-500">Create support sessions and invite customers.</p>
      </div>

      {/* Create session */}
      <div className="card">
        <h2 className="mb-3 text-lg font-semibold">Start a new session</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className="input"
            placeholder="Session title (e.g. Billing help for Acme Corp)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <button className="btn-primary shrink-0" onClick={handleCreate} disabled={creating}>
            {creating ? <Spinner size={16} /> : <PlusIcon />}
            Create session
          </button>
        </div>
      </div>

      {/* Active sessions */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">
          Active sessions <span className="text-sm font-normal text-slate-400">({active.length})</span>
        </h2>
        {loading ? (
          <div className="flex justify-center py-10">
            <Spinner size={28} />
          </div>
        ) : active.length === 0 ? (
          <p className="card text-sm text-slate-500">No active sessions. Create one to get started.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((s) => (
              <div key={s._id} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{s.title}</h3>
                    <p className="text-xs text-slate-500">Created {formatDateTime(s.createdAt)}</p>
                  </div>
                  <SessionStatusBadge status={s.status} />
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-2 text-xs dark:bg-slate-800">
                  <span className="truncate text-slate-500">{inviteUrlFor(s.inviteToken)}</span>
                  <button
                    className="btn-ghost ml-auto !p-1.5"
                    onClick={() => copyInvite(s.inviteToken)}
                    title="Copy invite link"
                  >
                    <CopyIcon width={16} height={16} />
                  </button>
                </div>
                <div className="mt-auto flex gap-2">
                  <button className="btn-primary flex-1" onClick={() => navigate(`/room/${s.sessionId}`)}>
                    <VideoIcon width={16} height={16} /> Join room
                  </button>
                  <button className="btn-danger" onClick={() => handleEnd(s.sessionId)}>
                    End
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Previous sessions */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">
          Previous sessions{' '}
          <span className="text-sm font-normal text-slate-400">({previous.length})</span>
        </h2>
        {previous.length === 0 ? (
          <p className="card text-sm text-slate-500">No completed sessions yet.</p>
        ) : (
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {previous.map((s) => (
                  <tr
                    key={s._id}
                    className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                    onClick={() => navigate('/history')}
                  >
                    <td className="px-4 py-3 font-medium">{s.title}</td>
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
      </section>
    </div>
  );
}
