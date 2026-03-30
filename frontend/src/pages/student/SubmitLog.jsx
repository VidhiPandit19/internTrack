import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Upload, X, FileText, ArrowLeft, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { studentAPI } from '../../utils/api';

export default function SubmitLog() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ weekNumber: '', title: '', description: '' });
  const [file, setFile] = useState(null);
  const [mentorReviewed, setMentorReviewed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [dragOver, setDragOver] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.weekNumber) e.weekNumber = 'Week number is required';
    if (form.weekNumber < 1 || form.weekNumber > 12) e.weekNumber = 'Week must be between 1 and 12';
    if (!form.title.trim()) e.title = 'Title is required';
    if (form.description.trim().length < 50) e.description = 'Description must be at least 50 characters';
    if (!file) e.file = 'Please upload proof of work. File is required.';
    return e;
  };

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setErrors(p => ({ ...p, [e.target.name]: '' }));
  };

  const handleFile = (f) => {
    if (!f) return;
    const maxSize = 10 * 1024 * 1024;
    if (f.size > maxSize) { toast.error('File size must be under 10MB.'); return; }
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(f.type)) { toast.error('Only PDF, images, or Word documents allowed.'); return; }
    setFile(f);
    setErrors((prev) => ({ ...prev, file: '' }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    const formData = new FormData();
    formData.append('weekNumber', form.weekNumber);
    formData.append('title', form.title);
    formData.append('description', form.description);
    formData.append('internshipMentorReviewed', mentorReviewed ? 'true' : 'false');
    formData.append('file', file);

    try {
      await studentAPI.submitLog(formData);
      toast.success('Log submitted successfully!');
      navigate('/student/logs');
    } catch (err) {
      const code = err.response?.data?.code;
      if (code === 'NO_INTERNSHIP' || code === 'INTERNSHIP_NOT_VERIFIED') {
        toast.error(err.response?.data?.message || 'Please verify internship first.');
        navigate('/student/internship/status');
      } else {
        toast.error(err.response?.data?.message || 'Failed to submit log.');
      }
    } finally {
      setLoading(false);
    }
  };

  const weeks = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <DashboardLayout title="Submit Weekly Log">
      <div className="max-w-2xl animate-in">
        <div className="mb-5">
          <Link to="/student/logs" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-navy-800 transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Back to logs
          </Link>
        </div>

        <div className="card p-6">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-navy-900 font-display">Weekly Internship Log</h2>
            <p className="text-sm text-slate-500 mt-1">Document your internship activities and learnings for the week.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Week Number *</label>
                <select name="weekNumber" value={form.weekNumber} onChange={handleChange}
                  className={`input-field ${errors.weekNumber ? 'border-red-300' : ''}`}>
                  <option value="">Select week</option>
                  {weeks.map(w => <option key={w} value={w}>Week {w}</option>)}
                </select>
                {errors.weekNumber && <p className="text-xs text-red-500 mt-1">{errors.weekNumber}</p>}
              </div>
              <div>
                <label className="label">Log Title *</label>
                <input name="title" value={form.title} onChange={handleChange}
                  className={`input-field ${errors.title ? 'border-red-300' : ''}`}
                  placeholder="e.g., React Component Development" />
                {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label mb-0">Description *</label>
                <span className={`text-xs ${form.description.length < 50 ? 'text-slate-400' : 'text-emerald-600'}`}>
                  {form.description.length} chars {form.description.length < 50 ? `(${50 - form.description.length} more needed)` : '✓'}
                </span>
              </div>
              <textarea name="description" value={form.description} onChange={handleChange} rows={7}
                className={`input-field resize-none ${errors.description ? 'border-red-300' : ''}`}
                placeholder="Describe your internship activities, tasks completed, skills learned, challenges faced, and key takeaways for this week. Be as detailed as possible..." />
              {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
            </div>

            {/* File Upload */}
            <div>
              <label className="label">Attachment <span className="text-red-500">*</span></label>
              <p className="text-xs text-slate-500 mb-2">Required - Upload screenshots, daily report, certificate, or any proof of work. Accepted formats: PDF, JPG, PNG, DOCX. Max size 10MB.</p>
              {!file ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer
                    ${dragOver ? 'border-navy-400 bg-navy-50' : 'border-slate-200 hover:border-navy-300 hover:bg-slate-50'}`}
                  onClick={() => document.getElementById('file-input').click()}
                >
                  <Upload className="h-8 w-8 text-slate-400 mx-auto mb-3" />
                  <p className="text-sm font-medium text-slate-600">
                    Drop file here or <span className="text-navy-700 underline">browse</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">PDF, images, Word documents • Max 10MB</p>
                  <input id="file-input" type="file" className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx"
                    onChange={e => handleFile(e.target.files[0])} />
                </div>
              ) : (
                <div className="flex items-center gap-3 p-4 bg-navy-50 border border-navy-100 rounded-xl">
                  <div className="w-10 h-10 bg-navy-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="h-5 w-5 text-navy-700" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-navy-800 truncate">{file.name}</p>
                    <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button type="button" onClick={() => setFile(null)}
                    className="text-slate-400 hover:text-red-500 transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              {errors.file && <p className="text-xs text-red-500 mt-1">{errors.file}</p>}
            </div>

            <div className="flex items-center gap-2">
              <input
                id="mentorReviewed"
                type="checkbox"
                checked={mentorReviewed}
                onChange={(e) => setMentorReviewed(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-navy-700"
              />
              <label htmlFor="mentorReviewed" className="text-sm text-slate-600">My industry mentor has reviewed this week's work</label>
            </div>

            {/* Tips */}
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-amber-700 mb-1.5">💡 Tips for a good log:</p>
              <ul className="text-xs text-amber-600 space-y-1 list-disc list-inside">
                <li>Describe specific tasks and technologies used</li>
                <li>Mention challenges and how you overcame them</li>
                <li>Highlight key learnings and skills gained</li>
                <li>Include any feedback received from your internship supervisor</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <Link to="/student/logs" className="btn-secondary flex-1 justify-center">Cancel</Link>
              <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Submitting…
                  </span>
                ) : <span className="flex items-center gap-2"><Send className="h-4 w-4" />Submit Log</span>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
