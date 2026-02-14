'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DashboardRedirect() {
    const router = useRouter();
    useEffect(() => { router.replace('/analytics'); }, [router]);
    return (
        <div className="flex items-center justify-center py-32">
            <div className="w-10 h-10 border-[3px] border-gray-200 border-t-indigo-500 rounded-full animate-spin" />
        </div>
    );
}
