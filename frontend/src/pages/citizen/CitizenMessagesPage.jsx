import { useEffect, useState } from 'react';
import { Loader2, MessageSquare } from 'lucide-react';
import CitizenLayout from './CitizenLayout';
import PrivateChatPanel from '../../components/PrivateChatPanel';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';

export default function CitizenMessagesPage() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/messages/conversations');
        const list = data.conversations || [];
        setConversations(list);
        if (list.length > 0) setSelected(list[0]);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <CitizenLayout title="Private Messages">
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading conversations...
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-700">
          {error}
        </div>
      ) : conversations.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">No Active Conversations</p>
          <p className="text-xs text-slate-500">
            Conversations become available once a field worker is assigned to one of your
            complaints.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
              Assigned Complaint Chats
            </div>
            {conversations.map((conv) => (
              <button
                key={conv.complaintId}
                type="button"
                onClick={() => {
                  setSelected(conv);
                  setConversations((prev) =>
                    prev.map((item) =>
                      item.complaintId === conv.complaintId ? { ...item, unreadCount: 0 } : item
                    )
                  );
                }}
                className={`w-full text-left p-4 hover:bg-slate-50 transition cursor-pointer ${
                  selected?.complaintId === conv.complaintId ? 'bg-emerald-50/60' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-slate-500">
                    {conv.complaintCode}
                  </span>
                  {conv.unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {conv.participant?.name || 'Assigned Worker'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{conv.category}</p>
                <div className="mt-2">
                  <StatusBadge status={conv.status} />
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8">
            {selected && (
              <PrivateChatPanel
                complaintId={selected.complaintId}
                participantName={selected.participant?.name}
              />
            )}
          </div>
        </div>
      )}
    </CitizenLayout>
  );
}
