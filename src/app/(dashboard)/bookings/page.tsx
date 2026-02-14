'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast, getErrorMsg } from '@/components/Toast';
import { Calendar, Plus, Clock, MapPin, X, CheckCircle, XCircle, Edit3, Trash2, DollarSign, ChevronDown, ChevronUp, Search, Filter, AlertTriangle, Download } from 'lucide-react';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function BookingsPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [bookings, setBookings] = useState<any[]>([]);
    const [serviceTypes, setServiceTypes] = useState<any[]>([]);
    const [showServiceModal, setShowServiceModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [serviceForm, setServiceForm] = useState({ name: '', duration: 30, price: 0, location: '', description: '' });
    const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
    const [availForm, setAvailForm] = useState({ dayOfWeek: 1, startTime: '09:00', endTime: '17:00' });
    const [selectedService, setSelectedService] = useState<string>('');
    const [expandedService, setExpandedService] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [filterService, setFilterService] = useState('ALL');
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const [b, s] = await Promise.all([api.get('/bookings'), api.get('/bookings/service-types')]);
            setBookings(b.data.bookings || b.data);
            setServiceTypes(s.data);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to load bookings')); } finally { setLoading(false); }
    };

    const createServiceType = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingServiceId) {
                await api.put(`/bookings/service-types/${editingServiceId}`, serviceForm);
                toast('Service updated!', 'success');
            } else {
                await api.post('/bookings/service-types', serviceForm);
                toast('Service created!', 'success');
            }
            resetServiceForm();
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to save service')); }
    };

    const editService = (st: any) => {
        setServiceForm({ name: st.name, duration: st.duration, price: st.price || 0, location: st.location || '', description: st.description || '' });
        setEditingServiceId(st.id);
        setShowServiceModal(true);
    };

    const deleteService = async (id: string) => {
        setDeleting(true);
        try {
            await api.delete(`/bookings/service-types/${id}`);
            toast('Service deleted', 'success');
            setDeleteConfirm(null);
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to delete service')); } finally { setDeleting(false); }
    };

    const filteredBookings = bookings.filter(b => {
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            const name = (b.contact?.name || '').toLowerCase();
            const service = (b.serviceType?.name || '').toLowerCase();
            if (!name.includes(q) && !service.includes(q)) return false;
        }
        if (filterStatus !== 'ALL' && b.status !== filterStatus) return false;
        if (filterService !== 'ALL' && b.serviceTypeId !== filterService) return false;
        return true;
    });

    const exportCSV = () => {
        const headers = ['Client', 'Service', 'Date', 'Status'];
        const rows = filteredBookings.map(b => [
            b.contact?.name || 'Unknown',
            b.serviceType?.name || '',
            new Date(b.dateTime).toLocaleString(),
            b.status
        ]);
        const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click(); URL.revokeObjectURL(url);
        toast('CSV downloaded', 'success');
    };

    const resetServiceForm = () => {
        setServiceForm({ name: '', duration: 30, price: 0, location: '', description: '' });
        setEditingServiceId(null);
        setShowServiceModal(false);
    };

    const addAvailability = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedService) { toast('Please select a service first', 'error'); return; }
        try {
            await api.post('/bookings/availability/add', {
                serviceTypeId: selectedService,
                slots: [availForm]
            });
            toast('Availability slot added!', 'success');
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to add availability')); }
    };

    const deleteSlot = async (slotId: string) => {
        try {
            await api.delete(`/bookings/availability/${slotId}`);
            toast('Slot removed', 'success');
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to remove slot')); }
    };

    const updateStatus = async (id: string, status: string) => {
        try {
            await api.patch(`/bookings/${id}/status`, { status });
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to update status')); }
    };

    const statusColor: Record<string, string> = {
        CONFIRMED: 'bg-blue-100 text-blue-700',
        COMPLETED: 'bg-green-100 text-green-700',
        CANCELLED: 'bg-gray-100 text-gray-700',
        NO_SHOW: 'bg-red-100 text-red-700',
        PENDING: 'bg-yellow-100 text-yellow-700',
    };

    const inputCls = "w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] outline-none focus:ring-2 focus:ring-[var(--color-primary)]";

    return (
        <div className="space-y-6">
            {/* Service Types */}
            {user?.role === 'OWNER' && (
                <div className="glass-card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-[var(--color-text)]">Service Types</h3>
                        <button onClick={() => { resetServiceForm(); setShowServiceModal(true); }} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer">
                            <Plus className="w-4 h-4" /> Add Service
                        </button>
                    </div>
                    {serviceTypes.length === 0 ? (
                        <p className="text-sm text-[var(--color-text-muted)] text-center py-4">No service types yet. Create one to start accepting bookings.</p>
                    ) : (
                        <div className="space-y-3">
                            {serviceTypes.map((st: any) => {
                                const isExpanded = expandedService === st.id;
                                const slots = st.availability || [];
                                return (
                                    <div key={st.id} className="bg-[var(--color-surface-secondary)] rounded-xl border border-[var(--color-border)] overflow-hidden">
                                        {/* Service header */}
                                        <div className="p-4 flex items-center gap-3">
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-medium text-[var(--color-text)]">{st.name}</h4>
                                                {st.description && <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{st.description}</p>}
                                                <div className="flex items-center gap-3 mt-1.5 text-xs text-[var(--color-text-secondary)]">
                                                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{st.duration}min</span>
                                                    {st.location && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{st.location}</span>}
                                                    <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${st.price || 0}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button onClick={() => setExpandedService(isExpanded ? null : st.id)}
                                                    className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-[var(--color-border)] cursor-pointer transition-all"
                                                    title={isExpanded ? "Hide slots" : `Show ${slots.length} slots`}>
                                                    <div className="flex items-center gap-1 text-xs text-[var(--color-text-secondary)]">
                                                        <Calendar className="w-3.5 h-3.5" />
                                                        <span className="font-medium">{slots.length}</span>
                                                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                                    </div>
                                                </button>
                                                <button onClick={() => editService(st)} className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-[var(--color-border)] cursor-pointer transition-all" title="Edit">
                                                    <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                                                </button>
                                                <button onClick={() => setDeleteConfirm(st.id)} className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-[var(--color-border)] cursor-pointer transition-all" title="Delete">
                                                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Expanded slots list */}
                                        {isExpanded && (
                                            <div className="border-t border-[var(--color-border)] bg-white/50 px-4 py-3">
                                                {slots.length === 0 ? (
                                                    <p className="text-xs text-[var(--color-text-muted)] text-center py-2">No availability slots configured yet. Add one below.</p>
                                                ) : (
                                                    <div className="space-y-1.5">
                                                        <p className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Availability Slots</p>
                                                        {slots.map((slot: any) => (
                                                            <div key={slot.id} className="flex items-center justify-between py-2 px-3 bg-[var(--color-surface-secondary)] rounded-lg group">
                                                                <div className="flex items-center gap-3">
                                                                    <span className="text-xs font-semibold text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-2 py-1 rounded-md min-w-[36px] text-center">
                                                                        {DAY_NAMES[slot.dayOfWeek]}
                                                                    </span>
                                                                    <span className="text-sm text-[var(--color-text)]">
                                                                        {slot.startTime} — {slot.endTime}
                                                                    </span>
                                                                </div>
                                                                <button onClick={() => deleteSlot(slot.id)}
                                                                    className="p-1 rounded hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                                                    title="Remove slot">
                                                                    <X className="w-3.5 h-3.5 text-red-400" />
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* Availability Form */}
                    {serviceTypes.length > 0 && (
                        <form onSubmit={addAvailability} className="mt-4 p-4 bg-[var(--color-surface-secondary)] rounded-xl">
                            <h4 className="text-sm font-medium text-[var(--color-text)] mb-3">Add Availability Slot</h4>
                            <div className="flex flex-wrap gap-3 items-end">
                                <div>
                                    <label className="block text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-1">Service</label>
                                    <select value={selectedService} onChange={(e) => setSelectedService(e.target.value)}
                                        className="px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm bg-white text-[var(--color-text)]">
                                        <option value="">Select service</option>
                                        {serviceTypes.map((st: any) => <option key={st.id} value={st.id}>{st.name}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-1">Day</label>
                                    <select value={availForm.dayOfWeek} onChange={(e) => setAvailForm(p => ({ ...p, dayOfWeek: +e.target.value }))}
                                        className="px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm bg-white text-[var(--color-text)]">
                                        {DAY_NAMES.map((d, i) => <option key={i} value={i}>{d}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-1">Start</label>
                                    <input type="time" value={availForm.startTime} onChange={(e) => setAvailForm(p => ({ ...p, startTime: e.target.value }))}
                                        className="px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm bg-white text-[var(--color-text)]" />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-1">End</label>
                                    <input type="time" value={availForm.endTime} onChange={(e) => setAvailForm(p => ({ ...p, endTime: e.target.value }))}
                                        className="px-3 py-2 border border-[var(--color-border)] rounded-lg text-sm bg-white text-[var(--color-text)]" />
                                </div>
                                <button type="submit" className="px-4 py-2 bg-[var(--color-primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 cursor-pointer">Add Slot</button>
                            </div>
                        </form>
                    )}
                </div>
            )}

            {/* Bookings List */}
            <div className="glass-card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <h3 className="font-semibold text-[var(--color-text)] flex items-center gap-2">
                        All Bookings
                        {bookings.length > 0 && <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium">{filteredBookings.length}</span>}
                    </h3>
                    {bookings.length > 0 && (
                        <button onClick={exportCSV} className="px-3 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)] border border-[var(--color-border)] rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors">
                            <Download className="w-3.5 h-3.5" /> Export CSV
                        </button>
                    )}
                </div>

                {/* Search & Filters */}
                {bookings.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                        <div className="relative flex-1 min-w-[200px]">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                            <input type="text" placeholder="Search by client or service..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
                        </div>
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                            className="px-3 py-2 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]">
                            <option value="ALL">All Statuses</option>
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="COMPLETED">Completed</option>
                            <option value="NO_SHOW">No-Show</option>
                            <option value="CANCELLED">Cancelled</option>
                        </select>
                        <select value={filterService} onChange={e => setFilterService(e.target.value)}
                            className="px-3 py-2 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]">
                            <option value="ALL">All Services</option>
                            {serviceTypes.map((st: any) => <option key={st.id} value={st.id}>{st.name}</option>)}
                        </select>
                    </div>
                )}

                {loading ? (
                    <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-2 border-[var(--color-primary)]/20 border-t-[var(--color-primary)] rounded-full animate-spin"></div>
                    </div>
                ) : filteredBookings.length === 0 ? (
                    <p className="text-center text-sm text-[var(--color-text-muted)] py-8">{bookings.length > 0 ? 'No bookings match your filters' : 'No bookings yet'}</p>
                ) : (
                    <div className="space-y-2">
                        {filteredBookings.map((b: any) => (
                            <div key={b.id} className="flex items-center gap-4 p-4 bg-[var(--color-surface-secondary)] rounded-xl hover:bg-[var(--color-border)]/30 transition-colors">
                                <div className="p-2 bg-[var(--color-primary)]/10 rounded-lg">
                                    <Calendar className="w-5 h-5 text-[var(--color-primary)]" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-sm text-[var(--color-text)]">{b.contact?.name || 'Unknown'}</p>
                                    <p className="text-xs text-[var(--color-text-secondary)]">{b.serviceType?.name} — {new Date(b.dateTime).toLocaleString()}</p>
                                </div>
                                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColor[b.status] || 'bg-gray-100'}`}>
                                    {b.status}
                                </span>
                                {b.status === 'CONFIRMED' && (
                                    <div className="flex gap-1">
                                        <button onClick={() => updateStatus(b.id, 'COMPLETED')} className="p-1.5 rounded-lg hover:bg-green-50 cursor-pointer transition-colors" title="Mark Completed">
                                            <CheckCircle className="w-4 h-4 text-[var(--color-success)]" />
                                        </button>
                                        <button onClick={() => updateStatus(b.id, 'NO_SHOW')} className="p-1.5 rounded-lg hover:bg-red-50 cursor-pointer transition-colors" title="Mark No-Show">
                                            <XCircle className="w-4 h-4 text-[var(--color-danger)]" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Service Type Modal (Create + Edit) */}
            {showServiceModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in">
                    <div className="glass-card p-6 w-full max-w-md mx-4 animate-slide-in-up">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-[var(--color-text)]">{editingServiceId ? 'Edit Service' : 'New Service Type'}</h3>
                            <button onClick={resetServiceForm} className="p-1 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer"><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={createServiceType} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Service Name</label>
                                <input type="text" required value={serviceForm.name} onChange={(e) => setServiceForm(p => ({ ...p, name: e.target.value }))}
                                    className={inputCls} placeholder="e.g. Consultation" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Description (optional)</label>
                                <input type="text" value={serviceForm.description} onChange={(e) => setServiceForm(p => ({ ...p, description: e.target.value }))}
                                    className={inputCls} placeholder="Brief description of the service" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Duration (min)</label>
                                    <input type="number" value={serviceForm.duration} onChange={(e) => setServiceForm(p => ({ ...p, duration: +e.target.value }))}
                                        className={inputCls} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Price ($)</label>
                                    <input type="number" value={serviceForm.price} onChange={(e) => setServiceForm(p => ({ ...p, price: +e.target.value }))}
                                        className={inputCls} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Location</label>
                                <input type="text" value={serviceForm.location} onChange={(e) => setServiceForm(p => ({ ...p, location: e.target.value }))}
                                    className={inputCls} placeholder="e.g. Office, Online" />
                            </div>
                            <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors cursor-pointer">
                                {editingServiceId ? 'Update Service' : 'Create Service'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Service Confirmation */}
            {deleteConfirm && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in">
                    <div className="glass-card p-6 w-full max-w-sm mx-4 animate-slide-in-up">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-[var(--color-text)]">Delete Service</h3>
                                <p className="text-xs text-[var(--color-text-secondary)]">This cannot be undone</p>
                            </div>
                        </div>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
                            Are you sure you want to delete <strong>{serviceTypes.find(s => s.id === deleteConfirm)?.name}</strong>? All related availability slots will also be removed.
                        </p>
                        <div className="flex gap-2 justify-end">
                            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-gray-100 rounded-xl cursor-pointer transition-colors">Cancel</button>
                            <button onClick={() => deleteService(deleteConfirm!)} disabled={deleting}
                                className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-xl cursor-pointer transition-colors disabled:opacity-50 flex items-center gap-1.5">
                                {deleting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
