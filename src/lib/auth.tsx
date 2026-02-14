'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

interface User {
    id: string;
    email: string;
    name: string;
    role: 'OWNER' | 'STAFF';
    workspaceId: string;
    permissions?: {
        inbox: boolean;
        bookings: boolean;
        forms: boolean;
        inventory: boolean;
    };
}

interface Workspace {
    id: string;
    name: string;
    address?: string;
    timezone: string;
    contactEmail?: string;
    isActive: boolean;
    onboardingStep: number;
}

interface AuthContextType {
    user: User | null;
    workspace: Workspace | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}

interface RegisterData {
    email: string;
    password: string;
    name: string;
    businessName: string;
    address?: string;
    timezone?: string;
    contactEmail?: string;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [workspace, setWorkspace] = useState<Workspace | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            refreshUser().finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const refreshUser = async () => {
        try {
            const res = await api.get('/auth/me');
            setUser(res.data.user);
            setWorkspace(res.data.workspace);
        } catch {
            localStorage.removeItem('token');
            setUser(null);
            setWorkspace(null);
        }
    };

    const login = async (email: string, password: string) => {
        const res = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        setWorkspace(res.data.workspace);

        if (res.data.workspace?.isActive) {
            router.push('/analytics');
        } else {
            router.push('/onboarding');
        }
    };

    const register = async (data: RegisterData) => {
        const res = await api.post('/auth/register', data);
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        setWorkspace(res.data.workspace);
        router.push('/onboarding');
    };

    const logout = () => {
        localStorage.removeItem('token');
        setUser(null);
        setWorkspace(null);
        router.push('/login');
    };

    return (
        <AuthContext.Provider value={{ user, workspace, loading, login, register, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
