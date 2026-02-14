'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Send, Sparkles, Loader2, Bot, User, Minus, Zap } from 'lucide-react';
import api from '@/lib/api';

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

const DEFAULT_SUGGESTIONS = [
    "How's my business doing?",
    "Any urgent tasks?",
    "Show me today's summary",
    "Tips to grow bookings",
    "What needs attention?"
];

export default function AiChatWidget({ page = 'dashboard' }: { page?: string }) {
    const [open, setOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        { role: 'assistant', content: "Hey there! 😊 I'm Cara, your AI assistant. I can see everything happening in your workspace — bookings, inventory, conversations, all of it. Ask me anything or tap a suggestion below!" }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
    const [showSuggestions, setShowSuggestions] = useState(true);
    const bottomRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = useCallback(() => {
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }, []);

    useEffect(() => {
        if (open) {
            scrollToBottom();
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [open, scrollToBottom]);

    useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

    const sendMessage = async (text?: string) => {
        const msg = (text || input).trim();
        if (!msg || loading) return;

        const userMsg: ChatMessage = { role: 'user', content: msg };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);
        setShowSuggestions(false);

        try {
            const history = messages.slice(-10);
            const res = await api.post('/ai/dashboard-chat', { message: msg, history, page });
            const aiMsg: ChatMessage = { role: 'assistant', content: res.data.response };
            setMessages(prev => [...prev, aiMsg]);
            // Update suggestions from AI response if provided
            if (res.data.suggestions?.length) {
                setSuggestions(res.data.suggestions);
            }
            setShowSuggestions(true);
        } catch {
            setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I'm having trouble right now. Try again?" }]);
            setShowSuggestions(true);
        } finally {
            setLoading(false);
        }
    };

    const handleSuggestionClick = (suggestion: string) => {
        sendMessage(suggestion);
    };

    return (
        <>
            {/* Floating Button */}
            {!open && (
                <button onClick={() => setOpen(true)}
                    className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-indigo-600 text-white shadow-xl hover:bg-indigo-700 hover:scale-105 transition-all flex items-center justify-center group cursor-pointer"
                    title="Chat with Cara AI">
                    <Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white animate-pulse" />
                </button>
            )}

            {/* Chat Panel */}
            {open && (
                <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[540px] flex flex-col rounded-2xl shadow-2xl shadow-indigo-200/40 border border-white/60 overflow-hidden"
                    style={{ background: 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)' }}>

                    {/* Header */}
                    <div className="bg-indigo-600 px-4 py-3 flex items-center gap-3 flex-shrink-0">
                        <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                            <Bot className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1">
                            <h3 className="text-white font-semibold text-sm">Cara AI</h3>
                            <p className="text-white/60 text-[10px]">Knows your workspace • Tap suggestions below</p>
                        </div>
                        <div className="flex items-center gap-1">
                            <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer" title="Minimize">
                                <Minus className="w-4 h-4 text-white/70" />
                            </button>
                            <button onClick={() => { setOpen(false); }} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer" title="Close">
                                <X className="w-4 h-4 text-white/70" />
                            </button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3" style={{ scrollbarWidth: 'thin' }}>
                        {messages.map((msg, i) => (
                            <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                                {msg.role === 'assistant' && (
                                    <div className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                                        <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                                    </div>
                                )}
                                <div className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${msg.role === 'user'
                                    ? 'bg-indigo-600 text-white rounded-br-md'
                                    : 'bg-gray-100 text-gray-700 rounded-bl-md'
                                    }`}>
                                    {msg.content}
                                </div>
                                {msg.role === 'user' && (
                                    <div className="w-7 h-7 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                                        <User className="w-3.5 h-3.5 text-gray-500" />
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="flex gap-2 items-start animate-fade-in">
                                <div className="w-7 h-7 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                                </div>
                                <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                                    <div className="flex gap-1">
                                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Suggestion Chips */}
                        {showSuggestions && !loading && suggestions.length > 0 && (
                            <div className="pt-1">
                                <div className="flex items-center gap-1.5 mb-2">
                                    <Zap className="w-3 h-3 text-amber-500" />
                                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Quick prompts</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {suggestions.map((s, i) => (
                                        <button
                                            key={i}
                                            onClick={() => handleSuggestionClick(s)}
                                            className="px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-full text-[11px] font-medium text-indigo-600 hover:bg-indigo-100 hover:border-indigo-200 transition-all cursor-pointer hover:scale-[1.02] active:scale-95"
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div ref={bottomRef} />
                    </div>

                    {/* Input */}
                    <div className="px-3 py-3 border-t border-gray-100 flex-shrink-0">
                        <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-1.5 border border-gray-200 focus-within:border-indigo-300 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
                            <input ref={inputRef}
                                type="text" value={input}
                                onChange={e => setInput(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && sendMessage()}
                                placeholder="Ask Cara anything..."
                                disabled={loading}
                                className="flex-1 bg-transparent text-sm text-gray-700 placeholder:text-gray-400 outline-none py-1.5 disabled:opacity-50"
                            />
                            <button onClick={() => sendMessage()} disabled={!input.trim() || loading}
                                className="p-1.5 rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer flex-shrink-0">
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            </button>
                        </div>
                        <p className="text-center text-[9px] text-gray-300 mt-1.5">Powered by Groq AI • Cara knows your workspace</p>
                    </div>
                </div>
            )}
        </>
    );
}
