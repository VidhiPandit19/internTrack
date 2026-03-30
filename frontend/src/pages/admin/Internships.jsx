import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatusBadge from '../../components/ui/StatusBadge';
import { adminAPI } from '../../utils/api';
import { format } from 'date-fns';

export default function AdminInternships() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [internships, setInternships] = useState([]);
  const [tab, setTab] = useState('pendingAdmin');

  const load = async () => {
    setLoading(true);
    try {
      const [statsRes, internshipsRes] = await Promise.all([
        adminAPI.getInternshipStats(),
        adminAPI.getInternships(tab === 'pendingAdmin' ? { status: 'mentor_approved' } : undefined),
      ]);
      setStats(statsRes.data.stats);
      setInternships(internshipsRes.data.internships || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [tab]);

  const downloadCsv = async () => {
    try {
      const res = await adminAPI.exportEvaluationsCSV();
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `interntrack-marksheet-${Date.now()}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to export marksheet CSV.');
    }
  };

  return (
    <DashboardLayout title="Internship Management">
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <button className={`px-4 py-2 rounded-lg text-sm ${tab === 'pendingAdmin' ? 'bg-navy-800 text-white' : 'bg-white border border-slate-200'}`} onClick={() => setTab('pendingAdmin')}>Pending Final Approval</button>
          <button className={`px-4 py-2 rounded-lg text-sm ${tab === 'all' ? 'bg-navy-800 text-white' : 'bg-white border border-slate-200'}`} onClick={() => setTab('all')}>All Internships</button>
          <button className="ml-auto btn-secondary" onClick={downloadCsv}>Export Marksheet CSV</button>
        </div>

        {stats && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="card p-4"><p className="text-xs text-slate-500">Total Registered</p><p className="text-2xl font-bold text-navy-900">{stats.totalRegistered}</p></div>
            <div className="card p-4"><p className="text-xs text-slate-500">Pending Mentor</p><p className="text-2xl font-bold text-amber-600">{stats.pendingMentorReview}</p></div>
            <div className="card p-4"><p className="text-xs text-slate-500">Pending Admin</p><p className="text-2xl font-bold text-blue-600">{stats.pendingAdminReview}</p></div>
            <div className="card p-4"><p className="text-xs text-slate-500">Approved This Month</p><p className="text-2xl font-bold text-emerald-600">{stats.approvedThisMonth}</p></div>
            <div className="card p-4"><p className="text-xs text-slate-500">Rejected</p><p className="text-2xl font-bold text-red-600">{stats.rejectedCount}</p></div>
            <div className="card p-4"><p className="text-xs text-slate-500">Companies</p><p className="text-2xl font-bold text-navy-900">{stats.companiesRepresented}</p></div>
            <div className="card p-4 sm:col-span-2"><p className="text-xs text-slate-500">Most Common Sector</p><p className="text-lg font-semibold text-navy-900">{stats.mostCommonSector || '-'}</p></div>
          </div>
        )}

        <div className="card overflow-hidden">
          {loading ? <LoadingSpinner /> : (
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="table-header text-left">Student</th>
                  <th className="table-header text-left">Company</th>
                  <th className="table-header text-left">Role</th>
                  <th className="table-header text-left">Mode</th>
                  <th className="table-header text-left">Dates</th>
                  <th className="table-header text-left">Status</th>
                  <th className="table-header"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {internships.map((item) => (
                  <tr key={item.id}>
                    <td className="table-cell">
                      <p className="text-sm font-medium text-navy-900">{item.studentName}</p>
                      <p className="text-xs text-slate-500">{item.universityId}</p>
                    </td>
                    <td className="table-cell text-sm text-slate-700">{item.companyName}</td>
                    <td className="table-cell text-sm text-slate-700">{item.internshipRole}</td>
                    <td className="table-cell text-sm text-slate-700 capitalize">{item.internshipMode}</td>
                    <td className="table-cell text-xs text-slate-500">{format(new Date(item.startDate), 'PP')} - {format(new Date(item.endDate), 'PP')}</td>
                    <td className="table-cell"><StatusBadge status={item.status} /></td>
                    <td className="table-cell text-right"><Link to={`/admin/internships/${item.id}`} className="btn-secondary">Open</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
