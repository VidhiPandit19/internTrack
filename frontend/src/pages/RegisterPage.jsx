import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import AuthLayout from '../components/layout/AuthLayout';
import { authAPI } from '../utils/api';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    universityId: '', department: '', role: 'student',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email) e.email = 'Email is required';
    if (!form.universityId.trim()) e.universityId = 'University ID is required';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password))
      e.password = 'Password must contain uppercase, lowercase and a number';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors(prev => ({ ...prev, [e.target.name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const res = await authAPI.register({
        name: form.name,
        email: form.email,
        password: form.password,
        universityId: form.universityId,
        department: form.department,
        role: form.role,
      });
      toast.success('Registration successful! Check your email for OTP.');
      navigate(`/verify-otp?userId=${res.data.userId}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      setErrors({ general: msg });
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = () => {
    const p = form.password;
    if (!p) return null;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['', 'bg-red-400', 'bg-amber-400', 'bg-blue-400', 'bg-emerald-400'];
    return { score, label: labels[score], color: colors[score] };
  };

  const strength = passwordStrength();

  return (
    <AuthLayout title="Create an account" subtitle="Join InternTrack as a student or mentor">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.general && (
          <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-xl">
            <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700">{errors.general}</p>
          </div>
        )}

        {/* Role Selection
        <div>
          <label className="label">I am a</label>
          <div className="grid grid-cols-2 gap-3">
            {['student', 'mentor'].map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setForm(prev => ({ ...prev, role: r }))}
                className={`py-2.5 px-4 rounded-xl border-2 text-sm font-semibold capitalize transition-all
                  ${form.role === r
                    ? 'border-navy-800 bg-navy-800 text-white'
                    : 'border-slate-200 text-slate-600 hover:border-navy-300'
                  }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div> */}

        {/* Role Selection */}
<div>
  <label className="label">I am a</label>

  {/* Sliding pill background */}
  <div className="relative grid grid-cols-2 gap-0 p-1 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">

    {/* Animated sliding background */}
    <div
      className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg shadow-sm transition-all duration-300 ease-in-out"
      style={{
        left: form.role === 'student' ? '4px' : 'calc(50% + 0px)',
        background: form.role === 'student'
          ? 'linear-gradient(135deg, #1e3a5f, #2563eb)'
          : 'linear-gradient(135deg, #065f46, #059669)',
      }}
    />

    {[
      { id: 'student', icon: '🎓', label: 'Student' },
      { id: 'mentor',  icon: '👨‍🏫', label: 'Mentor'  },
    ].map(r => (
      <button
        key={r.id}
        type="button"
        onClick={() => setForm(prev => ({ ...prev, role: r.id }))}
        className="relative z-10 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-300"
        style={{
          color: form.role === r.id ? '#ffffff' : '#94a3b8',
        }}
      >
        <span>{r.icon}</span>
        <span>{r.label}</span>
      </button>
    ))}
  </div>

  {/* Subtitle that changes with role */}
  <p
    className="text-xs mt-2 text-center font-medium transition-all duration-300"
    style={{
      color: form.role === 'student' ? '#1e40af' : '#065f46',
    }}
  >
    {form.role === 'student'
      ? '🎓 Registering as an intern / student'
      : '👨‍🏫 Registering as a faculty mentor'}
  </p>
</div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Full Name</label>
            <input name="name" value={form.name} onChange={handleChange}
              className={`input-field ${errors.name ? 'border-red-300 focus:ring-red-300' : ''}`}
              placeholder="John Doe" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="label">University ID</label>
            <input name="universityId" value={form.universityId} onChange={handleChange}
              className={`input-field ${errors.universityId ? 'border-red-300' : ''}`}
              placeholder="2021CS001" />
            {errors.universityId && <p className="text-xs text-red-500 mt-1">{errors.universityId}</p>}
          </div>
        </div>

        <div>
          <label className="label">Email Address</label>
          <input type="email" name="email" value={form.email} onChange={handleChange}
            className={`input-field ${errors.email ? 'border-red-300' : ''}`}
            placeholder="you@university.edu" />
          {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
        </div>

        <div>
          <label className="label">Department</label>
          <select name="department" value={form.department} onChange={handleChange} className="input-field">
            <option value="">Select department (optional)</option>
            {['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Business', 'Other'].map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Password</label>
          <div className="relative">
            <input type={showPassword ? 'text' : 'password'} name="password" value={form.password}
              onChange={handleChange}
              className={`input-field pr-11 ${errors.password ? 'border-red-300' : ''}`}
              placeholder="Min. 8 characters" />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {strength && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex gap-1 flex-1">
                {[1,2,3,4].map(i => (
                  <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i <= strength.score ? strength.color : 'bg-slate-100'}`} />
                ))}
              </div>
              <span className="text-xs text-slate-500">{strength.label}</span>
            </div>
          )}
          {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
        </div>

        <div>
          <label className="label">Confirm Password</label>
          <div className="relative">
            <input type={showPassword ? 'text' : 'password'} name="confirmPassword" value={form.confirmPassword}
              onChange={handleChange}
              className={`input-field pr-11 ${errors.confirmPassword ? 'border-red-300' : ''}`}
              placeholder="Re-enter password" />
            {form.confirmPassword && form.password === form.confirmPassword && (
              <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
            )}
          </div>
          {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              Creating account…
            </span>
          ) : (
            <span className="flex items-center gap-2"><UserPlus className="h-4 w-4" />Create Account</span>
          )}
        </button>

        <p className="text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="text-navy-700 font-semibold hover:text-navy-900">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
