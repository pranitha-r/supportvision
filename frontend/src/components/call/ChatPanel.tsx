import { FormEvent, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ChatState } from '../../hooks/useChat';
import { useAuth } from '../../contexts/AuthContext';
import { uploadFile, downloadFile } from '../../services/fileService';
import { ChatFile, Message } from '../../types';
import { formatTime, formatBytes } from '../../utils/format';
import { DownloadIcon, PaperclipIcon, SendIcon } from '../icons';
import { Spinner } from '../Spinner';

interface ChatPanelProps {
  chat: ChatState;
  sessionId: string;
}

function isFileObject(f: Message['fileId']): f is ChatFile {
  return Boolean(f) && typeof f === 'object';
}

export function ChatPanel({ chat, sessionId }: ChatPanelProps) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages, chat.typingUsers]);

  function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    chat.sendMessage(text);
    setText('');
    chat.notifyTyping(false);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadFile(sessionId, file);
      chat.sendMessage(`📎 ${file.name}`, uploaded._id);
      toast.success('File shared');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto p-4 scroll-thin">
        {chat.messages.length === 0 && (
          <p className="mt-8 text-center text-sm text-slate-400">No messages yet. Say hello! 👋</p>
        )}
        {chat.messages.map((m) => {
          const mine = m.senderId === user?.id || m.senderId === user?._id;
          const file = isFileObject(m.fileId) ? m.fileId : null;
          return (
            <div key={m._id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              {!mine && <span className="mb-0.5 text-xs font-medium text-slate-400">{m.senderName}</span>}
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? 'rounded-br-sm bg-brand-600 text-white'
                    : 'rounded-bl-sm bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.content}</p>
                {file && (
                  <button
                    onClick={() => downloadFile(file._id, file.fileName)}
                    className={`mt-1.5 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${
                      mine ? 'bg-brand-700/60' : 'bg-black/5 dark:bg-white/10'
                    }`}
                  >
                    <DownloadIcon width={14} height={14} />
                    <span className="truncate">{file.fileName}</span>
                    <span className="opacity-70">{formatBytes(file.sizeBytes)}</span>
                  </button>
                )}
              </div>
              <span className="mt-0.5 text-[10px] text-slate-400">{formatTime(m.timestamp)}</span>
            </div>
          );
        })}
        {chat.typingUsers.length > 0 && (
          <p className="text-xs italic text-slate-400">
            {chat.typingUsers.map((u) => u.displayName).join(', ')}{' '}
            {chat.typingUsers.length === 1 ? 'is' : 'are'} typing…
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
      >
        <input ref={fileInputRef} type="file" hidden onChange={handleFile} accept=".pdf,.docx,.png,.jpg,.jpeg" />
        <button
          type="button"
          className="btn-ghost !p-2"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Share a file (PDF, DOCX, PNG, JPG)"
        >
          {uploading ? <Spinner size={18} /> : <PaperclipIcon />}
        </button>
        <input
          className="input"
          placeholder="Type a message…"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            chat.notifyTyping(e.target.value.length > 0);
          }}
        />
        <button type="submit" className="btn-primary !p-2.5" disabled={!text.trim()}>
          <SendIcon width={18} height={18} />
        </button>
      </form>
    </div>
  );
}
