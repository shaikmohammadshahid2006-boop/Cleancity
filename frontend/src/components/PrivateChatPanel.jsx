import { useEffect, useRef, useState } from 'react';
import { Send, Check, CheckCheck, Lock, Loader2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatDateTime } from '../constants/domain';

export default function PrivateChatPanel({ complaintId, participantName }) {
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/messages/${complaintId}`);
        if (active) {
          setMessages(data.messages || []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (complaintId) loadHistory();
    return () => {
      active = false;
    };
  }, [complaintId]);

  useEffect(() => {
    if (!socket || !complaintId) return undefined;

    socket.emit('conversation:join', { complaintId }, (ack) => {
      if (ack && !ack.success && ack.message) {
        setError(ack.message);
      }
    });

    const handleNewMessage = (incoming) => {
      if (incoming.complaintId !== complaintId) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === incoming._id)) return prev;
        return [...prev, incoming];
      });
      if (incoming.senderId !== user?.id) {
        socket.emit('message:markRead', { complaintId });
      }
    };

    const handleReadReceipt = (event) => {
      if (event.complaintId !== complaintId) return;
      if (event.readerId !== user?.id) {
        setMessages((prev) =>
          prev.map((m) =>
            m.senderId === user?.id && !m.readAt ? { ...m, readAt: event.readAt } : m
          )
        );
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:read', handleReadReceipt);

    return () => {
      socket.emit('conversation:leave', { complaintId });
      socket.off('message:new', handleNewMessage);
      socket.off('message:read', handleReadReceipt);
    };
  }, [socket, complaintId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError('');

    if (socket && connected) {
      socket.emit('message:send', { complaintId, message: trimmed }, (ack) => {
        setSending(false);
        if (!ack?.success) {
          setError(ack?.message || 'Unable to send message');
          return;
        }
        setText('');
      });
    } else {
      try {
        const { data } = await api.post(`/messages/${complaintId}`, { message: trimmed });
        setMessages((prev) => {
          if (prev.some((m) => m._id === data.message._id)) return prev;
          return [...prev, data.message];
        });
        setText('');
      } catch (err) {
        setError(err.message);
      } finally {
        setSending(false);
      }
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 flex flex-col h-[500px] overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {participantName ? `Chat with ${participantName}` : 'Private Conversation'}
            </p>
            <p className="text-[11px] text-slate-500">
              Private between reporting citizen and assigned worker only
            </p>
          </div>
        </div>
        <span
          className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
            connected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
          }`}
        >
          {connected ? 'Live' : 'Syncing'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
        {loading ? (
          <div className="h-full flex items-center justify-center text-slate-500 text-sm gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading conversation...
          </div>
        ) : error ? (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center text-xs text-slate-500">
            No messages yet. Start coordinating on this sanitation complaint.
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === user?.id;
            return (
              <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[78%] rounded-xl px-3.5 py-2.5 text-sm shadow-xs ${
                    isMine
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                  <div
                    className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                      isMine ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    <span>{formatDateTime(msg.createdAt)}</span>
                    {isMine &&
                      (msg.readAt ? (
                        <CheckCheck className="w-3.5 h-3.5" title="Read" />
                      ) : (
                        <Check className="w-3.5 h-3.5" title="Sent" />
                      ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a private message..."
          maxLength={2000}
          className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
