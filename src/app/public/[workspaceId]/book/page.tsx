'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { useToast, getErrorMsg } from '@/components/Toast';
import { Calendar, Clock, MapPin, User, Mail, Phone, Send, CheckCircle, LayoutDashboard, CalendarDays, Info, Building2, ChevronLeft, ChevronRight, AlertCircle, UserPlus, Loader2 } from 'lucide-react';

const STEPS = [
    { num: 1, label: 'Select Service' },
    { num: 2, label: 'Pick Date & Time' },
    { num: 3, label: 'Your Details' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function CalendarPicker({ availDays, today, selectedDate, onSelect }: {
    availDays: Set<number>; today: Date; selectedDate: string; onSelect: (d: string) => void;
}) {
    const [displayMonth, setDisplayMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));

    const year = displayMonth.getFullYear();
    const month = displayMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Navigation limits: current month to 2 months forward
    const minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const maxMonth = new Date(today.getFullYear(), today.getMonth() + 2, 1);
    const canPrev = displayMonth > minMonth;
    const canNext = displayMonth < maxMonth;

    const goMonth = (dir: number) => {
        setDisplayMonth(new Date(year, month + dir, 1));
    };

    const monthLabel = displayMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    // Build cells: padding + actual days
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);

    return (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Month header */}
            <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-indigo-50 to-purple-50/50">
                <button type="button" onClick={() => goMonth(-1)} disabled={!canPrev}
                    className="p-1.5 rounded-lg hover:bg-white/80 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer">
                    <ChevronLeft className="w-4 h-4 text-gray-600" />
                </button>
                <span className="text-sm font-semibold text-gray-800">{monthLabel}</span>
                <button type="button" onClick={() => goMonth(1)} disabled={!canNext}
                    className="p-1.5 rounded-lg hover:bg-white/80 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer">
                    <ChevronRight className="w-4 h-4 text-gray-600" />
                </button>
            </div>

            {/* Weekday headers */}
            <div className="grid grid-cols-7 border-b border-gray-100">
                {WEEKDAYS.map(d => (
                    <div key={d} className="text-center text-[10px] font-semibold text-gray-400 uppercase tracking-wider py-2">{d}</div>
                ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 p-2 gap-0.5">
                {cells.map((day, i) => {
                    if (day === null) return <div key={`pad-${i}`} />;

                    const date = new Date(year, month, day);
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const isPast = date < today;
                    const isAvail = !isPast && (availDays.size === 0 || availDays.has(date.getDay()));
                    const isSel = selectedDate === dateStr;
                    const isToday = date.getTime() === today.getTime();

                    return (
                        <button
                            key={dateStr} type="button"
                            disabled={!isAvail}
                            onClick={() => onSelect(dateStr)}
                            className={`relative w-full aspect-square flex flex-col items-center justify-center rounded-xl text-sm font-medium transition-all
                                ${isSel
                                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 scale-105'
                                    : isAvail
                                        ? 'text-gray-800 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer'
                                        : 'text-gray-300 cursor-not-allowed'
                                }`}
                        >
                            {day}
                            {isToday && !isSel && (
                                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-indigo-500" />
                            )}
                            {isToday && isSel && (
                                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-white" />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export default function PublicBookingPage() {
    const params = useParams();
    const workspaceId = params.workspaceId as string;
    const [pageData, setPageData] = useState<any>(null);
    const [selectedService, setSelectedService] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [slots, setSlots] = useState<any[]>([]);
    const [slotsLoading, setSlotsLoading] = useState(false);
    const [noAvailability, setNoAvailability] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState('');
    const [form, setForm] = useState({ name: '', email: '', phone: '', notes: '' });
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [showWaitlist, setShowWaitlist] = useState(false);
    const [waitlistForm, setWaitlistForm] = useState({ name: '', email: '', phone: '' });
    const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
    const [waitlistDone, setWaitlistDone] = useState(false);

    const currentStep = !selectedService ? 1 : (!selectedDate || (!selectedSlot && !noAvailability)) ? 2 : 3;

    useEffect(() => {
        api.get(`/public/${workspaceId}/booking-page`).then(res => {
            setPageData(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [workspaceId]);

    useEffect(() => {
        if (selectedService && selectedDate) {
            setSlotsLoading(true);
            setNoAvailability(false);
            setSelectedSlot('');
            api.get(`/public/${workspaceId}/available-slots?serviceTypeId=${selectedService}&date=${selectedDate}`)
                .then(res => {
                    const fetchedSlots = res.data.slots || [];
                    setSlots(fetchedSlots);
                    setNoAvailability(fetchedSlots.length === 0);
                    setSlotsLoading(false);
                }).catch(() => {
                    setSlots([]);
                    setNoAvailability(true);
                    setSlotsLoading(false);
                });
        } else {
            setSlots([]);
            setNoAvailability(false);
        }
    }, [selectedService, selectedDate, workspaceId]);

    const book = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSlot || !form.name) return;
        if (!form.email && !form.phone) {
            toast('Please provide either an email or phone number', 'error');
            return;
        }
        setSubmitting(true);
        try {
            await api.post(`/public/${workspaceId}/book`, {
                serviceTypeId: selectedService,
                dateTime: selectedSlot,
                ...form
            });
            setSuccess(true);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to book appointment')); } finally { setSubmitting(false); }
    };

    const selectedServiceData = pageData?.serviceTypes?.find((st: any) => st.id === selectedService);

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50">
            <div className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
    );

    if (success) return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4">
            <div className="glass-card p-10 text-center max-w-lg w-full animate-slide-in-up">
                <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h2 className="text-3xl font-bold text-[var(--color-text)] mb-3">Booking Confirmed!</h2>
                <p className="text-[var(--color-text-secondary)] text-base leading-relaxed">Your appointment has been booked successfully. You&apos;ll receive a confirmation shortly.</p>
                {selectedServiceData && (
                    <div className="mt-6 p-4 bg-[var(--color-surface-secondary)] rounded-xl text-left">
                        <p className="text-sm font-medium text-[var(--color-text)]">{selectedServiceData.name}</p>
                        <p className="text-xs text-[var(--color-text-secondary)] mt-1 flex items-center gap-1">
                            <CalendarDays className="w-3.5 h-3.5" />
                            {new Date(selectedSlot).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                            {' · '}
                            {new Date(selectedSlot).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-8 px-4">
            {/* Decorative blobs */}
            <div className="fixed top-0 left-0 w-72 h-72 bg-indigo-200/30 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="fixed bottom-0 right-0 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />

            <div className="max-w-2xl mx-auto relative z-10">
                {/* Header */}
                <div className="text-center mb-8 animate-slide-in-up">
                    <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-600 rounded-2xl mb-4 shadow-sm">
                        <LayoutDashboard className="w-7 h-7 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-[var(--color-text)] tracking-tight">{pageData?.business?.name || 'Book an Appointment'}</h1>
                    {pageData?.business?.address && (
                        <p className="text-[var(--color-text-secondary)] mt-2 flex items-center justify-center gap-1.5 text-sm">
                            <MapPin className="w-4 h-4" />{pageData.business.address}
                        </p>
                    )}
                    <p className="text-[var(--color-text-secondary)] mt-2 text-base">Select a service and pick a time that works for you</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-2 mb-8 animate-slide-in-up" style={{ animationDelay: '0.05s' }}>
                    {STEPS.map((step, i) => (
                        <div key={step.num} className="flex items-center gap-2">
                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${currentStep >= step.num
                                ? 'bg-[var(--color-primary)] text-white'
                                : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)] border border-[var(--color-border)]'
                                }`}>
                                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold">
                                    {currentStep > step.num ? '✓' : step.num}
                                </span>
                                <span className="hidden sm:inline">{step.label}</span>
                            </div>
                            {i < STEPS.length - 1 && <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)]" />}
                        </div>
                    ))}
                </div>

                <form onSubmit={book} className="space-y-6">
                    {/* Service Selection */}
                    <div className="glass-card p-6 animate-slide-in-up" style={{ animationDelay: '0.1s' }}>
                        <h3 className="font-semibold text-[var(--color-text)] mb-4 flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                                <Calendar className="w-4 h-4 text-[var(--color-primary)]" />
                            </div>
                            Select Service
                        </h3>
                        {(!pageData?.serviceTypes || pageData.serviceTypes.length === 0) ? (
                            <div className="text-center py-8">
                                <Info className="w-10 h-10 text-[var(--color-text-muted)] mx-auto mb-3" />
                                <p className="text-sm text-[var(--color-text-muted)]">No services available at this time.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {pageData.serviceTypes.map((st: any) => (
                                    <button key={st.id} type="button" onClick={() => { setSelectedService(st.id); setSelectedDate(''); setSelectedSlot(''); }}
                                        className={`p-4 rounded-xl border text-left transition-all cursor-pointer group ${selectedService === st.id
                                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] shadow-md shadow-indigo-100'
                                            : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50 hover:shadow-sm'
                                            }`}>
                                        <p className="font-semibold text-sm text-[var(--color-text)]">{st.name}</p>
                                        {st.description && <p className="text-xs text-[var(--color-text-muted)] mt-1 line-clamp-2">{st.description}</p>}
                                        <div className="flex items-center gap-3 mt-2 text-xs text-[var(--color-text-secondary)]">
                                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{st.duration}min</span>
                                            {st.price > 0 && <span className="font-medium text-[var(--color-primary)]">${st.price}</span>}
                                            {st.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{st.location}</span>}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Date & Time */}
                    {selectedService && (
                        <div className="glass-card p-6 animate-slide-in-up">
                            <h3 className="font-semibold text-[var(--color-text)] mb-4 flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                                    <CalendarDays className="w-4 h-4 text-[var(--color-primary)]" />
                                </div>
                                Pick Date & Time
                            </h3>

                            {/* Custom Calendar */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-[var(--color-text)] mb-2">Select a Date</label>
                                {(() => {
                                    const availDays = new Set<number>(
                                        (selectedServiceData?.availability || []).map((a: any) => a.dayOfWeek)
                                    );
                                    const today = new Date();
                                    today.setHours(0, 0, 0, 0);

                                    return (
                                        <CalendarPicker
                                            availDays={availDays}
                                            today={today}
                                            selectedDate={selectedDate}
                                            onSelect={(dateStr: string) => setSelectedDate(dateStr)}
                                        />
                                    );
                                })()}
                            </div>

                            {/* Loading */}
                            {slotsLoading && selectedDate && (
                                <div className="flex items-center justify-center py-6">
                                    <div className="w-6 h-6 border-2 border-indigo-200 border-t-indigo-500 rounded-full animate-spin"></div>
                                    <span className="ml-2 text-sm text-[var(--color-text-secondary)]">Finding available times...</span>
                                </div>
                            )}

                            {/* No availability + Waitlist */}
                            {noAvailability && selectedDate && !slotsLoading && (
                                <div className="rounded-xl overflow-hidden border border-amber-200">
                                    <div className="flex items-start gap-3 p-4 bg-amber-50">
                                        <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-amber-800">No availability on this day</p>
                                            <p className="text-xs text-amber-600 mt-1">This service isn&apos;t available on the selected date.</p>
                                        </div>
                                    </div>
                                    {!waitlistDone ? (
                                        <div className="p-4 bg-white border-t border-amber-100">
                                            <button onClick={() => setShowWaitlist(!showWaitlist)}
                                                className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer">
                                                <UserPlus className="w-4 h-4" />
                                                {showWaitlist ? 'Hide waitlist form' : 'Join the waitlist — get notified if a spot opens'}
                                            </button>
                                            {showWaitlist && (
                                                <form onSubmit={async (e) => {
                                                    e.preventDefault();
                                                    if (!waitlistForm.name || (!waitlistForm.email && !waitlistForm.phone)) return;
                                                    setWaitlistSubmitting(true);
                                                    try {
                                                        await api.post(`/public/${workspaceId}/waitlist`, {
                                                            serviceTypeId: selectedService,
                                                            date: selectedDate,
                                                            ...waitlistForm
                                                        });
                                                        setWaitlistDone(true);
                                                    } catch (err: any) { toast(getErrorMsg(err, 'Failed to join waitlist')); }
                                                    setWaitlistSubmitting(false);
                                                }} className="mt-3 space-y-2.5">
                                                    <input type="text" placeholder="Your name" required value={waitlistForm.name}
                                                        onChange={(e) => setWaitlistForm(p => ({ ...p, name: e.target.value }))}
                                                        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 outline-none" />
                                                    <input type="email" placeholder="Email" value={waitlistForm.email}
                                                        onChange={(e) => setWaitlistForm(p => ({ ...p, email: e.target.value }))}
                                                        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 outline-none" />
                                                    <input type="tel" placeholder="Phone" value={waitlistForm.phone}
                                                        onChange={(e) => setWaitlistForm(p => ({ ...p, phone: e.target.value }))}
                                                        className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 outline-none" />
                                                    <button type="submit" disabled={waitlistSubmitting}
                                                        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer">
                                                        {waitlistSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                                                        Join Waitlist
                                                    </button>
                                                </form>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="p-4 bg-emerald-50 border-t border-emerald-100 flex items-center gap-2">
                                            <CheckCircle className="w-5 h-5 text-emerald-500" />
                                            <p className="text-sm font-medium text-emerald-700">You&apos;re on the waitlist! We&apos;ll notify you if a spot opens.</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Time Slots */}
                            {slots.length > 0 && !slotsLoading && (
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text)] mb-2">Available Times</label>
                                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                        {slots.map((slot: any, i: number) => (
                                            <button key={i} type="button" onClick={() => setSelectedSlot(slot.startTime)}
                                                className={`py-2.5 px-3 rounded-xl text-sm font-medium transition-all cursor-pointer ${selectedSlot === slot.startTime
                                                    ? 'bg-indigo-600 text-white shadow-md'
                                                    : 'bg-[var(--color-surface-secondary)] text-[var(--color-text)] hover:bg-[var(--color-border)] border border-[var(--color-border)]'
                                                    }`}>
                                                {new Date(slot.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Contact Info & Submit */}
                    {selectedSlot && (
                        <div className="glass-card p-6 animate-slide-in-up">
                            <h3 className="font-semibold text-[var(--color-text)] mb-4 flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 flex items-center justify-center">
                                    <User className="w-4 h-4 text-[var(--color-primary)]" />
                                </div>
                                Your Details
                            </h3>

                            <div className="space-y-4">
                                {/* Name */}
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Full Name <span className="text-red-400">*</span></label>
                                    <div className="relative">
                                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                                        <input type="text" required value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                                            className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" placeholder="John Doe" />
                                    </div>
                                </div>

                                {/* Email & Phone */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Email</label>
                                        <div className="relative">
                                            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                                            <input type="email" value={form.email} onChange={(e) => setForm(p => ({ ...p, email: e.target.value }))}
                                                className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" placeholder="you@email.com" />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Phone</label>
                                        <div className="relative">
                                            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--color-text-muted)]" />
                                            <input type="tel" value={form.phone} onChange={(e) => setForm(p => ({ ...p, phone: e.target.value }))}
                                                className="w-full pl-11 pr-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" placeholder="+1 (555) 000-0000" />
                                        </div>
                                    </div>
                                </div>
                                <p className="text-xs text-[var(--color-text-muted)] -mt-1">Please provide at least an email or phone number.</p>

                                {/* Notes */}
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text)] mb-1.5">Notes <span className="text-[var(--color-text-muted)]">(optional)</span></label>
                                    <textarea value={form.notes} onChange={(e) => setForm(p => ({ ...p, notes: e.target.value }))}
                                        className="w-full px-4 py-3 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] resize-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent outline-none transition-all" rows={3} placeholder="Any special requests or information..." />
                                </div>

                                {/* Booking Summary */}
                                {selectedServiceData && (
                                    <div className="p-4 bg-[var(--color-surface-secondary)] rounded-xl border border-[var(--color-border)]">
                                        <p className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Booking Summary</p>
                                        <div className="space-y-1.5">
                                            <p className="text-sm font-medium text-[var(--color-text)]">{selectedServiceData.name}</p>
                                            <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5">
                                                <CalendarDays className="w-3.5 h-3.5" />
                                                {new Date(selectedSlot).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                            </p>
                                            <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5">
                                                <Clock className="w-3.5 h-3.5" />
                                                {new Date(selectedSlot).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {selectedServiceData.duration}min
                                            </p>
                                            {selectedServiceData.price > 0 && (
                                                <p className="text-sm font-semibold text-[var(--color-primary)] mt-1">${selectedServiceData.price}</p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Submit */}
                                <button type="submit" disabled={submitting}
                                    className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-sm text-base">
                                    {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send className="w-5 h-5" /> Confirm Booking</>}
                                </button>
                            </div>
                        </div>
                    )}
                </form>

                {/* Footer */}
                <div className="text-center mt-8">
                    <p className="text-xs text-[var(--color-text-muted)] flex items-center justify-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" /> Powered by <span className="font-semibold text-[var(--color-primary)]">CareOps</span>
                    </p>
                </div>
            </div>
        </div>
    );
}
