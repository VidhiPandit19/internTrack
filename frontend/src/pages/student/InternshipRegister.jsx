import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { studentAPI } from '../../utils/api';

const defaultForm = {
  companyName: '',
  companyWebsite: '',
  companyAddress: '',
  companyCity: '',
  companyState: '',
  companyCountry: 'India',
  companyType: 'startup',
  companySector: 'IT',
  internshipRole: '',
  internshipProject: '',
  internshipMode: 'onsite',
  startDate: '',
  endDate: '',
  stipend: '',
  stipendCurrency: 'INR',
  industryMentorName: '',
  industryMentorEmail: '',
  industryMentorPhone: '',
  industryMentorDesig: '',
};

const sectors = ['IT', 'Finance', 'Healthcare', 'Education', 'Manufacturing', 'Consulting', 'E-commerce', 'Other'];

export default function InternshipRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState(defaultForm);
  const [offerLetter, setOfferLetter] = useState(null);
  const [existing, setExisting] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    studentAPI.getInternship()
      .then((res) => {
        if (res.data?.internship) {
          setExisting(res.data.internship);
        }
      })
      .catch(() => {});
  }, []);

  const isRejected = useMemo(
    () => ['mentor_rejected', 'admin_rejected'].includes(existing?.status),
    [existing]
  );

  const isEditMode = !!existing;
  const isReadOnlyAfterSubmit = isEditMode && !isRejected;
  const lockCoreFields = isReadOnlyAfterSubmit || isRejected;

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onFileChange = (file) => {
    if (isReadOnlyAfterSubmit) return;
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Only PDF files are allowed for offer letter.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Offer letter size must be under 5MB.');
      return;
    }
    setOfferLetter(file);
  };

  const validate = () => {
    if (!form.companyName || form.companyName.trim().length < 2) return 'Company name is required.';
    if (!form.internshipRole.trim()) return 'Internship role is required.';
    if (form.internshipProject.trim().length < 100) return 'Project description must be at least 100 characters.';
    if (!form.startDate || !form.endDate) return 'Start and end date are required.';
    if (new Date(form.endDate) <= new Date(form.startDate)) return 'End date must be after start date.';
    if (!form.industryMentorName || form.industryMentorName.trim().length < 3) return 'Industry mentor name is required.';
    if (!isEditMode && !offerLetter) return 'Offer letter PDF is mandatory.';
    if (isRejected && !offerLetter) return 'Please upload updated offer letter while resubmitting.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isReadOnlyAfterSubmit) {
      toast('Internship details are locked after submission. You can edit only if rejected.');
      navigate('/student/internship/status');
      return;
    }

    const error = validate();
    if (error) {
      toast.error(error);
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (offerLetter) fd.append('offerLetter', offerLetter);

    try {
      setLoading(true);
      if (isEditMode) {
        await studentAPI.updateInternship(fd);
      } else {
        await studentAPI.submitInternship(fd);
      }
      toast.success('Internship submitted for verification.');
      navigate('/student/internship/status');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit internship details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!existing) return;
    setForm((prev) => ({
      ...prev,
      companyName: existing.companyName || '',
      companyWebsite: existing.companyWebsite || '',
      companyAddress: existing.companyAddress || '',
      companyCity: existing.companyCity || '',
      companyState: existing.companyState || '',
      companyCountry: existing.companyCountry || 'India',
      companyType: existing.companyType || 'startup',
      companySector: existing.companySector || 'IT',
      internshipRole: existing.internshipRole || '',
      internshipProject: existing.internshipProject || '',
      internshipMode: existing.internshipMode || 'onsite',
      startDate: existing.startDate?.slice(0, 10) || '',
      endDate: existing.endDate?.slice(0, 10) || '',
      stipend: existing.stipend || '',
      stipendCurrency: existing.stipendCurrency || 'INR',
      industryMentorName: existing.industryMentorName || '',
      industryMentorEmail: existing.industryMentorEmail || '',
      industryMentorPhone: existing.industryMentorPhone || '',
      industryMentorDesig: existing.industryMentorDesig || '',
    }));
  }, [existing]);

  return (
    <DashboardLayout title="Internship Company Registration">
      <div className="max-w-4xl space-y-5">
        {isReadOnlyAfterSubmit && (
          <div className="p-4 rounded-xl border border-blue-200 bg-blue-50">
            <p className="text-sm font-semibold text-blue-700">Internship details submitted</p>
            <p className="text-sm text-blue-600 mt-1">Your submitted company details are locked while verification is in progress. You can edit only if your submission is rejected.</p>
          </div>
        )}

        {isRejected && (
          <div className="p-4 rounded-xl border border-red-200 bg-red-50">
            <p className="text-sm font-semibold text-red-700">Rejection feedback</p>
            <p className="text-sm text-red-600 mt-1">{existing?.adminRemarks || existing?.mentorRemarks || 'Please update details and resubmit.'}</p>
            <p className="text-xs text-red-500 mt-2">Only offer letter, industry mentor details, and project description can be edited after rejection.</p>
          </div>
        )}

        <form className="card p-6 space-y-8" onSubmit={handleSubmit}>
          <section className="space-y-4">
            <h3 className="text-base font-semibold text-navy-900">Section A - Company Details</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">Company Name *</label>
                <input className="input-field" name="companyName" value={form.companyName} onChange={onChange} disabled={lockCoreFields} />
              </div>
              <div>
                <label className="label">Company Website</label>
                <input className="input-field" name="companyWebsite" value={form.companyWebsite} onChange={onChange} placeholder="https://company.com" disabled={lockCoreFields} />
              </div>
              <div>
                <label className="label">Company Type *</label>
                <select className="input-field" name="companyType" value={form.companyType} onChange={onChange} disabled={lockCoreFields}>
                  <option value="startup">Startup</option>
                  <option value="mnc">MNC</option>
                  <option value="government">Government</option>
                  <option value="ngo">NGO</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="label">Industry Sector</label>
                <select className="input-field" name="companySector" value={form.companySector} onChange={onChange} disabled={lockCoreFields}>
                  {sectors.map((sector) => <option key={sector} value={sector}>{sector}</option>)}
                </select>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="label">Full Address</label>
                <textarea className="input-field" rows={3} name="companyAddress" value={form.companyAddress} onChange={onChange} disabled={lockCoreFields} />
              </div>
              <div><label className="label">City</label><input className="input-field" name="companyCity" value={form.companyCity} onChange={onChange} disabled={lockCoreFields} /></div>
              <div><label className="label">State</label><input className="input-field" name="companyState" value={form.companyState} onChange={onChange} disabled={lockCoreFields} /></div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-base font-semibold text-navy-900">Section B - Your Role</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className="label">Internship Role *</label><input className="input-field" name="internshipRole" value={form.internshipRole} onChange={onChange} disabled={lockCoreFields} /></div>
              <div><label className="label">Internship Project Title *</label><input className="input-field" name="internshipProjectTitle" value={form.internshipProjectTitle || ''} onChange={onChange} disabled={lockCoreFields} /></div>
              <div className="md:col-span-2">
                <label className="label">Project Description *</label>
                <textarea className="input-field" rows={5} name="internshipProject" value={form.internshipProject} onChange={onChange} />
                <p className="text-xs text-slate-500 mt-1">Minimum 100 characters</p>
              </div>
              <div>
                <label className="label">Mode *</label>
                <div className="flex gap-2">
                  {['onsite', 'remote', 'hybrid'].map((mode) => (
                    <button type="button" key={mode} disabled={lockCoreFields} onClick={() => setForm((p) => ({ ...p, internshipMode: mode }))}
                      className={`px-4 py-2 rounded-lg text-sm border ${form.internshipMode === mode ? 'bg-navy-800 text-white border-navy-800' : 'bg-white border-slate-200 text-slate-600'}`}>
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="label">Start Date *</label><input type="date" className="input-field" name="startDate" value={form.startDate} onChange={onChange} disabled={lockCoreFields} /></div>
                <div><label className="label">End Date *</label><input type="date" className="input-field" name="endDate" value={form.endDate} onChange={onChange} disabled={lockCoreFields} /></div>
              </div>
              <div>
                <label className="label">Monthly Stipend</label>
                <div className="flex gap-2"><input className="input-field" type="number" name="stipend" value={form.stipend} onChange={onChange} disabled={lockCoreFields} /><input className="input-field w-24" name="stipendCurrency" value={form.stipendCurrency} onChange={onChange} disabled={lockCoreFields} /></div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-base font-semibold text-navy-900">Section C - Industry Mentor</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className="label">Industry Mentor Full Name *</label><input className="input-field" name="industryMentorName" value={form.industryMentorName} onChange={onChange} /></div>
              <div><label className="label">Industry Mentor Email</label><input className="input-field" name="industryMentorEmail" value={form.industryMentorEmail} onChange={onChange} /></div>
              <div><label className="label">Industry Mentor Phone</label><input className="input-field" name="industryMentorPhone" value={form.industryMentorPhone} onChange={onChange} /></div>
              <div><label className="label">Industry Mentor Designation</label><input className="input-field" name="industryMentorDesig" value={form.industryMentorDesig} onChange={onChange} /></div>
            </div>
          </section>

          <section className="space-y-4">
            <h3 className="text-base font-semibold text-navy-900">Section D - Offer Letter Upload</h3>
            <div className="border-2 border-dashed border-slate-200 rounded-xl p-5 bg-slate-50">
              <label className={`flex items-center gap-3 text-slate-600 ${isReadOnlyAfterSubmit ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}>
                <Upload className="h-5 w-5" />
                <span className="text-sm font-medium">{isReadOnlyAfterSubmit ? 'Offer letter already submitted' : 'Upload offer letter PDF (max 5MB)'}</span>
                <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => onFileChange(e.target.files?.[0])} disabled={isReadOnlyAfterSubmit} />
              </label>
              {(!existing?.offerLetterFileName || isRejected) && (
                <p className="text-xs text-red-600 mt-3 font-medium flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" />This is mandatory. Your internship cannot be verified without an offer letter.</p>
              )}
              {(offerLetter || existing?.offerLetterFileName) && (
                <div className="mt-3 flex items-center gap-2 text-sm text-navy-700">
                  <FileText className="h-4 w-4" />
                  <span>{offerLetter?.name || existing.offerLetterFileName}</span>
                  <span className="text-slate-400">{offerLetter ? `${(offerLetter.size / 1024).toFixed(1)} KB` : ''}</span>
                </div>
              )}
            </div>
          </section>

          {isReadOnlyAfterSubmit ? (
            <button type="button" onClick={() => navigate('/student/internship/status')} className="btn-secondary">
              View Verification Status
            </button>
          ) : (
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Submitting...' : 'Submit for Verification ->'}
            </button>
          )}
        </form>
      </div>
    </DashboardLayout>
  );
}
