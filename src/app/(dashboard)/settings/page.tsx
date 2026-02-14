'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast, getErrorMsg } from '@/components/Toast';
import { Save, Building2, Globe, Mail as MailIcon, Link2, CheckCircle, XCircle, Calendar, Trash2, Loader2, QrCode, Download, Copy, Check, MessageCircle } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import QRCode from 'qrcode';

function QRCodeImage({ data, size = 160 }: { data: string; size?: number }) {
    const [src, setSrc] = useState('');
    useEffect(() => {
        if (!data) return;
        QRCode.toDataURL(data, {
            width: size * 2,
            margin: 1,
            color: { dark: '#111827', light: '#ffffff' },
            errorCorrectionLevel: 'M',
        }).then(setSrc).catch(console.error);
    }, [data, size]);
    if (!src) return <div style={{ width: size, height: size }} className="bg-gray-100 rounded animate-pulse" />;
    return <img src={src} alt="QR Code" width={size} height={size} className="rounded" />;
}

export default function SettingsPage() {
    const { workspace, refreshUser, logout } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [form, setForm] = useState({ name: '', address: '', timezone: '', contactEmail: '' });
    const [integrations, setIntegrations] = useState<any[]>([]);
    const [calendarStatus, setCalendarStatus] = useState<any>(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState('');
    const [copied, setCopied] = useState('');
    const [qrDataUrl, setQrDataUrl] = useState('');

    useEffect(() => {
        if (workspace) {
            setForm({ name: workspace.name, address: workspace.address || '', timezone: workspace.timezone, contactEmail: workspace.contactEmail || '' });
        }
        loadIntegrations();
    }, [workspace]);

    // Handle Google Calendar OAuth redirect
    const searchParams = useSearchParams();
    useEffect(() => {
        const cal = searchParams.get('calendar');
        if (cal === 'connected') {
            toast('Google Calendar connected!', 'success');
            loadIntegrations();
            router.replace('/settings');
        } else if (cal === 'error') {
            toast('Failed to connect Google Calendar. Please try again.', 'error');
            router.replace('/settings');
        }
    }, [searchParams]);

    const bookingUrl = typeof window !== 'undefined' ? `${window.location.origin}/public/${workspace?.id}/book` : '';
    const contactUrl = typeof window !== 'undefined' ? `${window.location.origin}/public/${workspace?.id}/contact` : '';

    // Generate QR data URL for download whenever bookingUrl changes
    useEffect(() => {
        if (!bookingUrl) return;
        QRCode.toDataURL(bookingUrl, {
            width: 400,
            margin: 2,
            color: { dark: '#111827', light: '#ffffff' },
            errorCorrectionLevel: 'M',
        }).then(setQrDataUrl).catch(console.error);
    }, [bookingUrl]);

    const loadIntegrations = async () => {
        try {
            const [integ, cal] = await Promise.all([
                api.get('/integrations'),
                api.get('/calendar/status').catch(() => ({ data: null }))
            ]);
            setIntegrations(integ.data);
            setCalendarStatus(cal.data);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to load integrations')); }
    };

    const saveWorkspace = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await api.put('/workspace', form);
            await refreshUser();
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to save settings')); } finally { setSaving(false); }
    };

    const connectCalendar = async () => {
        try {
            const res = await api.get('/calendar/connect');
            window.open(res.data.authUrl, '_blank');
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to connect calendar')); }
    };

    const disconnectCalendar = async () => {
        try { await api.delete('/calendar/disconnect'); loadIntegrations(); } catch (err: any) { toast(getErrorMsg(err, 'Failed to disconnect calendar')); }
    };

    const setupIntegration = async (type: string) => {
        try {
            await api.post('/integrations', { type, provider: 'brevo', config: {}, isActive: true });
            loadIntegrations();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to set up integration')); }
    };

    const deleteAccount = async () => {
        if (deleteConfirmText !== 'DELETE') return;
        setDeleting(true);
        try {
            await api.delete('/auth/account');
            logout();
            router.push('/login');
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to delete account')); } finally { setDeleting(false); }
    };

    const copyLink = (url: string, label: string) => {
        navigator.clipboard.writeText(url);
        setCopied(label);
        setTimeout(() => setCopied(''), 2000);
    };

    const downloadQR = () => {
        if (!qrDataUrl) return;
        const a = document.createElement('a');
        a.download = 'booking-qr.png';
        a.href = qrDataUrl;
        a.click();
    };

    return (
        <div className="space-y-6 max-w-3xl">
            {/* Workspace Settings */}
            <div className="glass-card p-6">
                <h3 className="font-semibold text-[var(--color-text)] mb-4 flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-[var(--color-primary)]" /> Workspace Settings
                </h3>
                <form onSubmit={saveWorkspace} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Business Name</label>
                            <input type="text" value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-[var(--color-primary)] text-[var(--color-text)]" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Contact Email</label>
                            <input type="email" value={form.contactEmail} onChange={(e) => setForm(p => ({ ...p, contactEmail: e.target.value }))}
                                className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-[var(--color-primary)] text-[var(--color-text)]" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Address</label>
                        <input type="text" value={form.address} onChange={(e) => setForm(p => ({ ...p, address: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-[var(--color-primary)] text-[var(--color-text)]" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Timezone</label>
                        <select value={form.timezone} onChange={(e) => setForm(p => ({ ...p, timezone: e.target.value }))}
                            className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]">
                            {(() => {
                                const allTz = Intl.supportedValuesOf('timeZone');
                                const groups: Record<string, string[]> = {};
                                allTz.forEach(tz => {
                                    const region = tz.includes('/') ? tz.split('/')[0] : 'Other';
                                    if (!groups[region]) groups[region] = [];
                                    groups[region].push(tz);
                                });
                                return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)).map(([region, tzs]) => (
                                    <optgroup key={region} label={region}>
                                        {tzs.map(tz => <option key={tz} value={tz}>{tz.replace(`${region}/`, '').replace(/_/g, ' ')}</option>)}
                                    </optgroup>
                                ));
                            })()}
                        </select>
                    </div>
                    <button type="submit" disabled={saving} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer">
                        {saved ? <><CheckCircle className="w-4 h-4" /> Saved!</> : <><Save className="w-4 h-4" /> Save Changes</>}
                    </button>
                </form>
            </div>

            {/* Integrations */}
            <div className="glass-card p-6">
                <h3 className="font-semibold text-[var(--color-text)] mb-4 flex items-center gap-2">
                    <Link2 className="w-5 h-5 text-[var(--color-primary)]" /> Integrations
                </h3>
                <div className="space-y-3">
                    <div className="flex items-center gap-4 p-4 bg-[var(--color-surface-secondary)] rounded-xl">
                        <div className="p-2 bg-blue-100 rounded-lg"><MailIcon className="w-5 h-5 text-blue-600" /></div>
                        <div className="flex-1">
                            <p className="font-medium text-sm text-[var(--color-text)]">Email (Brevo)</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">Transactional emails for confirmations & notifications</p>
                        </div>
                        {integrations.some(i => i.type === 'EMAIL' && i.isActive)
                            ? <span className="flex items-center gap-1 text-xs text-[var(--color-success)] font-medium"><CheckCircle className="w-4 h-4" /> Connected</span>
                            : <button onClick={() => setupIntegration('EMAIL')} className="px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-lg text-xs font-medium hover:opacity-90 cursor-pointer">Connect</button>
                        }
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-[var(--color-surface-secondary)] rounded-xl opacity-70">
                        <div className="p-2 bg-emerald-100 rounded-lg"><MessageCircle className="w-5 h-5 text-emerald-600" /></div>
                        <div className="flex-1">
                            <p className="font-medium text-sm text-gray-500">WhatsApp (Meta Cloud API)</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">Send booking confirmations & reminders via WhatsApp</p>
                        </div>
                        <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Coming Soon</span>
                    </div>
                    <div className="flex items-center gap-4 p-4 bg-[var(--color-surface-secondary)] rounded-xl">
                        <div className="p-2 bg-purple-100 rounded-lg"><Calendar className="w-5 h-5 text-purple-600" /></div>
                        <div className="flex-1">
                            <p className="font-medium text-sm text-[var(--color-text)]">Google Calendar</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">Auto-sync bookings to your Google Calendar</p>
                        </div>
                        {calendarStatus?.connected
                            ? <button onClick={disconnectCalendar} className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-[var(--color-danger)] rounded-lg text-xs font-medium hover:bg-red-100 cursor-pointer">
                                <XCircle className="w-4 h-4" /> Disconnect
                            </button>
                            : <button onClick={connectCalendar} className="px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-lg text-xs font-medium hover:opacity-90 cursor-pointer">Connect</button>
                        }
                    </div>
                </div>
            </div>

            {/* Public Links & QR Code */}
            <div className="glass-card p-6">
                <h3 className="font-semibold text-[var(--color-text)] mb-4 flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-[var(--color-primary)]" /> Public Links & QR Code
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <div className="p-3 bg-[var(--color-surface-secondary)] rounded-xl">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">Booking Page</span>
                                <button onClick={() => copyLink(bookingUrl, 'booking')} className="flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline cursor-pointer">
                                    {copied === 'booking' ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
                                </button>
                            </div>
                            <code className="text-[11px] bg-[var(--color-border)] px-2 py-1 rounded text-[var(--color-text)] block truncate">{bookingUrl}</code>
                        </div>
                        <div className="p-3 bg-[var(--color-surface-secondary)] rounded-xl">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider">Contact Form</span>
                                <button onClick={() => copyLink(contactUrl, 'contact')} className="flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline cursor-pointer">
                                    {copied === 'contact' ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
                                </button>
                            </div>
                            <code className="text-[11px] bg-[var(--color-border)] px-2 py-1 rounded text-[var(--color-text)] block truncate">{contactUrl}</code>
                        </div>
                    </div>
                    <div className="flex flex-col items-center gap-3">
                        <div className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
                            <QRCodeImage data={bookingUrl} size={160} />
                        </div>
                        <p className="text-xs text-[var(--color-text-muted)] text-center">Scan to open your booking page</p>
                        <button onClick={downloadQR} className="flex items-center gap-1.5 px-4 py-2 bg-[var(--color-primary)] text-white rounded-xl text-xs font-medium hover:opacity-90 cursor-pointer shadow-sm">
                            <Download className="w-3.5 h-3.5" /> Download QR Code
                        </button>
                    </div>
                </div>
            </div>

            {/* Danger Zone */}
            <div className="border border-red-200 rounded-xl p-6 bg-red-50/50">
                <h3 className="font-semibold text-[var(--color-danger)] mb-2 flex items-center gap-2">
                    <Trash2 className="w-5 h-5" /> Danger Zone
                </h3>
                <p className="text-sm text-[var(--color-text-secondary)] mb-4">
                    Permanently delete your account and all workspace data. This action cannot be undone.
                </p>
                {!showDeleteConfirm ? (
                    <button onClick={() => setShowDeleteConfirm(true)}
                        className="px-4 py-2 bg-[var(--color-danger)] text-white rounded-lg text-sm font-medium hover:opacity-90 cursor-pointer flex items-center gap-2">
                        <Trash2 className="w-4 h-4" /> Delete Account
                    </button>
                ) : (
                    <div className="space-y-3 p-4 bg-white rounded-lg border border-red-200">
                        <p className="text-sm text-[var(--color-danger)] font-medium">Type DELETE to confirm:</p>
                        <input type="text" value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)}
                            className="w-full px-3 py-2 border border-red-300 rounded-lg text-sm bg-white text-[var(--color-text)] outline-none focus:ring-2 focus:ring-[var(--color-danger)]"
                            placeholder="DELETE" />
                        <div className="flex gap-2">
                            <button onClick={deleteAccount} disabled={deleteConfirmText !== 'DELETE' || deleting}
                                className="px-4 py-2 bg-[var(--color-danger)] text-white rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer flex items-center gap-2">
                                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                {deleting ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); }}
                                className="px-4 py-2 bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] rounded-lg text-sm font-medium hover:bg-gray-100 cursor-pointer">
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
