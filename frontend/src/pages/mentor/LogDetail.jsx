import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, FileText, Download, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { mentorAPI } from '../../utils/api';
import { format } from 'date-fns';

export default function MentorLogDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [review, setReview] = useState({ status: '', feedback: '', marks: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    mentorAPI.getLog(id)
      .then(r => {
        setLog(r.data.log);
        if (r.data.log.feedback) {
          setReview({
            status: r.data.log.status,
            feedback: r.data.log.feedback || '',
            marks: r.data.log.marks ?? '',
          });
        }
      })
      .catch(() => navigate('/mentor/logs'))
      .finally(() => setLoading(false));
  }, [id]);

  const validate = () => {
    const e = {};
    if (!review.status) e.status = 'Please select a decision.';
    if (review.marks !== '' && (isNaN(review.marks) || review.marks < 0 || review.marks > 100))
      e.marks = 'Marks must be between 0 and 100.';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setSubmitting(true);
    try {
      await mentorAPI.reviewLog(id, {
        status: review.status,
        feedback: review.feedback || null,
        marks: review.marks !== '' ? parseInt(review.marks) : null,
      });
      toast.success(`Log ${review.status} successfully!`);
      navigate('/mentor/logs');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardLayout title="Log Review"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Review Internship Log">
      <div className="max-w-3xl animate-in">
        <Link to="/mentor/logs" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-navy-800 mb-5 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to logs
        </Link>

        <div className="grid gap-5">
          {/* Log Details */}
          <div className="card p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                  <span className="text-sm font-bold text-slate-600 font-mono">W{log.weekNumber}</span>
                </div>
                <div>
                  <h2 className="text-lg font-bold text-navy-900 font-display">{log.title}</h2>
                  <p className="text-sm text-slate-500">Week {log.weekNumber} Log</p>
                </div>
              </div>
              <StatusBadge status={log.status} />
            </div>

            {/* Student Info */}
            <div className="bg-slate-50 rounded-xl p-4 mb-5 flex flex-wrap gap-4">
              <div>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Student</p>
                <p className="text-sm font-semibold text-navy-800 mt-0.5">{log.studentName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">University ID</p>
                <p className="text-sm font-semibold text-navy-800 mt-0.5">{log.universityId}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Submitted</p>
                <p className="text-sm font-semibold text-navy-800 mt-0.5">
                  {format(new Date(log.createdAt), 'MMM d, yyyy · h:mm a')}
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="mb-5">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Description</h3>
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-navy-700 leading-relaxed whitespace-pre-wrap">{log.description}</p>
              </div>
            </div>

            {log.plagiarism?.similarityPercent > 0 && (
              <div className={`mb-5 p-3 rounded-xl border ${log.plagiarism.flagged ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                <p className={`text-sm font-semibold ${log.plagiarism.flagged ? 'text-red-700' : 'text-amber-700'}`}>
                  Similarity detected: {log.plagiarism.similarityPercent}%
                </p>
                <p className={`text-xs mt-1 ${log.plagiarism.flagged ? 'text-red-600' : 'text-amber-600'}`}>
                  {log.plagiarism.type === 'cross_student'
                    ? 'This log looks similar to another student log from the same week.'
                    : 'This log appears similar to the student\'s previous submission.'}
                </p>
              </div>
            )}

            {/* Attachment */}
            {log.file && (
              <div className="flex items-center gap-3 p-3 bg-navy-50 border border-navy-100 rounded-xl">
                <div className="w-9 h-9 bg-navy-100 rounded-lg flex items-center justify-center">
                  <FileText className="h-4 w-4 text-navy-700" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-navy-800 truncate">{log.fileName || 'Attachment'}</p>
                  <p className="text-xs text-slate-400">Uploaded file</p>
                </div>
                <a href={`/uploads/${log.file}`} download={log.fileName}
                  className="flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-700">
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              </div>
            )}
          </div>

          {/* Review Form */}
          <div className="card p-6">
            <h3 className="font-semibold text-navy-900 font-display mb-5">Your Review</h3>
            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Decision */}
              <div>
                <label className="label">Decision *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button type="button"
                    onClick={() => { setReview(p => ({ ...p, status: 'approved' })); setErrors(p => ({ ...p, status: '' })); }}
                    className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border-2 text-sm font-semibold transition-all
                      ${review.status === 'approved'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-200 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50'}`}>
                    <CheckCircle className="h-4 w-4" /> Approve
                  </button>
                  <button type="button"
                    onClick={() => { setReview(p => ({ ...p, status: 'rejected' })); setErrors(p => ({ ...p, status: '' })); }}
                    className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border-2 text-sm font-semibold transition-all
                      ${review.status === 'rejected'
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-slate-200 text-slate-600 hover:border-red-300 hover:bg-red-50'}`}>
                    <XCircle className="h-4 w-4" /> Request Revision
                  </button>
                </div>
                {errors.status && <p className="text-xs text-red-500 mt-1">{errors.status}</p>}
              </div>

              {/* Marks */}
              <div>
                <label className="label">Marks (optional, out of 100)</label>
                <div className="flex items-center gap-3">
                  <div className="relative w-32">
                    <Star className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-400" />
                    <input
                      type="number" min="0" max="100"
                      value={review.marks}
                      onChange={e => { setReview(p => ({ ...p, marks: e.target.value })); setErrors(p => ({ ...p, marks: '' })); }}
                      className="input-field pl-9 font-mono"
                      placeholder="0–100"
                    />
                  </div>
                  {review.marks !== '' && !isNaN(review.marks) && (
                    <div className="flex-1">
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${
                          review.marks >= 80 ? 'bg-emerald-500' : review.marks >= 60 ? 'bg-blue-500' : review.marks >= 40 ? 'bg-amber-500' : 'bg-red-500'
                        }`} style={{ width: `${Math.min(review.marks, 100)}%` }} />
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {review.marks >= 80 ? '🏆 Excellent' : review.marks >= 60 ? '👍 Good' : review.marks >= 40 ? '📝 Average' : '⚠️ Needs Improvement'}
                      </p>
                    </div>
                  )}
                </div>
                {errors.marks && <p className="text-xs text-red-500 mt-1">{errors.marks}</p>}
              </div>

              {/* Feedback */}
              <div>
                <label className="label">Feedback for Student</label>
                <textarea
                  value={review.feedback}
                  onChange={e => setReview(p => ({ ...p, feedback: e.target.value }))}
                  rows={5} className="input-field resize-none"
                  placeholder="Provide constructive feedback on the student's work, areas of improvement, and suggestions for next week…"
                />
              </div>

              <div className="flex gap-3 pt-1">
                <Link to="/mentor/logs" className="btn-secondary flex-1 justify-center">Cancel</Link>
                <button type="submit" disabled={submitting || !review.status}
                  className={`flex-1 btn-primary justify-center ${
                    review.status === 'approved' ? 'bg-emerald-700 hover:bg-emerald-600' :
                    review.status === 'rejected' ? 'bg-red-700 hover:bg-red-600' : ''
                  }`}>
                  {submitting
                    ? <span className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />Submitting…</span>
                    : review.status === 'approved' ? '✓ Approve Log'
                    : review.status === 'rejected' ? '✗ Request Revision'
                    : 'Submit Review'
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
