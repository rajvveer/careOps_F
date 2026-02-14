'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useToast, getErrorMsg } from '@/components/Toast';
import {
    Bell, X, Check, CheckCheck, AlertTriangle, Package, Calendar,
    MessageSquare, Info, Clock, ShieldAlert, Loader2, LogIn, UserPlus,
    FileText, Activity
} from 'lucide-react';

interface Alert {
    id: string;
    message: string;
    type: string;
    link?: string;
    isRead: boolean;
    createdAt: string;
}

const alertIcon = (type: string) => {
    switch (type) {
        case 'LOW_INVENTORY': return { icon: Package, color: 'text-amber-500', bg: 'bg-amber-50' };
        case 'UNCONFIRMED_BOOKING': return { icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50' };
        case 'MISSED_MESSAGE': return { icon: MessageSquare, color: 'text-indigo-500', bg: 'bg-indigo-50' };
        case 'OVERDUE_FORM': return { icon: FileText, color: 'text-red-500', bg: 'bg-red-50' };
        case 'STAFF_LOGIN': return { icon: LogIn, color: 'text-cyan-500', bg: 'bg-cyan-50' };
        case 'STAFF_JOINED': return { icon: UserPlus, color: 'text-emerald-500', bg: 'bg-emerald-50' };
        case 'SYSTEM': return { icon: Info, color: 'text-gray-500', bg: 'bg-gray-50' };
        // Legacy fallbacks
        case 'INVENTORY_LOW': return { icon: Package, color: 'text-amber-500', bg: 'bg-amber-50' };
        case 'BOOKING_NEW': case 'BOOKING': return { icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50' };
        case 'MESSAGE_NEW': case 'MESSAGE': return { icon: MessageSquare, color: 'text-indigo-500', bg: 'bg-indigo-50' };
        case 'FORM_OVERDUE': return { icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-50' };
        case 'SECURITY': return { icon: ShieldAlert, color: 'text-red-500', bg: 'bg-red-50' };
        default: return { icon: Info, color: 'text-gray-500', bg: 'bg-gray-50' };
    }
};

const timeAgo = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
    return new Date(d).toLocaleDateString([], { month: 'short', day: 'numeric' });
};

export default function NotificationsDropdown() {
    const router = useRouter();
    const { toast } = useToast();
    const [open, setOpen] = useState(false);
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    const fetchAlerts = useCallback(async () => {
        try {
            setLoading(true);
            const res = await api.get('/dashboard');
            setAlerts(res.data.alerts?.recent || []);
            setUnreadCount(res.data.alerts?.unreadCount || 0);
        } catch (err: any) {
            toast(getErrorMsg(err, 'Failed to load notifications'), 'error');
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

    // Poll every 30 seconds
    useEffect(() => {
        const i = setInterval(fetchAlerts, 30000);
        return () => clearInterval(i);
    }, [fetchAlerts]);

    // Close on click outside
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const markRead = async (id: string) => {
        try {
            await api.patch(`/dashboard/alerts/${id}/read`);
            setAlerts(prev => prev.map(a => a.id === id ? { ...a, isRead: true } : a));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (err: any) {
            toast(getErrorMsg(err, 'Failed to mark as read'), 'error');
        }
    };

    const markAllRead = async () => {
        try {
            await api.patch('/dashboard/alerts/read-all');
            setAlerts(prev => prev.map(a => ({ ...a, isRead: true })));
            setUnreadCount(0);
        } catch (err: any) {
            toast(getErrorMsg(err, 'Failed to mark all as read'), 'error');
        }
    };

    const handleAlertClick = (alert: Alert) => {
        if (!alert.isRead) markRead(alert.id);
        if (alert.link) {
            setOpen(false);
            router.push(alert.link);
        }
    };

    return (
        <div className="relative" ref={ref}>
            {/* Bell Button */}
            <button
                onClick={() => { setOpen(!open); if (!open) fetchAlerts(); }}
                className="p-2 rounded-xl hover:bg-gray-100 transition-colors relative cursor-pointer group"
            >
                <Bell className={`w-5 h-5 transition-colors ${unreadCount > 0 ? 'text-gray-700' : 'text-gray-400'}`} />
                {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 border-2 border-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown Panel */}
            {open && (
                <div className="absolute right-0 top-full mt-2 w-[380px] max-h-[480px] bg-white rounded-2xl shadow-2xl shadow-gray-200/60 border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2"
                    style={{ animation: 'fadeSlideIn 0.15s ease-out' }}>

                    {/* Header */}
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-gray-800">Notifications</h3>
                            {unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded-md">
                                    {unreadCount} new
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1">
                            {unreadCount > 0 && (
                                <button onClick={markAllRead}
                                    className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer">
                                    <CheckCheck className="w-3.5 h-3.5" />
                                    Mark all read
                                </button>
                            )}
                            <button onClick={() => setOpen(false)}
                                className="p-1 rounded-lg hover:bg-gray-200 transition-colors cursor-pointer">
                                <X className="w-4 h-4 text-gray-400" />
                            </button>
                        </div>
                    </div>

                    {/* Alerts List */}
                    <div className="overflow-y-auto max-h-[380px]" style={{ scrollbarWidth: 'thin' }}>
                        {loading && alerts.length === 0 ? (
                            <div className="flex justify-center py-10">
                                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                            </div>
                        ) : alerts.length === 0 ? (
                            <div className="text-center py-12 px-6">
                                <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                                    <Bell className="w-6 h-6 text-gray-200" />
                                </div>
                                <p className="text-sm font-medium text-gray-400">All caught up!</p>
                                <p className="text-xs text-gray-300 mt-1">No notifications right now</p>
                            </div>
                        ) : (
                            alerts.map((alert) => {
                                const { icon: Icon, color, bg } = alertIcon(alert.type);
                                return (
                                    <div key={alert.id}
                                        onClick={() => handleAlertClick(alert)}
                                        className={`flex gap-3 px-4 py-3 border-b border-gray-50 transition-all hover:bg-gray-50 ${alert.link ? 'cursor-pointer' : ''} ${!alert.isRead ? 'bg-indigo-50/30' : ''
                                            }`}>
                                        {/* Icon */}
                                        <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                                            <Icon className={`w-4 h-4 ${color}`} />
                                        </div>
                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-[13px] leading-snug ${!alert.isRead ? 'font-medium text-gray-800' : 'text-gray-600'}`}>
                                                {alert.message}
                                            </p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="flex items-center gap-1 text-[10px] text-gray-400">
                                                    <Clock className="w-3 h-3" />
                                                    {timeAgo(alert.createdAt)}
                                                </span>
                                                <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider bg-gray-100 text-gray-400">
                                                    {alert.type.replace(/_/g, ' ')}
                                                </span>
                                            </div>
                                        </div>
                                        {/* Read button */}
                                        {!alert.isRead && (
                                            <button onClick={(e) => { e.stopPropagation(); markRead(alert.id); }}
                                                className="p-1.5 rounded-lg hover:bg-indigo-100 transition-colors cursor-pointer flex-shrink-0 self-center"
                                                title="Mark as read">
                                                <Check className="w-3.5 h-3.5 text-indigo-500" />
                                            </button>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Footer — View Activity Log */}
                    <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/40">
                        <button
                            onClick={() => { setOpen(false); router.push('/activity'); }}
                            className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-indigo-500 hover:text-indigo-700 transition-colors cursor-pointer py-1"
                        >
                            <Activity className="w-3.5 h-3.5" />
                            View activity log
                        </button>
                    </div>
                </div>
            )}

            {/* Animation keyframes */}
            <style jsx>{`
                @keyframes fadeSlideIn {
                    from { opacity: 0; transform: translateY(-4px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    );
}
