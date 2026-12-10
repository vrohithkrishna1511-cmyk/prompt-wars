import React, { useEffect, useState } from 'react';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { EmptyState, GlassCard, SkeletonCard } from '../components/ui/Primitives';
import { apiRequest } from '../lib/api';
import { getSocket } from '../lib/socket';
import { formatRelativeTime } from '../lib/utils';
import type { Conversation } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function MessagesPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    apiRequest<{ conversations: Conversation[] }>('/api/messages/conversations')
      .then((res) => {
        const list = res.conversations || [];
        setConversations(list);
        if (list.length > 0) setActiveId(list[0]._id);
      })
      .finally(() => setLoading(false));

    const socket = getSocket();
    const onMessage = (payload: { conversationId: string; conversation: Conversation }) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === payload.conversationId);
        if (!exists) return [payload.conversation, ...prev];
        return prev.map((c) => (c._id === payload.conversationId ? payload.conversation : c));
      });
    };
    socket.on('message:new', onMessage);
    return () => {
      socket.off('message:new', onMessage);
    };
  }, []);

  const activeConv = conversations.find((c) => c._id === activeId) || null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    setSending(true);
    try {
      const res = await apiRequest<{ conversation: Conversation }>(
        `/api/messages/conversations/${activeConv._id}/send`,
        {
          method: 'POST',
          body: JSON.stringify({ content: draft }),
        }
      );
      setConversations((prev) =>
        prev.map((c) => (c._id === activeConv._id ? res.conversation : c))
      );
      setDraft('');
    } catch (err: any) {
      addToast({ title: 'Message failed', description: err.message, variant: 'error' });
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout
      title="Secure Messages"
      subtitle="Protected in-app coordination between claimant, finder, and administrator without exposing phone/email"
    >
      {loading ? (
        <SkeletonCard />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Click Contact on any candidate match in AI Matches to open a protected thread."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[520px]">
          <GlassCard className="lg:col-span-4 p-3 space-y-2 overflow-y-auto max-h-[600px]">
            {conversations.map((c) => {
              const other = c.participants.find((p) => p._id !== user?._id) || c.participants[0];
              const lastMsg = c.messages[c.messages.length - 1];
              const selected = c._id === activeId;
              return (
                <button
                  key={c._id}
                  onClick={() => setActiveId(c._id)}
                  className={`w-full text-left p-3.5 rounded-xl border-2 transition-all ${
                    selected
                      ? 'bg-[#FFD6C2] dark:bg-[#35271E] border-[#202020]'
                      : 'border-transparent hover:bg-[#FFF4E5] dark:hover:bg-[#181512]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-[#202020] dark:text-[#FFF4E5] truncate">
                      {other?.name || 'Recovery Partner'}
                    </span>
                    <span className="text-[10px] font-mono text-[#77716B]">
                      {formatRelativeTime(c.lastMessageAt)}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#FF6B35] truncate mt-0.5">{c.subject}</p>
                  {lastMsg && (
                    <p className="text-[11px] text-[#77716B] truncate mt-1">{lastMsg.content}</p>
                  )}
                </button>
              );
            })}
          </GlassCard>

          <GlassCard className="lg:col-span-8 flex flex-col overflow-hidden max-h-[600px] border-2 border-[#202020]">
            {activeConv ? (
              <>
                <div className="p-4 border-b border-[#E8DCCB] dark:border-[#3A322B] flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#202020] dark:text-[#FFF4E5]">
                      {activeConv.subject}
                    </h3>
                    <p className="text-[11px] text-[#77716B] flex items-center gap-1 mt-0.5 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#3155D9]" /> Protected campus messaging
                    </p>
                  </div>
                </div>

                <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#FFF4E5]/45 dark:bg-[#181512]">
                  {activeConv.messages.map((m) => {
                    const isMine = m.sender?._id === user?._id;
                    return (
                      <div
                        key={m._id}
                        className={`flex flex-col max-w-[80%] ${
                          isMine ? 'ml-auto items-end' : 'mr-auto items-start'
                        }`}
                      >
                        <span className="text-[10px] text-[#77716B] mb-1 font-semibold">
                          {m.sender?.name || 'User'} · {formatRelativeTime(m.createdAt)}
                        </span>
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed border ${
                            isMine
                              ? 'bg-[#FF6B35] text-white border-[#202020] font-medium'
                              : 'bg-white dark:bg-[#221E1A] text-[#202020] dark:text-[#FFF4E5] border-[#E8DCCB] dark:border-[#3A322B]'
                          }`}
                        >
                          {m.content}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-[#E8DCCB] dark:border-[#3A322B] flex gap-2 bg-white dark:bg-[#221E1A]"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Write a message to coordinate verification or safe pickup..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] dark:bg-[#181512] border border-[#E8DCCB] dark:border-[#3A322B] text-sm focus:outline-none focus:border-[#FF6B35]"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="btn-sunset px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-[#77716B]">
                Select a conversation
              </div>
            )}
          </GlassCard>
        </div>
      )}
    </DashboardLayout>
  );
}
