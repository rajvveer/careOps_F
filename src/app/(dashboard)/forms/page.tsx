'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast, getErrorMsg } from '@/components/Toast';
import { FileText, Plus, X, CheckCircle, Clock, AlertTriangle, Edit3, Trash2, ExternalLink, Link2, Copy, Share2, ChevronDown, Eye } from 'lucide-react';

export default function FormsPage() {
    const { user, workspace } = useAuth();
    const { toast } = useToast();
    const [templates, setTemplates] = useState<any[]>([]);
    const [submissions, setSubmissions] = useState<any[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [formType, setFormType] = useState<'custom' | 'google'>('custom');
    const [form, setForm] = useState({ name: '', fields: [{ name: '', type: 'text', required: true }], serviceTypeId: '', googleFormUrl: '' });
    const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
    const [serviceTypes, setServiceTypes] = useState<any[]>([]);
    const [previewGoogleForm, setPreviewGoogleForm] = useState<string | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [expandedSubmission, setExpandedSubmission] = useState<string | null>(null);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const [t, s, st] = await Promise.all([
                api.get('/forms/templates'),
                api.get('/forms/submissions'),
                api.get('/bookings/service-types')
            ]);
            setTemplates(t.data);
            setSubmissions(s.data.submissions || s.data);
            setServiceTypes(st.data);
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to load forms')); } finally { setLoading(false); }
    };

    const saveTemplate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const payload: any = {
                name: form.name,
                linkedServiceTypeId: form.serviceTypeId || undefined
            };

            if (formType === 'google') {
                if (!form.googleFormUrl) {
                    toast('Please enter a Google Form URL', 'error');
                    return;
                }
                payload.googleFormUrl = form.googleFormUrl;
                payload.fields = null;
            } else {
                payload.fields = form.fields;
                payload.googleFormUrl = null;
            }

            if (editingTemplateId) {
                await api.put(`/forms/templates/${editingTemplateId}`, payload);
                toast('Form template updated!', 'success');
            } else {
                await api.post('/forms/templates', payload);
                toast('Form template created!', 'success');
            }
            resetForm();
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to save form')); }
    };

    const editTemplate = (t: any) => {
        if (t.googleFormUrl) {
            setFormType('google');
            setForm({ name: t.name, fields: [{ name: '', type: 'text', required: true }], serviceTypeId: t.linkedServiceTypeId || '', googleFormUrl: t.googleFormUrl });
        } else {
            setFormType('custom');
            const fields = Array.isArray(t.fields) && t.fields.length > 0
                ? t.fields.map((f: any) => ({ name: f.name || '', type: f.type || 'text', required: f.required !== false }))
                : [{ name: '', type: 'text', required: true }];
            setForm({ name: t.name, fields, serviceTypeId: t.linkedServiceTypeId || '', googleFormUrl: '' });
        }
        setEditingTemplateId(t.id);
        setShowModal(true);
    };

    const deleteTemplate = async (id: string) => {
        setDeleting(true);
        try {
            await api.delete(`/forms/templates/${id}`);
            toast('Form template deleted', 'success');
            setDeleteConfirm(null);
            loadData();
        } catch (err: any) { toast(getErrorMsg(err, 'Failed to delete form')); } finally { setDeleting(false); }
    };

    const resetForm = () => {
        setForm({ name: '', fields: [{ name: '', type: 'text', required: true }], serviceTypeId: '', googleFormUrl: '' });
        setFormType('custom');
        setEditingTemplateId(null);
        setShowModal(false);
    };

    const addField = () => setForm(p => ({ ...p, fields: [...p.fields, { name: '', type: 'text', required: true }] }));
    const removeField = (index: number) => {
        if (form.fields.length <= 1) return;
        setForm(p => ({ ...p, fields: p.fields.filter((_, i) => i !== index) }));
    };

    const getFormLink = (templateId: string) => {
        const base = typeof window !== 'undefined' ? window.location.origin : '';
        return `${base}/public/${workspace?.id}/form/${templateId}`;
    };

    const copyLink = (templateId: string) => {
        const link = getFormLink(templateId);
        navigator.clipboard.writeText(link);
        toast('Form link copied to clipboard!', 'success');
    };

    // Convert Google Form URL to embeddable format
    const getEmbedUrl = (url: string) => {
        if (url.includes('/viewform')) return url;
        // If it's an edit link, convert to viewform
        return url.replace(/\/edit(\?.*)?$/, '/viewform');
    };

    const statusIcon: Record<string, any> = {
        PENDING: <Clock className="w-4 h-4 text-amber-500" />,
        COMPLETED: <CheckCircle className="w-4 h-4 text-emerald-500" />,
        OVERDUE: <AlertTriangle className="w-4 h-4 text-red-500" />,
    };

    const inputCls = "w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 text-gray-800 transition-all";

    return (
        <div className="space-y-6">
            {/* Templates */}
            {user?.role === 'OWNER' && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <h3 className="font-semibold text-gray-800">Form Templates</h3>
                        <button onClick={() => { resetForm(); setShowModal(true); }} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer w-fit">
                            <Plus className="w-4 h-4" /> Create Form
                        </button>
                    </div>
                    {templates.length === 0 ? (
                        <p className="text-sm text-gray-400 text-center py-8">No form templates yet. Create one or add a Google Form link.</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {templates.map((t: any) => (
                                <div key={t.id} className="p-4 bg-gray-50 rounded-xl border border-gray-100 group relative hover:shadow-sm transition-shadow">
                                    {/* Edit/Delete buttons */}
                                    <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => editTemplate(t)} className="p-1.5 rounded-lg bg-white hover:bg-blue-50 border border-gray-100 cursor-pointer" title="Edit">
                                            <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                                        </button>
                                        <button onClick={() => setDeleteConfirm(t.id)} className="p-1.5 rounded-lg bg-white hover:bg-red-50 border border-gray-100 cursor-pointer transition-colors" title="Delete">
                                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {t.googleFormUrl ? (
                                            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
                                                <Link2 className="w-4 h-4 text-green-600" />
                                            </div>
                                        ) : (
                                            <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                                                <FileText className="w-4 h-4 text-indigo-600" />
                                            </div>
                                        )}
                                        <div>
                                            <h4 className="font-medium text-sm text-gray-800">{t.name}</h4>
                                            {t.googleFormUrl && (
                                                <span className="text-[10px] font-semibold uppercase tracking-wider text-green-600 bg-green-50 px-1.5 py-0.5 rounded">Google Form</span>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-2">
                                        {t.googleFormUrl
                                            ? 'External Google Form'
                                            : `${Array.isArray(t.fields) ? t.fields.length : 0} fields`
                                        } • {t.linkedServiceType?.name || t.serviceType?.name || 'All services'}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-1">
                                        {t._count?.submissions || 0} submissions
                                    </p>
                                    {/* Actions */}
                                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-gray-100">
                                        {t.googleFormUrl ? (
                                            <>
                                                <button onClick={() => setPreviewGoogleForm(t.googleFormUrl)} className="text-[11px] font-medium text-indigo-500 hover:text-indigo-700 cursor-pointer flex items-center gap-1">
                                                    Preview
                                                </button>
                                                <a href={t.googleFormUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium text-gray-400 hover:text-gray-600 flex items-center gap-1">
                                                    Open <ExternalLink className="w-3 h-3" />
                                                </a>
                                            </>
                                        ) : (
                                            <>
                                                <button onClick={() => copyLink(t.id)}
                                                    className="text-[11px] font-medium text-indigo-500 hover:text-indigo-700 cursor-pointer flex items-center gap-1">
                                                    <Copy className="w-3 h-3" /> Copy Link
                                                </button>
                                                <a href={getFormLink(t.id)} target="_blank" rel="noopener noreferrer"
                                                    className="text-[11px] font-medium text-gray-400 hover:text-gray-600 flex items-center gap-1">
                                                    <ExternalLink className="w-3 h-3" /> Open
                                                </a>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Submissions */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6">
                <h3 className="font-semibold text-gray-800 mb-4">Form Submissions</h3>
                {loading ? (
                    <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-indigo-200 border-t-indigo-500 rounded-full animate-spin"></div></div>
                ) : submissions.length === 0 ? (
                    <p className="text-center text-sm text-gray-400 py-8">No form submissions yet</p>
                ) : (
                    <div className="space-y-2">
                        {submissions.map((sub: any) => (
                            <div key={sub.id} className="bg-gray-50 rounded-xl overflow-hidden">
                                <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 cursor-pointer hover:bg-gray-100 transition-colors"
                                    onClick={() => setExpandedSubmission(expandedSubmission === sub.id ? null : sub.id)}>
                                    {statusIcon[sub.status] || statusIcon.PENDING}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-sm text-gray-800 truncate">{sub.formTemplate?.name || 'Form'}</p>
                                        <p className="text-xs text-gray-500">{sub.contact?.name || 'Unknown'} — {new Date(sub.createdAt).toLocaleDateString()}</p>
                                    </div>
                                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${sub.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                                        sub.status === 'OVERDUE' ? 'bg-red-100 text-red-700' :
                                            'bg-amber-100 text-amber-700'
                                        }`}>{sub.status}</span>
                                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${expandedSubmission === sub.id ? 'rotate-180' : ''}`} />
                                </div>
                                {expandedSubmission === sub.id && (
                                    <div className="px-4 pb-4 border-t border-gray-100">
                                        <div className="mt-3 space-y-2">
                                            {/* Contact Info */}
                                            <div className="grid grid-cols-2 gap-2 text-xs">
                                                {sub.contact?.name && (
                                                    <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                                                        <span className="text-gray-400 font-semibold uppercase text-[10px]">Name</span>
                                                        <p className="text-gray-700 font-medium mt-0.5">{sub.contact.name}</p>
                                                    </div>
                                                )}
                                                {sub.contact?.email && (
                                                    <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                                                        <span className="text-gray-400 font-semibold uppercase text-[10px]">Email</span>
                                                        <p className="text-gray-700 font-medium mt-0.5">{sub.contact.email}</p>
                                                    </div>
                                                )}
                                                {sub.contact?.phone && (
                                                    <div className="bg-white rounded-lg p-2.5 border border-gray-100">
                                                        <span className="text-gray-400 font-semibold uppercase text-[10px]">Phone</span>
                                                        <p className="text-gray-700 font-medium mt-0.5">{sub.contact.phone}</p>
                                                    </div>
                                                )}
                                            </div>
                                            {/* Form Data */}
                                            {sub.data && typeof sub.data === 'object' && Object.keys(sub.data).length > 0 ? (
                                                <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
                                                    <div className="px-3 py-2 bg-indigo-50 border-b border-indigo-100">
                                                        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Form Responses</p>
                                                    </div>
                                                    <div className="divide-y divide-gray-50">
                                                        {Object.entries(sub.data).map(([key, value]: [string, any]) => (
                                                            <div key={key} className="px-3 py-2.5 text-xs">
                                                                <span className="font-semibold text-gray-500 block mb-1">{key}</span>
                                                                <p className="text-gray-800 font-medium whitespace-pre-wrap break-words">{String(value) || '—'}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : sub.status === 'PENDING' ? (
                                                <p className="text-xs text-amber-500 italic py-2">⏳ Waiting for client to fill out this form...</p>
                                            ) : (
                                                <p className="text-xs text-gray-400 italic py-2">No form data recorded</p>
                                            )}
                                            {/* Linked booking info */}
                                            {sub.booking && (
                                                <div className="bg-blue-50 rounded-lg p-2.5 border border-blue-100 text-xs">
                                                    <span className="text-blue-500 font-semibold">📅 Linked Booking:</span>
                                                    <span className="text-blue-700 ml-1">{sub.booking.serviceType?.name} — {new Date(sub.booking.dateTime).toLocaleDateString()}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Create/Edit Template Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" style={{ animation: 'fadeIn 0.15s ease-out' }}>
                    <div className="bg-white rounded-2xl shadow-2xl p-5 sm:p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto" style={{ animation: 'slideUp 0.2s ease-out' }}>
                        <div className="flex justify-between items-center mb-5">
                            <h3 className="font-semibold text-gray-800">{editingTemplateId ? 'Edit Form Template' : 'Create Form Template'}</h3>
                            <button onClick={resetForm} className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"><X className="w-5 h-5 text-gray-400" /></button>
                        </div>

                        {/* Form Type Selector */}
                        {!editingTemplateId && (
                            <div className="flex gap-2 mb-5 p-1 bg-gray-100 rounded-xl">
                                <button type="button" onClick={() => setFormType('custom')}
                                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${formType === 'custom' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}>
                                    <FileText className="w-4 h-4 inline mr-1.5" />Custom Form
                                </button>
                                <button type="button" onClick={() => setFormType('google')}
                                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${formType === 'google' ? 'bg-white shadow text-gray-800' : 'text-gray-500 hover:text-gray-700'}`}>
                                    <Link2 className="w-4 h-4 inline mr-1.5" />Google Form
                                </button>
                            </div>
                        )}

                        <form onSubmit={saveTemplate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Form Name</label>
                                <input type="text" required value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                                    className={inputCls} placeholder="e.g. Intake Form" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Link to Service (optional)</label>
                                <select value={form.serviceTypeId} onChange={(e) => setForm(p => ({ ...p, serviceTypeId: e.target.value }))}
                                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white text-gray-800 focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all">
                                    <option value="">All services</option>
                                    {serviceTypes.map((st: any) => <option key={st.id} value={st.id}>{st.name}</option>)}
                                </select>
                            </div>

                            {formType === 'google' ? (
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">Google Form URL</label>
                                    <input type="url" required value={form.googleFormUrl}
                                        onChange={(e) => setForm(p => ({ ...p, googleFormUrl: e.target.value }))}
                                        className={inputCls}
                                        placeholder="https://docs.google.com/forms/d/e/..." />
                                    <p className="text-xs text-gray-400 mt-1.5">
                                        Paste the shareable link from your Google Form. Go to your form → Send → Link icon → Copy.
                                    </p>
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">Fields</label>
                                    <p className="text-xs text-gray-400 mb-2">Name, email, and phone are collected automatically. Add only your business-specific fields below.</p>
                                    {form.fields.map((field, i) => (
                                        <div key={i} className="flex gap-2 mb-2">
                                            <input type="text" required value={field.name} onChange={(e) => {
                                                const fields = [...form.fields]; fields[i] = { ...fields[i], name: e.target.value }; setForm(p => ({ ...p, fields }));
                                            }} className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white text-gray-800" placeholder="Field name" />
                                            <select value={field.type} onChange={(e) => {
                                                const fields = [...form.fields]; fields[i] = { ...fields[i], type: e.target.value }; setForm(p => ({ ...p, fields }));
                                            }} className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white text-gray-800">
                                                <option value="text">Text</option>
                                                <option value="email">Email</option>
                                                <option value="phone">Phone</option>
                                                <option value="textarea">Textarea</option>
                                                <option value="file">File</option>
                                                <option value="checkbox">Checkbox</option>
                                            </select>
                                            {form.fields.length > 1 && (
                                                <button type="button" onClick={() => removeField(i)} className="p-2 rounded-lg hover:bg-red-50 cursor-pointer" title="Remove field">
                                                    <X className="w-4 h-4 text-red-400" />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                    <button type="button" onClick={addField} className="text-sm text-indigo-500 hover:underline cursor-pointer">+ Add Field</button>
                                </div>
                            )}

                            <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-colors cursor-pointer">
                                {editingTemplateId ? 'Update Template' : 'Create Template'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Google Form Preview Modal */}
            {previewGoogleForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" style={{ animation: 'fadeIn 0.15s ease-out' }}>
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl h-[80vh] flex flex-col overflow-hidden">
                        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <Link2 className="w-4 h-4 text-green-600" />
                                <h3 className="font-semibold text-gray-800 text-sm">Google Form Preview</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <a href={previewGoogleForm} target="_blank" rel="noopener noreferrer"
                                    className="text-xs text-indigo-500 hover:text-indigo-700 flex items-center gap-1 cursor-pointer">
                                    Open in new tab <ExternalLink className="w-3 h-3" />
                                </a>
                                <button onClick={() => setPreviewGoogleForm(null)} className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer">
                                    <X className="w-5 h-5 text-gray-400" />
                                </button>
                            </div>
                        </div>
                        <iframe
                            src={getEmbedUrl(previewGoogleForm)}
                            className="flex-1 w-full border-0"
                            title="Google Form"
                        />
                    </div>
                </div>
            )}

            <style jsx>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>

            {/* Delete Confirmation Modal */}
            {deleteConfirm && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 animate-fade-in">
                    <div className="glass-card p-6 w-full max-w-sm mx-4 animate-slide-in-up">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                                <AlertTriangle className="w-5 h-5 text-red-500" />
                            </div>
                            <div>
                                <h3 className="font-semibold text-[var(--color-text)]">Delete Form Template</h3>
                                <p className="text-xs text-[var(--color-text-secondary)]">This cannot be undone</p>
                            </div>
                        </div>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-5">
                            Delete <strong>{templates.find(t => t.id === deleteConfirm)?.name}</strong>? All submissions for this template will also be removed.
                        </p>
                        <div className="flex gap-2 justify-end">
                            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-gray-100 rounded-xl cursor-pointer transition-colors">Cancel</button>
                            <button onClick={() => deleteTemplate(deleteConfirm!)} disabled={deleting}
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
