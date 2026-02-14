'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import {
    BarChart3, TrendingUp, DollarSign, Users, Calendar, ArrowUpRight, ArrowDownRight,
    Download, Loader2, PieChart, Activity, Clock, FileText, Package, Sparkles,
    RefreshCw, MessageSquare, UserPlus, Plus, AlertTriangle, Bell, ShieldAlert, CheckCircle
} from 'lucide-react';
import Link from 'next/link';

interface AnalyticsData {
    bookingsByDay: { date: string; count: number }[];
    revenueByDay: { date: string; revenue: number }[];
    dayOfWeek: { day: string; count: number }[];
    statusBreakdown: { status: string; count: number }[];
    topServices: { name: string; bookings: number; revenue: number }[];
    summary: {
        totalBookings: number; totalRevenue: number;
        thisWeekBookings: number; thisWeekRevenue: number; growthPct: number;
        newContacts: number; newConversations: number; totalForms: number;
        inventoryItems: number; lowStock: number;
    };
}

interface WeeklyReport {
    bookings: number; bookingGrowth: number; revenue: number;
    completed: number; noShows: number; newContacts: number;
    contactGrowth: number; openConversations: number;
    pendingForms: number; overdueForms: number; lowStockItems: number;
    aiSummary: string;
}

// ── SVG Line/Area Chart ──
function AreaChart({ data, dataKey, color, height = 160 }: { data: { label: string; value: number }[]; dataKey: string; color: string; height?: number }) {
    if (!data.length) return <div className="flex items-center justify-center text-sm text-gray-300" style={{ height }}>No data</div>;
    const max = Math.max(...data.map(d => d.value), 1);
    const w = 600; const h = height;
    const pad = 30;
    const plotW = w - pad * 2; const plotH = h - pad * 2;
    const divisor = data.length > 1 ? data.length - 1 : 1;
    const points = data.map((d, i) => ({
        x: pad + (i / divisor) * plotW,
        y: pad + plotH - (d.value / max) * plotH
    }));
    const line = points.map(p => `${p.x},${p.y}`).join(' ');
    const area = `${pad},${pad + plotH} ${line} ${pad + plotW},${pad + plotH}`;

    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full" preserveAspectRatio="none" style={{ height }}>
            <defs>
                <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={color} stopOpacity="0.02" />
                </linearGradient>
            </defs>
            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map(pct => (
                <line key={pct} x1={pad} y1={pad + plotH * (1 - pct)} x2={w - pad} y2={pad + plotH * (1 - pct)}
                    stroke="#f3f4f6" strokeWidth="1" />
            ))}
            <polygon points={area} fill={`url(#grad-${dataKey})`} />
            <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Dots on last 7 points */}
            {points.slice(-7).map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="3" fill="white" stroke={color} strokeWidth="2" />
            ))}
            {/* X labels */}
            {data.filter((_, i) => i % Math.max(1, Math.floor(data.length / 7)) === 0).map((d, i) => {
                const idx = data.indexOf(d);
                const x = pad + (idx / divisor) * plotW;
                return <text key={i} x={x} y={h - 4} textAnchor="middle" fill="#9ca3af" fontSize="9" fontWeight="500">{d.label}</text>;
            })}
        </svg>
    );
}

// ── Horizontal Bar ──
function HBarChart({ data }: { data: { label: string; value: number; color: string }[] }) {
    const max = Math.max(...data.map(d => d.value), 1);
    return (
        <div className="space-y-3">
            {data.map(d => (
                <div key={d.label}>
                    <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-600 font-medium">{d.label}</span>
                        <span className="text-gray-900 font-bold">{d.value}</span>
                    </div>
                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-1000 ease-out"
                            style={{ width: `${Math.max((d.value / max) * 100, 3)}%`, background: d.color }} />
                    </div>
                </div>
            ))}
        </div>
    );
}

