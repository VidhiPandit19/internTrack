import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { CheckCircle2, Clock3, Lock, AlertTriangle, Building2 } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { studentAPI } from '../../utils/api';

const getStageState = (status) => {
  if (!status) return [false, false, false, false];
  if (status === 'pending') return [true, false, false, false];
  if (status === 'mentor_approved') return [true, true, false, false];
  if (status === 'admin_approved') return [true, true, true, true];
  if (status === 'mentor_rejected' || status === 'admin_rejected') return [true, false, false, false];
  return [true, false, false, false];
};

export default function InternshipStatus() {
  const [loading, setLoading] = useState(true);
  const [internship, setInternship] = useState(null);
  const [timeline, setTimeline] = useState([]);

  useEffect(() => {
    studentAPI.getInternship()
      .then((res) => {
        setInternship(res.data.internship);
        setTimeline(res.data.timeline || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const stages = useMemo(() => {
    const completed = getStageState(internship?.status);
    return [
      { title: 'Submitted', desc: 'Student submitted details', done: completed[0] },
      { title: 'Mentor Review', desc: 'Mentor approves/rejects offer letter', done: completed[1] },
      { title: 'Coordinator Review', desc: 'Admin final approval', done: completed[2] },
      { title: 'Internship Active', desc: 'Weekly logs unlocked', done: completed[3] },
    ];
  }, [internship]);

  if (loading) return <DashboardLayout title="Internship Status"><LoadingSpinner /></DashboardLayout>;

  if (!internship) {
    return (
      <DashboardLayout title="Internship Status">
        <div className="card p-8 text-center space-y-3">
          <p className="text-slate-600">No internship registration found.</p>
          <Link to="/student/internship/register" className="btn-primary inline-flex">Register Internship</Link>
        </div>
      </DashboardLayout>
    );
  }

  const rejected = ['mentor_rejected', 'admin_rejected'].includes(internship.status);
  const pendingMentor = internship.status === 'pending';
  const pendingAdmin = internship.status === 'mentor_approved';
  const approved = internship.status === 'admin_approved';

  return (
    <DashboardLayout title="Internship Verification Status">
      <div className="space-y-5 max-w-4xl">
        {rejected && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200">
            <p className="text-sm font-semibold text-red-700">Verification rejected</p>
            <p className="text-sm text-red-600 mt-1">{internship.adminRemarks || internship.mentorRemarks || 'Please update and resubmit.'}</p>
            <Link to="/student/internship/register" className="btn-secondary mt-3 inline-flex">Edit & Resubmit</Link>
          </div>
        )}

        {pendingMentor && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-sm">Your offer letter is with your faculty mentor for review. You will be notified once reviewed.</div>
        )}

        {pendingAdmin && (
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-sm">Your mentor has approved your internship. Waiting for final coordinator approval.</div>
        )}

        {approved && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">Internship Verified! You can now submit weekly logs.</div>
        )}

        <div className="card p-6">
          <h3 className="font-semibold text-navy-900 mb-4">Verification Stepper</h3>
          <div className="space-y-4">
            {stages.map((stage, idx) => (
              <div key={stage.title} className="flex items-start gap-3">
                <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center ${stage.done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {stage.done ? <CheckCircle2 className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-navy-900">Stage {idx + 1}: {stage.title}</p>
                  <p className="text-xs text-slate-500">{stage.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-semibold text-navy-900 mb-4">Timeline Audit Trail</h3>
          <div className="space-y-3">
            {timeline.map((event) => (
              <div key={event.id} className="border border-slate-200 rounded-lg px-4 py-3">
                <p className="text-sm font-medium text-navy-900">{event.action.replaceAll('_', ' ')}</p>
                <p className="text-xs text-slate-500">{event.actorName} ({event.actorRole}) - {format(new Date(event.createdAt), 'PPpp')}</p>
                {event.remarks && <p className="text-xs mt-1 text-slate-600">{event.remarks}</p>}
              </div>
            ))}
          </div>
        </div>

        {approved && (
          <div className="card p-6">
            <div className="flex items-start gap-3">
              <Building2 className="h-5 w-5 text-navy-700 mt-1" />
              <div>
                <p className="text-sm font-semibold text-navy-900">{internship.companyName}</p>
                <p className="text-sm text-slate-600">{internship.internshipRole}</p>
                <p className="text-xs text-slate-500 mt-1">{format(new Date(internship.startDate), 'PP')} - {format(new Date(internship.endDate), 'PP')}</p>
              </div>
            </div>
            <Link to="/student/logs/new" className="btn-primary mt-4 inline-flex"><Lock className="h-4 w-4" />Submit Weekly Log</Link>
          </div>
        )}

        {!approved && (
          <div className="text-xs text-slate-500 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />Submit Log remains locked until Stage 4 is complete.</div>
        )}
      </div>
    </DashboardLayout>
  );
}
