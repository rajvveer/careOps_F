'use client';
import { useEffect, useState, useRef, useCallback, Suspense } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast, getErrorMsg } from '@/components/Toast';
import {
    Building2, Mail, Phone, FileText, Calendar, Package,
    Users, ArrowRight, ArrowLeft, Check, Loader2, CheckCircle2,
    Clock, MapPin, Volume2, VolumeX, Bot, Zap, Copy, Sparkles,
    Shield, Globe, BarChart3, Rocket, ChevronRight, X
} from 'lucide-react';

/* ──────────── 8 Steps ──────────── */
const STEPS = [
    { icon: Building2, title: 'Your Workspace', subtitle: 'Review your business details', color: '#6366f1', emoji: '🏢' },
    { icon: Mail, title: 'Communication', subtitle: 'Connect messaging channels', color: '#3b82f6', emoji: '💬' },
    { icon: Globe, title: 'Contact Form', subtitle: 'Set up your public contact page', color: '#06b6d4', emoji: '🌐' },
    { icon: Calendar, title: 'Bookings', subtitle: 'Create your first service', color: '#8b5cf6', emoji: '📅' },
    { icon: FileText, title: 'Forms', subtitle: 'Intake forms for clients', color: '#10b981', emoji: '📝' },
    { icon: Package, title: 'Inventory', subtitle: 'Track your supplies', color: '#f59e0b', emoji: '📦' },
    { icon: Users, title: 'Team', subtitle: 'Invite your staff', color: '#ec4899', emoji: '👥' },
    { icon: Rocket, title: 'Launch!', subtitle: 'Go live and start growing', color: '#6366f1', emoji: '🚀' },
];
const TOTAL_STEPS = 8;

/* ──────────── AI Choice options ──────────── */
const SERVICE_NAMES = ['Consultation', 'Therapy Session', 'Coaching Call', 'Assessment', 'Follow-Up Visit', 'Group Session', 'Workshop', 'Massage', 'Haircut', 'Skin Treatment'];
const DURATIONS = [15, 30, 45, 60, 90, 120];
const PRICES = [0, 25, 50, 75, 100, 150, 200];
const LOCATIONS = ['In Office', 'Virtual / Online', 'Client\'s Home', 'Outdoor'];
const INVENTORY_ITEMS = ['Exam Gloves', 'Face Masks', 'Bandages', 'Sanitizer', 'Paper Towels', 'Gauze Pads', 'Tissue Paper', 'Massage Oil', 'Shampoo', 'Hair Color'];
const INVENTORY_UNITS = ['units', 'boxes', 'packs', 'bottles', 'pairs', 'rolls'];

/* ──────────── Voice helpers ──────────── */
function getBestVoice(): SpeechSynthesisVoice | null {
    const voices = speechSynthesis.getVoices();
    const preferred = [
        'Google UK English Female', 'Google US English', 'Microsoft Aria Online',
        'Microsoft Jenny Online', 'Samantha', 'Karen', 'Daniel', 'Google UK English Male',
    ];
    for (const name of preferred) {
        const v = voices.find(v => v.name.includes(name));
        if (v) return v;
    }
    const english = voices.filter(v => v.lang.startsWith('en'));
    const female = english.find(v => /female|woman|samantha|karen|zira|hazel|jenny|aria/i.test(v.name));
    return female || english[0] || voices[0] || null;
}

