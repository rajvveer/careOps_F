'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { UserPlus, Lock, User, Mail, ArrowRight, LayoutDashboard, CheckCircle } from 'lucide-react';

export default function InvitePage() {
    const params = useParams();
    const router = useRouter();
    const token = params.token as string;
    const [invitation, setInvitation] = useState<any>(null);
    const [form, setForm] = useState({ name: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        api.get(`/staff/invite/${token}`)
            .then(res => { setInvitation(res.data); setLoading(false); })
            .catch(err => { setError(err.response?.data?.error || 'Invalid invitation'); setLoading(false); });
    }, [token]);

    const register = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const res = await api.post(`/staff/register/${token}`, form);
            localStorage.setItem('token', res.data.token);
            router.push('/analytics');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Registration failed');
        } finally { setSubmitting(false); }
    };

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
    );

    if (error && !invitation) return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50 p-4">
            <div className="glass-card p-8 text-center max-w-md w-full">
                <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <span className="text-3xl">❌</span>
                </div>
                <h2 className="text-xl font-bold text-[var(--color-text)] mb-2">Invalid Invitation</h2>
                <p className="text-[var(--color-text-secondary)]">{error}</p>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50 p-4">
            <div className="max-w-md w-full animate-slide-in-up">
                <div className="text-center mb-6">
                    <div className="flex items-center justify-center gap-2 mb-3">
                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                            <LayoutDashboard className="w-5 h-5 text-white" />
                        </div>
                    </div>
                    <h1 className="text-2xl font-bold text-[var(--color-text)]">Join {invitation?.workspaceName}</h1>
                    <p className="text-[var(--color-text-secondary)] text-sm mt-1">You&apos;ve been invited to join as a staff member</p>
                </div>

                <div className="glass-card p-6 animate-slide-in-up">
                    {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">{error}</div>}

                    <form onSubmit={register} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Your Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                                <input type="text" required value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                                    className="w-full pl-10 pr-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]" placeholder="John Doe" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                                <input type="email" disabled value={invitation?.email}
                                    className="w-full pl-10 pr-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Create Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                                <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm(p => ({ ...p, password: e.target.value }))}
                                    className="w-full pl-10 pr-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]" placeholder="••••••••" />
                            </div>
                        </div>

                        {/* Permissions Preview */}
                        <div className="p-3 bg-[var(--color-surface-secondary)] rounded-xl">
                            <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-2">Your Permissions:</p>
                            <div className="flex flex-wrap gap-1.5">
                                {invitation?.permissions && Object.entries(invitation.permissions).filter(([_, v]) => v).map(([k]) => (
                                    <span key={k} className="px-2 py-0.5 bg-[var(--color-primary)]/10 text-[var(--color-primary)] rounded-md text-xs capitalize flex items-center gap-1">
                                        <CheckCircle className="w-3 h-3" />{k}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <button type="submit" disabled={submitting}
                            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer">
                            {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><UserPlus className="w-4 h-4" /> Accept & Join</>}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
