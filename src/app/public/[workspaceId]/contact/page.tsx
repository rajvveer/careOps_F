'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useToast, getErrorMsg } from '@/components/Toast';
import { Send, User, Mail, Phone, MessageSquare, CheckCircle, LayoutDashboard, Tag, Building2, ArrowRight } from 'lucide-react';

const SUBJECTS = [
    { value: '', label: 'Select a subject...' },
    { value: 'general', label: '💬 General Inquiry' },
    { value: 'support', label: '🛠️ Support Request' },
    { value: 'feedback', label: '⭐ Feedback' },
    { value: 'billing', label: '💳 Billing Question' },
    { value: 'partnership', label: '🤝 Partnership' },
    { value: 'other', label: '📋 Other' },
];

export default function PublicContactPage() {
    const params = useParams();
    const workspaceId = params.workspaceId as string;
    const { toast } = useToast();
    const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.email && !form.phone) {
            toast('Please provide either an email or phone number', 'error');
            return;
        }
        setSubmitting(true);
        try {
            const messageContent = form.subject
                ? `[${SUBJECTS.find(s => s.value === form.subject)?.label || form.subject}]\n${form.message}`
                : form.message;
            await api.post(`/public/${workspaceId}/contact`, { ...form, message: messageContent });
            setSuccess(true);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to send message')); } finally { setSubmitting(false); }
    };

    if (success) return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4">
            <div className="glass-card p-10 text-center max-w-lg w-full animate-slide-in-up">
                <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h2 className="text-3xl font-bold text-[var(--color-text)] mb-3">Message Sent!</h2>
                <p className="text-[var(--color-text-secondary)] text-base leading-relaxed">Thank you for reaching out. We&apos;ll get back to you as soon as possible.</p>
                <div className="mt-8 pt-6 border-t border-[var(--color-border)]">
                    <button onClick={() => { setSuccess(false); setForm({ name: '', email: '', phone: '', subject: '', message: '' }); }}
                        className="text-sm text-[var(--color-primary)] hover:underline cursor-pointer flex items-center gap-1 mx-auto">
                        Send another message <ArrowRight className="w-3 h-3" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4 sm:p-6">
            {/* Decorative blobs */}
            <div className="fixed top-0 left-0 w-72 h-72 bg-indigo-200/30 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="fixed bottom-0 right-0 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />

            <div className="max-w-lg w-full relative z-10">
                {/* Header */}
                <div className="text-center mb-8 animate-slide-in-up">
                    <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-600 rounded-2xl mb-4 shadow-sm">
                        <LayoutDashboard className="w-7 h-7 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-[var(--color-text)] tracking-tight">Get in Touch</h1>
                    <p className="text-[var(--color-text-secondary)] mt-2 text-base">We&apos;d love to hear from you. Fill out the form below and we&apos;ll respond shortly.</p>
                </div>

                {/* Form Card */}
                <form onSubmit={submit} className="glass-card p-6 sm:p-8 space-y-5 animate-slide-in-up" style={{ animationDelay: '0.1s' }}>
                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Full Name <span className="text-red-400">*</span></label>
                        <div className="relative">
                            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                            <input type="text" required value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                                className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" placeholder="John Doe" />
                        </div>
                    </div>

                    {/* Email & Phone */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                                <input type="email" value={form.email} onChange={(e) => setForm(p => ({ ...p, email: e.target.value }))}
                                    className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" placeholder="you@email.com" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Phone</label>
                            <div className="relative">
                                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                                <input type="tel" value={form.phone} onChange={(e) => setForm(p => ({ ...p, phone: e.target.value }))}
                                    className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" placeholder="+1 (555) 000-0000" />
                            </div>
                        </div>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)] -mt-2">Please provide at least an email or phone number so we can reach you.</p>

                    {/* Subject */}
                    <div>
                        <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Subject</label>
                        <div className="relative">
                            <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                            <select value={form.subject} onChange={(e) => setForm(p => ({ ...p, subject: e.target.value }))}
                                className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all appearance-none cursor-pointer">
                                {SUBJECTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                            </select>
                        </div>
                    </div>

                    {/* Message */}
                    <div>
                        <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Message</label>
                        <div className="relative">
                            <MessageSquare className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                            <textarea value={form.message} onChange={(e) => setForm(p => ({ ...p, message: e.target.value }))}
                                className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] resize-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" rows={6} placeholder="Tell us how we can help you..." />
                        </div>
                    </div>

                    {/* Submit */}
                    <button type="submit" disabled={submitting}
                        className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-sm text-base">
                        {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send className="w-5 h-5" /> Send Message</>}
                    </button>
                </form>

                {/* Footer */}
                <div className="text-center mt-6 animate-slide-in-up" style={{ animationDelay: '0.2s' }}>
                    <p className="text-xs text-[var(--color-text-muted)] flex items-center justify-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" /> Powered by <span className="font-semibold text-[var(--color-primary)]">CareOps</span>
                    </p>
                </div>
            </div>
        </div>
    );
}
