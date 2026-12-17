import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { KeyRound, MapPin, MessageSquare, Phone, Save, ScanLine, Tractor, User } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../services/AuthContext';
import { useToast } from '../components/ToastContext';
import { PageSkeleton } from '../components/Skeletons';

export default function ProfilePage() {
  const { updateUserState } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ total_scans: 0, total_chats: 0 });
  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
    role: 'farmer',
    farm_name: '',
    location: '',
    phone: '',
    preferred_language: 'English',
    bio: '',
  });

  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    api
      .get('/profile')
      .then((res) => {
        setProfile(res.data.user);
        setStats(res.data.stats || { total_scans: 0, total_chats: 0 });
      })
      .catch(() => addToast('Could not load profile.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/profile', profile);
      updateUserState(data.user);
      addToast('Profile updated successfully.', 'success');
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) {
      addToast('New passwords do not match.', 'error');
      return;
    }
    setPwSaving(true);
    try {
      const { data } = await api.put('/profile/password', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      addToast(data.message, 'success');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      addToast(err.response?.data?.error || 'Failed to change password.', 'error');
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) return <PageSkeleton />;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900">User Profile</h1>
        <p className="text-sm text-forest-700/80 mt-1">
          Manage your grower identity, farm details, and account security.
        </p>
      </div>

      {/* Header Card */}
      <div className="bg-forest-900 text-white rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/30 border border-emerald-400/40 flex items-center justify-center text-2xl font-extrabold text-sun-200">
            {(profile.full_name || 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-extrabold">{profile.full_name}</h2>
            <p className="text-xs text-emerald-200">{profile.email}</p>
            <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-sun-200 text-forest-900 text-[11px] font-bold capitalize">
              {profile.role}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-white/10 text-center">
            <p className="text-lg font-extrabold text-sun-200 flex items-center justify-center gap-1">
              <ScanLine className="w-4 h-4" />
              {stats.total_scans}
            </p>
            <p className="text-[11px] text-emerald-100">Crop Scans</p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/10 text-center">
            <p className="text-lg font-extrabold text-sun-200 flex items-center justify-center gap-1">
              <MessageSquare className="w-4 h-4" />
              {stats.total_chats}
            </p>
            <p className="text-[11px] text-emerald-100">AI Chats</p>
          </div>
        </div>
      </div>

      {/* Edit Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white rounded-3xl p-6 border border-emerald-100 shadow-card space-y-4">
        <h3 className="font-bold text-lg text-forest-900 flex items-center gap-2">
          <User className="w-5 h-5 text-emerald-600" />
          Personal &amp; Farm Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
              Farm Name
            </label>
            <div className="relative">
              <Tractor className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={profile.farm_name || ''}
                onChange={(e) => setProfile({ ...profile, farm_name: e.target.value })}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
              Location / District
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={profile.location || ''}
                onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={profile.phone || ''}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
              Preferred Language
            </label>
            <select
              value={profile.preferred_language || 'English'}
              onChange={(e) => setProfile({ ...profile, preferred_language: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
            >
              <option>English</option>
              <option>Hindi</option>
              <option>Marathi</option>
              <option>Telugu</option>
              <option>Tamil</option>
              <option>Kannada</option>
              <option>Spanish</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-forest-800 mb-1.5">
            Farming Bio &amp; Primary Crops
          </label>
          <textarea
            rows={3}
            value={profile.bio || ''}
            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            placeholder="Tell TITANS about your acreage, soil type, and primary seasonal crops..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none focus:border-emerald-600"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="bg-white rounded-3xl p-6 border border-emerald-100 shadow-card space-y-4">
        <h3 className="font-bold text-lg text-forest-900 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-emerald-600" />
          Change Password
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="password"
            required
            placeholder="Current password"
            value={pwForm.current_password}
            onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New password (6+ chars)"
            value={pwForm.new_password}
            onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Confirm new password"
            value={pwForm.confirm_password}
            onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl bg-cream-50 border border-emerald-200 text-sm outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={pwSaving}
          className="px-5 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-sm font-bold"
        >
          {pwSaving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </motion.div>
  );
}
