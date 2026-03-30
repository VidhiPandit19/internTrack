import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle, Clock, XCircle, TrendingUp, Plus, Star, User, Lock } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { studentAPI } from '../../utils/api';
import { formatDistanceToNow } from 'date-fns';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [dashboardRes, internshipRes] = await Promise.all([
          studentAPI.getDashboard(),
          studentAPI.getInternship(),
        ]);
        setData(dashboardRes.data);
        setInternship(internshipRes.data.internship || null);
      } catch {}
      finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <DashboardLayout title="Dashboard"><LoadingSpinner /></DashboardLayout>;

  const { stats, recentLogs, mentor, notifications } = data || {};

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="space-y-6 animate-in">
        {!internship && (
          <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-amber-800 font-medium">Register your internship to start submitting logs.</p>
            <Link to="/student/internship/register" className="btn-secondary border-amber-300 text-amber-800 hover:bg-amber-100">Register Now</Link>
          </div>
        )}

        {internship && internship.status !== 'admin_approved' && (
          <div className="p-4 rounded-xl border border-blue-200 bg-blue-50 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-blue-800 font-medium">
              {internship.status === 'pending' && 'Internship submitted. Waiting for mentor review.'}
              {internship.status === 'mentor_approved' && 'Mentor approved. Waiting for coordinator review.'}
              {internship.status === 'mentor_rejected' && `Mentor rejected: ${internship.mentorRemarks || 'Please resubmit with corrections.'}`}
              {internship.status === 'admin_rejected' && `Coordinator rejected: ${internship.adminRemarks || 'Please resubmit with corrections.'}`}
            </p>
            <Link to="/student/internship/status" className="btn-secondary">View Status</Link>
          </div>
        )}

        {internship?.status === 'admin_approved' && (
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-sm font-semibold text-emerald-800">Internship Active - {internship.companyName}</p>
              <p className="text-xs text-emerald-700">{internship.internshipRole}</p>
            </div>
            <Link to="/student/logs/new" className="btn-primary">Submit Log</Link>
          </div>
        )}

        {/* Progress Section */}
        <div className="card p-6 bg-gradient-to-r from-navy-800 to-navy-700 text-white">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-bold text-lg font-display">Internship Progress</h3>
              <p className="text-white/60 text-sm">{stats?.approved || 0} of 12 weeks completed</p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-bold font-display">{stats?.progressPercent || 0}%</span>
              <p className="text-white/60 text-xs">Complete</p>
            </div>
          </div>
          <div className="h-3 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full progress-fill transition-all"
              style={{ width: `${stats?.progressPercent || 0}%` }}
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-white/60">
            <span>Week 1</span>
            <span>Week 12</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={FileText}     label="Total Submitted" value={stats?.totalSubmitted || 0} color="navy"    />
          <StatCard icon={CheckCircle}  label="Approved"        value={stats?.approved || 0}       color="emerald" />
          <StatCard icon={Clock}        label="Pending Review"  value={stats?.pending || 0}        color="amber"   />
          <StatCard icon={Star}         label="Total Marks"     value={stats?.totalMarks || 0}     color="blue"    />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Recent Logs */}
          <div className="lg:col-span-2 card">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="font-semibold text-navy-900 font-display">Recent Logs</h3>
              <Link to="/student/logs" className="text-xs text-accent-600 hover:text-accent-700 font-medium">
                View all →
              </Link>
            </div>
            {recentLogs?.length ? (
              <div className="divide-y divide-slate-50">
                {recentLogs.map(log => (
                  <div key={log.id} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-navy-50 border border-navy-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-navy-700 font-mono">W{log.weekNumber}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-navy-800 truncate">{log.title}</p>
                      <p className="text-xs text-slate-400">{formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {log.marks !== null && (
                        <span className="text-xs font-bold text-navy-700 bg-navy-50 px-2 py-0.5 rounded-lg">{log.marks}/100</span>
                      )}
                      <StatusBadge status={log.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title="No logs submitted yet"
                message="Start by submitting your first weekly internship log."
                action={<Link to="/student/logs/new" className="btn-primary"><Plus className="h-4 w-4" />Submit First Log</Link>}
              />
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-4">
            {/* Mentor Card */}
            <div className="card p-5">
              <h3 className="font-semibold text-navy-900 font-display mb-3 text-sm">Your Mentor</h3>
              {mentor?.id ? (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <span className="font-bold text-emerald-700">{mentor.name?.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-navy-800">{mentor.name}</p>
                    <p className="text-xs text-slate-500">{mentor.email}</p>
                    {mentor.department && <p className="text-xs text-slate-400">{mentor.department}</p>}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 text-slate-400">
                  <User className="h-5 w-5" />
                  <p className="text-sm">No mentor assigned yet. Contact admin.</p>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="card p-5">
              <h3 className="font-semibold text-navy-900 font-display mb-3 text-sm">Notifications</h3>
              {notifications?.length ? (
                <div className="space-y-2">
                  {notifications.map(n => (
                    <div key={n.id} className={`p-3 rounded-xl text-xs border ${
                      n.isRead ? 'bg-slate-50 border-slate-100 text-slate-500' : 'bg-navy-50 border-navy-100 text-navy-700'
                    }`}>
                      <p className="font-semibold">{n.title}</p>
                      <p className="mt-0.5 text-slate-500 leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">No notifications yet.</p>
              )}
            </div>

            {/* Quick Action */}
            <Link to={internship?.status === 'admin_approved' ? '/student/logs/new' : '/student/internship/status'} className="btn-primary w-full justify-center">
              {internship?.status === 'admin_approved' ? <Plus className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {internship?.status === 'admin_approved' ? 'Submit New Log' : 'Verify Internship First'}
            </Link>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
