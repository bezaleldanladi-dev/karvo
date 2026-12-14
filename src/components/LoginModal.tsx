import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useMarketplace, type AuthScreenMode } from '../context/MarketplaceContext';
import { KarvoLogo } from './KarvoLogo';
import type { DealerKycProfile } from '../types/marketplace';
import camryImg from '../assets/images/car_toyota_camry_1796832337309.jpg';
import mercedesImg from '../assets/images/car_mercedes_c300_1796832336900.jpg';
import lexusImg from '../assets/images/car_lexus_rx350_1796832336408.jpg';
import bmwImg from '../assets/images/car_bmw_x5_1796832337576.jpg';
import pradoImg from '../assets/images/car_toyota_prado_1796832336931.jpg';
import rangerImg from '../assets/images/car_ford_ranger_1796832337695.jpg';

interface LoginModalProps {
  asRoutePage?: boolean;
}

const DEFAULT_SHOWCASE_SLIDES = [
  {
    id: 'showcase-camry',
    title: 'Camry XSE · 2023',
    make: 'Toyota',
    imageUrl: camryImg,
  },
  {
    id: 'showcase-mercedes',
    title: 'C300 AMG Line · 2022',
    make: 'Mercedes-Benz',
    imageUrl: mercedesImg,
  },
  {
    id: 'showcase-lexus',
    title: 'RX 350 F-Sport · 2022',
    make: 'Lexus',
    imageUrl: lexusImg,
  },
  {
    id: 'showcase-bmw',
    title: 'X5 xDrive40i · 2023',
    make: 'BMW',
    imageUrl: bmwImg,
  },
  {
    id: 'showcase-prado',
    title: 'Land Cruiser Prado · 2023',
    make: 'Toyota',
    imageUrl: pradoImg,
  },
  {
    id: 'showcase-ranger',
    title: 'Ranger Wildtrak · 2022',
    make: 'Ford',
    imageUrl: rangerImg,
  },
];

const NIGERIAN_STATES = [
  'Lagos',
  'Abuja (FCT)',
  'Rivers',
  'Delta',
  'Oyo',
  'Kano',
  'Ogun',
  'Enugu',
  'Anambra',
  'Edo',
  'Kaduna',
  'Cross River',
];

function GoogleLogo() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.6 7.5l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 5z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-3-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.7-1.7-5.5-4l-3.2 2.5c1.5 3.1 4.7 5.2 8.7 5.2z"
      />
      <path
        fill="#4285F4"
        d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.4-2.1 3.1l3 2.4c1.8-1.6 2.8-4.1 2.8-7.8z"
      />
    </svg>
  );
}

