'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2, Calendar, ArrowRight, XCircle } from 'lucide-react';

function CalendarConnectedContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const isError = searchParams.get('error') === 'true';
    const from = searchParams.get('from') || 'settings';
    const [countdown, setCountdown] = useState(5);

    useEffect(() => {
        const timer = setInterval(() => {
            setCountdown(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    router.push(from === 'onboarding' ? '/onboarding' : '/settings');
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [from, router]);

    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm max-w-md w-full p-8 text-center">
                {isError ? (
                    <>
                        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
                            <XCircle className="w-8 h-8 text-red-500" />
                        </div>
                        <h1 className="text-xl font-bold text-gray-900 mb-2">Connection Failed</h1>
                        <p className="text-sm text-gray-500 mb-6">
                            Something went wrong while connecting your Google Calendar. Please try again from the settings page.
                        </p>
                    </>
                ) : (
                    <>
                        <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-5">
                            <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                        </div>
                        <h1 className="text-xl font-bold text-gray-900 mb-2">Google Calendar Connected!</h1>
                        <p className="text-sm text-gray-500 mb-2">
                            Your Google Calendar has been successfully linked to CareOps.
                        </p>
                        <p className="text-xs text-gray-400 mb-6">
                            New bookings will automatically appear in your Google Calendar.
                        </p>
                        <div className="flex items-center justify-center gap-2 text-sm text-indigo-600 bg-indigo-50 rounded-lg px-4 py-3 mb-6">
                            <Calendar className="w-4 h-4" />
                            <span className="font-medium">Syncing is now active</span>
                        </div>
                    </>
                )}

                <button
                    onClick={() => router.push(from === 'onboarding' ? '/onboarding' : '/settings')}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition cursor-pointer"
                >
                    Continue
                    <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[11px] text-gray-400 mt-3">
                    Redirecting in {countdown}s…
                </p>
            </div>
        </div>
    );
}

export default function CalendarConnectedPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-indigo-200 border-t-indigo-500 rounded-full animate-spin" />
            </div>
        }>
            <CalendarConnectedContent />
        </Suspense>
    );
}
