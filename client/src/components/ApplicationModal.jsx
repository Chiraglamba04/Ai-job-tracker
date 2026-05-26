import React, { useState, useEffect } from 'react';
import { useApplications, KANBAN_COLUMNS } from '../context/ApplicationContext';
import { X, Save, Sparkles, Building, Briefcase, DollarSign, Link2, Calendar, FileText } from 'lucide-react';

export default function ApplicationModal({ application, onClose }) {
  const { createApplication, updateApplication } = useApplications();
  
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [jdLink, setJdLink] = useState('');
  const [dateApplied, setDateApplied] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('Wishlist');
  
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Set fields on mount if editing an existing application
  useEffect(() => {
    if (application) {
      setCompany(application.company || '');
      setRole(application.role || '');
      setSalaryRange(application.salary_range || '');
      setJdLink(application.jd_link || '');
      
      // Format ISO timestamp/date string into YYYY-MM-DD for standard date picker inputs
      if (application.date_applied) {
        const formattedDate = new Date(application.date_applied).toISOString().split('T')[0];
        setDateApplied(formattedDate);
      } else {
        setDateApplied(new Date().toISOString().split('T')[0]);
      }
      
      setNotes(application.notes || '');
      setStatus(application.status || 'Wishlist');
    } else {
      // Default baseline values for additions
      setCompany('');
      setRole('');
      setSalaryRange('');
      setJdLink('');
      setDateApplied(new Date().toISOString().split('T')[0]);
      setNotes('');
      setStatus('Wishlist');
    }
    setError('');
  }, [application]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) {
      setError('Company Name and Job Role are required fields.');
      return;
    }

    setError('');
    setSaving(true);

    const payload = {
      company: company.trim(),
      role: role.trim(),
      salary_range: salaryRange.trim() || null,
      jd_link: jdLink.trim() || null,
      date_applied: dateApplied,
      notes: notes.trim() || null,
      status
    };

    try {
      if (application) {
        // Edit existing
        await updateApplication(application.id, payload);
      } else {
        // Add new
        await createApplication(payload);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to persist application. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in-up">
      {/* Modal card wrapper */}
      <div class="relative w-full max-w-xl glass-panel rounded-2xl border border-white/5 shadow-2xl relative glow-border max-h-[90vh] overflow-y-auto kanban-scrollbar animate-fade-in-up">
        
        {/* Glow accent bubble */}
        <div class="absolute -top-12 -left-12 w-24 h-24 bg-indigo-500/10 blur-2xl rounded-full pointer-events-none"></div>

        {/* Header */}
        <div class="sticky top-0 z-10 glass-panel border-b border-white/5 px-6 py-4 flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <Building size={16} class="text-indigo-400" />
            <h3 class="font-display font-bold text-lg text-white">
              {application ? 'Edit Job Log' : 'Add New Application'}
            </h3>
          </div>
          <button
            onClick={onClose}
            class="text-gray-400 hover:text-white p-1 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} class="p-6 space-y-5">
          {error && (
            <div class="bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-lg text-xs">
              {error}
            </div>
          )}

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Company Name */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Company Name <span class="text-indigo-400">*</span>
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Building size={14} />
                </div>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  class="block w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                  placeholder="e.g. OpenAI"
                />
              </div>
            </div>

            {/* Job Role Title */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Job Role Title <span class="text-indigo-400">*</span>
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Briefcase size={14} />
                </div>
                <input
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  class="block w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                  placeholder="e.g. Frontend Engineer"
                />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Salary Range */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Salary Range
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <DollarSign size={14} class="text-emerald-400/80" />
                </div>
                <input
                  type="text"
                  value={salaryRange}
                  onChange={(e) => setSalaryRange(e.target.value)}
                  class="block w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                  placeholder="e.g. $130k - $160k"
                />
              </div>
            </div>

            {/* Applied Date */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Applied Date
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Calendar size={14} />
                </div>
                <input
                  type="date"
                  required
                  value={dateApplied}
                  onChange={(e) => setDateApplied(e.target.value)}
                  class="block w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                />
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Job Description URL Link */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Job Posting Link
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Link2 size={14} />
                </div>
                <input
                  type="url"
                  value={jdLink}
                  onChange={(e) => setJdLink(e.target.value)}
                  class="block w-full pl-9 pr-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                  placeholder="e.g. https://careers.co/posting"
                />
              </div>
            </div>

            {/* Kanban Column Status */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Board Stage
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                class="block w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans cursor-pointer"
              >
                {KANBAN_COLUMNS.map((col) => (
                  <option key={col} value={col} class="bg-[#0f172a] text-white">
                    {col}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description & Action Notes */}
          <div>
            <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
              Job Description / Interview Logs
            </label>
            <div class="relative">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                class="block w-full h-[100px] p-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans resize-none"
                placeholder="Paste key responsibilities or record interview dates and contact names..."
              />
            </div>
            <p class="text-[9px] text-gray-500 mt-1 pl-1">
              Tip: You can paste the job responsibilities text here so that it is pre-loaded for the AI Resume Scanner!
            </p>
          </div>

          {/* Action buttons */}
          <div class="flex items-center justify-end space-x-2 pt-4 border-t border-white/5">
            <button
              type="button"
              onClick={onClose}
              class="px-4 py-2 text-xs font-bold text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              class="flex items-center space-x-1.5 py-2 px-5 rounded-lg text-xs font-bold text-white btn-gradient cursor-pointer"
            >
              {saving ? (
                <div class="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
              ) : (
                <>
                  <Save size={13} />
                  <span>{application ? 'Save Changes' : 'Track Application'}</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
