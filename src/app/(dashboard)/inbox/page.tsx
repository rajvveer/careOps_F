'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useToast, getErrorMsg } from '@/components/Toast';
import {
    Search, Mail, Phone, ChevronLeft, Send, Loader2,
    Clock, ArrowDownLeft, ArrowUpRight, MailOpen, Circle, CheckCheck, User2, Sparkles
} from 'lucide-react';

interface Conversation {
    id: string; status: string;
    contact: { id: string; name: string; email?: string; phone?: string };
    messages: { id: string; content: string; direction: string; channel: string; createdAt: string }[];
    updatedAt: string;
}

export default function InboxPage() {
    const { toast } = useToast();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selected, setSelected] = useState<Conversation | null>(null);
    const [reply, setReply] = useState('');
    const [channel, setChannel] = useState<'EMAIL' | 'WHATSAPP'>('EMAIL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [draftingAI, setDraftingAI] = useState(false);

    useEffect(() => { loadConversations(); }, []);

    const loadConversations = async () => {
        try {
            const res = await api.get('/inbox');
            setConversations(res.data.conversations);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to load')); } finally { setLoading(false); }
    };

    const loadConversation = async (id: string) => {
        const res = await api.get(`/inbox/${id}`);
        setSelected(res.data);
    };

    const sendReply = async () => {
        if (!reply.trim() || !selected || sending) return;
        setSending(true);
        try {
            await api.post(`/inbox/${selected.id}/reply`, { content: reply, channel });
            setReply('');
            await loadConversation(selected.id);
            await loadConversations();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to send')); } finally { setSending(false); }
    };

    const filtered = conversations.filter(c =>
        c.contact.name.toLowerCase().includes(search.toLowerCase()) ||
        c.contact.email?.toLowerCase().includes(search.toLowerCase())
    );

    const isUnread = (c: Conversation) => c.messages[0]?.direction === 'INBOUND';

    const formatDate = (d: string) => {
        const date = new Date(d);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        if (diff < 60000) return 'Just now';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
        if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (diff < 604800000) return date.toLocaleDateString([], { weekday: 'short' });
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    const formatFullDate = (d: string) => {
        return new Date(d).toLocaleDateString([], {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    };

    return (
        <div className="flex h-[calc(100vh-8rem)] gap-0 bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">

            {/* ─── Message List (Left Panel) ─── */}
            <div className={`${selected ? 'hidden lg:flex' : 'flex'} flex-col w-full lg:w-[380px] border-r border-gray-100`}>

                {/* Search Header */}
                <div className="px-4 py-3 border-b border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-base font-semibold text-gray-800">Messages</h3>
                        <span className="text-xs font-medium text-gray-400">{filtered.length} total</span>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-lg text-sm outline-none border border-gray-100 focus:border-indigo-200 focus:ring-2 focus:ring-indigo-50 text-gray-700 placeholder:text-gray-300 transition-all"
                            placeholder="Search by name or email…" />
                    </div>
                </div>

                {/* Conversation List */}
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="flex justify-center py-12">
                            <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="text-center py-16 px-6">
                            <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                                <MailOpen className="w-6 h-6 text-gray-300" />
                            </div>
                            <p className="text-sm font-medium text-gray-400">No messages yet</p>
                            <p className="text-xs text-gray-300 mt-1">Messages from your contact form will appear here</p>
                        </div>
                    ) : (
                        filtered.map(conv => {
                            const unread = isUnread(conv);
                            const active = selected?.id === conv.id;
                            return (
                                <button key={conv.id} onClick={() => loadConversation(conv.id)}
                                    className={`w-full text-left px-4 py-3.5 border-b border-gray-50 transition-all cursor-pointer ${active
                                        ? 'bg-indigo-50/60 border-l-[3px] border-l-indigo-500'
                                        : unread
                                            ? 'bg-blue-50/30 hover:bg-gray-50'
                                            : 'hover:bg-gray-50'
                                        }`}>
                                    <div className="flex gap-3">
                                        {/* Avatar */}
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${active
                                            ? 'bg-indigo-500 text-white'
                                            : unread
                                                ? 'bg-indigo-100 text-indigo-600'
                                                : 'bg-gray-100 text-gray-500'
                                            }`}>
                                            {conv.contact.name.charAt(0).toUpperCase()}
                                        </div>
                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className={`text-sm truncate ${unread ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                                                    {conv.contact.name}
                                                </p>
                                                <span className="text-[10px] text-gray-400 flex-shrink-0 tabular-nums">{formatDate(conv.updatedAt)}</span>
                                            </div>
                                            {conv.contact.email && (
                                                <p className="text-[11px] text-gray-400 truncate">{conv.contact.email}</p>
                                            )}
                                            {conv.messages[0] && (
                                                <p className={`text-xs mt-1 truncate ${unread ? 'text-gray-600' : 'text-gray-400'}`}>
                                                    {conv.messages[0].direction === 'OUTBOUND' && <span className="text-indigo-400">You: </span>}
                                                    {conv.messages[0].content}
                                                </p>
                                            )}
                                        </div>
                                        {/* Unread dot */}
                                        {unread && <Circle className="w-2.5 h-2.5 fill-indigo-500 text-indigo-500 flex-shrink-0 mt-1.5" />}
                                    </div>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {/* ─── Message Detail (Right Panel) ─── */}
            <div className={`${selected ? 'flex' : 'hidden lg:flex'} flex-col flex-1`}>
                {selected ? (
                    <>
                        {/* Contact Header */}
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-4 bg-gray-50/50">
                            <button onClick={() => setSelected(null)} className="lg:hidden p-1.5 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer">
                                <ChevronLeft className="w-5 h-5 text-gray-500" />
                            </button>
                            <div className="w-11 h-11 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-bold text-base shadow-sm">
                                {selected.contact.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1">
                                <h3 className="font-semibold text-gray-900 text-[15px]">{selected.contact.name}</h3>
                                <div className="flex items-center gap-3 mt-0.5">
                                    {selected.contact.email && (
                                        <span className="flex items-center gap-1 text-xs text-gray-400">
                                            <Mail className="w-3 h-3" />{selected.contact.email}
                                        </span>
                                    )}
                                    {selected.contact.phone && (
                                        <span className="flex items-center gap-1 text-xs text-gray-400">
                                            <Phone className="w-3 h-3" />{selected.contact.phone}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-wider ${selected.status === 'open'
                                ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400'
                                }`}>{selected.status}</span>
                        </div>

                        {/* Messages — Threaded Email Style */}
                        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
                            {selected.messages.map((msg, idx) => {
                                const isInbound = msg.direction === 'INBOUND';
                                return (
                                    <div key={msg.id} className={`rounded-xl border transition-all ${isInbound
                                        ? 'bg-white border-gray-100 shadow-sm'
                                        : 'bg-indigo-50/40 border-indigo-100'
                                        }`}>
                                        {/* Message Header */}
                                        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-50">
                                            <div className="flex items-center gap-2">
                                                {isInbound ? (
                                                    <div className="w-6 h-6 rounded-md bg-gray-100 flex items-center justify-center">
                                                        <ArrowDownLeft className="w-3 h-3 text-gray-500" />
                                                    </div>
                                                ) : (
                                                    <div className="w-6 h-6 rounded-md bg-indigo-100 flex items-center justify-center">
                                                        <ArrowUpRight className="w-3 h-3 text-indigo-500" />
                                                    </div>
                                                )}
                                                <span className="text-xs font-semibold text-gray-700">
                                                    {isInbound ? selected.contact.name : 'You'}
                                                </span>
                                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${msg.channel === 'EMAIL'
                                                    ? 'bg-blue-50 text-blue-500'
                                                    : msg.channel === 'WHATSAPP'
                                                        ? 'bg-green-50 text-green-500'
                                                        : 'bg-gray-50 text-gray-400'
                                                    }`}>{msg.channel}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-[10px] text-gray-400">
                                                <Clock className="w-3 h-3" />
                                                {idx === 0 ? formatFullDate(msg.createdAt) : formatDate(msg.createdAt)}
                                            </div>
                                        </div>
                                        {/* Message Body */}
                                        <div className="px-4 py-3">
                                            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Reply Section */}
                        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/30">
                            <div className="flex items-center gap-2 mb-3">
                                <span className="text-xs font-medium text-gray-400">Reply via:</span>
                                <button onClick={() => setChannel('EMAIL')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${channel === 'EMAIL'
                                        ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-200'
                                        : 'bg-white text-gray-500 border border-gray-200 hover:border-gray-300'
                                        }`}>
                                    <Mail className="w-3 h-3" />Email
                                </button>
                                <button onClick={() => setChannel('WHATSAPP')}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${channel === 'WHATSAPP'
                                        ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-200'
                                        : 'bg-white text-gray-500 border border-gray-200 hover:border-gray-300'
                                        }`}>
                                    <Phone className="w-3 h-3" />WhatsApp
                                </button>
                                <div className="flex-1" />
                                <button
                                    onClick={async () => {
                                        if (!selected || draftingAI) return;
                                        setDraftingAI(true);
                                        try {
                                            const res = await api.post('/ai/draft-reply', { conversationId: selected.id });
                                            setReply(res.data.draft || '');
                                        } catch { }
                                        setDraftingAI(false);
                                    }}
                                    disabled={draftingAI}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white shadow-sm hover:bg-indigo-700 transition-all cursor-pointer disabled:opacity-50">
                                    {draftingAI ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                                    AI Draft
                                </button>
                            </div>
                            <div className="flex gap-2">
                                <textarea value={reply} onChange={(e) => setReply(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                                    rows={2}
                                    className="flex-1 px-4 py-2.5 bg-white rounded-xl text-sm outline-none border border-gray-200 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-50 text-gray-700 placeholder:text-gray-300 resize-none transition-all"
                                    placeholder={`Type your ${channel.toLowerCase()} reply…`} />
                                <button onClick={sendReply} disabled={sending || !reply.trim()}
                                    className="self-end px-4 py-2.5 bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-2 text-sm font-medium transition-all shadow-sm shadow-indigo-200">
                                    {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                    Send
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center">
                            <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-4">
                                <Mail className="w-8 h-8 text-gray-200" />
                            </div>
                            <p className="text-sm font-medium text-gray-400">Select a message to view</p>
                            <p className="text-xs text-gray-300 mt-1">Messages from your contact form appear here</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
