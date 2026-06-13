import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { joinSession, validateInviteToken } from '../services/sessionService';
import { Spinner } from '../components/Spinner';
import { UsersIcon, VideoIcon } from '../components/icons';

export default function CustomerJoinPage() {
  const { token: urlToken } = useParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(urlToken ?? '');
  const [validating, setValidating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [sessionInfo, setSessionInfo] = useState<{
    sessionId: string;
    title: string;
    agent: { name: string };
  } | null>(null);

  async function validate(value: string) {
    if (!value) return;
    setValidating(true);
    setSessionInfo(null);
    try {
      const res = await validateInviteToken(value.trim());
      setSessionInfo(res.session);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setValidating(false);
    }
  }

  useEffect(() => {
    if (urlToken) void validate(urlToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlToken]);

  async function handleJoin() {
    setJoining(true);
    try {
      const { sessionId } = await joinSession(token.trim());
      toast.success('Joining session…');
      navigate(`/room/${sessionId}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="card">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-300">
            <UsersIcon />
          </span>
          <div>
            <h1 className="text-xl font-bold">Join a support session</h1>
            <p className="text-sm text-slate-500">Paste your invite token or open the invite link.</p>
          </div>
        </div>

        <label className="label" htmlFor="token">
          Invite token
        </label>
        <div className="flex gap-2">
          <input
            id="token"
            className="input font-mono text-xs"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste invite token…"
          />
          <button className="btn-secondary shrink-0" onClick={() => validate(token)} disabled={validating}>
            {validating ? <Spinner size={16} /> : 'Validate'}
          </button>
        </div>

        {sessionInfo && (
          <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-900/20">
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              Valid invite ✓
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              <span className="font-medium">{sessionInfo.title}</span> — hosted by{' '}
              {sessionInfo.agent?.name ?? 'your agent'}
            </p>
            <button className="btn-primary mt-4 w-full" onClick={handleJoin} disabled={joining}>
              {joining ? <Spinner size={16} /> : <VideoIcon width={16} height={16} />}
              Join video call
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
