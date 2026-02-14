'use client';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { FileText, CheckCircle, Loader2, AlertCircle, ExternalLink } from 'lucide-react';
import { API_BASE_URL } from '@/lib/config';

const API = API_BASE_URL;

export default function PublicFormPage() {
    const { workspaceId, templateId } = useParams();
    const [formData, setFormData] = useState<any>(null);
    const [values, setValues] = useState<Record<string, string>>({});
    const searchParams = useSearchParams();
    // Pre-fill contact info from query params (when linked from a booking email)
    const prefillName = searchParams.get('name') || '';
    const prefillEmail = searchParams.get('email') || '';
    const prefillPhone = searchParams.get('phone') || '';
    const hasPrefill = !!(prefillName || prefillEmail);
    const [contactInfo, setContactInfo] = useState({ name: prefillName, email: prefillEmail, phone: prefillPhone });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch(`${API}/public/${workspaceId}/form-template/${templateId}`)
            .then(r => {
                if (!r.ok) throw new Error('Form not found');
                return r.json();
            })
            .then(data => {
                setFormData(data);
                // Filter out fields that duplicate the contact info section
                const contactFieldNames = ['full name', 'name', 'email', 'email address', 'phone', 'phone number', 'mobile', 'contact'];
                const customFields = (data.fields && Array.isArray(data.fields))
                    ? data.fields.filter((f: any) => !contactFieldNames.includes(f.name?.toLowerCase().trim()))
                    : [];
                // Initialize field values for non-contact fields only
                const init: Record<string, string> = {};
                customFields.forEach((f: any) => { init[f.name] = ''; });
                setValues(init);
            })
            .catch(err => setError(err.message))
            .finally(() => setLoading(false));
    }, [workspaceId, templateId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!contactInfo.name) return;
        if (!contactInfo.email && !contactInfo.phone) return;

        setSubmitting(true);
        try {
            const res = await fetch(`${API}/public/${workspaceId}/form-template/${templateId}/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    data: values,
                    name: contactInfo.name,
                    email: contactInfo.email || undefined,
                    phone: contactInfo.phone || undefined
                })
            });
            if (!res.ok) throw new Error('Submission failed');
            setSubmitted(true);
        } catch {
            setError('Failed to submit form. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
            </div>
        );
    }

    if (error && !formData) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md text-center">
                    <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
                    <h2 className="text-lg font-semibold text-gray-800">Form Not Found</h2>
                    <p className="text-sm text-gray-500 mt-2">This form may have been removed or the link is incorrect.</p>
                </div>
            </div>
        );
    }

    // If it's a Google Form, redirect to it
    if (formData?.googleFormUrl) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30 flex flex-col">
                {/* Header */}
                <div className="bg-white border-b border-gray-100 px-6 py-4">
                    <div className="max-w-4xl mx-auto flex items-center justify-between">
                        <div>
                            <h1 className="text-lg font-semibold text-gray-800">{formData.formName}</h1>
                            <p className="text-xs text-gray-400">{formData.businessName}</p>
                        </div>
                        <a href={formData.googleFormUrl} target="_blank" rel="noopener noreferrer"
                            className="text-sm text-indigo-500 hover:text-indigo-700 flex items-center gap-1">
                            Open in new tab <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                    </div>
                </div>
                {/* Embedded Google Form */}
                <div className="flex-1">
                    <iframe
                        src={formData.googleFormUrl.replace(/\/edit(\?.*)?$/, '/viewform')}
                        className="w-full h-full border-0"
                        style={{ minHeight: 'calc(100vh - 65px)' }}
                        title={formData.formName}
                    />
                </div>
            </div>
        );
    }

    if (submitted) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md text-center" style={{ animation: 'slideUp 0.3s ease-out' }}>
                    <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <CheckCircle className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-800">Form Submitted!</h2>
                    <p className="text-gray-500 mt-2 text-sm">Thank you for filling out this form. {formData.businessName} will review your response shortly.</p>
                </div>
                <style jsx>{`@keyframes slideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30 py-8 px-4">
            <div className="max-w-xl mx-auto">
                {/* Header */}
                <div className="text-center mb-6">
                    <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg shadow-indigo-200">
                        <FileText className="w-6 h-6 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800">{formData.formName}</h1>
                    <p className="text-sm text-gray-500 mt-1">{formData.businessName}</p>
                    {formData.linkedService && (
                        <span className="inline-block mt-2 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-medium">
                            {formData.linkedService}
                        </span>
                    )}
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 space-y-5">
                    {/* Contact Info — skip if pre-filled from booking */}
                    {hasPrefill ? (
                        <div className="pb-4 border-b border-gray-100">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Your Information</p>
                            <div className="flex flex-wrap gap-3 text-sm text-gray-700">
                                <span className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg font-medium">{contactInfo.name}</span>
                                {contactInfo.email && <span className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg">{contactInfo.email}</span>}
                                {contactInfo.phone && <span className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg">{contactInfo.phone}</span>}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3 pb-4 border-b border-gray-100">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Your Information</p>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">Name <span className="text-red-400">*</span></label>
                                <input type="text" required value={contactInfo.name}
                                    onChange={e => setContactInfo(p => ({ ...p, name: e.target.value }))}
                                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 outline-none transition-all"
                                    placeholder="Your full name" />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">Email</label>
                                    <input type="email" value={contactInfo.email}
                                        onChange={e => setContactInfo(p => ({ ...p, email: e.target.value }))}
                                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 outline-none transition-all"
                                        placeholder="email@example.com" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">Phone</label>
                                    <input type="tel" value={contactInfo.phone}
                                        onChange={e => setContactInfo(p => ({ ...p, phone: e.target.value }))}
                                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 outline-none transition-all"
                                        placeholder="+1 234 567 890" />
                                </div>
                            </div>
                            {!contactInfo.email && !contactInfo.phone && (
                                <p className="text-xs text-amber-600">Please provide at least email or phone number.</p>
                            )}
                        </div>
                    )}

                    {/* Dynamic Fields */}
                    {(() => {
                        const contactFieldNames = ['full name', 'name', 'email', 'email address', 'phone', 'phone number', 'mobile', 'contact'];
                        const filteredFields = formData.fields && Array.isArray(formData.fields)
                            ? formData.fields.filter((f: any) => !contactFieldNames.includes(f.name?.toLowerCase().trim()))
                            : [];
                        return filteredFields.length > 0 && (
                            <div className="space-y-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Form Details</p>
                                {filteredFields.map((field: any, i: number) => (
                                    <div key={i}>
                                        <label className="block text-sm font-medium text-gray-600 mb-1">
                                            {field.name} {field.required && <span className="text-red-400">*</span>}
                                        </label>
                                        {field.type === 'textarea' ? (
                                            <textarea
                                                required={field.required}
                                                value={values[field.name] || ''}
                                                onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
                                                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 outline-none transition-all min-h-[100px] resize-y"
                                                placeholder={`Enter ${field.name.toLowerCase()}`}
                                            />
                                        ) : field.type === 'checkbox' ? (
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input type="checkbox"
                                                    checked={values[field.name] === 'true'}
                                                    onChange={e => setValues(p => ({ ...p, [field.name]: e.target.checked ? 'true' : 'false' }))}
                                                    className="w-4 h-4 rounded border-gray-300 text-indigo-500 focus:ring-indigo-500"
                                                />
                                                <span className="text-sm text-gray-600">{field.name}</span>
                                            </label>
                                        ) : (
                                            <input
                                                type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
                                                required={field.required}
                                                value={values[field.name] || ''}
                                                onChange={e => setValues(p => ({ ...p, [field.name]: e.target.value }))}
                                                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 outline-none transition-all"
                                                placeholder={`Enter ${field.name.toLowerCase()}`}
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                        )
                    })()}

                    {error && (
                        <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
                    )}

                    <button type="submit" disabled={submitting || (!contactInfo.email && !contactInfo.phone)}
                        className="w-full py-3 bg-gradient-to-r from-indigo-500 to-violet-500 text-white rounded-xl font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center gap-2">
                        {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : 'Submit Form'}
                    </button>
                </form>

                <p className="text-center text-xs text-gray-300 mt-4">Powered by CareOps</p>
            </div>
            <style jsx>{`@keyframes slideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
        </div>
    );
}
