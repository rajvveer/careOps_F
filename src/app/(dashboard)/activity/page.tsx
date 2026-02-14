'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { useToast, getErrorMsg } from '@/components/Toast';
import {
    Activity, ChevronLeft, ChevronRight, Search,
    Mail, MessageSquare, Bell, CheckCircle2, XCircle,
    CalendarCheck, FileText, Package, UserPlus, Shield, Send, RefreshCw,
    LogIn, UserMinus, ChevronDown, AlertTriangle, Clock, Filter,
    Eye, Copy
} from 'lucide-react';
import React from 'react';

/* ─── Action metadata ─── */
const ACTION_META: Record<string, { icon: any; color: string; bg: string; label: string; category: string }> = {
    'email.sent': { icon: Mail, color: '#6366f1', bg: '#eef2ff', label: 'Email Sent', category: 'Messages' },
    'email.received': { icon: Mail, color: '#8b5cf6', bg: '#f5f3ff', label: 'Email Received', category: 'Messages' },
    'whatsapp.sent': { icon: Send, color: '#22c55e', bg: '#f0fdf4', label: 'WhatsApp Sent', category: 'Messages' },
    'whatsapp.received': { icon: MessageSquare, color: '#16a34a', bg: '#f0fdf4', label: 'WhatsApp Received', category: 'Messages' },
    'booking.confirmed': { icon: CalendarCheck, color: '#0ea5e9', bg: '#f0f9ff', label: 'Booking Confirmed', category: 'Bookings' },
    'booking.cancelled': { icon: XCircle, color: '#ef4444', bg: '#fef2f2', label: 'Booking Cancelled', category: 'Bookings' },
    'booking.completed': { icon: CheckCircle2, color: '#10b981', bg: '#ecfdf5', label: 'Booking Completed', category: 'Bookings' },
    'booking.no_show': { icon: AlertTriangle, color: '#f59e0b', bg: '#fffbeb', label: 'No-Show', category: 'Bookings' },
    'form.submitted': { icon: FileText, color: '#f97316', bg: '#fff7ed', label: 'Form Submitted', category: 'Forms' },
    'form.overdue': { icon: Clock, color: '#ef4444', bg: '#fef2f2', label: 'Form Overdue', category: 'Forms' },
    'inventory.low': { icon: Package, color: '#ef4444', bg: '#fef2f2', label: 'Low Inventory', category: 'Inventory' },
    'inventory.updated': { icon: Package, color: '#14b8a6', bg: '#f0fdfa', label: 'Inventory Updated', category: 'Inventory' },
    'contact.created': { icon: UserPlus, color: '#6366f1', bg: '#eef2ff', label: 'New Contact', category: 'Contacts' },
    'staff.joined': { icon: UserPlus, color: '#8b5cf6', bg: '#f5f3ff', label: 'Staff Joined', category: 'Staff' },
    'staff.login': { icon: LogIn, color: '#64748b', bg: '#f8fafc', label: 'Staff Login', category: 'Staff' },
    'alert.created': { icon: Bell, color: '#f59e0b', bg: '#fffbeb', label: 'Alert Created', category: 'Alerts' },
    'automation.triggered': { icon: RefreshCw, color: '#0ea5e9', bg: '#f0f9ff', label: 'Automation', category: 'System' },
};

const STATUS_DOT: Record<string, string> = {
    success: 'bg-emerald-500',
    error: 'bg-red-500',
    warning: 'bg-amber-500',
    info: 'bg-blue-500',
    pending: 'bg-gray-400',
};

function relTime(d: string) {
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const days = Math.floor(h / 24);
    return days === 1 ? 'Yesterday' : `${days}d ago`;
}

function formatDate(d: string) {
    return new Date(d).toLocaleString('en-US', {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
    });
}

type Log = {
    id: string;
    event: string;
    action: string;
    status: string;
    details: any;
    createdAt: string;
};

