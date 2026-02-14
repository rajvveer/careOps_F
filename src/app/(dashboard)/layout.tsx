'use client';
import { useAuth } from '@/lib/auth';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/lib/api';
import {
    LayoutDashboard, MessageSquare, Calendar, FileText,
    Package, Users, Settings, LogOut, Menu, X, BarChart3, Activity
} from 'lucide-react';
import AiChatWidget from '@/components/AiChatWidget';
import NotificationsDropdown from '@/components/NotificationsDropdown';

const navItems = [
    { href: '/analytics', icon: BarChart3, label: 'Analytics', permission: null },
    { href: '/inbox', icon: MessageSquare, label: 'Inbox', permission: 'inbox' },
    { href: '/bookings', icon: Calendar, label: 'Bookings', permission: 'bookings' },
    { href: '/forms', icon: FileText, label: 'Forms', permission: 'forms' },
    { href: '/inventory', icon: Package, label: 'Inventory', permission: 'inventory' },
    { href: '/activity', icon: Activity, label: 'Activity', permission: null },
    { href: '/staff', icon: Users, label: 'Staff', permission: null, ownerOnly: true },
    { href: '/settings', icon: Settings, label: 'Settings', permission: null, ownerOnly: true },
];


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, workspace, loading, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [unreadInbox, setUnreadInbox] = useState(0);

    useEffect(() => {
        if (!loading && !user) router.push('/login');
        if (!loading && user && workspace && !workspace.isActive && !pathname.startsWith('/onboarding')) router.push('/onboarding');
    }, [user, workspace, loading, pathname, router]);

    // Fetch unread conversation count for sidebar badge
    useEffect(() => {
        if (!user || !workspace?.isActive) return;
        const fetchUnread = () => {
            api.get('/dashboard').then(res => {
                setUnreadInbox(res.data?.leads?.unansweredMessages || 0);
            }).catch(() => { });
        };
        fetchUnread();
        const interval = setInterval(fetchUnread, 30000); // refresh every 30s
        return () => clearInterval(interval);
    }, [user, workspace]);

    // Close sidebar on route change (mobile)
    useEffect(() => { setSidebarOpen(false); }, [pathname]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-10 h-10 border-3 border-indigo-200 border-t-indigo-500 rounded-full animate-spin"></div>
                    <p className="text-gray-400 text-sm">Loading...</p>
                </div>
            </div>
        );
    }

    if (!user) return null;

    const filteredNav = navItems.filter(item => {
        if (item.ownerOnly && user.role !== 'OWNER') return false;
        if (item.permission && user.role === 'STAFF' && user.permissions) {
            return user.permissions[item.permission as keyof typeof user.permissions];
        }
        return true;
    });

    const SidebarContent = () => (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className="px-5 py-5">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center">
                        <LayoutDashboard className="w-[18px] h-[18px] text-white" />
                    </div>
                    <div>
                        <h1 className="font-bold text-[15px] leading-tight text-gray-900 tracking-tight">CareOps</h1>
                        <p className="text-[11px] text-gray-400 truncate max-w-[140px]">{workspace?.name}</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 pt-2 pb-4 overflow-y-auto">
                <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-300">Menu</p>
                <div className="space-y-0.5">
                    {filteredNav.map((item) => {
                        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                        return (
                            <Link key={item.href} href={item.href}
                                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all group relative
                                    ${isActive
                                        ? 'bg-indigo-50 text-indigo-700'
                                        : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'
                                    }`}>
                                <item.icon className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                                <span>{item.label}</span>
                                {item.label === 'Inbox' && unreadInbox > 0 && (
                                    <span className="ml-auto min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                        {unreadInbox > 99 ? '99+' : unreadInbox}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* User */}
            <div className="px-3 py-3 border-t border-gray-100 mt-auto">
                <div className="flex items-center gap-3 px-2 py-2 rounded-lg">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">
                        {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate leading-tight">{user.name}</p>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider">{user.role}</p>
                    </div>
                    <button onClick={logout} className="p-1.5 rounded-md hover:bg-gray-100 transition-colors cursor-pointer" title="Logout">
                        <LogOut className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen flex bg-gray-50">
            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar — Desktop */}
            <aside className="hidden lg:flex w-[240px] bg-white border-r border-gray-100 flex-col fixed h-full z-30">
                <SidebarContent />
            </aside>

            {/* Sidebar — Mobile */}
            <aside className={`fixed inset-y-0 left-0 w-[260px] bg-white flex flex-col z-50 shadow-2xl transform transition-transform duration-200 ease-out lg:hidden ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}>
                <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 p-1.5 rounded-md hover:bg-gray-100 cursor-pointer z-10">
                    <X className="w-5 h-5 text-gray-400" />
                </button>
                <SidebarContent />
            </aside>

            {/* Main Content */}
            <main className="flex-1 lg:ml-[240px] min-w-0">
                {/* Top Bar */}
                <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-xl border-b border-gray-100 px-4 sm:px-6 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer lg:hidden">
                            <Menu className="w-5 h-5 text-gray-600" />
                        </button>
                        <h2 className="text-base sm:text-lg font-semibold text-gray-800 capitalize">
                            {pathname.split('/')[1] || 'Dashboard'}
                        </h2>
                    </div>
                    <div className="flex items-center gap-2">
                        <NotificationsDropdown />
                    </div>
                </header>

                {/* Page Content */}
                <div className="p-4 sm:p-6">
                    {children}
                </div>
            </main>

            {/* AI Chat Widget */}
            <AiChatWidget />
        </div>
    );
}
