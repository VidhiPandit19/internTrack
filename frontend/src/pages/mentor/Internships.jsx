import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatusBadge from '../../components/ui/StatusBadge';
import { mentorAPI } from '../../utils/api';
import { format } from 'date-fns';

export default function MentorInternships() {
  const [loading, setLoading] = useState(true);
  const [internships, setInternships] = useState([]);
  const [status, setStatus] = useState('pending');

  useEffect(() => {
    setLoading(true);
    mentorAPI.getInternships(status ? { status } : undefined)
      .then((res) => setInternships(res.data.internships || []))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <DashboardLayout title="Offer Letter Verification">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-400" />
            <select className="input-field !w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="pending">Pending Mentor Review</option>
              <option value="mentor_approved">Mentor Approved</option>
              <option value="mentor_rejected">Mentor Rejected</option>
              <option value="admin_approved">Admin Approved</option>
            </select>
          </div>
        </div>

        <div className="card overflow-hidden">
          {loading ? <LoadingSpinner /> : (
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="table-header text-left">Student</th>
                  <th className="table-header text-left">Company</th>
                  <th className="table-header text-left">Role</th>
                  <th className="table-header text-left">Submitted</th>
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
                    <td className="table-cell">
                      <p className="text-sm text-navy-900">{item.companyName}</p>
                      <p className="text-xs text-slate-500 capitalize">{item.companyType}</p>
                    </td>
                    <td className="table-cell text-sm text-slate-600">{item.internshipRole}</td>
                    <td className="table-cell text-sm text-slate-600">{format(new Date(item.submittedAt), 'PP')}</td>
                    <td className="table-cell"><StatusBadge status={item.status} /></td>
                    <td className="table-cell text-right">
                      <Link to={`/mentor/internships/${item.id}`} className="btn-secondary">Review</Link>
                    </td>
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
