'use client';
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { X, AlertCircle, CheckCircle2, Info } from 'lucide-react';

type ToastType = 'error' | 'success' | 'info';
interface Toast { id: number; message: string; type: ToastType; }

const ToastCtx = createContext<{ toast: (msg: string, type?: ToastType) => void }>({ toast: () => { } });

export function useToast() { return useContext(ToastCtx); }

let _id = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const toast = useCallback((message: string, type: ToastType = 'error') => {
        const id = ++_id;
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
    }, []);

    const dismiss = (id: number) => setToasts(prev => prev.filter(t => t.id !== id));

    const icons = { error: AlertCircle, success: CheckCircle2, info: Info };
    const colors = {
        error: { bg: '#fef2f2', border: '#fecaca', text: '#991b1b', icon: '#ef4444' },
        success: { bg: '#f0fdf4', border: '#bbf7d0', text: '#166534', icon: '#22c55e' },
        info: { bg: '#eff6ff', border: '#bfdbfe', text: '#1e40af', icon: '#3b82f6' },
    };

    return (
        <ToastCtx.Provider value={{ toast }}>
            {children}
            <div style={{ position: 'fixed', top: 16, right: 16, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 400 }}>
                {toasts.map(t => {
                    const Icon = icons[t.type];
                    const c = colors[t.type];
                    return (
                        <div key={t.id} style={{
                            background: c.bg, border: `1px solid ${c.border}`, borderRadius: 12,
                            padding: '12px 16px', display: 'flex', alignItems: 'flex-start', gap: 10,
                            boxShadow: '0 4px 12px rgba(0,0,0,0.08)', animation: 'slideIn 0.3s ease-out',
                        }}>
                            <Icon style={{ width: 18, height: 18, color: c.icon, flexShrink: 0, marginTop: 1 }} />
                            <p style={{ fontSize: 13, color: c.text, lineHeight: 1.4, flex: 1, margin: 0 }}>{t.message}</p>
                            <button onClick={() => dismiss(t.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                                <X style={{ width: 14, height: 14, color: c.text, opacity: 0.5 }} />
                            </button>
                        </div>
                    );
                })}
            </div>
            <style>{`@keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }`}</style>
        </ToastCtx.Provider>
    );
}

/** Extract error message from Axios error or fallback */
export function getErrorMsg(err: any, fallback = 'Something went wrong'): string {
    return err?.response?.data?.error || err?.response?.data?.message || err?.message || fallback;
}
