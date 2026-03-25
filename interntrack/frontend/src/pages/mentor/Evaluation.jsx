import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Save } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { mentorAPI } from '../../utils/api';

const defaultForm = {
  internalMarks: '',
  externalMarks: '',
  technicalSkills: 5,
  communication: 5,
  punctuality: 5,
  problemSolving: 5,
  overallRecommendation: '',
  mentorOverallFeedback: '',
};

export default function MentorEvaluation() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState(null);
  const [form, setForm] = useState(defaultForm);

  useEffect(() => {
    mentorAPI.getStudentEvaluation(studentId)
      .then((res) => {
        const payload = res.data;
        setData(payload);
        if (payload.evaluation) {
          setForm({
            internalMarks: payload.evaluation.internalMarks,
            externalMarks: payload.evaluation.externalMarks,
            technicalSkills: payload.evaluation.technicalSkills,
            communication: payload.evaluation.communication,
            punctuality: payload.evaluation.punctuality,
            problemSolving: payload.evaluation.problemSolving,
            overallRecommendation: payload.evaluation.overallRecommendation || '',
            mentorOverallFeedback: payload.evaluation.mentorOverallFeedback || '',
          });
        }
      })
      .catch(() => toast.error('Failed to load evaluation data.'))
      .finally(() => setLoading(false));
  }, [studentId]);

  const onChange = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await mentorAPI.saveStudentEvaluation(studentId, form);
      toast.success('Final evaluation saved successfully.');
      navigate('/mentor/students');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save evaluation.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardLayout title="Student Evaluation"><LoadingSpinner /></DashboardLayout>;

  return (
    <DashboardLayout title="Final Student Evaluation">
      <div className="max-w-3xl space-y-5">
        <Link to="/mentor/students" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-800">
          <ArrowLeft className="h-4 w-4" />Back to students
        </Link>

        <div className="card p-5">
          <p className="text-sm font-semibold text-navy-900">{data?.student?.name}</p>
          <p className="text-xs text-slate-500">{data?.student?.universityId} · {data?.student?.department || '-'}</p>
          <p className="text-xs text-slate-500 mt-2">Attendance: {data?.attendancePercent}% · Logs submitted: {data?.logs?.length || 0}/{data?.expectedWeeks || 12}</p>
        </div>

        <form onSubmit={onSubmit} className="card p-6 space-y-5">
          <h3 className="font-semibold text-navy-900">Evaluation Rubric</h3>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="label">Internal Marks (out of 60)</label>
              <input type="number" min="0" max="60" className="input-field" value={form.internalMarks} onChange={(e) => onChange('internalMarks', e.target.value)} required />
            </div>
            <div>
              <label className="label">External Marks (out of 40)</label>
              <input type="number" min="0" max="40" className="input-field" value={form.externalMarks} onChange={(e) => onChange('externalMarks', e.target.value)} required />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {[
              ['technicalSkills', 'Technical Skills (1-10)'],
              ['communication', 'Communication (1-10)'],
              ['punctuality', 'Punctuality & Discipline (1-10)'],
              ['problemSolving', 'Problem Solving (1-10)'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="label">{label}</label>
                <input type="number" min="1" max="10" className="input-field" value={form[key]} onChange={(e) => onChange(key, e.target.value)} required />
              </div>
            ))}
          </div>

          <div>
            <label className="label">Overall Recommendation</label>
            <input className="input-field" value={form.overallRecommendation} onChange={(e) => onChange('overallRecommendation', e.target.value)} placeholder="Highly Recommended / Recommended / Needs Improvement" />
          </div>

          <div>
            <label className="label">Mentor Overall Feedback</label>
            <textarea className="input-field" rows={4} value={form.mentorOverallFeedback} onChange={(e) => onChange('mentorOverallFeedback', e.target.value)} placeholder="Summarize final performance, growth, and readiness." />
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />{saving ? 'Saving...' : 'Save Final Evaluation'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
