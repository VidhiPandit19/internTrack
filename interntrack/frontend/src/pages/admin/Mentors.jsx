import React, { useEffect, useState } from 'react';
import { UserCheck, Users, FileText, Mail, Building } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { adminAPI } from '../../utils/api';

export default function AdminMentors() {
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminAPI.getMentors()
      .then(r => setMentors(r.data.mentors))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Mentor Management">
      <div className="space-y-5 animate-in">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">{mentors.length} active mentor{mentors.length !== 1 ? 's' : ''}</p>
        </div>

        {loading ? <LoadingSpinner /> : mentors.length === 0 ? (
          <EmptyState icon={UserCheck} title="No mentors yet"
            message="Approved mentor accounts will appear here." />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mentors.map(mentor => (
              <div key={mentor.id} className="card p-5 hover:shadow-md transition-shadow">
                {/* Header */}
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <span className="font-bold text-emerald-700 text-base">{mentor.name?.charAt(0)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-navy-900 text-sm truncate">{mentor.name}</h3>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Mail className="h-3 w-3 text-slate-400" />
                      <p className="text-xs text-slate-500 truncate">{mentor.email}</p>
                    </div>
                    {mentor.department && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <Building className="h-3 w-3 text-slate-400" />
                        <p className="text-xs text-slate-400">{mentor.department}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-1.5 text-navy-700">
                    <Users className="h-4 w-4" />
                    <span className="text-sm font-bold">{mentor.studentCount || 0}</span>
                    <span className="text-xs text-slate-500">student{mentor.studentCount !== 1 ? 's' : ''}</span>
                  </div>
                  <div className={`ml-auto px-2 py-0.5 rounded-lg text-xs font-semibold ${
                    mentor.studentCount >= 5 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {mentor.studentCount >= 5 ? 'Full' : 'Available'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
