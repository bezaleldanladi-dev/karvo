import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogOut,
  Plus,
  SquarePen,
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

export function ProfileSettings() {
  const {
    accountUser,
    isSuperAdmin,
    isSignedIn,
    setLoginModalOpen,
    updateAccountProfile,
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
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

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

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const resultUrl = reader.result;
        setAvatarUrl(resultUrl);
        if (accountUser?.role !== 'dealer') {
          void recordBuyerUpload({
            source: 'profile_photo',
            title: `${accountUser?.name ?? 'Buyer'} Profile Photo`,
            fileName: file.name,
            fileType: file.type || 'image/jpeg',
            fileUrl: resultUrl,
          });
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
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
    updateAccountProfile({
      name: combinedName || accountUser.name,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      avatarUrl: avatarUrl || undefined,
      preferredLocations,
      preferredBudget,
      favouriteBrands,
    });
  };

  const handleSaveNotifications = () => {
    updateAccountProfile({ notifications });
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      showToast('New passwords do not match');
      return;
    }
    updateAccountProfile({ twoFactorEnabled });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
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

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Email
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="emailaddress@gmail.com"
                        className="w-full h-10 pl-3.5 pr-9 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                      />
                      <SquarePen className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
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

                  <div className="space-y-3.5 pt-2">
                    <h3 className="text-xs font-semibold text-slate-900">Change Password</h3>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Current Password
                      </label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-10 px-3.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#1450E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="w-full h-10 px-3.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#1450E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat new password"
                        className="w-full h-10 px-3.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#1450E8]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="h-9 px-5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                  >
                    Update Security Settings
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
                      onClick={signOutDemo}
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
                          Permanently remove your profile preferences and saved shortlist from this
                          session.
                        </p>
                      </div>
                    </div>

                    {!confirmDeleteOpen ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(true)}
                        className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Delete Account
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={deleteAccount}
                          className="h-9 px-4 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer"
                        >
                          Confirm Permanent Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOpen(false)}
                          className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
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
