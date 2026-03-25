import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, CheckCircle2, XCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { getOfferLetterBlob, mentorAPI } from '../../utils/api';

export default function MentorInternshipDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [internship, setInternship] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [offerLetterUrl, setOfferLetterUrl] = useState('');

  useEffect(() => {
    mentorAPI.getInternship(id)
      .then((res) => setInternship(res.data.internship))
      .catch(() => toast.error('Failed to load internship details.'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!internship?.offerLetterFile) return;

    let objectUrl = '';

    const loadOfferLetter = async () => {
      try {
        const res = await getOfferLetterBlob(internship.offerLetterFile);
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
  }, [internship?.offerLetterFile]);

  const submitDecision = async (action) => {
    if (action === 'reject' && !remarks.trim()) {
      toast.error('Remarks are required for rejection.');
      return;
    }

    try {
      setSaving(true);
      await mentorAPI.verifyInternship(id, { action, remarks });
      toast.success(`Internship ${action === 'approve' ? 'approved' : 'rejected'} successfully.`);
      navigate('/mentor/internships');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update decision.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardLayout title="Internship Review"><LoadingSpinner /></DashboardLayout>;
  if (!internship) return <DashboardLayout title="Internship Review"><div className="card p-6">Not found.</div></DashboardLayout>;

  return (
    <DashboardLayout title="Internship Review">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6 space-y-4">
          <h3 className="font-semibold text-navy-900">Student & Company Info</h3>
          <div>
            <p className="text-sm font-medium text-navy-900">{internship.studentName}</p>
            <p className="text-xs text-slate-500">{internship.universityId} · {internship.department}</p>
          </div>
          <div className="border-t border-slate-100 pt-4 space-y-2 text-sm text-slate-600">
            <p><strong>Company:</strong> {internship.companyName}</p>
            <p><strong>Type:</strong> {internship.companyType}</p>
            <p><strong>Sector:</strong> {internship.companySector || '-'}</p>
            <p><strong>Website:</strong> {internship.companyWebsite || '-'}</p>
            <p><strong>Role:</strong> {internship.internshipRole}</p>
            <p><strong>Project:</strong> {internship.internshipProject}</p>
            <p><strong>Industry Mentor:</strong> {internship.industryMentorName}</p>
            <p><strong>Industry Mentor Email:</strong> {internship.industryMentorEmail || '-'}</p>
            <p><strong>Industry Mentor Designation:</strong> {internship.industryMentorDesig || '-'}</p>
          </div>
        </div>

        <div className="card p-6 space-y-4">
          <h3 className="font-semibold text-navy-900">Offer Letter Viewer</h3>
          {offerLetterUrl ? (
            <iframe
              src={offerLetterUrl}
              className="w-full h-80 rounded-lg border border-slate-200"
              title="Offer Letter"
            />
          ) : (
            <div className="w-full h-80 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-sm text-slate-500">
              Loading PDF preview...
            </div>
          )}
          <a href={offerLetterUrl || '#'} download={internship.offerLetterFileName} className={`btn-secondary inline-flex ${!offerLetterUrl ? 'pointer-events-none opacity-50' : ''}`}>
            <Download className="h-4 w-4" />Download PDF
          </a>
          <p className="text-xs text-slate-500">{internship.offerLetterFileName} · {(internship.offerLetterSize / 1024).toFixed(1)} KB</p>

          <div className="pt-3 border-t border-slate-100">
            <label className="label">Remarks (required for reject)</label>
            <textarea className="input-field" rows={4} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add review comments" />
          </div>

          <div className="flex gap-3">
            <button disabled={saving} type="button" className="btn-primary bg-emerald-600 hover:bg-emerald-700" onClick={() => submitDecision('approve')}>
              <CheckCircle2 className="h-4 w-4" />Approve Internship
            </button>
            <button disabled={saving} type="button" className="btn-secondary border-red-200 text-red-700 hover:bg-red-50" onClick={() => submitDecision('reject')}>
              <XCircle className="h-4 w-4" />Reject with Remarks
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
