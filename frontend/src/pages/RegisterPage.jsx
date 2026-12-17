import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, MapPin, Tractor, User } from 'lucide-react';
import loginBg from '../assets/images/login-bg.jpg';
import Logo from '../components/Logo';
import { useAuth } from '../services/AuthContext';
import { useToast } from '../components/ToastContext';

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    farm_name: '',
    location: '',
    role: 'farmer',
    password: '',
    confirm_password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleChange = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        farm_name: form.farm_name.trim(),
        location: form.location.trim(),
        role: form.role,
        password: form.password,
      });
      addToast('Account created! Welcome to TITANS.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please check your inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      <img
        src={loginBg}
        alt="Agriculture landscape"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-forest-950/90 via-forest-900/80 to-emerald-950/85 backdrop-blur-[2px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-2xl bg-cream-50/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-6 sm:p-9"
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          <Logo size="md" showTagline />
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Login
          </Link>
        </div>

        <h1 className="text-2xl font-extrabold text-forest-900">Create your TITANS Account</h1>
        <p className="text-sm text-forest-700/80 mt-1 mb-6">
          Start scanning crops, tracking field health, and consulting TITANS AI.
        </p>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={handleChange('full_name')}
                  placeholder="Aarav Patel"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange('email')}
                  placeholder="aarav@greenvalley.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Farm / Organization Name
              </label>
              <div className="relative">
                <Tractor className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.farm_name}
                  onChange={handleChange('farm_name')}
                  placeholder="Green Valley Farms"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Location / Region
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={form.location}
                  onChange={handleChange('location')}
                  placeholder="Nashik, Maharashtra"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
              Role
            </label>
            <select
              value={form.role}
              onChange={handleChange('role')}
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
            >
              <option value="farmer">Farmer / Grower</option>
              <option value="agronomist">Agronomist / Advisor</option>
              <option value="researcher">Agriculture Student / Researcher</option>
              <option value="gardener">Home Gardener / Nursery</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={form.password}
                  onChange={handleChange('password')}
                  placeholder="Min 6 characters"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-forest-700/70"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
                Confirm Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={form.confirm_password}
                  onChange={handleChange('confirm_password')}
                  placeholder="Repeat password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-forest-800 to-emerald-600 hover:from-forest-900 hover:to-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            <span>{submitting ? 'Creating Account...' : 'Create TITANS Account'}</span>
            <ArrowRight className="w-4.5 h-4.5" />
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-forest-700/80">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-emerald-700 hover:underline">
            Sign in here
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
