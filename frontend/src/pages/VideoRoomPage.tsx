import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { useCallRoom } from '../hooks/useCallRoom';
import { useChat } from '../hooks/useChat';
import { getSocket } from '../services/socket';
import { endSession, getSession, startRecording, stopRecording } from '../services/sessionService';
import { RecordingStatus, Session } from '../types';
import { VideoTile } from '../components/call/VideoTile';
import { ChatPanel } from '../components/call/ChatPanel';
import { Avatar } from '../components/Avatar';
import { Logo } from '../components/Logo';
import { FullPageLoader } from '../components/Spinner';
import {
  ChatIcon,
  MicIcon,
  MicOffIcon,
  PhoneOffIcon,
  RecordIcon,
  StopIcon,
  UsersIcon,
  VideoIcon,
  VideoOffIcon,
} from '../components/icons';
import { formatDuration } from '../utils/format';

type SidePanel = 'chat' | 'participants' | null;

export default function VideoRoomPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [session, setSession] = useState<Session | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [panel, setPanel] = useState<SidePanel>('chat');
  const [elapsed, setElapsed] = useState(0);
  const [recStatus, setRecStatus] = useState<RecordingStatus | null>(null);

  const call = useCallRoom(sessionId, !loadingSession && Boolean(session));
  const chat = useChat(sessionId, !loadingSession && Boolean(session));

  const isAgent = user?.role === 'agent' || user?.role === 'admin';

  useEffect(() => {
    let mounted = true;
    getSession(sessionId)
      .then(({ session: s }) => mounted && setSession(s))
      .catch((err) => {
        toast.error((err as Error).message);
        navigate('/');
      })
      .finally(() => mounted && setLoadingSession(false));
    return () => {
      mounted = false;
    };
  }, [sessionId, navigate]);

  // Call timer.
  useEffect(() => {
    if (!call.connected) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [call.connected]);

  // Server-driven events: recording status + session termination.
  useEffect(() => {
    const socket = getSocket();
    const onRec = ({ status }: { status: RecordingStatus }) => {
      setRecStatus(status);
      if (status === 'ready') toast.success('Recording is ready in the library');
    };
    const onEnded = () => {
      toast('This session has ended.', { icon: '📴' });
      call.leave();
      navigate('/history');
    };
    socket.on('recordingStatus', onRec);
    socket.on('sessionEnded', onEnded);
    return () => {
      socket.off('recordingStatus', onRec);
      socket.off('sessionEnded', onEnded);
    };
  }, [call, navigate]);

  function handleLeave() {
    call.leave();
    navigate(isAgent ? '/dashboard' : '/join');
  }

  async function handleEndForAll() {
    try {
      await endSession(sessionId);
      call.leave();
      navigate('/dashboard');
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function toggleRecording() {
    try {
      if (recStatus === 'recording') {
        await stopRecording(sessionId);
      } else {
        await startRecording(sessionId);
        toast.success('Recording started');
      }
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  const tiles = useMemo(() => {
    const remote = call.remoteStreams.map((r) => (
      <VideoTile
        key={r.peerId}
        stream={r.stream}
        name={r.displayName}
        videoEnabled={r.videoEnabled}
        audioEnabled={r.audioEnabled}
      />
    ));
    return remote;
  }, [call.remoteStreams]);

  const participantCount = call.remoteStreams.length + 1;

  if (loadingSession) return <FullPageLoader label="Loading session…" />;

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-white">
      {/* Top bar */}
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-4">
          <Logo compact />
          <div>
            <h1 className="text-sm font-semibold">{session?.title}</h1>
            <p className="text-xs text-slate-400">
              {call.connected ? formatDuration(elapsed) : 'Connecting…'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {recStatus === 'recording' && (
            <span className="flex items-center gap-1.5 rounded-full bg-red-600/20 px-3 py-1 text-xs font-medium text-red-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> Recording
            </span>
          )}
          {recStatus === 'processing' && (
            <span className="rounded-full bg-amber-600/20 px-3 py-1 text-xs font-medium text-amber-300">
              Processing…
            </span>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Video grid */}
        <main className="flex flex-1 flex-col p-4">
          {call.joining && (
            <div className="mb-3 rounded-lg bg-slate-800/60 px-4 py-2 text-center text-sm text-slate-300">
              Joining the call…
            </div>
          )}
          <div
            className={`grid flex-1 content-center gap-4 ${
              participantCount <= 1
                ? 'grid-cols-1'
                : participantCount === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-2 lg:grid-cols-3'
            }`}
          >
            <VideoTile
              stream={call.localStream}
              name={user?.name ?? 'You'}
              muted
              isLocal
              videoEnabled={call.camEnabled}
              audioEnabled={call.micEnabled}
            />
            {tiles}
          </div>

          {/* Controls bar */}
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              onClick={call.toggleMic}
              className={`rounded-full p-3.5 transition ${
                call.micEnabled ? 'bg-slate-700 hover:bg-slate-600' : 'bg-red-600 hover:bg-red-500'
              }`}
              title={call.micEnabled ? 'Mute' : 'Unmute'}
            >
              {call.micEnabled ? <MicIcon /> : <MicOffIcon />}
            </button>
            <button
              onClick={call.toggleCam}
              className={`rounded-full p-3.5 transition ${
                call.camEnabled ? 'bg-slate-700 hover:bg-slate-600' : 'bg-red-600 hover:bg-red-500'
              }`}
              title={call.camEnabled ? 'Turn camera off' : 'Turn camera on'}
            >
              {call.camEnabled ? <VideoIcon /> : <VideoOffIcon />}
            </button>

            {isAgent && (
              <button
                onClick={toggleRecording}
                disabled={recStatus === 'processing'}
                className={`rounded-full p-3.5 transition ${
                  recStatus === 'recording'
                    ? 'bg-red-600 hover:bg-red-500'
                    : 'bg-slate-700 hover:bg-slate-600'
                }`}
                title={recStatus === 'recording' ? 'Stop recording' : 'Start recording'}
              >
                {recStatus === 'recording' ? <StopIcon /> : <RecordIcon />}
              </button>
            )}

            <button
              onClick={() => setPanel(panel === 'chat' ? null : 'chat')}
              className={`rounded-full p-3.5 transition ${
                panel === 'chat' ? 'bg-brand-600 hover:bg-brand-500' : 'bg-slate-700 hover:bg-slate-600'
              }`}
              title="Toggle chat"
            >
              <ChatIcon />
            </button>
            <button
              onClick={() => setPanel(panel === 'participants' ? null : 'participants')}
              className={`rounded-full p-3.5 transition ${
                panel === 'participants'
                  ? 'bg-brand-600 hover:bg-brand-500'
                  : 'bg-slate-700 hover:bg-slate-600'
              }`}
              title="Participants"
            >
              <UsersIcon />
            </button>

            <button
              onClick={handleLeave}
              className="rounded-full bg-red-600 px-5 py-3.5 transition hover:bg-red-500"
              title="Leave call"
            >
              <PhoneOffIcon />
            </button>
            {isAgent && (
              <button onClick={handleEndForAll} className="btn-danger ml-2 rounded-full">
                End for all
              </button>
            )}
          </div>
        </main>

        {/* Side panel */}
        {panel && (
          <aside className="flex w-full max-w-sm flex-col border-l border-slate-800 bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
              <h2 className="font-semibold">
                {panel === 'chat' ? 'Chat' : `Participants (${participantCount})`}
              </h2>
              <button className="text-slate-400 hover:text-white" onClick={() => setPanel(null)}>
                ✕
              </button>
            </div>
            {panel === 'chat' ? (
              <ChatPanel chat={chat} sessionId={sessionId} />
            ) : (
              <div className="flex-1 space-y-2 overflow-y-auto p-4 scroll-thin">
                <ParticipantRow name={`${user?.name ?? 'You'} (You)`} online />
                {call.remoteStreams.map((r) => (
                  <ParticipantRow
                    key={r.peerId}
                    name={r.displayName}
                    online
                    muted={!r.audioEnabled}
                  />
                ))}
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function ParticipantRow({
  name,
  online,
  muted,
}: {
  name: string;
  online: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-slate-800/60 px-3 py-2">
      <Avatar name={name.replace(' (You)', '')} size={34} />
      <span className="flex-1 text-sm">{name}</span>
      {muted && <MicOffIcon width={16} height={16} className="text-red-400" />}
      <span
        className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-emerald-500' : 'bg-slate-500'}`}
        title={online ? 'Online' : 'Offline'}
      />
    </div>
  );
}