export default function ActivityPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [logs, setLogs] = useState<Log[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    useEffect(() => { load(); }, [page, search, statusFilter]);

    const load = async () => {
        setLoading(true);
        try {
            const params: any = { page, limit: 30 };
            if (search) params.search = search;
            if (statusFilter !== 'all') params.status = statusFilter;
            const res = await api.get('/dashboard/activity', { params });
            setLogs(res.data.logs || []);
            setTotalPages(res.data.pagination?.pages || 1);
            setTotal(res.data.pagination?.total || 0);
        } catch (err: any) {
            toast(getErrorMsg(err, 'Failed to load activity'), 'error');
        } finally { setLoading(false); }
    };

    const getMeta = (action: string) =>
        ACTION_META[action] || { icon: Activity, color: '#94a3b8', bg: '#f8fafc', label: action, category: 'System' };

    const copyId = (id: string) => {
        navigator.clipboard.writeText(id);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    // Category filter
    const filtered = categoryFilter === 'all'
        ? logs
        : logs.filter(l => getMeta(l.action).category === categoryFilter);

    // Category counts
    const catCounts = logs.reduce((acc, l) => {
        const cat = getMeta(l.action).category;
        acc[cat] = (acc[cat] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const categories = Object.keys(catCounts).sort();

    return (
        <div className="space-y-4">
            {/* ─── Header + Filters ─── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h1 className="text-lg font-bold text-gray-900">Activity Log</h1>
                    <p className="text-xs text-gray-400 mt-0.5">
                        {total > 0 ? `${total} events` : 'All system events'}
                    </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input
                            value={search}
                            onChange={e => { setSearch(e.target.value); setPage(1); }}
                            placeholder="Search…"
                            className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg bg-white focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400 outline-none transition w-44"
                        />
                    </div>

                    {/* Status filter */}
                    <div className="relative">
                        <select
                            value={statusFilter}
                            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
                            className="appearance-none text-xs border border-gray-200 rounded-lg bg-white pl-2.5 pr-7 py-1.5 focus:ring-1 focus:ring-indigo-400 focus:border-indigo-400 outline-none transition cursor-pointer"
                        >
                            <option value="all">All Status</option>
                            <option value="success">Success</option>
                            <option value="error">Error</option>
                            <option value="warning">Warning</option>
                            <option value="info">Info</option>
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
                    </div>

                    {/* Refresh */}
                    <button
                        onClick={() => load()}
                        className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 hover:text-gray-700 transition cursor-pointer"
                        title="Refresh"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            {/* ─── Category filter pills ─── */}
            {categories.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    <button
                        onClick={() => setCategoryFilter('all')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition whitespace-nowrap cursor-pointer ${categoryFilter === 'all'
                            ? 'bg-gray-900 text-white'
                            : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'
                            }`}
                    >
                        All ({logs.length})
                    </button>
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setCategoryFilter(cat)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition whitespace-nowrap cursor-pointer ${categoryFilter === cat
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'
                                }`}
                        >
                            {cat} ({catCounts[cat]})
                        </button>
                    ))}
                </div>
            )}

            {/* ─── Activity List ─── */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                {loading ? (
                    <div className="p-16 text-center">
                        <div className="w-6 h-6 border-2 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mx-auto" />
                        <p className="text-xs text-gray-400 mt-3">Loading…</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="p-16 text-center">
                        <Activity className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                        <p className="text-sm text-gray-500 font-medium">No activity found</p>
                        <p className="text-xs text-gray-400 mt-1">
                            {search || statusFilter !== 'all' || categoryFilter !== 'all'
                                ? 'Try adjusting your filters'
                                : 'Events will appear here as they happen'}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {filtered.map((log) => {
                            const meta = getMeta(log.action);
                            const IconComp = meta.icon;
                            const isExpanded = expandedId === log.id;
                            const dotColor = STATUS_DOT[log.status] || STATUS_DOT.info;

                            return (
                                <div key={log.id}>
                                    <div
                                        onClick={() => setExpandedId(isExpanded ? null : log.id)}
                                        className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${isExpanded ? 'bg-indigo-50/50' : 'hover:bg-gray-50'
                                            }`}
                                    >
                                        {/* Icon */}
                                        <div
                                            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                                            style={{ backgroundColor: meta.bg, color: meta.color }}
                                        >
                                            <IconComp className="w-4 h-4" />
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium text-gray-900">{meta.label}</span>
                                                <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded font-medium">{meta.category}</span>
                                                <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                                                <span className="text-[10px] text-gray-400">{log.status}</span>
                                            </div>
                                            <p className="text-xs text-gray-500 mt-0.5 truncate">{log.event}</p>
                                        </div>

                                        {/* Time */}
                                        <div className="text-right flex-shrink-0">
                                            <span className="text-[11px] font-medium text-gray-500">{relTime(log.createdAt)}</span>
                                            <p className="text-[10px] text-gray-400">{formatDate(log.createdAt)}</p>
                                        </div>

                                        {/* Expand indicator */}
                                        <ChevronRight className={`w-3.5 h-3.5 text-gray-300 flex-shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                                    </div>

                                    {/* Expanded: full JSON */}
                                    {isExpanded && (
                                        <div className="px-4 pb-4 pt-1 bg-gray-50 border-t border-gray-100">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Full Event Data</span>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); copyId(log.id); }}
                                                    className="text-[10px] text-gray-400 hover:text-gray-600 flex items-center gap-1 cursor-pointer"
                                                >
                                                    {copiedId === log.id ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                                                    {copiedId === log.id ? 'Copied' : 'Copy ID'}
                                                </button>
                                            </div>
                                            <pre className="text-xs text-gray-700 bg-white rounded-lg border border-gray-200 p-3 overflow-x-auto font-mono leading-relaxed whitespace-pre-wrap break-all">
                                                {JSON.stringify({
                                                    id: log.id,
                                                    event: log.event,
                                                    action: log.action,
                                                    status: log.status,
                                                    timestamp: log.createdAt,
                                                    details: log.details
                                                }, null, 2)}
                                            </pre>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ─── Pagination ─── */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 px-4 py-2.5">
                    <p className="text-xs text-gray-500">
                        Page <span className="font-medium text-gray-700">{page}</span> of{' '}
                        <span className="font-medium text-gray-700">{totalPages}</span>
                        <span className="text-gray-300 mx-1.5">·</span>
                        <span className="text-gray-400">{filtered.length} shown</span>
                    </p>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setPage(1)}
                            disabled={page <= 1}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                            First
                        </button>
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page <= 1}
                            className="p-1.5 rounded border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                            <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            className="p-1.5 rounded border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                            <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                            onClick={() => setPage(totalPages)}
                            disabled={page >= totalPages}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                            Last
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
