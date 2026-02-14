'use client';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';
import Link from 'next/link';
import { UserPlus, Mail, Lock, User, Building2, ArrowRight, LayoutDashboard } from 'lucide-react';

export default function RegisterPage() {
    const { register } = useAuth();
    const [form, setForm] = useState({
        email: '', password: '', name: '', businessName: '',
        address: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, contactEmail: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await register({ ...form, contactEmail: form.contactEmail || form.email });
        } catch (err: any) {
            setError(err.response?.data?.error || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    const updateField = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));

    return (
        <div className="min-h-screen flex">
            {/* Left Side - Branding */}
            <div className="hidden lg:flex lg:w-1/2 bg-indigo-600 items-center justify-center p-12 relative overflow-hidden">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl"></div>
                    <div className="absolute bottom-20 right-20 w-96 h-96 bg-purple-300 rounded-full blur-3xl"></div>
                </div>
                <div className="relative text-white max-w-md">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                            <LayoutDashboard className="w-7 h-7" />
                        </div>
                        <h1 className="text-3xl font-bold">CareOps</h1>
                    </div>
                    <h2 className="text-4xl font-bold mb-4 leading-tight">
                        Set up in minutes,<br />run effortlessly.
                    </h2>
                    <p className="text-lg text-white/80 leading-relaxed">
                        Our AI-guided onboarding walks you through every step. From workspace setup to going live — we&apos;ve got you covered.
                    </p>
                    <div className="mt-8 space-y-3">
                        {[
                            'AI-powered onboarding assistant',
                            'Automated booking confirmations',
                            'Smart inventory tracking',
                            'Team collaboration tools'
                        ].map((item) => (
                            <div key={item} className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                                    <span className="text-xs">✓</span>
                                </div>
                                <span className="text-white/90 text-sm">{item}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right Side - Register Form */}
            <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
                <div className="w-full max-w-md animate-slide-in-up">
                    <div className="lg:hidden flex items-center gap-2 mb-6">
                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                            <LayoutDashboard className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-2xl font-bold text-[var(--color-text)]">CareOps</span>
                    </div>

                    <h2 className="text-2xl font-bold text-[var(--color-text)] mb-2">Create your workspace</h2>
                    <p className="text-[var(--color-text-secondary)] mb-6">Get your business up and running in minutes</p>

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm animate-fade-in">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Your Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                                    <input type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} required
                                        className="w-full pl-10 pr-3 py-2.5 border border-[var(--color-border)] rounded-xl bg-white focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all text-sm text-[var(--color-text)]" placeholder="John Doe" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Business Name</label>
                                <div className="relative">
                                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                                    <input type="text" value={form.businessName} onChange={(e) => updateField('businessName', e.target.value)} required
                                        className="w-full pl-10 pr-3 py-2.5 border border-[var(--color-border)] rounded-xl bg-white focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all text-sm text-[var(--color-text)]" placeholder="My Business" />
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                                <input type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} required
                                    className="w-full pl-10 pr-3 py-2.5 border border-[var(--color-border)] rounded-xl bg-white focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all text-sm text-[var(--color-text)]" placeholder="you@business.com" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]" />
                                <input type="password" value={form.password} onChange={(e) => updateField('password', e.target.value)} required minLength={6}
                                    className="w-full pl-10 pr-3 py-2.5 border border-[var(--color-border)] rounded-xl bg-white focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all text-sm text-[var(--color-text)]" placeholder="••••••••" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Business Address <span className="text-[var(--color-text-muted)]">(optional)</span></label>
                            <input type="text" value={form.address} onChange={(e) => updateField('address', e.target.value)}
                                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl bg-white focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all text-sm text-[var(--color-text)]" placeholder="123 Main St, City" />
                        </div>

                        <button type="submit" disabled={loading}
                            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer">
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <>
                                    Create Workspace <ArrowRight className="w-4 h-4" />
                                </>
                            )}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-sm text-[var(--color-text-secondary)]">
                        Already have an account?{' '}
                        <Link href="/login" className="text-[var(--color-primary)] font-semibold hover:underline">
                            Sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
