import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, stats, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState({});

  const validateProfile = () => {
    const e = {};
    if (!profileForm.name.trim()) e.name = 'Name is required';
    else if (profileForm.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (profileForm.bio.length > 200) e.bio = 'Bio cannot exceed 200 characters';
    return e;
  };

  const validatePassword = () => {
    const e = {};
    if (!passwordForm.currentPassword) e.currentPassword = 'Current password is required';
    if (!passwordForm.newPassword) e.newPassword = 'New password is required';
    else if (passwordForm.newPassword.length < 8) e.newPassword = 'At least 8 characters';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordForm.newPassword))
      e.newPassword = 'Must include uppercase, lowercase, and a number';
    if (passwordForm.newPassword !== passwordForm.confirmPassword)
      e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const errs = validateProfile();
    if (Object.keys(errs).length) { setProfileErrors(errs); return; }

    setIsSavingProfile(true);
    const result = await updateProfile({ name: profileForm.name, bio: profileForm.bio });
    setIsSavingProfile(false);

    if (!result.success) toast.error(result.message);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const errs = validatePassword();
    if (Object.keys(errs).length) { setPasswordErrors(errs); return; }

    setIsSavingPassword(true);
    try {
      await usersAPI.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed. Please log in again.');
      await logout();
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to change password';
      toast.error(msg);
      if (msg.includes('Current password')) {
        setPasswordErrors({ currentPassword: msg });
      }
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const toggleShowPass = (field) =>
    setShowPasswords((p) => ({ ...p, [field]: !p[field] }));

  const PasswordInput = ({ name, value, onChange, placeholder, error }) => (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <input
          type={showPasswords[name] ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`input-field pr-11 ${error ? 'border-coral-500/50' : ''}`}
        />
        <button
          type="button"
          onClick={() => toggleShowPass(name)}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-200"
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            {showPasswords[name] ? (
              <>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </>
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
            )}
          </svg>
        </button>
      </div>
      {error && <span className="text-coral-400 text-xs">{error}</span>}
    </div>
  );

  return (
    <div className="min-h-screen bg-ink-950">
      {/* Nav */}
      <nav className="sticky top-0 z-40 border-b border-white/5 glass">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2 text-ink-400 hover:text-ink-100 transition-colors">
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="text-sm">Dashboard</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-volt-400 rounded-lg flex items-center justify-center">
              <svg width="17" height="17" fill="none" stroke="#090910" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <span className="font-display font-bold text-ink-50">TaskFlow</span>
          </div>
          <button onClick={handleLogout} className="text-ink-500 hover:text-ink-200 text-sm transition-colors">
            Logout
          </button>
        </div>
      </nav>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Profile Header */}
        <div className="card p-6 flex items-start gap-5 animate-slide-up">
          <div className="w-16 h-16 bg-gradient-to-br from-volt-400/30 to-volt-500/10 rounded-2xl flex items-center justify-center text-volt-400 font-display text-2xl font-bold border border-volt-400/20 flex-shrink-0">
            {user?.name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-xl font-bold text-ink-50">{user?.name}</h1>
            <p className="text-ink-400 text-sm">{user?.email}</p>
            {user?.bio && <p className="text-ink-300 text-sm mt-2">{user.bio}</p>}
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-ink-600 font-mono">
              <span>Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</span>
              {user?.lastLogin && <span>Last login: {new Date(user.lastLogin).toLocaleDateString()}</span>}
            </div>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total Tasks', value: stats.totalTasks, color: 'text-ink-200' },
              { label: 'Completed', value: stats.done, color: 'text-volt-400' },
              { label: 'Completion', value: `${stats.completionRate}%`, color: 'text-amber-400' },
            ].map((s) => (
              <div key={s.label} className="card p-4 text-center">
                <div className={`font-display text-2xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-ink-500 text-xs mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Edit Profile */}
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink-100 mb-5">Edit Profile</h2>
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Display Name</label>
              <input
                value={profileForm.name}
                onChange={(e) => { setProfileForm(p => ({...p, name: e.target.value})); if (profileErrors.name) setProfileErrors(p => ({...p, name: ''})); }}
                placeholder="Your full name"
                className={`input-field ${profileErrors.name ? 'border-coral-500/50' : ''}`}
              />
              {profileErrors.name && <span className="text-coral-400 text-xs">{profileErrors.name}</span>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Bio</label>
              <div className="relative">
                <textarea
                  value={profileForm.bio}
                  onChange={(e) => { setProfileForm(p => ({...p, bio: e.target.value})); if (profileErrors.bio) setProfileErrors(p => ({...p, bio: ''})); }}
                  placeholder="Tell us a bit about yourself..."
                  rows={3}
                  maxLength={200}
                  className={`input-field resize-none ${profileErrors.bio ? 'border-coral-500/50' : ''}`}
                />
                <span className="absolute bottom-3 right-3 text-ink-600 text-xs font-mono">
                  {profileForm.bio.length}/200
                </span>
              </div>
              {profileErrors.bio && <span className="text-coral-400 text-xs">{profileErrors.bio}</span>}
            </div>

            <button type="submit" disabled={isSavingProfile} className="btn-primary w-fit">
              {isSavingProfile ? (
                <><div className="w-4 h-4 border-2 border-ink-900/50 border-t-ink-900 rounded-full animate-spin" />Saving...</>
              ) : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink-100 mb-1">Change Password</h2>
          <p className="text-ink-500 text-sm mb-5">After changing your password, you'll be logged out of all devices.</p>
          <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Current Password</label>
              <PasswordInput
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={(e) => { setPasswordForm(p => ({...p, currentPassword: e.target.value})); if (passwordErrors.currentPassword) setPasswordErrors(p => ({...p, currentPassword: ''})); }}
                placeholder="Your current password"
                error={passwordErrors.currentPassword}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">New Password</label>
              <PasswordInput
                name="newPassword"
                value={passwordForm.newPassword}
                onChange={(e) => { setPasswordForm(p => ({...p, newPassword: e.target.value})); if (passwordErrors.newPassword) setPasswordErrors(p => ({...p, newPassword: ''})); }}
                placeholder="Min 8 chars, upper + lower + number"
                error={passwordErrors.newPassword}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-ink-300 text-xs font-medium uppercase tracking-wider">Confirm New Password</label>
              <PasswordInput
                name="confirmPassword"
                value={passwordForm.confirmPassword}
                onChange={(e) => { setPasswordForm(p => ({...p, confirmPassword: e.target.value})); if (passwordErrors.confirmPassword) setPasswordErrors(p => ({...p, confirmPassword: ''})); }}
                placeholder="Repeat new password"
                error={passwordErrors.confirmPassword}
              />
            </div>

            <button type="submit" disabled={isSavingPassword} className="btn-secondary w-fit">
              {isSavingPassword ? (
                <><div className="w-4 h-4 border-2 border-white/20 border-t-white/60 rounded-full animate-spin" />Updating...</>
              ) : 'Change Password'}
            </button>
          </form>
        </div>

        {/* Account Info */}
        <div className="card p-6 border-coral-500/10">
          <h2 className="font-display text-lg font-bold text-ink-100 mb-1">Account</h2>
          <p className="text-ink-500 text-sm mb-5">
            Role: <span className="text-ink-300 font-medium capitalize">{user?.role}</span> · 
            Account: <span className="text-volt-400 font-medium">Active</span>
          </p>
          <div className="p-4 bg-ink-900/50 border border-white/5 rounded-xl">
            <p className="text-ink-500 text-sm">
              <span className="text-ink-300 font-mono">ID:</span> {user?._id}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
