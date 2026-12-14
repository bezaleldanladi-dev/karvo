import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  User,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { GoldenVerifiedBadge } from './GoldenVerifiedBadge';

type SettingsSection = 'account' | 'notifications' | 'security' | 'danger';

const CITIES = ['Lagos', 'Abuja', 'Warri', 'Port Harcourt', 'Ibadan', 'Kano'];
const BUDGET_OPTIONS = [
  'Under ₦5M',
  '₦5M – ₦15M',
  '₦15M – ₦30M',
  '₦30M – ₦60M',
  '₦60M+',
];
const BRAND_OPTIONS = ['Mercedes-Benz', 'Toyota', 'Lexus', 'Honda', 'BMW', 'Ford', 'Hyundai'];

function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(src.slice(0, 11500));
      img.onload = () => {
        const maxDim = 220;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src.slice(0, 11500));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.75;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 11500 && quality > 0.3) {
          quality -= 0.15;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileSettings() {
  const {
    accountUser,
    firebaseUser,
    isSuperAdmin,
    isSignedIn,
    setLoginModalOpen,
    updateAccountProfile,
    resendVerificationEmail,
    refreshEmailVerification,
    changePassword,
    signOutDemo,
    deleteAccount,
    recordBuyerUpload,
    setView,
    showToast,
  } = useMarketplace();

  const [section, setSection] = useState<SettingsSection>('account');
  const [firstName, setFirstName] = useState(accountUser?.firstName ?? '');
  const [lastName, setLastName] = useState(accountUser?.lastName ?? '');
  const [email, setEmail] = useState(accountUser?.email ?? '');
  const [avatarUrl, setAvatarUrl] = useState(accountUser?.avatarUrl ?? '');
  const [preferredLocations, setPreferredLocations] = useState<string[]>(
    accountUser?.preferredLocations ?? ['Lagos', 'Abuja', 'Warri']
  );
  const [preferredBudget, setPreferredBudget] = useState(
    accountUser?.preferredBudget ?? '₦5M – ₦15M'
  );
  const [favouriteBrands, setFavouriteBrands] = useState<string[]>(
    accountUser?.favouriteBrands ?? ['Mercedes-Benz']
  );

  const [notifications, setNotifications] = useState({
    messages: accountUser?.notifications?.messages ?? true,
    priceDrops: accountUser?.notifications?.priceDrops ?? true,
    savedSearches: accountUser?.notifications?.savedSearches ?? true,
    communityReplies: accountUser?.notifications?.communityReplies ?? true,
  });

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    accountUser?.twoFactorEnabled ?? true
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securityBusy, setSecurityBusy] = useState(false);
  const [securityError, setSecurityError] = useState<string | null>(null);
  const [securitySuccess, setSecuritySuccess] = useState<string | null>(null);

  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyCooldown, setVerifyCooldown] = useState(0);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletePasswordConfirm, setDeletePasswordConfirm] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [openDropdown, setOpenDropdown] = useState<'locations' | 'brands' | null>(null);
  const dropdownRef = useRef<HTMLFormElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!accountUser) return;
    setFirstName(accountUser.firstName ?? accountUser.name.split(' ')[0] ?? '');
    setLastName(
      accountUser.lastName ?? accountUser.name.split(' ').slice(1).join(' ') ?? ''
    );
    setEmail(accountUser.email ?? '');
    setAvatarUrl(accountUser.avatarUrl ?? '');
    setPreferredLocations(accountUser.preferredLocations ?? ['Lagos', 'Abuja', 'Warri']);
    setPreferredBudget(accountUser.preferredBudget ?? '₦5M – ₦15M');
    setFavouriteBrands(accountUser.favouriteBrands ?? ['Mercedes-Benz']);
    if (accountUser.notifications) {
      setNotifications(accountUser.notifications);
    }
    setTwoFactorEnabled(accountUser.twoFactorEnabled ?? true);
  }, [accountUser]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (verifyCooldown <= 0) return;
    const timer = window.setTimeout(() => setVerifyCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [verifyCooldown]);

  if (!isSignedIn || !accountUser) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Sign in to manage Profile Settings</h1>
        <p className="mt-2 text-sm text-slate-500">
          Create an account or sign in to customize your preferences, notifications, and security.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setLoginModalOpen(true)}
            className="h-10 px-5 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
          >
            Sign In / Create Account
          </button>
          <button
            type="button"
            onClick={() => setView('marketplace')}
            className="h-10 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
          >
            Browse Marketplace
          </button>
        </div>
      </main>
    );
  }

  const isPasswordAccount =
    firebaseUser?.providerData?.some((p) => p.providerId === 'password') ||
    accountUser.authProvider === 'password';
  const isEmailVerified = Boolean(firebaseUser?.emailVerified ?? accountUser.emailVerified);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressedUrl = await compressAvatarFile(file);
      setAvatarUrl(compressedUrl);
      if (accountUser?.role !== 'dealer') {
        void recordBuyerUpload({
          source: 'profile_photo',
          title: `${accountUser?.name ?? 'Buyer'} Profile Photo`,
          fileName: file.name,
          fileType: 'image/jpeg',
          fileUrl: compressedUrl,
        });
      }
      showToast('Profile photo ready — click Save Changes to apply');
    } catch {
      showToast('Could not process selected photo');
    }
  };

  const handleResendVerification = async () => {
    if (verifyBusy || verifyCooldown > 0) return;
    setVerifyBusy(true);
    try {
      const res = await resendVerificationEmail();
      if (res.ok) setVerifyCooldown(60);
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    if (verifyBusy) return;
    setVerifyBusy(true);
    try {
      await refreshEmailVerification();
    } finally {
      setVerifyBusy(false);
    }
  };

  const toggleLocation = (city: string) => {
    setPreferredLocations((prev) => {
      if (prev.includes(city)) {
        return prev.filter((c) => c !== city);
      }
      if (prev.length >= 3) {
        showToast('You can select up to 3 preferred locations');
        return prev;
      }
      return [...prev, city];
    });
  };

  const toggleBrand = (brand: string) => {
    setFavouriteBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const handleSaveAccount = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const combinedName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    void updateAccountProfile({
      name: combinedName || accountUser.name,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      avatarUrl: avatarUrl || undefined,
      preferredLocations,
      preferredBudget,
      favouriteBrands,
    });
  };

  const handleSaveNotifications = () => {
    void updateAccountProfile({ notifications });
  };

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityError(null);
    setSecuritySuccess(null);

    if (newPassword || confirmPassword) {
      if (newPassword.length < 6) {
        setSecurityError('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setSecurityError('New passwords do not match.');
        return;
      }
      if (isPasswordAccount && !currentPassword.trim()) {
        setSecurityError('Please enter your current password to confirm this change.');
        return;
      }
    }

    setSecurityBusy(true);
    try {
      if (newPassword) {
        const res = await changePassword({
          currentPassword: currentPassword.trim() || undefined,
          newPassword,
        });
        if (!res.ok) {
          setSecurityError(res.error ?? 'Could not update password.');
          return;
        }
        setSecuritySuccess('Password updated successfully.');
      }

      await updateAccountProfile({ twoFactorEnabled });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      if (!newPassword) {
        setSecuritySuccess('Security preferences saved.');
      }
    } finally {
      setSecurityBusy(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError(null);
    if (isPasswordAccount && !deletePasswordConfirm.trim()) {
      setDeleteError('Please enter your password to confirm account deletion.');
      return;
    }
    setDeleteBusy(true);
    try {
      const res = await deleteAccount(deletePasswordConfirm.trim() || undefined);
      if (!res.ok) {
        setDeleteError(res.error ?? 'Could not delete account.');
      }
    } finally {
      setDeleteBusy(false);
    }
  };

  const navItems: { id: SettingsSection; title: string; subtitle: string }[] = [
    {
      id: 'account',
      title: 'Account Information',
      subtitle: 'Edit Personal and business information.',
    },
    {
      id: 'notifications',
      title: 'Notifications',
      subtitle: 'Control alerts easily',
    },
    {
      id: 'security',
      title: 'Privacy & Security',
      subtitle: 'Password and account security.',
    },
    {
      id: 'danger',
      title: 'Danger Zone',
      subtitle: 'Logout and delete account.',
    },
  ];

  return (
    <main className="bg-white min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-28 md:pb-16">
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col lg:flex-row">
          {/* Left Settings Navigation Column Matching image_c4c2fff7.png */}
          <aside className="w-full lg:w-[290px] xl:w-[310px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200">
            <div className="p-6 border-b border-slate-200">
              <h1 className="text-lg font-bold text-slate-900">Settings</h1>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Manage account, security, notifications, and preferences.
              </p>
            </div>

            <nav className="divide-y divide-slate-100" aria-label="Settings sections">
              {navItems.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`w-full px-6 py-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      active ? 'bg-slate-50/90' : 'bg-white hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-semibold ${
                          item.id === 'danger' && active
                            ? 'text-rose-700'
                            : active
                            ? 'text-slate-900'
                            : 'text-slate-800'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-slate-800' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Active Section Panel */}
          <section className="flex-1 min-w-0 p-6 sm:p-8">
            {section === 'account' && (
              <div>
                {/* Header Row */}
                <div className="flex items-start sm:items-center justify-between gap-4 mb-8">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      aria-label="Back to marketplace"
                      onClick={() => setView('marketplace')}
                      className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900">
                          Account Information
                        </h2>
                        {isSuperAdmin && (
                          <GoldenVerifiedBadge
                            size="sm"
                            showLabel
                            label="Golden Verified Super Admin"
                          />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Edit Personal and business information.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveAccount()}
                    className="h-9 px-4 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    Save Changes
                  </button>
                </div>

                {/* Centered Form Body Matching image_c4c2fff7.png */}
                <form
                  onSubmit={handleSaveAccount}
                  ref={dropdownRef}
                  className="max-w-[460px] mx-auto space-y-5"
                >
                  {/* Profile Photo (Optional) */}
                  <div>
                    <p className="text-xs font-medium text-slate-800">
                      Profile Photo (Optional)
                    </p>
                    <div className="mt-3 flex justify-center">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          aria-label="Upload profile photo"
                          className="w-20 h-20 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center overflow-hidden cursor-pointer transition-colors"
                        >
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt="Profile avatar preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-7 h-7 text-slate-500" strokeWidth={1.6} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          aria-label="Add profile photo"
                          className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#1450E8] hover:bg-[#1E40AF] text-white flex items-center justify-center border-2 border-white shadow-sm cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                      </div>
                    </div>
                  </div>

                  {/* First Name & Last Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="First Name"
                        className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Last Name"
                        className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                      />
                    </div>
                  </div>

                  {/* Email & Verification Status */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="block text-xs font-medium text-slate-700">Email</label>
                      {isEmailVerified ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                          <Mail className="w-3.5 h-3.5" />
                          <span>Verification pending</span>
                        </span>
                      )}
                    </div>
                    <input
                      type="email"
                      value={email}
                      readOnly
                      className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-xs text-slate-700 focus:outline-none cursor-not-allowed"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Signed in via{' '}
                      {isPasswordAccount ? 'Email & Password' : 'Google Authentication'}.
                    </p>
                    {!isEmailVerified && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={verifyBusy || verifyCooldown > 0}
                          onClick={handleResendVerification}
                          className="h-8 px-3 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          {verifyCooldown > 0
                            ? `Resend in ${verifyCooldown}s`
                            : 'Resend Verification Email'}
                        </button>
                        <button
                          type="button"
                          disabled={verifyBusy}
                          onClick={handleCheckVerification}
                          className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className={`w-3 h-3 ${verifyBusy ? 'animate-spin' : ''}`} />
                          <span>Refresh Status</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Preferred Location (Click-only multi-select up to 3) */}
                  <div className="relative">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Preferred Location
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDropdown((prev) =>
                          prev === 'locations' ? null : 'locations'
                        )
                      }
                      className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs text-slate-900 cursor-pointer focus:outline-none focus:border-[#1450E8]"
                    >
                      <span className="truncate">
                        {preferredLocations.length > 0
                          ? preferredLocations.join(', ')
                          : 'Select up to 3 cities'}
                      </span>
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                    <p className="mt-1 text-[11px] text-slate-400">You can select up to 3</p>

                    {openDropdown === 'locations' && (
                      <div className="absolute left-0 right-0 top-[62px] z-30 bg-white border border-slate-200 rounded-xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-1.5 space-y-0.5">
                        {CITIES.map((city) => {
                          const selected = preferredLocations.includes(city);
                          return (
                            <button
                              key={city}
                              type="button"
                              onClick={() => toggleLocation(city)}
                              className="w-full px-3 py-2 rounded-lg flex items-center justify-between text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <span>{city}</span>
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center ${
                                  selected
                                    ? 'bg-[#1450E8] border-[#1450E8] text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {selected && <Check className="w-3 h-3" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Preferred Budget */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Preferred Budget
                    </label>
                    <select
                      value={preferredBudget}
                      onChange={(e) => setPreferredBudget(e.target.value)}
                      className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#1450E8]"
                    >
                      {BUDGET_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Favourite Brands (Optional) */}
                  <div className="relative">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Favourite Brands (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenDropdown((prev) => (prev === 'brands' ? null : 'brands'))
                      }
                      className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between text-xs text-slate-900 cursor-pointer focus:outline-none focus:border-[#1450E8]"
                    >
                      <span className="truncate">
                        {favouriteBrands.length > 0
                          ? favouriteBrands.join(', ')
                          : 'Select favourite brands'}
                      </span>
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    {openDropdown === 'brands' && (
                      <div className="absolute left-0 right-0 top-[62px] z-30 bg-white border border-slate-200 rounded-xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-1.5 space-y-0.5 max-h-56 overflow-y-auto">
                        {BRAND_OPTIONS.map((brand) => {
                          const selected = favouriteBrands.includes(brand);
                          return (
                            <button
                              key={brand}
                              type="button"
                              onClick={() => toggleBrand(brand)}
                              className="w-full px-3 py-2 rounded-lg flex items-center justify-between text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <span>{brand}</span>
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center ${
                                  selected
                                    ? 'bg-[#1450E8] border-[#1450E8] text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {selected && <Check className="w-3 h-3" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </form>
              </div>
            )}

            {section === 'notifications' && (
              <div>
                <div className="flex items-start sm:items-center justify-between gap-4 mb-8">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      aria-label="Back to account information"
                      onClick={() => setSection('account')}
                      className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        Notifications
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">Control alerts easily</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveNotifications}
                    className="h-9 px-4 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Save Preferences
                  </button>
                </div>

                <div className="max-w-lg space-y-3">
                  {(
                    [
                      {
                        key: 'messages',
                        title: 'Direct Dealer Messages',
                        desc: 'Instant alerts when a dealer replies or accepts your offer.',
                      },
                      {
                        key: 'priceDrops',
                        title: 'Price Drop Alerts',
                        desc: 'Receive updates when a vehicle in your saved shortlist drops in price.',
                      },
                      {
                        key: 'savedSearches',
                        title: 'Saved Search Matches',
                        desc: 'Daily digest when verified cars match your saved filters.',
                      },
                      {
                        key: 'communityReplies',
                        title: 'Community Replies',
                        desc: 'Notify when buyers or dealers reply to your posts.',
                      },
                    ] as const
                  ).map((item) => {
                    const enabled = notifications[item.key];
                    return (
                      <div
                        key={item.key}
                        className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() =>
                            setNotifications((prev) => ({
                              ...prev,
                              [item.key]: !prev[item.key],
                            }))
                          }
                          className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                            enabled ? 'bg-[#1450E8]' : 'bg-slate-200'
                          }`}
                        >
                          <span
                            className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                              enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {section === 'security' && (
              <div>
                <div className="flex items-start sm:items-center justify-between gap-4 mb-8">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      aria-label="Back to account information"
                      onClick={() => setSection('account')}
                      className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        Privacy & Security
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Password and account security.
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSaveSecurity} className="max-w-md space-y-5">
                  <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-2.5">
                      <Lock className="w-4 h-4 text-[#1450E8] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-slate-900">
                          Two-Factor OTP Verification
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Require phone/email verification when signing in on new devices.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={twoFactorEnabled}
                      onClick={() => setTwoFactorEnabled((prev) => !prev)}
                      className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                        twoFactorEnabled ? 'bg-[#1450E8]' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                          twoFactorEnabled ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {isPasswordAccount ? (
                    <div className="space-y-3.5 pt-2">
                      <h3 className="text-xs font-semibold text-slate-900">Change Password</h3>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Current Password
                        </label>
                        <input
                          type="password"
                          autoComplete="current-password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full h-10 px-3.5 border border-slate-200 rounded-xl text-base sm:text-xs focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          New Password
                        </label>
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full h-10 px-3.5 border border-slate-200 rounded-xl text-base sm:text-xs focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repeat new password"
                          className="w-full h-10 px-3.5 border border-slate-200 rounded-xl text-base sm:text-xs focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-600">
                      Your account uses <strong>Google Sign-In</strong>. Password management is
                      handled through your Google Account security settings.
                    </div>
                  )}

                  {securityError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
                    >
                      {securityError}
                    </p>
                  )}

                  {securitySuccess && (
                    <p
                      role="status"
                      className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5"
                    >
                      {securitySuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={securityBusy}
                    className="h-9 px-5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                  >
                    {securityBusy ? 'Saving...' : 'Update Security Settings'}
                  </button>
                </form>
              </div>
            )}

            {section === 'danger' && (
              <div>
                <div className="flex items-start gap-3 mb-8">
                  <button
                    type="button"
                    aria-label="Back to account information"
                    onClick={() => setSection('account')}
                    className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">Danger Zone</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Logout and delete account.
                    </p>
                  </div>
                </div>

                <div className="max-w-lg space-y-4">
                  <div className="p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900">Sign out</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        End your active session on this browser.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void signOutDemo()}
                      className="h-9 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>

                  <div className="p-5 rounded-2xl border border-rose-200 bg-rose-50/40 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
                      <div>
                        <h3 className="text-xs font-semibold text-rose-900">Delete Account</h3>
                        <p className="text-[11px] text-rose-700 mt-0.5 leading-relaxed">
                          Permanently delete your KARVO authentication credentials and user profile.
                          This cannot be undone.
                        </p>
                      </div>
                    </div>

                    {!confirmDeleteOpen ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeletePasswordConfirm('');
                          setConfirmDeleteOpen(true);
                        }}
                        className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Delete Account
                      </button>
                    ) : (
                      <div className="space-y-3 pt-1">
                        {isPasswordAccount ? (
                          <div>
                            <label className="block text-[11px] font-medium text-rose-900 mb-1">
                              Confirm with your current password
                            </label>
                            <input
                              type="password"
                              autoComplete="current-password"
                              value={deletePasswordConfirm}
                              onChange={(e) => setDeletePasswordConfirm(e.target.value)}
                              placeholder="Enter your password"
                              className="w-full h-9 px-3 bg-white border border-rose-200 rounded-lg text-base sm:text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                            />
                          </div>
                        ) : (
                          <p className="text-[11px] text-rose-800">
                            You will be asked to verify your Google session before deletion.
                          </p>
                        )}

                        {deleteError && (
                          <p role="alert" className="text-xs font-medium text-rose-700">
                            {deleteError}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={deleteBusy}
                            onClick={() => void handleConfirmDeleteAccount()}
                            className="h-9 px-4 rounded-lg bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                          >
                            {deleteBusy ? 'Deleting...' : 'Confirm Permanent Delete'}
                          </button>
                          <button
                            type="button"
                            disabled={deleteBusy}
                            onClick={() => {
                              setConfirmDeleteOpen(false);
                              setDeleteError(null);
                              setDeletePasswordConfirm('');
                            }}
                            className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
