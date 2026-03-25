import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, CheckCircle2, XCircle, FileDown } from 'lucide-react';
import { format } from 'date-fns';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { adminAPI, getOfferLetterBlob } from '../../utils/api';

export default function AdminInternshipDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [offerLetterUrl, setOfferLetterUrl] = useState('');

  useEffect(() => {
    adminAPI.getInternship(id)
      .then((res) => setDetail(res.data))
      .catch(() => toast.error('Failed to load internship detail.'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!detail?.internship?.offerLetterFile) return;

    let objectUrl = '';

    const loadOfferLetter = async () => {
      try {
        const res = await getOfferLetterBlob(detail.internship.offerLetterFile);
        objectUrl = URL.createObjectURL(res.data);
        setOfferLetterUrl(objectUrl);
      } catch {
        toast.error('Failed to load offer letter PDF.');
        setOfferLetterUrl('');
      }
    };

    loadOfferLetter();

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [detail?.internship?.offerLetterFile]);

  const onDecision = async (action) => {
    if (action === 'reject' && !remarks.trim()) {
      toast.error('Remarks are required when rejecting.');
      return;
    }

    try {
      setSaving(true);
      await adminAPI.verifyInternship(id, { action, remarks });
      toast.success(`Internship ${action === 'approve' ? 'approved' : 'rejected'} by coordinator.`);
      navigate('/admin/internships');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update decision.');
    } finally {
      setSaving(false);
    }
  };

  const downloadReport = async () => {
    try {
      const res = await adminAPI.downloadStudentReport(internship.studentId);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${internship.studentName?.replace(/\s+/g, '_') || 'student'}-performance-report.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download student performance report.');
    }
  };

  if (loading) return <DashboardLayout title="Internship Detail"><LoadingSpinner /></DashboardLayout>;
  if (!detail?.internship) return <DashboardLayout title="Internship Detail"><div className="card p-6">Not found.</div></DashboardLayout>;

  const { internship, timeline, logs } = detail;

  return (
    <DashboardLayout title="Internship Detail & Final Verification">
      <div className="space-y-6">
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6 space-y-3">
            <h3 className="font-semibold text-navy-900">Student & Company</h3>
            <p className="text-sm text-slate-700"><strong>{internship.studentName}</strong> ({internship.universityId})</p>
            <p className="text-sm text-slate-700">Company: {internship.companyName}</p>
            <p className="text-sm text-slate-700">Role: {internship.internshipRole}</p>
            <p className="text-sm text-slate-700">Mode: {internship.internshipMode}</p>
            <p className="text-sm text-slate-700">Dates: {format(new Date(internship.startDate), 'PP')} - {format(new Date(internship.endDate), 'PP')}</p>
            <p className="text-sm text-slate-700">Mentor Status: {internship.mentorVerifiedAt ? 'Reviewed' : 'Pending'}</p>
            <p className="text-sm text-slate-700">Admin Status: {internship.status}</p>
            <button className="btn-secondary mt-2 w-fit" onClick={downloadReport}>
              <FileDown className="h-4 w-4" />Download Student Performance PDF
            </button>
          </div>

          <div className="card p-6 space-y-3">
            <h3 className="font-semibold text-navy-900">Offer Letter</h3>
            {offerLetterUrl ? (
              <iframe src={offerLetterUrl} className="w-full h-80 rounded-lg border border-slate-200" title="Offer Letter" />
            ) : (
              <div className="w-full h-80 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-sm text-slate-500">
                Loading PDF preview...
              </div>
            )}
            <a href={offerLetterUrl || '#'} download={internship.offerLetterFileName} className={`btn-secondary inline-flex ${!offerLetterUrl ? 'pointer-events-none opacity-50' : ''}`}>
              <Download className="h-4 w-4" />Download
            </a>
            <p className="text-xs text-slate-500">{internship.offerLetterFileName}</p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="font-semibold text-navy-900 mb-3">Timeline</h3>
            <div className="space-y-2">
              {timeline.map((item) => (
                <div key={item.id} className="border border-slate-200 rounded-lg p-3">
                  <p className="text-sm font-medium text-navy-900">{item.action.replaceAll('_', ' ')}</p>
                  <p className="text-xs text-slate-500">{item.actorName} ({item.actorRole}) - {format(new Date(item.createdAt), 'PPpp')}</p>
                  {item.remarks && <p className="text-xs text-slate-600 mt-1">{item.remarks}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <h3 className="font-semibold text-navy-900">Final Decision</h3>
            <textarea className="input-field" rows={4} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add final coordinator remarks" />
            <div className="flex gap-3">
              <button type="button" disabled={saving} className="btn-primary bg-emerald-600 hover:bg-emerald-700" onClick={() => onDecision('approve')}>
                <CheckCircle2 className="h-4 w-4" />Approve Internship
              </button>
              <button type="button" disabled={saving} className="btn-secondary border-red-200 text-red-700 hover:bg-red-50" onClick={() => onDecision('reject')}>
                <XCircle className="h-4 w-4" />Reject Internship
              </button>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <h4 className="text-sm font-medium text-navy-900 mb-2">Linked Weekly Logs</h4>
              {!logs.length ? <p className="text-xs text-slate-500">No logs yet.</p> : (
                <ul className="space-y-1">
                  {logs.map((log) => (
                    <li key={log.id} className="text-xs text-slate-600">Week {log.weekNumber} - {log.title || 'Untitled'} ({log.status})</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