// ── Donut ──
function DonutChart({ segments, centerValue, centerLabel }: { segments: { value: number; color: string; label: string }[]; centerValue: string; centerLabel: string }) {
    const total = segments.reduce((s, d) => s + d.value, 0) || 1;
    const r = 40; const c = 2 * Math.PI * r; let offset = 0;
    return (
        <div className="flex flex-col items-center">
            <svg width="130" height="130" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r={r} fill="none" stroke="#f3f4f6" strokeWidth="14" />
                {segments.map((seg, i) => {
                    const pct = seg.value / total;
                    const dash = pct * c;
                    const o = offset; offset += dash;
                    return pct > 0 ? <circle key={i} cx="50" cy="50" r={r} fill="none" stroke={seg.color} strokeWidth="14"
                        strokeDasharray={`${dash} ${c - dash}`} strokeDashoffset={-o} strokeLinecap="round"
                        transform="rotate(-90 50 50)" style={{ transition: 'all 1s cubic-bezier(.4,0,.2,1)' }} /> : null;
                })}
                <text x="50" y="46" textAnchor="middle" dominantBaseline="central" fill="#111827" fontSize="18" fontWeight="800">{centerValue}</text>
                <text x="50" y="60" textAnchor="middle" dominantBaseline="central" fill="#9ca3af" fontSize="8" fontWeight="500">{centerLabel}</text>
            </svg>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
                {segments.map((seg, i) => (
                    <div key={i} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: seg.color }} />
                        <span className="text-[11px] text-gray-500">{seg.label} <strong className="text-gray-700">{seg.value}</strong></span>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Stat Card ──
function MetricCard({ icon: Icon, label, value, sub, accent, change }: {
    icon: any; label: string; value: string | number; sub?: string; accent: string; change?: number
}) {
    return (
        <div className="bg-white rounded-2xl p-5 border border-gray-100 relative overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
            <div className="absolute left-0 top-0 bottom-0 w-1 rounded-r-full" style={{ background: accent }} />
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
                    <p className="text-2xl font-extrabold text-gray-900 mt-1">{value}</p>
                    {change !== undefined && (
                        <div className={`flex items-center gap-1 mt-1 text-xs font-semibold ${change >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                            {change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                            {Math.abs(change)}% vs last week
                        </div>
                    )}
                    {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
                </div>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center opacity-80" style={{ background: `${accent}15` }}>
                    <Icon className="w-5 h-5" style={{ color: accent }} />
                </div>
            </div>
        </div>
    );
}

export default function AnalyticsPage() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [report, setReport] = useState<WeeklyReport | null>(null);
    const [alerts, setAlerts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState('');
    const [refreshCountdown, setRefreshCountdown] = useState(60);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const loadAnalytics = async () => {
        const [analytics, weekly, dashboard] = await Promise.all([
            api.get('/dashboard/analytics'),
            api.get('/dashboard/weekly-report').catch(() => ({ data: null })),
            api.get('/dashboard').catch(() => ({ data: null }))
        ]);
        setData(analytics.data);
        setReport(weekly.data);
        if (dashboard.data?.alerts?.recent) setAlerts(dashboard.data.alerts.recent);
    };

    useEffect(() => {
        loadAnalytics().catch(() => { }).finally(() => setLoading(false));
    }, []);

    // Auto-refresh every 60 seconds
    useEffect(() => {
        const timer = setInterval(() => {
            setRefreshCountdown(prev => {
                if (prev <= 1) {
                    setIsRefreshing(true);
                    loadAnalytics().finally(() => {
                        setIsRefreshing(false);
                    });
                    return 60;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const handleExport = async (type: string) => {
        setExporting(type);
        try {
            const res = await api.get(`/dashboard/export/${type}`, { responseType: 'blob' });
            const blob = new Blob([res.data], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = `${type}.csv`; a.click();
            URL.revokeObjectURL(url);
        } catch { }
        setExporting('');
    };

    if (loading) return (
        <div className="flex items-center justify-center py-32">
            <div className="flex flex-col items-center gap-3">
                <div className="w-10 h-10 border-[3px] border-gray-200 border-t-indigo-500 rounded-full animate-spin" />
                <p className="text-sm text-gray-400">Loading analytics...</p>
            </div>
        </div>
    );
    if (!data) return <p className="text-gray-400 text-center py-20">Failed to load analytics.</p>;

    const s = data.summary;
    const statusColors: Record<string, string> = { CONFIRMED: '#6366f1', COMPLETED: '#10b981', CANCELLED: '#f59e0b', NO_SHOW: '#ef4444' };

    // Prepare chart data
    const bookingsChart = data.bookingsByDay.map(d => ({ label: d.date.slice(5), value: d.count }));
    const revenueChart = data.revenueByDay.map(d => ({ label: d.date.slice(5), value: d.revenue }));

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
                        <BarChart3 className="w-6 h-6 text-indigo-500" /> Analytics
                    </h1>
                    <p className="text-sm text-gray-400 mt-0.5">Last 30 days performance overview</p>
                </div>
                <div className="flex items-center gap-2">
                    {/* Auto-refresh indicator */}
                    <div className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-500">
                        <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
                        <span>{isRefreshing ? 'Refreshing...' : `${refreshCountdown}s`}</span>
                    </div>
                    {['bookings', 'contacts', 'inventory'].map(type => (
                        <button key={type} onClick={() => handleExport(type)} disabled={!!exporting}
                            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium text-gray-600 hover:border-indigo-300 hover:text-indigo-600 transition-all cursor-pointer disabled:opacity-40">
                            {exporting === type ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                            {type.charAt(0).toUpperCase() + type.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* AI Weekly Report Card */}
            {report?.aiSummary && (
                <div className="bg-indigo-50/60 rounded-2xl p-5 border border-indigo-100 relative overflow-hidden">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                                Cara&apos;s Weekly Report
                                <span className="text-[10px] font-medium text-indigo-500 bg-indigo-100 px-2 py-0.5 rounded-full">AI Generated</span>
                            </h3>
                            <p className="text-sm text-gray-600 mt-1 leading-relaxed">{report.aiSummary}</p>
                            <div className="flex flex-wrap gap-4 mt-3">
                                {[
                                    { l: 'Bookings', v: report.bookings, c: report.bookingGrowth },
                                    { l: 'Revenue', v: `$${report.revenue}`, c: undefined },
                                    { l: 'New Contacts', v: report.newContacts, c: report.contactGrowth },
                                    { l: 'No-Shows', v: report.noShows, c: undefined },
                                ].map(item => (
                                    <div key={item.l} className="text-center">
                                        <p className="text-lg font-bold text-gray-900">{item.v}</p>
                                        <p className="text-[10px] text-gray-400">{item.l}</p>
                                        {item.c !== undefined && (
                                            <p className={`text-[10px] font-semibold ${item.c >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                                {item.c >= 0 ? '+' : ''}{item.c}%
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Metric Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard icon={Calendar} label="Total Bookings" value={s.totalBookings} accent="#6366f1" change={s.growthPct} sub={`${s.thisWeekBookings} this week`} />
                <MetricCard icon={DollarSign} label="Revenue" value={`$${s.totalRevenue.toLocaleString()}`} accent="#10b981" sub={`$${s.thisWeekRevenue} this week`} />
                <MetricCard icon={Users} label="New Contacts" value={s.newContacts} accent="#06b6d4" sub="Last 30 days" />
                <MetricCard icon={Package} label="Inventory" value={s.inventoryItems} accent={s.lowStock > 0 ? '#ef4444' : '#10b981'} sub={s.lowStock > 0 ? `${s.lowStock} low stock` : 'All stocked'} />
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Quick Actions</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Link href="/bookings" className="flex items-center gap-3 p-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 transition-colors group cursor-pointer">
                        <div className="w-9 h-9 bg-indigo-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                            <Plus className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-800">New Booking</p>
                            <p className="text-[10px] text-gray-500">Create a service</p>
                        </div>
                    </Link>
                    <Link href="/staff" className="flex items-center gap-3 p-3 rounded-xl bg-cyan-50 hover:bg-cyan-100 transition-colors group cursor-pointer">
                        <div className="w-9 h-9 bg-cyan-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                            <UserPlus className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-800">Invite Staff</p>
                            <p className="text-[10px] text-gray-500">Add team members</p>
                        </div>
                    </Link>
                    <Link href="/inbox" className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 transition-colors group cursor-pointer">
                        <div className="w-9 h-9 bg-emerald-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                            <MessageSquare className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-800">View Inbox</p>
                            <p className="text-[10px] text-gray-500">Check messages</p>
                        </div>
                    </Link>
                    <Link href="/activity" className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 hover:bg-amber-100 transition-colors group cursor-pointer">
                        <div className="w-9 h-9 bg-amber-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                            <Activity className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-800">Activity Log</p>
                            <p className="text-[10px] text-gray-500">View audit trail</p>
                        </div>
                    </Link>
                </div>
            </div>
            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Bookings Over Time */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-indigo-500" />
                            <h3 className="font-bold text-gray-900 text-sm">Bookings Trend</h3>
                        </div>
                        <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-1 rounded-full">30 days</span>
                    </div>
                    <AreaChart data={bookingsChart} dataKey="bookings" color="#6366f1" />
                </div>

                {/* Revenue Over Time */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <DollarSign className="w-4 h-4 text-emerald-500" />
                            <h3 className="font-bold text-gray-900 text-sm">Revenue Trend</h3>
                        </div>
                        <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-1 rounded-full">30 days</span>
                    </div>
                    <AreaChart data={revenueChart} dataKey="revenue" color="#10b981" />
                </div>
            </div>

            {/* Second Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Busiest Days */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <h3 className="font-bold text-gray-900 text-sm">Busiest Days</h3>
                    </div>
                    <HBarChart data={data.dayOfWeek.map((d, i) => ({
                        label: d.day,
                        value: d.count,
                        color: ['#f59e0b', '#6366f1', '#06b6d4', '#8b5cf6', '#10b981', '#ec4899', '#ef4444'][i]
                    }))} />
                </div>

                {/* Status Breakdown */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col items-center justify-center">
                    <div className="flex items-center gap-2 mb-4 self-start">
                        <PieChart className="w-4 h-4 text-violet-500" />
                        <h3 className="font-bold text-gray-900 text-sm">Booking Status</h3>
                    </div>
                    <DonutChart
                        centerValue={String(data.statusBreakdown.reduce((s, d) => s + d.count, 0))}
                        centerLabel="total"
                        segments={data.statusBreakdown.map(d => ({
                            value: d.count,
                            color: statusColors[d.status] || '#9ca3af',
                            label: d.status.charAt(0) + d.status.slice(1).toLowerCase().replace('_', ' ')
                        }))}
                    />
                </div>

                {/* Top Services */}
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Activity className="w-4 h-4 text-indigo-500" />
                        <h3 className="font-bold text-gray-900 text-sm">Top Services</h3>
                    </div>
                    {data.topServices.length === 0 ? (
                        <p className="text-sm text-gray-300 text-center py-8">No services yet</p>
                    ) : (
                        <div className="space-y-3">
                            {data.topServices.map((svc, i) => (
                                <div key={svc.name} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                                        style={{ background: ['#6366f1', '#06b6d4', '#8b5cf6', '#10b981', '#f59e0b'][i % 5] }}>
                                        {i + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-800 truncate">{svc.name}</p>
                                        <p className="text-[10px] text-gray-400">{svc.bookings} bookings</p>
                                    </div>
                                    <span className="text-xs font-bold text-emerald-600">${svc.revenue}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                    { icon: FileText, label: 'Forms', value: s.totalForms, color: '#f59e0b' },
                    { icon: Users, label: 'Conversations', value: s.newConversations, color: '#06b6d4' },
                    { icon: Package, label: 'Low Stock', value: s.lowStock, color: '#ef4444' },
                    { icon: Calendar, label: 'This Week', value: s.thisWeekBookings, color: '#6366f1' },
                ].map(item => (
                    <div key={item.label} className="bg-white rounded-2xl border border-gray-100 p-4 text-center hover:shadow-md transition-all">
                        <div className="w-9 h-9 rounded-xl mx-auto flex items-center justify-center mb-2" style={{ background: `${item.color}15` }}>
                            <item.icon className="w-4 h-4" style={{ color: item.color }} />
                        </div>
                        <p className="text-xl font-extrabold text-gray-900">{item.value}</p>
                        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mt-0.5">{item.label}</p>
                    </div>
                ))}
            </div>

            {/* Active Alerts Section */}
            {(s.lowStock > 0 || alerts.length > 0) && (
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Bell className="w-4 h-4 text-red-500" />
                        <h3 className="font-bold text-gray-900 text-sm">Active Alerts</h3>
                        {s.lowStock > 0 && (
                            <span className="text-[10px] font-semibold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">{s.lowStock} urgent</span>
                        )}
                    </div>
                    <div className="space-y-2">
                        {/* Low Stock Alert */}
                        {s.lowStock > 0 && (
                            <Link href="/inventory" className="flex items-center gap-3 p-3 rounded-xl bg-red-50 border border-red-100 hover:bg-red-100 transition-colors group">
                                <div className="w-9 h-9 bg-red-500 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <AlertTriangle className="w-4 h-4 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-red-800">{s.lowStock} item{s.lowStock > 1 ? 's' : ''} running low on stock</p>
                                    <p className="text-xs text-red-600 mt-0.5">Check inventory and reorder to avoid disruptions</p>
                                </div>
                                <ArrowUpRight className="w-4 h-4 text-red-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                            </Link>
                        )}
                        {/* Recent Alerts */}
                        {alerts.slice(0, 5).map((alert: any) => {
                            const iconMap: Record<string, any> = {
                                LOW_INVENTORY: { icon: Package, color: '#ef4444', bg: '#fef2f2' },
                                UNCONFIRMED_BOOKING: { icon: Calendar, color: '#f59e0b', bg: '#fffbeb' },
                                MISSED_MESSAGE: { icon: MessageSquare, color: '#06b6d4', bg: '#ecfeff' },
                                OVERDUE_FORM: { icon: FileText, color: '#8b5cf6', bg: '#f5f3ff' },
                                STAFF_LOGIN: { icon: ShieldAlert, color: '#10b981', bg: '#ecfdf5' },
                                STAFF_JOINED: { icon: UserPlus, color: '#6366f1', bg: '#eef2ff' },
                                SYSTEM: { icon: Bell, color: '#6b7280', bg: '#f9fafb' },
                            };
                            const cfg = iconMap[alert.type] || iconMap.SYSTEM;
                            const Icon = cfg.icon;
                            return (
                                <Link key={alert.id} href={alert.link || '/activity'}
                                    className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors group">
                                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: cfg.bg }}>
                                        <Icon className="w-4 h-4" style={{ color: cfg.color }} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-gray-700 truncate">{alert.message}</p>
                                        <p className="text-[10px] text-gray-400 mt-0.5">{new Date(alert.createdAt).toLocaleString()}</p>
                                    </div>
                                    {!alert.isRead && <div className="w-2 h-2 bg-indigo-500 rounded-full flex-shrink-0" />}
                                </Link>
                            );
                        })}
                    </div>
                    {alerts.length > 5 && (
                        <Link href="/activity" className="block text-center text-xs text-indigo-500 font-semibold mt-3 hover:underline">View all alerts →</Link>
                    )}
                </div>
            )}
        </div>
    );
}
