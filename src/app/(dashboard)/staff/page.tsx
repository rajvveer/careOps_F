'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useToast, getErrorMsg } from '@/components/Toast';
import { UserPlus, Mail, Clock, Shield, X, Copy, Check, Trash2, Edit3, Users, AlertTriangle } from 'lucide-react';

export default function StaffPage() {
    const { toast } = useToast();
    const [staff, setStaff] = useState<any[]>([]);
    const [invitations, setInvitations] = useState<any[]>([]);
    const [showInvite, setShowInvite] = useState(false);
    const [loading, setLoading] = useState(true);
    const [inviteForm, setInviteForm] = useState({ email: '', permissions: { inbox: true, bookings: true, forms: true, inventory: false } });
    const [copied, setCopied] = useState('');
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [editingPerms, setEditingPerms] = useState<string | null>(null);
    const [editPerms, setEditPerms] = useState<any>({});
    const [savingPerms, setSavingPerms] = useState(false);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const [s, i] = await Promise.all([api.get('/staff'), api.get('/staff/invitations')]);
            setStaff(s.data);
            setInvitations(i.data);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to load staff')); } finally { setLoading(false); }
    };

    const [inviteError, setInviteError] = useState('');

    const sendInvite = async (e: React.FormEvent) => {
        e.preventDefault();
        setInviteError('');
        try {
            await api.post('/staff/invite', inviteForm);
            toast('Invitation sent successfully!', 'success');
            setInviteForm({ email: '', permissions: { inbox: true, bookings: true, forms: true, inventory: false } });
            setShowInvite(false);
            loadData();
        } catch (err: any) {
            setInviteError(err.response?.data?.error || 'Failed to send invitation');
        }
    };

    const deleteStaff = async (id: string) => {
        setDeleting(true);
        try {
            await api.delete(`/staff/${id}`);
            toast('Staff member removed', 'success');
            setDeleteConfirm(null);
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to remove staff')); } finally { setDeleting(false); }
    };

    const startEditPerms = (s: any) => {
        setEditingPerms(s.id);
        setEditPerms({
            inbox: s.permissions?.inbox ?? true,
            bookings: s.permissions?.bookings ?? true,
            forms: s.permissions?.forms ?? true,
            inventory: s.permissions?.inventory ?? false,
        });
    };

    const savePerms = async (staffId: string) => {
        setSavingPerms(true);
        try {
            await api.put(`/staff/${staffId}/permissions`, editPerms);
            toast('Permissions updated', 'success');
            setEditingPerms(null);
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to update permissions')); } finally { setSavingPerms(false); }
    };

    const revokeInvite = async (id: string) => {
        try { await api.delete(`/staff/invitations/${id}`); toast('Invitation revoked', 'success'); loadData(); } catch (err: any) { toast(getErrorMsg(err, 'Failed to revoke invitation')); }
    };

    const copyLink = (token: string) => {
        const link = `${window.location.origin}/invite/${token}`;
        navigator.clipboard.writeText(link);
        setCopied(token);
        toast('Link copied to clipboard', 'success');
        setTimeout(() => setCopied(''), 2000);
    };

    const togglePerm = (key: string) => {
        setInviteForm(p => ({ ...p, permissions: { ...p.permissions, [key]: !p.permissions[key as keyof typeof p.permissions] } }));
    };

    return (
        <div className="space-y-6">
            {/* Staff Members */}
            <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-[var(--color-text)]">Staff Members</h3>
                        {staff.length > 0 && (
                            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium flex items-center gap-1">
                                <Users className="w-3 h-3" /> {staff.length}
                            </span>
                        )}
                    </div>
                    <button onClick={() => setShowInvite(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer">
                        <UserPlus className="w-4 h-4" /> Invite Staff
                    </button>
                </div>
                {loading ? (
                    <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-[var(--color-primary)]/20 border-t-[var(--color-primary)] rounded-full animate-spin"></div></div>
                ) : staff.length === 0 ? (
                    <p className="text-center text-sm text-[var(--color-text-muted)] py-8">No staff members yet. Send an invitation to get started.</p>
                ) : (
                    <div className="space-y-2">
                        {staff.map((s: any) => (
                            <div key={s.id} className="p-4 bg-[var(--color-surface-secondary)] rounded-xl transition-all hover:shadow-sm">
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-sm">
                                        {s.name.charAt(0)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm text-[var(--color-text)]">{s.name}</p>
                                        <p className="text-xs text-[var(--color-text-secondary)]">{s.email}</p>
                                    </div>
                                    {editingPerms !== s.id && (
                                        <div className="flex gap-1.5 flex-wrap">
                                            {s.permissions && Object.entries(s.permissions).filter(([k, v]) => v && k !== 'id' && k !== 'userId').map(([k]) => (
                                                <span key={k} className="px-2 py-0.5 bg-[var(--color-primary)]/10 text-[var(--color-primary)] rounded-md text-xs capitalize">{k}</span>
                                            ))}
                                        </div>
                                    )}
                                    <div className="flex items-center gap-1">
                                        <button onClick={() => editingPerms === s.id ? setEditingPerms(null) : startEditPerms(s)}
                                            className="p-2 rounded-lg hover:bg-white/60 cursor-pointer transition-colors" title="Edit permissions">
                                            <Edit3 className="w-4 h-4 text-[var(--color-text-secondary)]" />
                                        </button>
                                        <button onClick={() => setDeleteConfirm(s.id)}
                                            className="p-2 rounded-lg hover:bg-red-50 cursor-pointer transition-colors" title="Remove staff">
                                            <Trash2 className="w-4 h-4 text-red-400 hover:text-red-600" />
                                        </button>
                                    </div>
                                </div>

                                {/* Inline Edit Permissions */}
                                {editingPerms === s.id && (
                                    <div className="mt-3 pt-3 border-t border-[var(--color-border)]">
                                        <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-2 flex items-center gap-1">
                                            <Shield className="w-3 h-3" /> Edit Permissions
                                        </p>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                                            {['inbox', 'bookings', 'forms', 'inventory'].map(perm => (
                                                <label key={perm} className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-all text-sm capitalize ${editPerms[perm] ? 'bg-indigo-50 border border-indigo-200' : 'bg-gray-50 border border-gray-100'}`}>
                                                    <input type="checkbox" checked={editPerms[perm] || false} onChange={() => setEditPerms((p: any) => ({ ...p, [perm]: !p[perm] }))}
                                                        className="rounded accent-indigo-600" />
                                                    {perm}
                                                </label>
                                            ))}
                                        </div>
                                        <div className="flex gap-2 justify-end">
                                            <button onClick={() => setEditingPerms(null)} className="px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:bg-gray-100 rounded-lg cursor-pointer transition-colors">Cancel</button>
                                            <button onClick={() => savePerms(s.id)} disabled={savingPerms}
                                                className="px-3 py-1.5 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-1">
                                                {savingPerms ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-3 h-3" />}
                                                Save
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Pending Invitations */}
            {invitations.length > 0 && (
                <div className="glass-card p-6">
                    <h3 className="font-semibold text-[var(--color-text)] mb-4 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-[var(--color-warning)]" /> Pending Invitations
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">{invitations.length}</span>
                    </h3>
                    <div className="space-y-2">
                        {invitations.map((inv: any) => (
                            <div key={inv.id} className="flex items-center gap-4 p-4 bg-[var(--color-surface-secondary)] rounded-xl">
                                <Mail className="w-5 h-5 text-[var(--color-text-secondary)]" />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-[var(--color-text)]">{inv.email}</p>
                                    <p className="text-xs text-[var(--color-text-muted)]">Expires {new Date(inv.expiresAt).toLocaleDateString()}</p>
                                </div>
                                <button onClick={() => copyLink(inv.token)} className="p-2 rounded-lg hover:bg-[var(--color-surface)] border border-[var(--color-border)] cursor-pointer transition-colors">
                                    {copied === inv.token ? <Check className="w-4 h-4 text-[var(--color-success)]" /> : <Copy className="w-4 h-4 text-[var(--color-text-secondary)]" />}
                                </button>
                                <button onClick={() => revokeInvite(inv.id)} className="p-2 rounded-lg hover:bg-red-50 cursor-pointer transition-colors">
                                    <Trash2 className="w-4 h-4 text-[var(--color-danger)]" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in">
                    <div className="glass-card p-6 w-full max-w-sm mx-4 animate-slide-in-up">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-[var(--color-text)]">Remove Staff Member</h3>
                                <p className="text-xs text-[var(--color-text-secondary)]">This action cannot be undone</p>
                            </div>
                        </div>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
                            Are you sure you want to remove <strong>{staff.find(s => s.id === deleteConfirm)?.name}</strong>? They will lose access to this workspace.
                        </p>
                        <div className="flex gap-2 justify-end">
                            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-gray-100 rounded-xl cursor-pointer transition-colors">Cancel</button>
                            <button onClick={() => deleteStaff(deleteConfirm)} disabled={deleting}
                                className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-xl cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-1.5">
                                {deleting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                Remove
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Invite Modal */}
            {showInvite && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in">
                    <div className="glass-card p-6 w-full max-w-md mx-4 animate-slide-in-up">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-[var(--color-text)]">Invite Staff Member</h3>
                            <button onClick={() => setShowInvite(false)} className="p-1 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer"><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={sendInvite} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Email Address</label>
                                <input type="email" required value={inviteForm.email} onChange={(e) => setInviteForm(p => ({ ...p, email: e.target.value }))}
                                    className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-[var(--color-primary)] text-[var(--color-text)]" placeholder="staff@business.com" />
                                {inviteError && <p className="text-xs text-[var(--color-danger)] mt-1">{inviteError}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
                                    <Shield className="w-4 h-4 inline mr-1" /> Permissions
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.entries(inviteForm.permissions).map(([key, val]) => (
                                        <label key={key} className={`flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-all ${val ? 'bg-indigo-50 border border-indigo-200' : 'bg-[var(--color-surface-secondary)] border border-transparent'}`}>
                                            <input type="checkbox" checked={val} onChange={() => togglePerm(key)} className="rounded accent-[var(--color-primary)]" />
                                            <span className="text-sm text-[var(--color-text)] capitalize">{key}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors cursor-pointer">Send Invitation</button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