/* ──────────── Chip Component ──────────── */
function Chip({ label, selected, onClick, color }: { label: string; selected: boolean; onClick: () => void; color?: string }) {
    return (
        <button type="button" onClick={onClick}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer border
                ${selected
                    ? 'bg-indigo-500 text-white border-indigo-500 shadow-md shadow-indigo-200 scale-[1.02]'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'}`}>
            {selected && <Check className="w-3.5 h-3.5 inline mr-1.5 -mt-0.5" />}
            {label}
        </button>
    );
}

export default function OnboardingPageWrapper() {
    return <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-500 rounded-full animate-spin" /></div>}><OnboardingPage /></Suspense>;
}

function OnboardingPage() {
    const { workspace, refreshUser } = useAuth();
    const router = useRouter();
    const { toast } = useToast();
    const [mode, setMode] = useState<'choose' | 'normal' | 'ai'>('choose');
    const [step, setStep] = useState(1);
    const [voiceScript, setVoiceScript] = useState('');
    const [speaking, setSpeaking] = useState(false);
    const [loadingVoice, setLoadingVoice] = useState(false);
    const [displayedText, setDisplayedText] = useState('');
    const [voicesLoaded, setVoicesLoaded] = useState(false);
    const typewriterRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

    /* form state */
    const [emailSetup, setEmailSetup] = useState(false);
    const [whatsappSetup, setWhatsappSetup] = useState(false);
    const [calendarConnected, setCalendarConnected] = useState(false);

    // Handle Google Calendar OAuth redirect back to onboarding
    const searchParams = useSearchParams();
    useEffect(() => {
        if (searchParams.get('calendar') === 'connected') {
            setCalendarConnected(true);
            toast('Google Calendar connected!', 'success');
        }
    }, [searchParams]);
    const [loadingEmail, setLoadingEmail] = useState(false);
    const [loadingWhatsapp, setLoadingWhatsapp] = useState(false);
    const [loadingCalendar, setLoadingCalendar] = useState(false);
    const [serviceForm, setServiceForm] = useState({ name: '', duration: 30, price: 0, location: '' });
    const [serviceCreated, setServiceCreated] = useState(false);
    const [loadingService, setLoadingService] = useState(false);
    const [formTemplate, setFormTemplate] = useState({ name: '', fields: [] as { name: string; type: string; required: boolean }[], linkedServiceTypeId: '' });
    const [formCreated, setFormCreated] = useState(false);
    const [onboardingServiceTypes, setOnboardingServiceTypes] = useState<any[]>([]);
    const [loadingForm, setLoadingForm] = useState(false);
    const [inventoryItem, setInventoryItem] = useState({ name: '', quantity: 10, threshold: 3, unit: 'units' });
    const [loadingInventory, setLoadingInventory] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteSent, setInviteSent] = useState(false);
    const [loadingInvite, setLoadingInvite] = useState(false);
    const [activating, setActivating] = useState(false);
    const [stepLoading, setStepLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [showCustomService, setShowCustomService] = useState(false);
    const [showCustomInventory, setShowCustomInventory] = useState(false);
    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const [availabilitySlots, setAvailabilitySlots] = useState(
        [1, 2, 3, 4, 5].map(d => ({ dayOfWeek: d, startTime: '09:00', endTime: '17:00', enabled: true }))
    );
    const toggleDay = (day: number) => {
        setAvailabilitySlots(prev => {
            const existing = prev.find(s => s.dayOfWeek === day);
            if (existing) return prev.map(s => s.dayOfWeek === day ? { ...s, enabled: !s.enabled } : s);
            return [...prev, { dayOfWeek: day, startTime: '09:00', endTime: '17:00', enabled: true }].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
        });
    };
    const updateSlotTime = (day: number, field: 'startTime' | 'endTime', value: string) => {
        setAvailabilitySlots(prev => prev.map(s => s.dayOfWeek === day ? { ...s, [field]: value } : s));
    };
    const [aiInventoryItems, setAiInventoryItems] = useState<string[]>([]);
    const [loadingAiItems, setLoadingAiItems] = useState(false);
    const [aiItemsFetched, setAiItemsFetched] = useState(false);
    const [loadingAiFormFields, setLoadingAiFormFields] = useState(false);
    const [aiFormFieldsFetched, setAiFormFieldsFetched] = useState(false);
    const [aiFormNames, setAiFormNames] = useState<string[]>([]);
    const [showCustomFormName, setShowCustomFormName] = useState(false);
    const [aiReaction, setAiReaction] = useState('');

    // Auto-fetch AI form suggestions when reaching step 5
    useEffect(() => {
        if (step === 5 && !aiFormFieldsFetched && !loadingAiFormFields && !formCreated) {
            setLoadingAiFormFields(true);
            // Fetch service types for linking
            api.get('/bookings/service-types').then(res => setOnboardingServiceTypes(res.data || [])).catch(() => { });
            api.post('/ai/form-suggestions', {}).then(res => {
                const names = res.data?.formNames || [];
                const fields = (res.data?.fields || []).map((f: any) => ({ name: f.name, type: f.type || 'text', required: true }));
                setAiFormNames(names);
                setFormTemplate({
                    name: names[0] || 'Intake Form',
                    fields: fields.length > 0 ? fields : [{ name: 'Medical History', type: 'textarea', required: true }, { name: 'Allergies', type: 'text', required: true }, { name: 'Emergency Contact', type: 'text', required: true }, { name: 'Insurance', type: 'text', required: true }],
                    linkedServiceTypeId: ''
                });
                setAiFormFieldsFetched(true);
            }).catch(() => {
                setAiFormNames(['Client Intake Form', 'Consent Form', 'Health History', 'Service Agreement']);
                setFormTemplate({ name: 'Client Intake Form', fields: [{ name: 'Medical History', type: 'textarea', required: true }, { name: 'Allergies', type: 'text', required: true }, { name: 'Emergency Contact', type: 'text', required: true }, { name: 'Insurance', type: 'text', required: true }], linkedServiceTypeId: '' });
                setAiFormFieldsFetched(true);
            }).finally(() => setLoadingAiFormFields(false));
        }
    }, [step]);
    const [reactionVisible, setReactionVisible] = useState(false);
    const reactionTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [contactFields, setContactFields] = useState([
        { name: 'Name', type: 'text', required: true },
        { name: 'Email', type: 'email', required: true },
        { name: 'Phone', type: 'tel', required: false },
        { name: 'Message', type: 'textarea', required: true },
    ]);

    const addFormField = () => setFormTemplate(p => ({ ...p, fields: [...p.fields, { name: '', type: 'text', required: true }] }));
    const removeFormField = (index: number) => {
        if (formTemplate.fields.length <= 1) return;
        setFormTemplate(p => ({ ...p, fields: p.fields.filter((_, i) => i !== index) }));
    };

    const isAI = mode === 'ai';

    useEffect(() => {
        if (workspace) setStep(Math.max(1, Math.min(TOTAL_STEPS, workspace.onboardingStep || 1)));
    }, [workspace]);

    /* Load voices */
    useEffect(() => {
        const loadVoices = () => { if (speechSynthesis.getVoices().length > 0) setVoicesLoaded(true); };
        loadVoices();
        speechSynthesis.addEventListener('voiceschanged', loadVoices);
        return () => speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    }, []);

    /* Typewriter effect */
    const startTypewriter = useCallback((text: string) => {
        if (typewriterRef.current) clearTimeout(typewriterRef.current);
        setDisplayedText('');
        let i = 0;
        const tick = () => {
            if (i < text.length) {
                setDisplayedText(text.slice(0, i + 1));
                i++;
                const char = text[i - 1];
                const delay = char === '.' || char === '!' || char === '?' ? 80 : char === ',' ? 50 : 22;
                typewriterRef.current = setTimeout(tick, delay);
            }
        };
        tick();
    }, []);

    /* Speak */
    const speakText = useCallback((text: string) => {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        const voice = getBestVoice();
        if (voice) u.voice = voice;
        u.rate = 0.92; u.pitch = 1.05; u.volume = 1;
        u.onstart = () => setSpeaking(true);
        u.onend = () => setSpeaking(false);
        u.onerror = () => setSpeaking(false);
        utteranceRef.current = u;
        speechSynthesis.speak(u);
    }, []);

    /* AI voice — auto-play on step change, with user selections context */
    useEffect(() => {
        if (!isAI) return;
        const ctrl = new AbortController();
        setLoadingVoice(true); setDisplayedText('');
        // Build current selections context
        const userSelections: any = {
            serviceName: serviceForm.name || undefined,
            duration: serviceForm.duration,
            price: serviceForm.price,
            location: serviceForm.location || undefined,
            formName: formTemplate.name || undefined,
            emailConnected: emailSetup,
            whatsappConnected: whatsappSetup,
            serviceCreated,
            formCreated,
            inviteSent,
        };
        api.post('/ai/onboarding-guide', { step, businessName: workspace?.name, userSelections }, { signal: ctrl.signal })
            .then(res => {
                const script = res.data.script || '';
                setVoiceScript(script);
                startTypewriter(script);
                setTimeout(() => { if (!ctrl.signal.aborted) speakText(script); }, 400);
            })
            .catch(() => setVoiceScript(''))
            .finally(() => setLoadingVoice(false));
        return () => { ctrl.abort(); speechSynthesis.cancel(); setSpeaking(false); if (typewriterRef.current) clearTimeout(typewriterRef.current); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [step, isAI, workspace?.name, startTypewriter, speakText]);

    /* Trigger a quick AI reaction when user selects something */
    const triggerReaction = useCallback(async (selectionType: string, selectionValue: string) => {
        if (!isAI) return;
        // Clear previous timeout
        if (reactionTimeout.current) clearTimeout(reactionTimeout.current);
        try {
            const res = await api.post('/ai/reaction', { step, selectionType, selectionValue });
            const text = res.data?.reaction || '';
            if (text) {
                setAiReaction(text);
                setReactionVisible(true);
                reactionTimeout.current = setTimeout(() => setReactionVisible(false), 5000);
            }
        } catch { /* silent fail for reactions */ }
    }, [isAI, step]);

    /* Fetch AI inventory suggestions when entering step 6 in AI mode */
    useEffect(() => {
        if (!isAI || step !== 6 || aiItemsFetched) return;
        setLoadingAiItems(true);
        api.post('/ai/inventory-suggestions')
            .then(res => {
                if (res.data?.items?.length > 0) setAiInventoryItems(res.data.items);
                else setAiInventoryItems(INVENTORY_ITEMS);
            })
            .catch(() => setAiInventoryItems(INVENTORY_ITEMS))
            .finally(() => { setLoadingAiItems(false); setAiItemsFetched(true); });
    }, [step, isAI, aiItemsFetched]);

    const toggleVoice = () => {
        if (speaking) { speechSynthesis.cancel(); setSpeaking(false); }
        else if (voiceScript) { speakText(voiceScript); }
    };

    /* ── Step navigation ── */
    const nextStep = async () => {
        const next = Math.min(TOTAL_STEPS, step + 1);
        setStepLoading(true);
        try {
            // Auto-create form if user skipped step 5 without creating one
            if (step === 5 && !formCreated && formTemplate.name) {
                try {
                    await api.post('/forms/templates', formTemplate);
                    setFormCreated(true);
                    toast('Form auto-created!', 'success');
                } catch { /* non-blocking — let them proceed */ }
            }
            await api.put('/workspace/onboarding-step', { step: next }); await refreshUser(); setStep(next);
        }
        catch (err: any) { toast(getErrorMsg(err, 'Failed to advance step')); }
        finally { setStepLoading(false); }
    };
    const prevStep = () => setStep(s => Math.max(1, s - 1));

    /* ── Actions ── */
    const setupEmail = async () => {
        setLoadingEmail(true);
        try { await api.post('/integrations', { type: 'EMAIL', provider: 'brevo', config: {}, isActive: true }); setEmailSetup(true); toast('Email connected!', 'success'); }
        catch (err: any) { toast(getErrorMsg(err, 'Failed to connect email')); }
        finally { setLoadingEmail(false); }
    };
    const setupWhatsApp = async () => {
        setLoadingWhatsapp(true);
        try { await api.post('/integrations', { type: 'WHATSAPP', provider: 'brevo', config: {}, isActive: true }); setWhatsappSetup(true); toast('WhatsApp connected!', 'success'); }
        catch (err: any) { toast(getErrorMsg(err, 'Failed to connect WhatsApp')); }
        finally { setLoadingWhatsapp(false); }
    };
    const createService = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!serviceForm.name) { toast('Pick or type a service name', 'error'); return; }
        setLoadingService(true);
        try {
            const res = await api.post('/bookings/service-types', serviceForm);
            const enabledSlots = availabilitySlots.filter(s => s.enabled).map(s => ({ dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime }));
            if (enabledSlots.length === 0) enabledSlots.push({ dayOfWeek: 1, startTime: '09:00', endTime: '17:00' });
            await api.post('/bookings/availability', { serviceTypeId: res.data.id, slots: enabledSlots });
            setServiceCreated(true); toast('Service created!', 'success');
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to create service')); }
        finally { setLoadingService(false); }
    };
    const createForm = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!formTemplate.name) { toast('Pick or type a form name', 'error'); return; }
        setLoadingForm(true);
        try {
            const payload: any = { name: formTemplate.name, fields: formTemplate.fields };
            if (formTemplate.linkedServiceTypeId) payload.linkedServiceTypeId = formTemplate.linkedServiceTypeId;
            await api.post('/forms/templates', payload);
            setFormCreated(true); toast('Form created!', 'success');
        }
        catch (err: any) { toast(getErrorMsg(err, 'Failed to create form')); }
        finally { setLoadingForm(false); }
    };
    const createInventory = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!inventoryItem.name) { toast('Pick or type an item name', 'error'); return; }
        setLoadingInventory(true);
        try { await api.post('/inventory', inventoryItem); setInventoryItem({ name: '', quantity: 10, threshold: 3, unit: 'units' }); toast('Item added!', 'success'); }
        catch (err: any) { toast(getErrorMsg(err, 'Failed to add item')); }
        finally { setLoadingInventory(false); }
    };
    const inviteStaff = async (e: React.FormEvent) => {
        e.preventDefault(); setLoadingInvite(true);
        try { await api.post('/staff/invite', { email: inviteEmail, permissions: { inbox: true, bookings: true, forms: true, inventory: false } }); setInviteSent(true); toast('Invitation sent!', 'success'); }
        catch (err: any) { toast(getErrorMsg(err, 'Failed to send invitation')); }
        finally { setLoadingInvite(false); }
    };
    const activate = async () => {
        setActivating(true);
        try { await api.post('/workspace/activate'); await refreshUser(); router.push('/analytics'); }
        catch (err: any) { toast(getErrorMsg(err, 'Activation failed')); }
        finally { setActivating(false); }
    };
    const copyUrl = (url: string) => {
        navigator.clipboard.writeText(url); setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const progress = (step / TOTAL_STEPS) * 100;
    const cur = STEPS[step - 1];
    const inputCls = "w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all";

    /* ── Mode chooser ── */
    if (mode === 'choose') {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center p-4">
                <div className="w-full max-w-lg">
                    <div className="text-center mb-10">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-indigo-200">
                            <Sparkles className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Welcome to CareOps</h1>
                        <p className="text-gray-500 mt-2 text-base">Let&apos;s set up your workspace in minutes</p>
                    </div>
                    <div className="space-y-4">
                        {[
                            { m: 'normal' as const, icon: Zap, title: 'Manual Setup', desc: 'Type everything in yourself. Full control over every detail.', gradient: 'from-indigo-500 to-blue-600', shadow: 'shadow-blue-200' },
                            { m: 'ai' as const, icon: Bot, title: 'AI-Guided Setup', desc: 'Cara gives you smart choices to pick from. Voice guidance, tap to select, done in minutes.', gradient: 'from-violet-500 to-purple-600', shadow: 'shadow-purple-200' },
                        ].map(opt => (
                            <button key={opt.m} onClick={() => setMode(opt.m)}
                                className="w-full text-left bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group relative overflow-hidden">
                                <div className={`absolute inset-0 bg-gradient-to-r ${opt.gradient} opacity-0 group-hover:opacity-[0.03] transition-opacity`} />
                                <div className="flex items-start gap-4 relative">
                                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${opt.gradient} flex items-center justify-center shadow-md ${opt.shadow} flex-shrink-0`}>
                                        <opt.icon className="w-6 h-6 text-white" />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-gray-900 text-lg">{opt.title}</h3>
                                            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                                        </div>
                                        <p className="text-sm text-gray-500 mt-1 leading-relaxed">{opt.desc}</p>
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                    <p className="text-center text-xs text-gray-400 mt-6">Takes about 3 minutes • Skip any step</p>
                </div>
            </div>
        );
    }

    /* ── Step content renderer ── */
    const renderStep = () => {
        switch (step) {
            /* ──── Step 1: Workspace ──── */
            case 1: return (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                            { icon: Building2, label: 'Business Name', value: workspace?.name, color: '#6366f1' },
                            { icon: MapPin, label: 'Address', value: workspace?.address || 'Not set', color: '#ef4444' },
                            { icon: Globe, label: 'Timezone', value: workspace?.timezone, color: '#06b6d4' },
                            { icon: Mail, label: 'Contact Email', value: workspace?.contactEmail, color: '#10b981' },
                        ].map(item => (
                            <div key={item.label} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                <div className="flex items-center gap-2 mb-1.5">
                                    <item.icon className="w-3.5 h-3.5" style={{ color: item.color }} />
                                    <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{item.label}</span>
                                </div>
                                <p className="text-sm font-semibold text-gray-800 truncate">{item.value}</p>
                            </div>
                        ))}
                    </div>
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-indigo-500 mt-0.5 flex-shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-indigo-900">Workspace is ready!</p>
                            <p className="text-xs text-indigo-600 mt-0.5">Update anytime from Settings.</p>
                        </div>
                    </div>
                </div>
            );

            /* ──── Step 2: Communication & Integrations ──── */
            case 2: return (
                <div className="space-y-4">
                    {/* Email — connectable */}
                    <div className={`rounded-xl border p-5 transition-all ${emailSetup ? 'bg-blue-50 border-transparent' : 'bg-white border-gray-100 hover:border-gray-200'}`}>
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#3b82f615' }}>
                                <Mail className="w-5 h-5 text-blue-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-semibold text-gray-900 text-sm">Email Notifications</h4>
                                    {emailSetup ? (
                                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full"><Check className="w-3 h-3" /> Connected</span>
                                    ) : (
                                        <button onClick={setupEmail} disabled={loadingEmail}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50 flex items-center gap-1.5 hover:opacity-90 transition-opacity bg-blue-500">
                                            {loadingEmail && <Loader2 className="w-3 h-3 animate-spin" />} Connect
                                        </button>
                                    )}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Booking confirmations, reminders, and form links.</p>
                            </div>
                        </div>
                    </div>
                    {/* Google Calendar — connectable */}
                    <div className={`rounded-xl border p-5 transition-all ${calendarConnected ? 'bg-purple-50 border-transparent' : 'bg-white border-gray-100 hover:border-gray-200'}`}>
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#8b5cf615' }}>
                                <Calendar className="w-5 h-5 text-purple-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-semibold text-gray-900 text-sm">Google Calendar</h4>
                                    {calendarConnected ? (
                                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full"><Check className="w-3 h-3" /> Connected</span>
                                    ) : (
                                        <button onClick={async () => {
                                            setLoadingCalendar(true);
                                            try {
                                                const res = await api.get('/calendar/connect?from=onboarding');
                                                window.open(res.data.authUrl, '_blank');
                                                // Poll for connection status
                                                const poll = setInterval(async () => {
                                                    try {
                                                        const s = await api.get('/calendar/status');
                                                        if (s.data?.connected) { setCalendarConnected(true); clearInterval(poll); setLoadingCalendar(false); toast('Google Calendar connected!', 'success'); }
                                                    } catch { /* ignore */ }
                                                }, 3000);
                                                setTimeout(() => { clearInterval(poll); setLoadingCalendar(false); }, 120000);
                                            } catch (err: any) { toast(getErrorMsg(err, 'Failed to connect calendar')); setLoadingCalendar(false); }
                                        }} disabled={loadingCalendar}
                                            className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50 flex items-center gap-1.5 hover:opacity-90 transition-opacity bg-purple-500">
                                            {loadingCalendar && <Loader2 className="w-3 h-3 animate-spin" />} Connect
                                        </button>
                                    )}
                                </div>
                                <p className="text-xs text-gray-500 mt-1">Auto-sync bookings to your Google Calendar.</p>
                            </div>
                        </div>
                    </div>
                    {/* WhatsApp — Coming Soon */}
                    <div className="rounded-xl border p-5 bg-gray-50 border-gray-100 opacity-70">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#25D36615' }}>
                                <Phone className="w-5 h-5 text-emerald-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-semibold text-gray-600 text-sm">WhatsApp Notifications</h4>
                                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Coming Soon</span>
                                </div>
                                <p className="text-xs text-gray-400 mt-1">Quick appointment reminders and real-time chat.</p>
                            </div>
                        </div>
                    </div>
                    {/* SMS — Coming Soon */}
                    <div className="rounded-xl border p-5 bg-gray-50 border-gray-100 opacity-70">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: '#06b6d415' }}>
                                <Phone className="w-5 h-5 text-cyan-500" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="font-semibold text-gray-600 text-sm">SMS Notifications</h4>
                                    <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Coming Soon</span>
                                </div>
                                <p className="text-xs text-gray-400 mt-1">Text message reminders and confirmations.</p>
                            </div>
                        </div>
                    </div>
                </div>
            );

            /* ──── Step 3: Contact Form (now editable) ──── */
            case 3: {
                const contactUrl = typeof window !== 'undefined' ? `${window.location.origin}/public/${workspace?.id}/contact` : '';
                return (
                    <div className="space-y-5">
                        <div className="bg-gradient-to-r from-cyan-50 to-blue-50 border border-cyan-100 rounded-xl p-5">
                            <div className="flex items-center gap-2 mb-3">
                                <Globe className="w-5 h-5 text-cyan-600" />
                                <h4 className="font-semibold text-gray-900 text-sm">Your Public Contact Page</h4>
                            </div>
                            <p className="text-xs text-gray-600 mb-3">Customers can reach you directly through this link. Customize the fields below.</p>
                            <div className="flex items-center gap-2 bg-white rounded-lg border border-cyan-200 p-2.5">
                                <code className="flex-1 text-xs text-indigo-600 font-mono truncate">{contactUrl}</code>
                                <button onClick={() => copyUrl(contactUrl)}
                                    className="px-3 py-1.5 rounded-lg bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1 hover:bg-indigo-600 transition-colors cursor-pointer flex-shrink-0">
                                    {copied ? <><Check className="w-3 h-3" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
                                </button>
                            </div>
                        </div>
                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">Contact Form Fields</p>
                            <div className="space-y-2">
                                {contactFields.map((f, i) => (
                                    <div key={i} className="flex items-center gap-2 bg-white rounded-lg p-3 border border-gray-100">
                                        <span className="w-6 h-6 rounded-md bg-cyan-50 text-cyan-500 flex items-center justify-center text-[10px] font-bold">{i + 1}</span>
                                        <input type="text" value={f.name} onChange={e => {
                                            const updated = [...contactFields]; updated[i] = { ...updated[i], name: e.target.value }; setContactFields(updated);
                                        }} className="flex-1 text-sm font-medium text-gray-700 bg-transparent border-none outline-none" placeholder="Field name" />
                                        <select value={f.type} onChange={e => {
                                            const updated = [...contactFields]; updated[i] = { ...updated[i], type: e.target.value }; setContactFields(updated);
                                        }} className="text-[10px] font-semibold text-gray-400 uppercase bg-gray-50 px-2 py-0.5 rounded-md border-none outline-none">
                                            <option value="text">text</option>
                                            <option value="email">email</option>
                                            <option value="tel">tel</option>
                                            <option value="textarea">textarea</option>
                                        </select>
                                        <button type="button" onClick={() => {
                                            const updated = [...contactFields]; updated[i] = { ...updated[i], required: !updated[i].required }; setContactFields(updated);
                                        }} className={`text-[10px] font-semibold cursor-pointer px-1.5 py-0.5 rounded ${f.required ? 'text-red-400 bg-red-50' : 'text-gray-300 bg-gray-50'}`}>
                                            {f.required ? 'Required' : 'Optional'}
                                        </button>
                                        {contactFields.length > 1 && (
                                            <button type="button" onClick={() => setContactFields(contactFields.filter((_, idx) => idx !== i))}
                                                className="p-1 rounded hover:bg-red-50 cursor-pointer"><X className="w-3.5 h-3.5 text-red-400" /></button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <button type="button" onClick={() => setContactFields([...contactFields, { name: '', type: 'text', required: false }])}
                                className="text-sm text-indigo-500 hover:underline cursor-pointer mt-2">+ Add Field</button>
                        </div>
                    </div>
                );
            }

            /* ──── Step 4: Bookings — AI uses chips, Normal uses form ──── */
            case 4: return serviceCreated ? (
                <SuccessCard message="Service created!" sub="Clients can book this through your booking page." />
            ) : isAI ? (
                <div className="space-y-5">
                    {/* Service Name — selectable chips */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Pick a service name</label>
                        <div className="flex flex-wrap gap-2">
                            {SERVICE_NAMES.map(name => (
                                <Chip key={name} label={name} selected={serviceForm.name === name}
                                    onClick={() => { setServiceForm(p => ({ ...p, name })); setShowCustomService(false); triggerReaction('serviceName', name); }} />
                            ))}
                            <Chip label="✏️ Custom" selected={showCustomService} onClick={() => setShowCustomService(true)} />
                        </div>
                        {showCustomService && (
                            <input type="text" value={serviceForm.name} onChange={e => setServiceForm(p => ({ ...p, name: e.target.value }))}
                                className={`${inputCls} mt-2`} placeholder="Type your service name..." autoFocus />
                        )}
                    </div>

                    {/* Duration — chips */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Duration</label>
                        <div className="flex flex-wrap gap-2">
                            {DURATIONS.map(d => (
                                <Chip key={d} label={`${d} min`} selected={serviceForm.duration === d}
                                    onClick={() => { setServiceForm(p => ({ ...p, duration: d })); triggerReaction('duration', `${d} minutes`); }} />
                            ))}
                        </div>
                    </div>

                    {/* Price — chips */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Price</label>
                        <div className="flex flex-wrap gap-2">
                            {PRICES.map(p => (
                                <Chip key={p} label={p === 0 ? 'Free' : `$${p}`} selected={serviceForm.price === p}
                                    onClick={() => { setServiceForm(prev => ({ ...prev, price: p })); triggerReaction('price', p === 0 ? 'Free' : `$${p}`); }} />
                            ))}
                        </div>
                    </div>

                    {/* Location — chips */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Location</label>
                        <div className="flex flex-wrap gap-2">
                            {LOCATIONS.map(loc => (
                                <Chip key={loc} label={loc} selected={serviceForm.location === loc}
                                    onClick={() => { setServiceForm(p => ({ ...p, location: loc })); triggerReaction('location', loc); }} />
                            ))}
                        </div>
                    </div>

                    {/* Availability Slots */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Available Days & Hours</label>
                        <div className="space-y-2">
                            {[0, 1, 2, 3, 4, 5, 6].map(day => {
                                const slot = availabilitySlots.find(s => s.dayOfWeek === day);
                                const enabled = slot?.enabled ?? false;
                                return (
                                    <div key={day} className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${enabled ? 'bg-white border-indigo-200' : 'bg-gray-50 border-gray-100 opacity-60'}`}>
                                        <button type="button" onClick={() => toggleDay(day)}
                                            className={`w-12 text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all ${enabled ? 'bg-indigo-500 text-white' : 'bg-gray-200 text-gray-500'}`}>
                                            {DAY_NAMES[day]}
                                        </button>
                                        {enabled && slot && (
                                            <>
                                                <input type="time" value={slot.startTime}
                                                    onChange={e => updateSlotTime(day, 'startTime', e.target.value)}
                                                    className="px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 focus:ring-2 focus:ring-indigo-400 outline-none" />
                                                <span className="text-xs text-gray-400">to</span>
                                                <input type="time" value={slot.endTime}
                                                    onChange={e => updateSlotTime(day, 'endTime', e.target.value)}
                                                    className="px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 focus:ring-2 focus:ring-indigo-400 outline-none" />
                                            </>
                                        )}
                                        {!enabled && <span className="text-xs text-gray-400 italic">Closed</span>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <button onClick={() => createService()} disabled={loadingService || !serviceForm.name}
                        className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-gray-800 disabled:opacity-50 flex items-center justify-center gap-2 transition-all">
                        {loadingService ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
                        {loadingService ? 'Creating...' : 'Create Service'}
                    </button>
                </div>
            ) : (
                /* Normal mode — text form */
                <form onSubmit={createService} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Service Name</label>
                        <input type="text" required value={serviceForm.name} onChange={e => setServiceForm(p => ({ ...p, name: e.target.value }))}
                            className={inputCls} placeholder="e.g. Consultation, Therapy Session" />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Duration</label>
                            <div className="relative">
                                <input type="number" value={serviceForm.duration} onChange={e => setServiceForm(p => ({ ...p, duration: +e.target.value }))} className={inputCls} />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">min</span>
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Price</label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">$</span>
                                <input type="number" value={serviceForm.price} onChange={e => setServiceForm(p => ({ ...p, price: +e.target.value }))} className={`${inputCls} pl-7`} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Location</label>
                            <input type="text" value={serviceForm.location} onChange={e => setServiceForm(p => ({ ...p, location: e.target.value }))} className={inputCls} placeholder="Office" />
                        </div>
                    </div>
                    {/* Availability Slots */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Available Days & Hours</label>
                        <div className="space-y-2">
                            {[0, 1, 2, 3, 4, 5, 6].map(day => {
                                const slot = availabilitySlots.find(s => s.dayOfWeek === day);
                                const enabled = slot?.enabled ?? false;
                                return (
                                    <div key={day} className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${enabled ? 'bg-white border-indigo-200' : 'bg-gray-50 border-gray-100 opacity-60'}`}>
                                        <button type="button" onClick={() => toggleDay(day)}
                                            className={`w-12 text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all ${enabled ? 'bg-indigo-500 text-white' : 'bg-gray-200 text-gray-500'}`}>
                                            {DAY_NAMES[day]}
                                        </button>
                                        {enabled && slot && (
                                            <>
                                                <input type="time" value={slot.startTime}
                                                    onChange={e => updateSlotTime(day, 'startTime', e.target.value)}
                                                    className="px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 focus:ring-2 focus:ring-indigo-400 outline-none" />
                                                <span className="text-xs text-gray-400">to</span>
                                                <input type="time" value={slot.endTime}
                                                    onChange={e => updateSlotTime(day, 'endTime', e.target.value)}
                                                    className="px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-700 focus:ring-2 focus:ring-indigo-400 outline-none" />
                                            </>
                                        )}
                                        {!enabled && <span className="text-xs text-gray-400 italic">Closed</span>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    <ActionButton loading={loadingService} icon={Calendar} label="Create Service" />
                </form>
            );

            /* ──── Step 5: Forms (with field editing) ──── */
            case 5: return formCreated ? (
                <SuccessCard message="Form created!" sub="It will auto-send to clients after booking." />
            ) : isAI ? (
                loadingAiFormFields ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                        <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                        <p className="text-sm text-gray-500">AI is generating form fields based on your services...</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Pick a form type</label>
                            <div className="flex flex-wrap gap-2">
                                {aiFormNames.map(name => (
                                    <Chip key={name} label={name} selected={formTemplate.name === name && !showCustomFormName}
                                        onClick={() => { setFormTemplate(p => ({ ...p, name })); setShowCustomFormName(false); }} />
                                ))}
                                <Chip label="✏️ Custom" selected={showCustomFormName} onClick={() => setShowCustomFormName(true)} />
                            </div>
                            {showCustomFormName && (
                                <input type="text" value={formTemplate.name} onChange={e => setFormTemplate(p => ({ ...p, name: e.target.value }))}
                                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-800 focus:ring-2 focus:ring-indigo-400 outline-none mt-2"
                                    placeholder="Type your form name..." autoFocus />
                            )}
                        </div>
                        <div>
                            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Form Fields</p>
                            <div className="space-y-2">
                                {formTemplate.fields.map((f, i) => (
                                    <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2.5 border border-gray-100">
                                        <input type="text" value={f.name} onChange={e => {
                                            const fields = [...formTemplate.fields]; fields[i] = { ...fields[i], name: e.target.value }; setFormTemplate(p => ({ ...p, fields }));
                                        }} className="flex-1 text-sm font-medium text-gray-700 bg-transparent border-none outline-none" placeholder="Field name" />
                                        <select value={f.type} onChange={e => {
                                            const fields = [...formTemplate.fields]; fields[i] = { ...fields[i], type: e.target.value }; setFormTemplate(p => ({ ...p, fields }));
                                        }} className="text-[10px] font-semibold text-gray-400 uppercase bg-white px-2 py-1 rounded-md border border-gray-200">
                                            <option value="text">text</option>
                                            <option value="email">email</option>
                                            <option value="phone">phone</option>
                                            <option value="textarea">textarea</option>
                                            <option value="file">file</option>
                                            <option value="checkbox">checkbox</option>
                                        </select>
                                        {formTemplate.fields.length > 1 && (
                                            <button type="button" onClick={() => removeFormField(i)}
                                                className="p-1 rounded hover:bg-red-50 cursor-pointer"><X className="w-3.5 h-3.5 text-red-400" /></button>
                                        )}
                                    </div>
                                ))}
                            </div>
                            <button type="button" onClick={addFormField} className="text-sm text-indigo-500 hover:underline cursor-pointer mt-2">+ Add Field</button>
                        </div>
                        {onboardingServiceTypes.length > 0 && (
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Link to Service (optional)</label>
                                <select value={formTemplate.linkedServiceTypeId} onChange={e => setFormTemplate(p => ({ ...p, linkedServiceTypeId: e.target.value }))}
                                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white text-gray-800 focus:ring-2 focus:ring-indigo-400 outline-none">
                                    <option value="">All services</option>
                                    {onboardingServiceTypes.map((st: any) => <option key={st.id} value={st.id}>{st.name}</option>)}
                                </select>
                                <p className="text-[11px] text-gray-400 mt-1">This form will auto-send to clients when they book this service.</p>
                            </div>
                        )}
                        <button onClick={() => createForm()} disabled={loadingForm || !formTemplate.name}
                            className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-gray-800 disabled:opacity-50 flex items-center justify-center gap-2 transition-all">
                            {loadingForm ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                            {loadingForm ? 'Creating...' : 'Create Form'}
                        </button>
                    </div>
                )
            ) : (
                <form onSubmit={createForm} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Form Name</label>
                        <input type="text" required value={formTemplate.name} onChange={e => setFormTemplate(p => ({ ...p, name: e.target.value }))}
                            className={inputCls} placeholder="e.g. Patient Intake Form" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Fields</label>
                        <div className="space-y-2">
                            {formTemplate.fields.map((f, i) => (
                                <div key={i} className="flex items-center gap-2">
                                    <input type="text" required value={f.name} onChange={e => {
                                        const fields = [...formTemplate.fields]; fields[i] = { ...fields[i], name: e.target.value }; setFormTemplate(p => ({ ...p, fields }));
                                    }} className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800" placeholder="Field name" />
                                    <select value={f.type} onChange={e => {
                                        const fields = [...formTemplate.fields]; fields[i] = { ...fields[i], type: e.target.value }; setFormTemplate(p => ({ ...p, fields }));
                                    }} className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800">
                                        <option value="text">Text</option>
                                        <option value="email">Email</option>
                                        <option value="phone">Phone</option>
                                        <option value="textarea">Textarea</option>
                                        <option value="file">File</option>
                                        <option value="checkbox">Checkbox</option>
                                    </select>
                                    {formTemplate.fields.length > 1 && (
                                        <button type="button" onClick={() => removeFormField(i)}
                                            className="p-1.5 rounded-lg hover:bg-red-50 cursor-pointer"><X className="w-4 h-4 text-red-400" /></button>
                                    )}
                                </div>
                            ))}
                        </div>
                        <button type="button" onClick={addFormField} className="text-sm text-indigo-500 hover:underline cursor-pointer mt-2">+ Add Field</button>
                    </div>
                    {onboardingServiceTypes.length > 0 && (
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Link to Service (optional)</label>
                            <select value={formTemplate.linkedServiceTypeId} onChange={e => setFormTemplate(p => ({ ...p, linkedServiceTypeId: e.target.value }))}
                                className={inputCls}>
                                <option value="">All services</option>
                                {onboardingServiceTypes.map((st: any) => <option key={st.id} value={st.id}>{st.name}</option>)}
                            </select>
                            <p className="text-[11px] text-gray-400 mt-1">This form will auto-send to clients when they book this service.</p>
                        </div>
                    )}
                    <ActionButton loading={loadingForm} icon={FileText} label="Create Form" />
                </form>
            );

            /* ──── Step 6: Inventory — AI chips / Normal form ──── */
            case 6: {
                const inventorySuggestions = aiInventoryItems.length > 0 ? aiInventoryItems : INVENTORY_ITEMS;
                return isAI ? (
                    <div className="space-y-5">
                        <div>
                            <div className="flex items-center gap-2 mb-2">
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">Pick an item to track</label>
                                {aiInventoryItems.length > 0 && (
                                    <span className="text-[10px] font-semibold text-violet-500 bg-violet-50 px-2 py-0.5 rounded-full">✨ AI-suggested for your business</span>
                                )}
                            </div>
                            {loadingAiItems ? (
                                <div className="flex items-center gap-2 py-6 justify-center">
                                    <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
                                    <span className="text-sm text-violet-600">Generating suggestions for your business…</span>
                                </div>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {inventorySuggestions.map(name => (
                                        <Chip key={name} label={name} selected={inventoryItem.name === name}
                                            onClick={() => { setInventoryItem(p => ({ ...p, name })); setShowCustomInventory(false); }} />
                                    ))}
                                    <Chip label="✏️ Custom" selected={showCustomInventory} onClick={() => setShowCustomInventory(true)} />
                                </div>
                            )}
                            {showCustomInventory && (
                                <input type="text" value={inventoryItem.name} onChange={e => setInventoryItem(p => ({ ...p, name: e.target.value }))}
                                    className={`${inputCls} mt-2`} placeholder="Type item name..." autoFocus />
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Unit</label>
                            <div className="flex flex-wrap gap-2">
                                {INVENTORY_UNITS.map(u => (
                                    <Chip key={u} label={u} selected={inventoryItem.unit === u}
                                        onClick={() => setInventoryItem(p => ({ ...p, unit: u }))} />
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Quantity</label>
                                <input type="number" value={inventoryItem.quantity} onChange={e => setInventoryItem(p => ({ ...p, quantity: +e.target.value }))} className={inputCls} />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Alert when below</label>
                                <input type="number" value={inventoryItem.threshold} onChange={e => setInventoryItem(p => ({ ...p, threshold: +e.target.value }))} className={inputCls} />
                            </div>
                        </div>

                        <button onClick={() => createInventory()} disabled={loadingInventory || !inventoryItem.name}
                            className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-gray-800 disabled:opacity-50 flex items-center justify-center gap-2 transition-all">
                            {loadingInventory ? <Loader2 className="w-4 h-4 animate-spin" /> : <Package className="w-4 h-4" />}
                            {loadingInventory ? 'Adding...' : 'Add Item'}
                        </button>
                        <p className="text-center text-xs text-gray-400">Don&apos;t track inventory? Skip this step</p>
                    </div>
                ) : (
                    <form onSubmit={createInventory} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Item Name</label>
                            <input type="text" required value={inventoryItem.name} onChange={e => setInventoryItem(p => ({ ...p, name: e.target.value }))}
                                className={inputCls} placeholder="e.g. Exam Gloves, Bandages" />
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Quantity</label>
                                <input type="number" value={inventoryItem.quantity} onChange={e => setInventoryItem(p => ({ ...p, quantity: +e.target.value }))} className={inputCls} />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Alert At</label>
                                <input type="number" value={inventoryItem.threshold} onChange={e => setInventoryItem(p => ({ ...p, threshold: +e.target.value }))} className={inputCls} />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Unit</label>
                                <input type="text" value={inventoryItem.unit} onChange={e => setInventoryItem(p => ({ ...p, unit: e.target.value }))} className={inputCls} placeholder="units" />
                            </div>
                        </div>
                        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 flex items-start gap-2">
                            <BarChart3 className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                            <p className="text-xs text-amber-700">We&apos;ll alert you when stock drops below the threshold.</p>
                        </div>
                        <ActionButton loading={loadingInventory} icon={Package} label="Add Item" />
                    </form>
                );
            }

            /* ──── Step 7: Team — always text input (AI can't know email) ──── */
            case 7: return inviteSent ? (
                <SuccessCard message="Invitation sent!" sub="Your team member will receive an email to join." />
            ) : (
                <form onSubmit={inviteStaff} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Staff Email</label>
                        <input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                            className={inputCls} placeholder="colleague@business.com" />
                        {isAI && <p className="text-[11px] text-violet-500 mt-1.5">✨ This one&apos;s on you — I can&apos;t guess email addresses!</p>}
                    </div>
                    <div className="bg-pink-50 border border-pink-100 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-2">
                            <Shield className="w-4 h-4 text-pink-500" />
                            <p className="text-xs font-semibold text-pink-800">Default Permissions</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {['Inbox', 'Bookings', 'Forms'].map(p => (
                                <span key={p} className="px-2.5 py-1 bg-white rounded-lg text-xs font-medium text-gray-700 border border-pink-100">{p}</span>
                            ))}
                            <span className="px-2.5 py-1 bg-gray-50 rounded-lg text-xs font-medium text-gray-400 border border-gray-100 line-through">Inventory</span>
                        </div>
                        <p className="text-[11px] text-pink-600 mt-2">Adjust permissions later from Staff settings.</p>
                    </div>
                    <ActionButton loading={loadingInvite} icon={Users} label="Send Invitation" />
                    <p className="text-center text-xs text-gray-400">No team yet? Skip this step</p>
                </form>
            );

            /* ──── Step 8: Launch ──── */
            case 8: return (
                <div className="text-center py-6 space-y-6">
                    <div className="relative inline-block">
                        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center mx-auto shadow-xl shadow-indigo-200">
                            <Rocket className="w-10 h-10 text-white" />
                        </div>
                        <div className="absolute -top-1 -right-1 w-6 h-6 bg-emerald-400 rounded-full flex items-center justify-center border-2 border-white">
                            <Check className="w-3 h-3 text-white" />
                        </div>
                    </div>
                    <div>
                        <h3 className="text-xl font-extrabold text-gray-900">You&apos;re all set! 🎉</h3>
                        <p className="text-sm text-gray-500 mt-2 max-w-sm mx-auto leading-relaxed">
                            Hit Launch to go live. Booking links, contact forms, and automations will start immediately.
                        </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 text-left space-y-2">
                        {['Workspace configured', 'Communication channels set up', 'Booking & forms ready', 'Inventory configured'].map((item, i) => (
                            <div key={i} className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                                    <Check className="w-3 h-3 text-emerald-600" />
                                </div>
                                <span className="text-sm text-gray-600">{item}</span>
                            </div>
                        ))}
                    </div>
                    <button onClick={activate} disabled={activating}
                        className="px-10 py-3.5 bg-gradient-to-r from-indigo-500 to-violet-600 text-white rounded-xl font-bold text-base hover:shadow-lg hover:shadow-indigo-200 hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer flex items-center gap-2 mx-auto transition-all duration-300">
                        {activating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Rocket className="w-5 h-5" />}
                        {activating ? 'Activating...' : 'Launch Workspace'}
                    </button>
                </div>
            );
        }
    };

    /* ── Main layout ── */
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
            {/* Top bar */}
            <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-gray-100/80">
                <div className="max-w-3xl mx-auto px-6 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
                            <Sparkles className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-900">{isAI ? 'AI-Guided Setup' : 'Setup'}</p>
                            <p className="text-[11px] text-gray-400">Step {step} of {TOTAL_STEPS}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {isAI && (
                            <button onClick={toggleVoice} disabled={loadingVoice || !voiceScript}
                                className={`p-2 rounded-xl transition-all cursor-pointer ${speaking ? 'bg-violet-500 text-white shadow-lg shadow-violet-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'} disabled:opacity-30`}>
                                {loadingVoice ? <Loader2 className="w-4 h-4 animate-spin" /> : speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            </button>
                        )}
                        <button onClick={() => { speechSynthesis.cancel(); setSpeaking(false); setMode('choose'); }} className="text-xs text-gray-400 hover:text-gray-600 cursor-pointer px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                            Switch mode
                        </button>
                    </div>
                </div>
                <div className="h-[3px] bg-gray-100">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
                </div>
            </header>

            <main className="max-w-3xl mx-auto px-6 py-8">
                {/* Step indicators — responsive grid, no horizontal scroll */}
                <div className="grid grid-cols-4 gap-2 mb-8">
                    {STEPS.map((s, i) => {
                        const done = i + 1 < step;
                        const active = i + 1 === step;
                        return (
                            <button key={i} onClick={() => i + 1 <= step && setStep(i + 1)}
                                className={`flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl text-center transition-all cursor-pointer
                                    ${active ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-200 scale-[1.03]' :
                                        done ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' :
                                            'bg-gray-50 text-gray-400 cursor-default'}`}>
                                <span className="text-lg leading-none">{done ? '✓' : s.emoji}</span>
                                <span className={`text-[11px] font-semibold leading-tight ${active ? 'text-white/90' : ''}`}>{s.title}</span>
                            </button>
                        );
                    })}
                </div>

                {/* AI assistant panel */}
                {isAI && (
                    <div className="mb-6 relative">
                        <div className={`bg-gradient-to-r from-violet-50 via-purple-50 to-indigo-50 border rounded-2xl p-5 transition-all duration-500 ${speaking ? 'border-violet-300 shadow-lg shadow-violet-100' : 'border-violet-100'}`}>
                            <div className="flex items-start gap-4">
                                <div className="relative flex-shrink-0">
                                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg transition-all duration-300 ${speaking ? 'shadow-violet-300 scale-110' : 'shadow-violet-200'}`}>
                                        <Bot className="w-6 h-6 text-white" />
                                    </div>
                                    {speaking && (
                                        <>
                                            <div className="absolute inset-0 rounded-2xl bg-violet-400 opacity-30 animate-ping" />
                                            <div className="absolute -inset-1 rounded-2xl bg-violet-400 opacity-20 animate-pulse" />
                                        </>
                                    )}
                                    <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${speaking ? 'bg-emerald-400' : loadingVoice ? 'bg-amber-400 animate-pulse' : 'bg-violet-400'}`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-2">
                                        <p className="text-sm font-bold text-violet-700">Cara</p>
                                        <span className="text-[10px] font-semibold text-violet-400 uppercase tracking-wider">AI Guide</span>
                                        {speaking && (
                                            <div className="flex items-center gap-0.5 ml-1">
                                                {[1, 2, 3, 4].map(i => (
                                                    <div key={i} className="w-0.5 bg-violet-400 rounded-full animate-pulse" style={{
                                                        height: `${8 + Math.random() * 8}px`,
                                                        animationDelay: `${i * 0.15}s`,
                                                        animationDuration: '0.6s'
                                                    }} />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    {loadingVoice ? (
                                        <div className="flex items-center gap-2 text-sm text-violet-500">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Cara is thinking...</span>
                                        </div>
                                    ) : (
                                        <p className="text-sm text-violet-800 leading-relaxed">
                                            {displayedText}
                                            {displayedText.length < voiceScript.length && (
                                                <span className="inline-block w-0.5 h-4 bg-violet-400 ml-0.5 align-middle animate-pulse" />
                                            )}
                                        </p>
                                    )}

                                    {/* AI Reaction Bubble */}
                                    {reactionVisible && aiReaction && (
                                        <div className="mt-2 px-3 py-2 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl animate-slide-in-up">
                                            <p className="text-xs text-amber-800 font-medium flex items-center gap-1.5">
                                                <Sparkles className="w-3 h-3 text-amber-500 flex-shrink-0" />
                                                {aiReaction}
                                            </p>
                                        </div>
                                    )}
                                </div>
                                <button onClick={toggleVoice} disabled={loadingVoice || !voiceScript}
                                    className={`p-2.5 rounded-xl transition-all cursor-pointer flex-shrink-0 ${speaking
                                        ? 'bg-violet-500 text-white shadow-md shadow-violet-200 hover:bg-violet-600'
                                        : 'bg-white text-violet-500 border border-violet-200 hover:bg-violet-50'
                                        } disabled:opacity-30`}>
                                    {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Main content card */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-gray-100 overflow-hidden">
                    <div className="px-6 py-5 border-b border-gray-50 flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0" style={{ background: `${cur.color}10` }}>
                            {cur.emoji}
                        </div>
                        <div>
                            <h2 className="text-lg font-extrabold text-gray-900">{cur.title}</h2>
                            <p className="text-xs text-gray-400 mt-0.5">{cur.subtitle}</p>
                        </div>
                    </div>
                    <div className="px-6 py-6" key={step}>
                        {renderStep()}
                    </div>
                    <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-50 flex items-center justify-between">
                        {step > 1 ? (
                            <button onClick={prevStep}
                                className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl cursor-pointer transition-colors">
                                <ArrowLeft className="w-4 h-4" /> Back
                            </button>
                        ) : <div />}
                        {step < TOTAL_STEPS && (
                            <button onClick={nextStep} disabled={stepLoading}
                                className="flex items-center gap-1.5 px-6 py-2.5 bg-gray-900 text-white text-sm font-semibold rounded-xl hover:bg-gray-800 cursor-pointer transition-all disabled:opacity-50">
                                {stepLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Continue <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {step > 1 && step < TOTAL_STEPS && (
                    <p className="text-center text-xs text-gray-300 mt-4">This step is optional — skip it and come back later</p>
                )}
            </main>
        </div>
    );
}

/* ── Reusable sub-components ── */
function SuccessCard({ message, sub }: { message: string; sub: string }) {
    return (
        <div className="text-center py-6">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-7 h-7 text-emerald-500" />
            </div>
            <h3 className="font-bold text-gray-900 mb-1">{message}</h3>
            <p className="text-sm text-gray-500">{sub}</p>
        </div>
    );
}

function ActionButton({ loading, icon: Icon, label }: { loading: boolean; icon: any; label: string }) {
    return (
        <button type="submit" disabled={loading}
            className="w-full py-3 bg-gray-900 text-white rounded-xl text-sm font-semibold cursor-pointer hover:bg-gray-800 disabled:opacity-50 flex items-center justify-center gap-2 transition-all">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
            {loading ? 'Working...' : label}
        </button>
    );
}