export function LoginModal({ asRoutePage = false }: LoginModalProps) {
  const {
    firebaseUser,
    accountUser,
    isSignedIn,
    loginModalOpen,
    setLoginModalOpen,
    authModalPreset,
    authScreenMode,
    setAuthScreenMode,
    resetOobCode,
    resetEmailTarget,
    clearPasswordResetState,
    confirmPasswordResetAction,
    resendVerificationEmail,
    refreshEmailVerification,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
    completeDealerRegistration,
    setView,
    listings,
  } = useMarketplace();

  const [mode, setMode] = useState<AuthScreenMode>(
    asRoutePage ? authScreenMode : authModalPreset.mode
  );
  const [role, setRole] = useState<'buyer' | 'dealer'>(authModalPreset.role);
  const [dealerStep, setDealerStep] = useState<1 | 2 | 3>(1);

  // Core Account Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPasswordInput, setConfirmResetPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Email verification feedback
  const [verifyCooldown, setVerifyCooldown] = useState(0);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);

  // Nigerian Dealer KYC Fields
  const [directorName, setDirectorName] = useState('');
  const [dealerPhone, setDealerPhone] = useState('');
  const [cacType, setCacType] = useState<'RC' | 'BN'>('RC');
  const [cacNumber, setCacNumber] = useState('');
  const [nin, setNin] = useState('');
  const [govIdType, setGovIdType] =
    useState<DealerKycProfile['govIdType']>('NIN Slip / Card');
  const [govIdNumber, setGovIdNumber] = useState('');
  const [tin, setTin] = useState('');
  const [scumlNumber, setScumlNumber] = useState('');
  const [stateName, setStateName] = useState('Lagos');
  const [city, setCity] = useState('Lekki Phase 1');
  const [showroomAddress, setShowroomAddress] = useState('');
  const [cacDocName, setCacDocName] = useState('');
  const [govIdDocName, setGovIdDocName] = useState('');
  const [utilityDocName, setUtilityDocName] = useState('');
  const [cacDocData, setCacDocData] = useState<string | undefined>(undefined);
  const [govIdDocData, setGovIdDocData] = useState<string | undefined>(undefined);
  const [utilityDocData, setUtilityDocData] = useState<string | undefined>(undefined);
  const [kycConsent, setKycConsent] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const showcaseSlides = useMemo(() => {
    const withPhotos = listings.filter((item) =>
      item.media.some((m) => m.type === 'photo' && Boolean(m.url))
    );
    if (withPhotos.length === 0) {
      return DEFAULT_SHOWCASE_SLIDES;
    }
    const camryFirst = [...withPhotos].sort((a, b) => {
      if (a.model === 'Camry' && b.model !== 'Camry') return -1;
      if (b.model === 'Camry' && a.model !== 'Camry') return 1;
      return 0;
    });
    return camryFirst.map((car) => ({
      id: car.id,
      title: `${car.model} ${car.year}`,
      make: car.make,
      imageUrl: car.media.find((m) => m.type === 'photo')?.url ?? camryImg,
    }));
  }, [listings]);

  useEffect(() => {
    if (verifyCooldown <= 0) return;
    const timer = window.setTimeout(() => setVerifyCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [verifyCooldown]);

  useEffect(() => {
    const active = asRoutePage || loginModalOpen;
    if (!active) return;

    if (asRoutePage) {
      setMode(authScreenMode);
    } else {
      setMode(authModalPreset.mode);
    }
    setRole(authModalPreset.role);
    setDealerStep(1);
    setErrorMsg(null);
    setResetSent(false);
    setVerifyMessage(null);

    if (firebaseUser) {
      if (firebaseUser.email) setEmail((prev) => prev || firebaseUser.email || '');
      if (firebaseUser.displayName) setDirectorName((prev) => prev || firebaseUser.displayName || '');
    }

    if (!asRoutePage) {
      const handleKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setLoginModalOpen(false);
      };
      document.addEventListener('keydown', handleKey);
      return () => document.removeEventListener('keydown', handleKey);
    }
    return undefined;
  }, [
    asRoutePage,
    loginModalOpen,
    setLoginModalOpen,
    authModalPreset,
    authScreenMode,
    firebaseUser,
  ]);

  if (!asRoutePage && !loginModalOpen) return null;

  const activeSlide = showcaseSlides[slideIndex % Math.max(showcaseSlides.length, 1)] ?? null;

  const handleClose = () => {
    setErrorMsg(null);
    if (asRoutePage) {
      clearPasswordResetState();
      setView('landing');
    } else {
      setLoginModalOpen(false);
    }
  };

  const handlePrevSlide = () => {
    if (showcaseSlides.length === 0) return;
    setSlideIndex((prev) => (prev - 1 + showcaseSlides.length) % showcaseSlides.length);
  };

  const handleNextSlide = () => {
    if (showcaseSlides.length === 0) return;
    setSlideIndex((prev) => (prev + 1) % showcaseSlides.length);
  };

  const handleSwitchMode = (nextMode: AuthScreenMode) => {
    if (nextMode !== 'reset_confirm') {
      clearPasswordResetState();
    }
    setMode(nextMode);
    if (asRoutePage) {
      setAuthScreenMode(nextMode);
    }
    setDealerStep(1);
    setErrorMsg(null);
    setResetSent(false);
    setVerifyMessage(null);
  };

  const handleRoleSwitch = (nextRole: 'buyer' | 'dealer') => {
    setRole(nextRole);
    setDealerStep(1);
    setErrorMsg(null);
  };

  const handleGoogleAuth = async () => {
    setErrorMsg(null);
    setGoogleBusy(true);
    try {
      const keepOpen = mode === 'signup' && role === 'dealer';
      const user = await signInWithGoogle({
        keepModalOpen: keepOpen,
        rememberMe,
      });
      if (keepOpen && user) {
        if (user.email) setEmail(user.email);
        if (user.displayName && !directorName.trim()) {
          setDirectorName(user.displayName);
        }
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (verifyCooldown > 0 || verifyBusy) return;
    setVerifyBusy(true);
    setErrorMsg(null);
    setVerifyMessage(null);
    try {
      const res = await resendVerificationEmail();
      if (res.ok) {
        setVerifyCooldown(60);
        setVerifyMessage('Verification link sent. Please check your inbox and Spam folder.');
      } else {
        setErrorMsg(res.error ?? 'Could not send verification email.');
      }
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    if (verifyBusy) return;
    setVerifyBusy(true);
    setErrorMsg(null);
    setVerifyMessage(null);
    try {
      const verified = await refreshEmailVerification();
      if (verified) {
        setVerifyMessage('Email verified! Redirecting to your KARVO dashboard...');
        window.setTimeout(() => {
          setLoginModalOpen(false);
          setView('dashboard');
        }, 700);
      } else {
        setVerifyMessage('Your email is not verified yet. Click the link in your email first.');
      }
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleDealerNextStep = () => {
    setErrorMsg(null);
    if (dealerStep === 1) {
      if (!fullName.trim() || fullName.trim().length < 2) {
        setErrorMsg('Please enter your registered dealership / business name.');
        return;
      }
      if (!directorName.trim() || directorName.trim().length < 2) {
        setErrorMsg('Please enter the Director or Principal full legal name.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setErrorMsg('Please enter a valid business email address.');
        return;
      }
      const digits = dealerPhone.replace(/\D/g, '');
      if (digits.length < 10) {
        setErrorMsg('Please enter a valid Nigerian phone number (e.g. +234 803 000 0000).');
        return;
      }
      if (!firebaseUser && password.trim().length < 6) {
        setErrorMsg('Please create an account password (at least 6 characters).');
        return;
      }
      setDealerStep(2);
      return;
    }

    if (dealerStep === 2) {
      const cleanCac = cacNumber.trim();
      if (!cleanCac || cleanCac.replace(/\D/g, '').length < 5) {
        setErrorMsg(
          `Please enter a valid CAC ${cacType} registration number (e.g. ${cacType}-1849201).`
        );
        return;
      }
      const ninDigits = nin.replace(/\D/g, '');
      if (ninDigits.length !== 11) {
        setErrorMsg('Nigerian National Identification Number (NIN) must be exactly 11 digits.');
        return;
      }
      if (!govIdNumber.trim()) {
        setErrorMsg(`Please enter your ${govIdType} document number.`);
        return;
      }
      setDealerStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'forgot') {
      if (!email.trim() || !email.includes('@')) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
      setAuthBusy(true);
      try {
        const res = await sendPasswordReset(email.trim());
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Unable to send reset link.');
          return;
        }
        setResetSent(true);
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    if (mode === 'reset_confirm') {
      if (!resetOobCode) {
        setErrorMsg('This reset link is invalid or expired. Please request a new reset email.');
        return;
      }
      if (newResetPassword.length < 6) {
        setErrorMsg('New password must be at least 6 characters long.');
        return;
      }
      if (newResetPassword !== confirmResetPasswordInput) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setAuthBusy(true);
      try {
        const res = await confirmPasswordResetAction(newResetPassword);
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Unable to reset password.');
          return;
        }
        setNewResetPassword('');
        setConfirmResetPasswordInput('');
        setMode('login');
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    if (mode === 'signup' && role === 'dealer') {
      if (dealerStep < 3) {
        handleDealerNextStep();
        return;
      }
      if (!city.trim() || !showroomAddress.trim()) {
        setErrorMsg('Please enter your physical showroom city and street address.');
        return;
      }
      if (!cacDocName || !govIdDocName || !utilityDocName) {
        setErrorMsg(
          'Please upload your CAC Certificate, Director Government ID, and Showroom Utility/Address Proof.'
        );
        return;
      }
      if (!kycConsent) {
        setErrorMsg(
          'Please confirm the Nigerian CAC, NIMC (NIN), and Customs Clearance compliance attestation.'
        );
        return;
      }

      const kycProfile: DealerKycProfile = {
        directorName: directorName.trim(),
        phone: dealerPhone.trim(),
        cacType,
        cacNumber: cacNumber.trim().toUpperCase(),
        nin: nin.replace(/\D/g, ''),
        govIdType,
        govIdNumber: govIdNumber.trim().toUpperCase(),
        tin: tin.trim() || undefined,
        scumlNumber: scumlNumber.trim().toUpperCase() || undefined,
        state: stateName,
        city: city.trim(),
        showroomAddress: showroomAddress.trim(),
        cacDocName,
        govIdDocName,
        utilityDocName,
        cacDocData,
        govIdDocData,
        utilityDocData,
        kycStatus: 'pending_review',
        submittedAt: new Date().toISOString(),
      };

      setAuthBusy(true);
      try {
        const res = firebaseUser
          ? await completeDealerRegistration({
              dealershipName: fullName.trim(),
              contactEmail: email.trim(),
              dealerKyc: kycProfile,
            })
          : await signUpWithEmail({
              name: fullName.trim(),
              email: email.trim(),
              password,
              role: 'dealer',
              rememberMe,
              dealerKyc: kycProfile,
            });
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Could not complete dealer registration.');
        }
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (!password.trim()) {
      setErrorMsg('Please enter your password.');
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setAuthBusy(true);
      try {
        const res = await signUpWithEmail({
          name: fullName.trim(),
          email: email.trim(),
          password,
          role: 'buyer',
          rememberMe,
        });
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Could not create account.');
        }
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    setAuthBusy(true);
    try {
      const res = await signInWithEmail(email.trim(), password, rememberMe);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Invalid email or password.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const isDealerSignup = mode === 'signup' && role === 'dealer';
  const showGoogleButton =
    (mode === 'login' || mode === 'signup') && (!isDealerSignup || dealerStep === 1);

  const headingTitle =
    mode === 'login'
      ? 'Welcome back'
      : mode === 'signup'
      ? role === 'dealer'
        ? 'Dealer KYC Registration'
        : 'Create an account'
      : mode === 'forgot'
      ? 'Reset password'
      : mode === 'reset_confirm'
      ? 'Choose a new password'
      : 'Verify your email';

  const headingSubtitle =
    mode === 'login'
      ? 'Sign in to access your KARVO garage, messages, and alerts'
      : mode === 'signup'
      ? role === 'dealer'
        ? 'Verify your Nigerian dealership under CAC & NIMC protocols'
        : 'Join Karvo Automobile to browse and save verified cars'
      : mode === 'forgot'
      ? 'Enter your email address to receive a password reset link'
      : mode === 'reset_confirm'
      ? resetEmailTarget
        ? `Create a new password for ${resetEmailTarget}`
        : 'Enter and confirm your new KARVO account password'
      : 'Confirm your email address to keep your KARVO account secure';

  const outerClassName = asRoutePage
    ? 'min-h-screen bg-white'
    : 'fixed inset-0 z-50 bg-white overflow-y-auto';

  return (
    <div
      className={outerClassName}
      role={asRoutePage ? 'main' : 'dialog'}
      aria-modal={asRoutePage ? undefined : true}
      aria-labelledby="auth-screen-title"
    >
      <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2">
        {/* Left Column: Clean White Auth & Dealer KYC Surface */}
        <div className="bg-white flex flex-col justify-between px-5 sm:px-10 lg:px-14 py-6 sm:py-7 min-h-screen">
          {/* Top Brand + Close */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Return to KARVO home"
              onClick={handleClose}
              className="inline-flex items-center shrink-0 cursor-pointer"
            >
              <KarvoLogo size="md" />
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close authentication"
              className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Centered Form Block */}
          <div
            className={`w-full mx-auto my-auto py-6 ${
              isDealerSignup ? 'max-w-[440px]' : 'max-w-[390px]'
            }`}
          >
            <div className="text-center">
              <h1
                id="auth-screen-title"
                className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900"
              >
                {headingTitle}
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-500">{headingSubtitle}</p>
            </div>

            {mode === 'verify_email' ? (
              <div className="mt-6 space-y-4">
                <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 text-center space-y-2.5">
                  <div className="w-11 h-11 rounded-full bg-[#EFF6FF] text-[#1450E8] flex items-center justify-center mx-auto">
                    <MailCheck className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {firebaseUser?.emailVerified
                      ? 'Email Address Verified'
                      : 'Check Your Inbox'}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {firebaseUser?.emailVerified
                      ? `Your email (${firebaseUser.email}) is verified and active on KARVO.`
                      : firebaseUser?.email
                      ? `We sent a verification link to ${firebaseUser.email}. Open that link, then tap below to refresh.`
                      : 'If you clicked a verification link, sign in with your email and password to continue.'}
                  </p>
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
                  >
                    {errorMsg}
                  </p>
                )}

                {verifyMessage && (
                  <p
                    role="status"
                    className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5"
                  >
                    {verifyMessage}
                  </p>
                )}

                {isSignedIn && firebaseUser ? (
                  <div className="space-y-2.5">
                    {!firebaseUser.emailVerified && (
                      <>
                        <button
                          type="button"
                          disabled={verifyBusy}
                          onClick={handleCheckVerification}
                          className="w-full h-11 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <RefreshCw className={`w-4 h-4 ${verifyBusy ? 'animate-spin' : ''}`} />
                          <span>I&apos;ve Verified — Check Status</span>
                        </button>

                        <button
                          type="button"
                          disabled={verifyBusy || verifyCooldown > 0}
                          onClick={handleResendVerification}
                          className="w-full h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                        >
                          {verifyCooldown > 0
                            ? `Resend Verification Email (${verifyCooldown}s)`
                            : 'Resend Verification Email'}
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setLoginModalOpen(false);
                        setView('dashboard');
                      }}
                      className="w-full h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Go to Dashboard{accountUser?.name ? ` (${accountUser.firstName || accountUser.name})` : ''}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('login')}
                    className="w-full h-11 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Continue to Log In
                  </button>
                )}
              </div>
            ) : (
              <>
                {mode === 'signup' && (
                  <div className="mt-5 flex items-center p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('buyer')}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        role === 'buyer'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Buyer Account
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('dealer')}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        role === 'dealer'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Verified Dealer (KYC)
                    </button>
                  </div>
                )}

                {/* Google Sign-In/Sign-Up */}
                {showGoogleButton && (
                  <>
                    <button
                      type="button"
                      disabled={googleBusy || authBusy}
                      onClick={handleGoogleAuth}
                      className="mt-5 w-full h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-xs sm:text-sm font-medium text-slate-800 flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                    >
                      <GoogleLogo />
                      <span>
                        {googleBusy
                          ? 'Connecting Google...'
                          : mode === 'login'
                          ? 'Continue with Google'
                          : 'Sign up with Google'}
                      </span>
                    </button>
                    {mode === 'login' && (
                      <p className="mt-1.5 text-[11px] text-center text-slate-400">
                        Supports desktop, Android, and verified KARVO staff sign-in
                      </p>
                    )}

                    <div className="my-4 flex items-center gap-3">
                      <div className="flex-1 h-px bg-slate-200" />
                      <span className="text-xs text-slate-400">Or</span>
                      <div className="flex-1 h-px bg-slate-200" />
                    </div>
                  </>
                )}

                {/* Dealer 3-Step KYC Stepper */}
                {isDealerSignup && (
                  <div className="mt-4 mb-5">
                    <div className="flex items-center justify-between text-[11px] mb-2">
                      <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#1450E8]" />
                        <span>Step {dealerStep} of 3 · Nigeria KYC Protocol</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { num: 1, label: 'Business' },
                        { num: 2, label: 'CAC & NIN' },
                        { num: 3, label: 'Showroom' },
                      ].map((s) => (
                        <div
                          key={s.num}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium flex items-center gap-1.5 ${
                            dealerStep === s.num
                              ? 'border-[#1450E8] bg-[#EFF6FF] text-[#1450E8]'
                              : dealerStep > s.num
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-400'
                          }`}
                        >
                          <span className="font-mono font-bold">{s.num}.</span>
                          <span className="truncate">{s.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                  {/* RESET PASSWORD CONFIRM */}
                  {mode === 'reset_confirm' && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-800 mb-1.5">
                          New Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={newResetPassword}
                            onChange={(e) => setNewResetPassword(e.target.value)}
                            placeholder="At least 6 characters"
                            className="w-full h-11 pl-3.5 pr-10 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-800 mb-1.5">
                          Confirm New Password
                        </label>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={confirmResetPasswordInput}
                          onChange={(e) => setConfirmResetPasswordInput(e.target.value)}
                          placeholder="Repeat your new password"
                          className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>
                    </>
                  )}

                  {/* LOGIN OR BUYER SIGNUP OR FORGOT */}
                  {!isDealerSignup && mode !== 'reset_confirm' && (
                    <>
                      {mode === 'signup' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1.5">
                            Full Name
                          </label>
                          <input
                            type="text"
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-medium text-slate-800 mb-1.5">
                          Email
                        </label>
                        <input
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Enter your email address"
                          className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>

                      {mode !== 'forgot' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1.5">
                            Password
                          </label>
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder={
                                mode === 'login' ? 'Enter password' : 'Create a password (min. 6 chars)'
                              }
                              className="w-full h-11 pl-3.5 pr-10 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {mode === 'signup' && (
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1.5">
                            Confirm Password
                          </label>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your password"
                            className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      )}

                      {(mode === 'login' || mode === 'signup') && (
                        <div className="flex items-center justify-between text-xs pt-0.5">
                          <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={rememberMe}
                              onChange={(e) => setRememberMe(e.target.checked)}
                              className="w-4 h-4 rounded border-slate-300 accent-[#1450E8] cursor-pointer"
                            />
                            <span>Keep me signed in</span>
                          </label>

                          {mode === 'login' && (
                            <button
                              type="button"
                              onClick={() => handleSwitchMode('forgot')}
                              className="font-semibold text-slate-900 hover:text-[#1450E8] transition-colors cursor-pointer"
                            >
                              Forgot password?
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {/* DEALER STEP 1: BUSINESS & ACCOUNT */}
                  {isDealerSignup && dealerStep === 1 && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-slate-800 mb-1">
                          Registered Dealership Name (CAC)
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Enter your registered CAC business name"
                          className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            Director Legal Name
                          </label>
                          <input
                            type="text"
                            value={directorName}
                            onChange={(e) => setDirectorName(e.target.value)}
                            placeholder="e.g. Chukwudi Eze"
                            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            Nigerian Phone (OTP)
                          </label>
                          <input
                            type="tel"
                            value={dealerPhone}
                            onChange={(e) => setDealerPhone(e.target.value)}
                            placeholder="+234 803 000 4120"
                            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-800 mb-1">
                          Business Email
                        </label>
                        <input
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="sales@yourdealership.ng"
                          className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>

                      {firebaseUser ? (
                        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            Authenticated via Google as <strong>{firebaseUser.email}</strong>
                          </span>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            Password (min. 6 characters)
                          </label>
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="new-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="Create a strong password"
                              className="w-full h-10 pl-3.5 pr-10 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* DEALER STEP 2: CAC, NIMC (NIN), TIN & SCUML */}
                  {isDealerSignup && dealerStep === 2 && (
                    <>
                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            CAC Type
                          </label>
                          <select
                            value={cacType}
                            onChange={(e) => setCacType(e.target.value as 'RC' | 'BN')}
                            className="w-full h-10 px-2.5 bg-white border border-slate-200 rounded-xl text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#1450E8]"
                          >
                            <option value="RC">RC (Ltd)</option>
                            <option value="BN">BN (Ent)</option>
                          </select>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            CAC Registration Number
                          </label>
                          <input
                            type="text"
                            value={cacNumber}
                            onChange={(e) => setCacNumber(e.target.value)}
                            placeholder={`${cacType}-1849201`}
                            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-base sm:text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-800 mb-1">
                          Director NIN (11-Digit NIMC Number)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={11}
                          value={nin}
                          onChange={(e) => setNin(e.target.value.replace(/\D/g, '').slice(0, 11))}
                          placeholder="11-digit National Identification Number"
                          className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            Government ID Type
                          </label>
                          <select
                            value={govIdType}
                            onChange={(e) =>
                              setGovIdType(e.target.value as DealerKycProfile['govIdType'])
                            }
                            className="w-full h-10 px-2.5 bg-white border border-slate-200 rounded-xl text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#1450E8]"
                          >
                            <option value="NIN Slip / Card">NIN Slip / Card</option>
                            <option value="International Passport">Nigerian Passport</option>
                            <option value="FRSC Driver Licence">FRSC Driver Licence</option>
                            <option value="PVC">Voter&apos;s Card (PVC)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            ID Document Number
                          </label>
                          <input
                            type="text"
                            value={govIdNumber}
                            onChange={(e) => setGovIdNumber(e.target.value)}
                            placeholder="e.g. A50492817"
                            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-base sm:text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            FIRS TIN (Optional)
                          </label>
                          <input
                            type="text"
                            value={tin}
                            onChange={(e) => setTin(e.target.value)}
                            placeholder="e.g. 21409831-0001"
                            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-base sm:text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            SCUML / EFCC No. (Optional)
                          </label>
                          <input
                            type="text"
                            value={scumlNumber}
                            onChange={(e) => setScumlNumber(e.target.value)}
                            placeholder="e.g. SC-1520944"
                            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-base sm:text-xs font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* DEALER STEP 3: SHOWROOM LOCATION & DOCUMENT UPLOADS */}
                  {isDealerSignup && dealerStep === 3 && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            State
                          </label>
                          <select
                            value={stateName}
                            onChange={(e) => setStateName(e.target.value)}
                            className="w-full h-10 px-2.5 bg-white border border-slate-200 rounded-xl text-base sm:text-xs text-slate-900 focus:outline-none focus:border-[#1450E8]"
                          >
                            {NIGERIAN_STATES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-800 mb-1">
                            City / Area
                          </label>
                          <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="e.g. Lekki Phase 1"
                            className="w-full h-10 px-3 bg-white border border-slate-200 rounded-xl text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-800 mb-1">
                          Physical Showroom Address
                        </label>
                        <input
                          type="text"
                          value={showroomAddress}
                          onChange={(e) => setShowroomAddress(e.target.value)}
                          placeholder="Street address of your car lot / showroom"
                          className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                        />
                      </div>

                      <div className="space-y-2 pt-0.5">
                        <p className="text-xs font-medium text-slate-800">
                          Upload Verification Documents (PDF, JPG, or PNG)
                        </p>

                        {[
                          {
                            label: 'CAC Certificate / Status Report',
                            fileName: cacDocName,
                            onPick: (name: string, data?: string) => {
                              setCacDocName(name);
                              setCacDocData(data);
                            },
                          },
                          {
                            label: `Director ${govIdType}`,
                            fileName: govIdDocName,
                            onPick: (name: string, data?: string) => {
                              setGovIdDocName(name);
                              setGovIdDocData(data);
                            },
                          },
                          {
                            label: 'Showroom Proof (Utility Bill / Lease)',
                            fileName: utilityDocName,
                            onPick: (name: string, data?: string) => {
                              setUtilityDocName(name);
                              setUtilityDocData(data);
                            },
                          },
                        ].map((docItem) => (
                          <label
                            key={docItem.label}
                            className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                              docItem.fileName
                                ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                                : 'border-slate-200 bg-slate-50 hover:bg-slate-100/70 text-slate-700'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              {docItem.fileName ? (
                                <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Upload className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span className="truncate font-medium">
                                {docItem.fileName || docItem.label}
                              </span>
                            </span>
                            <span className="text-[11px] font-semibold text-[#1450E8] shrink-0">
                              {docItem.fileName ? 'Replace' : 'Upload'}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                if (f.type.startsWith('image/') && f.size <= 350_000) {
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    docItem.onPick(
                                      f.name,
                                      typeof reader.result === 'string'
                                        ? reader.result.slice(0, 120000)
                                        : undefined
                                    );
                                  };
                                  reader.readAsDataURL(f);
                                } else {
                                  docItem.onPick(f.name);
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                        ))}
                      </div>

                      <label className="flex items-start gap-2.5 pt-1 text-[11px] text-slate-600 cursor-pointer leading-relaxed">
                        <input
                          type="checkbox"
                          checked={kycConsent}
                          onChange={(e) => setKycConsent(e.target.checked)}
                          className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 accent-[#1450E8] cursor-pointer shrink-0"
                        />
                        <span>
                          I attest that CAC, NIMC (NIN), and showroom records are accurate and all
                          vehicles listed carry valid Nigeria Customs duty clearance.
                        </span>
                      </label>
                    </>
                  )}

                  {errorMsg && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5"
                    >
                      {errorMsg}
                    </p>
                  )}

                  {resetSent && mode === 'forgot' && (
                    <p
                      role="status"
                      className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5"
                    >
                      If an account exists for <strong>{email.trim()}</strong>, a password reset
                      link has been sent. Check your inbox and Spam folder.
                    </p>
                  )}

                  {/* Action Buttons */}
                  {isDealerSignup ? (
                    <div className="flex items-center gap-2.5 pt-1">
                      {dealerStep > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setErrorMsg(null);
                            setDealerStep((prev) => (prev === 3 ? 2 : 1));
                          }}
                          className="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium cursor-pointer shrink-0"
                        >
                          Back
                        </button>
                      )}

                      {dealerStep < 3 ? (
                        <button
                          type="button"
                          onClick={handleDealerNextStep}
                          className="flex-1 h-11 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                          <span>
                            {dealerStep === 1 ? 'Continue to CAC & NIN' : 'Continue to Showroom'}
                          </span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="submit"
                          disabled={authBusy}
                          className="flex-1 h-11 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            {authBusy ? 'Submitting KYC...' : 'Submit KYC & Create Account'}
                          </span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={authBusy || googleBusy}
                      className="w-full h-11 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer mt-1"
                    >
                      {authBusy
                        ? mode === 'login'
                          ? 'Logging in...'
                          : mode === 'signup'
                          ? 'Creating account...'
                          : mode === 'reset_confirm'
                          ? 'Updating password...'
                          : 'Sending...'
                        : mode === 'login'
                        ? 'Log in'
                        : mode === 'signup'
                        ? 'Create Account'
                        : mode === 'reset_confirm'
                        ? 'Save New Password'
                        : 'Send Reset Link'}
                    </button>
                  )}
                </form>

                <p className="mt-5 text-center text-xs text-slate-500">
                  {mode === 'login' ? (
                    <>
                      Don&apos;t have an account?{' '}
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('signup')}
                        className="font-semibold text-slate-900 hover:text-[#1450E8] transition-colors cursor-pointer"
                      >
                        Sign up
                      </button>
                    </>
                  ) : (
                    <>
                      {mode === 'signup'
                        ? 'Already have an account?'
                        : mode === 'reset_confirm'
                        ? 'Back to'
                        : 'Remember your password?'}{' '}
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('login')}
                        className="font-semibold text-slate-900 hover:text-[#1450E8] transition-colors cursor-pointer"
                      >
                        Log in
                      </button>
                    </>
                  )}
                </p>
              </>
            )}
          </div>

          {/* Compact Vehicle Showcase on Mobile / Tablet */}
          {activeSlide?.imageUrl && (
            <div className="lg:hidden mt-6 relative h-44 rounded-2xl overflow-hidden bg-slate-950">
              <img
                src={activeSlide.imageUrl}
                alt={`${activeSlide.title} ${activeSlide.make}`}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />
              <div className="absolute bottom-3.5 left-4 z-10">
                <p className="text-sm font-semibold text-white tracking-tight">
                  {activeSlide.title}
                </p>
                <p className="text-xs text-white/80">{activeSlide.make}</p>
              </div>
              {showcaseSlides.length > 1 && (
                <div className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Previous vehicle"
                    className="w-8 h-8 rounded-full border border-white/60 bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next vehicle"
                    className="w-8 h-8 rounded-full border border-white/60 bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="h-2" aria-hidden="true" />
        </div>

        {/* Right Column: Full-Bleed Vehicle Showcase */}
        <div className="relative hidden lg:block bg-slate-950 lg:sticky lg:top-0 lg:h-screen overflow-hidden">
          {activeSlide?.imageUrl ? (
            <>
              <img
                src={activeSlide.imageUrl}
                alt={`${activeSlide.title} ${activeSlide.make}`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />
              <div className="absolute bottom-8 left-8 z-10">
                <p className="text-lg font-semibold text-white tracking-tight">
                  {activeSlide.title}
                </p>
                <p className="text-sm text-white/80 mt-0.5">{activeSlide.make}</p>
              </div>
              {showcaseSlides.length > 1 && (
                <div className="absolute bottom-8 right-8 z-10 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handlePrevSlide}
                    aria-label="Previous vehicle"
                    className="w-10 h-10 rounded-full border border-white/60 bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextSlide}
                    aria-label="Next vehicle"
                    className="w-10 h-10 rounded-full border border-white/60 bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 flex flex-col justify-between p-12 text-white">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-300">
                <ShieldCheck className="w-4 h-4 text-[#60A5FA]" />
                <span>CAC &amp; NIMC Verified Automobile Marketplace</span>
              </div>
              <div className="max-w-md space-y-3">
                <h2 className="text-3xl font-bold tracking-tight leading-tight">
                  Verified Nigerian dealerships. Direct transparent deals.
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Buyers browse verified inventory, negotiate directly, and join community
                  discussions. Dealerships complete Nigerian KYC verification before publishing
                  cars for sale.
                </p>
              </div>
              <p className="text-xs text-slate-400">KARVO Automobile · karvo.org</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
