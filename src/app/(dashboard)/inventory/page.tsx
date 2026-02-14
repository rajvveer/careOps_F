'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast, getErrorMsg } from '@/components/Toast';
import { Package, Plus, X, AlertTriangle, Edit2, Trash2, Search } from 'lucide-react';

export default function InventoryPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [items, setItems] = useState<any[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ name: '', quantity: 0, threshold: 5, unit: 'units' });
    const [searchQuery, setSearchQuery] = useState('');
    const [filterLow, setFilterLow] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const res = await api.get('/inventory');
            setItems(res.data);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to load inventory')); } finally { setLoading(false); }
    };

    const createItem = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/inventory', form);
            setForm({ name: '', quantity: 0, threshold: 5, unit: 'units' });
            setShowModal(false);
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to add item')); }
    };

    const updateQuantity = async (id: string, change: number) => {
        const item = items.find(i => i.id === id);
        if (!item) return;
        try {
            await api.put(`/inventory/${id}`, { quantity: Math.max(0, item.quantity + change) });
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to update quantity')); }
    };

    const deleteItem = async (id: string) => {
        setDeleting(true);
        try {
            await api.delete(`/inventory/${id}`);
            toast('Item deleted', 'success');
            setDeleteConfirm(null);
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to delete item')); } finally { setDeleting(false); }
    };

    const filteredItems = items.filter(item => {
        if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        if (filterLow && item.quantity > item.threshold) return false;
        return true;
    });

    const lowCount = items.filter(i => i.quantity <= i.threshold).length;

    return (
        <div className="space-y-6">
            <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-[var(--color-text)]">Inventory Items</h3>
                        {items.length > 0 && <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium">{items.length}</span>}
                        {lowCount > 0 && <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-medium">{lowCount} low</span>}
                    </div>
                    {user?.role === 'OWNER' && (
                        <button onClick={() => setShowModal(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer">
                            <Plus className="w-4 h-4" /> Add Item
                        </button>
                    )}
                </div>

                {/* Search & Filter */}
                {items.length > 0 && (
                    <div className="flex gap-2 mb-4">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                            <input type="text" placeholder="Search items..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)] outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
                        </div>
                        <button onClick={() => setFilterLow(!filterLow)}
                            className={`px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer transition-all flex items-center gap-1.5 ${filterLow ? 'bg-red-50 border-red-200 text-red-700' : 'border-[var(--color-border)] text-[var(--color-text-secondary)]'}`}>
                            <AlertTriangle className="w-3.5 h-3.5" /> Low Stock
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-[var(--color-primary)]/20 border-t-[var(--color-primary)] rounded-full animate-spin"></div></div>
                ) : items.length === 0 ? (
                    <p className="text-center text-sm text-[var(--color-text-muted)] py-8">No inventory items yet</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredItems.length === 0 && <p className="text-sm text-[var(--color-text-muted)] col-span-full text-center py-4">No items match your search</p>}
                        {filteredItems.map((item: any) => {
                            const isLow = item.quantity <= item.threshold;
                            const isCritical = item.quantity === 0;
                            return (
                                <div key={item.id} className={`p-4 rounded-xl border transition-all ${isCritical ? 'bg-red-50 border-red-200' :
                                    isLow ? 'bg-yellow-50 border-yellow-200' :
                                        'bg-[var(--color-surface-secondary)] border-[var(--color-border)]'
                                    }`}>
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-2">
                                            <Package className={`w-5 h-5 ${isCritical ? 'text-[var(--color-danger)]' : isLow ? 'text-[var(--color-warning)]' : 'text-[var(--color-primary)]'}`} />
                                            <h4 className="font-medium text-sm text-[var(--color-text)]">{item.name}</h4>
                                        </div>
                                        {isLow && <AlertTriangle className={`w-4 h-4 ${isCritical ? 'text-[var(--color-danger)]' : 'text-[var(--color-warning)]'}`} />}
                                    </div>
                                    <div className="mt-3 flex items-center justify-between">
                                        <div>
                                            <p className={`text-2xl font-bold ${isCritical ? 'text-[var(--color-danger)]' : isLow ? 'text-[var(--color-warning)]' : 'text-[var(--color-text)]'}`}>
                                                {item.quantity}
                                            </p>
                                            <p className="text-xs text-[var(--color-text-muted)]">{item.unit} • threshold: {item.threshold}</p>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <button onClick={() => updateQuantity(item.id, -1)} className="w-8 h-8 rounded-lg bg-white border border-[var(--color-border)] flex items-center justify-center hover:bg-[var(--color-surface-secondary)] cursor-pointer text-[var(--color-text)]">−</button>
                                            <button onClick={() => updateQuantity(item.id, 1)} className="w-8 h-8 rounded-lg bg-white border border-[var(--color-border)] flex items-center justify-center hover:bg-[var(--color-surface-secondary)] cursor-pointer text-[var(--color-text)]">+</button>
                                            {user?.role === 'OWNER' && (
                                                <button onClick={() => setDeleteConfirm(item.id)} className="w-8 h-8 rounded-lg hover:bg-red-50 flex items-center justify-center cursor-pointer transition-colors">
                                                    <Trash2 className="w-4 h-4 text-[var(--color-danger)]" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in">
                    <div className="glass-card p-6 w-full max-w-md mx-4 animate-slide-in-up">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-[var(--color-text)]">Add Inventory Item</h3>
                            <button onClick={() => setShowModal(false)} className="p-1 rounded-lg hover:bg-[var(--color-surface-secondary)] cursor-pointer"><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={createItem} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Item Name</label>
                                <input type="text" required value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                                    className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-[var(--color-primary)] text-[var(--color-text)]" placeholder="e.g. Consultation Forms" />
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Quantity</label>
                                    <input type="number" value={form.quantity} onChange={(e) => setForm(p => ({ ...p, quantity: +e.target.value }))}
                                        className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Threshold</label>
                                    <input type="number" value={form.threshold} onChange={(e) => setForm(p => ({ ...p, threshold: +e.target.value }))}
                                        className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Unit</label>
                                    <input type="text" value={form.unit} onChange={(e) => setForm(p => ({ ...p, unit: e.target.value }))}
                                        className="w-full px-3 py-2.5 border border-[var(--color-border)] rounded-xl text-sm bg-white text-[var(--color-text)]" />
                                </div>
                            </div>
                            <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors cursor-pointer">Add Item</button>
                        </form>
                    </div>
                </div>
            )}
            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in">
                    <div className="glass-card p-6 w-full max-w-sm mx-4 animate-slide-in-up">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-[var(--color-text)]">Delete Item</h3>
                                <p className="text-xs text-[var(--color-text-secondary)]">This cannot be undone</p>
                            </div>
                        </div>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
                            Delete <strong>{items.find(i => i.id === deleteConfirm)?.name}</strong> from inventory?
                        </p>
                        <div className="flex gap-2 justify-end">
                            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-gray-100 rounded-xl cursor-pointer transition-colors">Cancel</button>
                            <button onClick={() => deleteItem(deleteConfirm!)} disabled={deleting}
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
