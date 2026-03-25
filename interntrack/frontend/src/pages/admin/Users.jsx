import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search, CheckCircle, XCircle, Trash2, UserCheck, Filter,
  ChevronDown, MoreHorizontal, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import { adminAPI } from '../../utils/api';
import { format } from 'date-fns';

export default function AdminUsers() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(searchParams.get('role') || 'all');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [actionLoading, setActionLoading] = useState({});
  const [assignModal, setAssignModal] = useState(null); // student to assign
  const [selectedMentor, setSelectedMentor] = useState('');

  const loadUsers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (search) params.search = search;
      if (roleFilter !== 'all') params.role = roleFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await adminAPI.getUsers(params);
      setUsers(res.data.users);
      setPagination(res.data.pagination);
    } catch {}
    finally { setLoading(false); }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => { loadUsers(1); }, [loadUsers]);

  useEffect(() => {
    adminAPI.getMentors().then(r => setMentors(r.data.mentors)).catch(() => {});
  }, []);

  const handleAction = async (id, action) => {
    setActionLoading(p => ({ ...p, [id]: action }));
    try {
      if (action === 'approve') await adminAPI.approveUser(id);
      else if (action === 'reject') await adminAPI.rejectUser(id);
      else if (action === 'delete') {
        if (!confirm('Are you sure you want to delete this user?')) return;
        await adminAPI.deleteUser(id);
      }
      toast.success(`User ${action}d successfully.`);
      loadUsers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} user.`);
    } finally {
      setActionLoading(p => ({ ...p, [id]: null }));
    }
  };

  const handleAssignMentor = async () => {
    if (!selectedMentor) { toast.error('Please select a mentor.'); return; }
    try {
      await adminAPI.assignMentor(assignModal.id, parseInt(selectedMentor));
      toast.success(`Mentor assigned to ${assignModal.name}.`);
      setAssignModal(null);
      setSelectedMentor('');
      loadUsers(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign mentor.');
    }
  };

  const handleRemoveMentor = async (studentId, studentName) => {
    if (!confirm(`Remove mentor from ${studentName}?`)) return;
    try {
      await adminAPI.removeMentor(studentId);
      toast.success('Mentor removed.');
      loadUsers(pagination.page);
    } catch {
      toast.error('Failed to remove mentor.');
    }
  };

  const roleButtons = ['all', 'student', 'mentor'];
  const statusButtons = ['all', 'pending', 'approved', 'rejected'];

  return (
    <DashboardLayout title="User Management">
      <div className="space-y-5 animate-in">
        {/* Filters */}
        <div className="card p-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="input-field pl-9" placeholder="Search name, email, ID…" />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400 font-medium">Role:</span>
            {roleButtons.map(r => (
              <button key={r} onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all
                  ${roleFilter === r ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400 font-medium">Status:</span>
            {statusButtons.map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all
                  ${statusFilter === s ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {s}
              </button>
            ))}
          </div>

          <button onClick={() => loadUsers(1)} className="btn-secondary py-2 px-3 ml-auto">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {pagination.total} Users
            </span>
          </div>

          {loading ? <LoadingSpinner /> : users.length === 0 ? (
            <EmptyState title="No users found" message="Try adjusting your filters." />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px]">
                  <thead className="border-b border-slate-100">
                    <tr>
                      <th className="table-header text-left">User</th>
                      <th className="table-header text-left">Role</th>
                      <th className="table-header text-left hidden md:table-cell">Department</th>
                      <th className="table-header text-left">Status</th>
                      <th className="table-header text-left hidden lg:table-cell">Mentor</th>
                      <th className="table-header text-left hidden lg:table-cell">Joined</th>
                      <th className="table-header text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {users.map(user => (
                      <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="table-cell">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-navy-100 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-bold text-navy-700">{user.name?.charAt(0)}</span>
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-navy-800 truncate max-w-[150px]">{user.name}</p>
                              <p className="text-xs text-slate-400 truncate max-w-[150px]">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="table-cell">
                          <span className={`badge capitalize ${
                            user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                            user.role === 'mentor' ? 'bg-emerald-100 text-emerald-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>{user.role}</span>
                        </td>
                        <td className="table-cell hidden md:table-cell text-slate-500 text-xs">
                          {user.department || '—'}
                        </td>
                        <td className="table-cell">
                          <StatusBadge status={user.status} />
                        </td>
                        <td className="table-cell hidden lg:table-cell text-xs">
                          {user.role === 'student' ? (
                            user.mentorName ? (
                              <div className="flex items-center gap-1.5">
                                <span className="text-emerald-700 font-medium">{user.mentorName}</span>
                                <button onClick={() => handleRemoveMentor(user.id, user.name)}
                                  className="text-slate-300 hover:text-red-400 transition-colors" title="Remove mentor">
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button onClick={() => { setAssignModal(user); setSelectedMentor(''); }}
                                className="text-accent-600 hover:text-accent-700 font-medium flex items-center gap-1">
                                <UserCheck className="h-3.5 w-3.5" /> Assign
                              </button>
                            )
                          ) : '—'}
                        </td>
                        <td className="table-cell hidden lg:table-cell text-slate-400 text-xs">
                          {format(new Date(user.createdAt), 'MMM d, yyyy')}
                        </td>
                        <td className="table-cell text-center">
                          <div className="flex items-center justify-center gap-1">
                            {user.status === 'pending' && (
                              <>
                                <button onClick={() => handleAction(user.id, 'approve')}
                                  disabled={!!actionLoading[user.id]}
                                  className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors" title="Approve">
                                  {actionLoading[user.id] === 'approve'
                                    ? <span className="h-4 w-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin inline-block" />
                                    : <CheckCircle className="h-4 w-4" />}
                                </button>
                                <button onClick={() => handleAction(user.id, 'reject')}
                                  disabled={!!actionLoading[user.id]}
                                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors" title="Reject">
                                  <XCircle className="h-4 w-4" />
                                </button>
                              </>
                            )}
                            {user.status === 'approved' && (
                              <button onClick={() => handleAction(user.id, 'reject')}
                                className="p-1.5 rounded-lg text-amber-500 hover:bg-amber-50 transition-colors" title="Revoke access">
                                <XCircle className="h-4 w-4" />
                              </button>
                            )}
                            <button onClick={() => handleAction(user.id, 'delete')}
                              className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors" title="Delete">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
                  <p className="text-sm text-slate-500">{pagination.total} total users</p>
                  <div className="flex gap-1.5">
                    {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map(p => (
                      <button key={p} onClick={() => loadUsers(p)}
                        className={`w-8 h-8 rounded-lg text-xs font-semibold ${
                          p === pagination.page ? 'bg-navy-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}>{p}</button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Assign Mentor Modal */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setAssignModal(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md animate-in">
            <h3 className="text-lg font-bold text-navy-900 font-display mb-1">Assign Mentor</h3>
            <p className="text-sm text-slate-500 mb-5">
              Assigning a mentor to <strong className="text-navy-800">{assignModal.name}</strong>
            </p>

            <div className="mb-5">
              <label className="label">Select Mentor</label>
              <select value={selectedMentor} onChange={e => setSelectedMentor(e.target.value)} className="input-field">
                <option value="">Choose a mentor…</option>
                {mentors.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.studentCount} student{m.studentCount !== 1 ? 's' : ''})
                    {m.department ? ` — ${m.department}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setAssignModal(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button onClick={handleAssignMentor} className="btn-primary flex-1 justify-center">
                <UserCheck className="h-4 w-4" /> Assign Mentor
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
