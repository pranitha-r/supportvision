import { useEffect, useRef } from 'react';
import { Avatar } from '../Avatar';
import { MicOffIcon } from '../icons';

interface VideoTileProps {
  stream: MediaStream | null;
  name: string;
  muted?: boolean; // mute the <video> element (always true for local)
  isLocal?: boolean;
  videoEnabled?: boolean;
  audioEnabled?: boolean;
}

/** Renders a single participant's media stream (or an avatar fallback). */
export function VideoTile({
  stream,
  name,
  muted = false,
  isLocal = false,
  videoEnabled = true,
  audioEnabled = true,
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-slate-800 ring-1 ring-slate-700">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`h-full w-full object-cover ${videoEnabled ? '' : 'hidden'} ${
          isLocal ? 'scale-x-[-1]' : ''
        }`}
      />
      {!videoEnabled && (
        <div className="flex flex-col items-center gap-2 text-slate-300">
          <Avatar name={name} size={72} />
        </div>
      )}
      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-black/50 px-2 py-1 text-xs font-medium text-white">
        {!audioEnabled && <MicOffIcon width={14} height={14} className="text-red-400" />}
        {name}
        {isLocal && ' (You)'}
      </div>
    </div>
  );
}
