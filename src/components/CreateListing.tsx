import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMileage, formatNaira } from '../utils/formatters';
import { VehicleVisual } from './VehicleVisual';
import { VerificationBanner } from './VerificationBanner';
import type { BodyType, FuelType, TransmissionType, VehicleMediaSlide } from '../types/marketplace';

const FEATURE_OPTIONS = [
  '360° Camera',
  'Panoramic Roof',
  'Apple CarPlay',
  'Leather Interior',
  'Keyless Entry',
  'Blind Spot Assist',
  'Adaptive Cruise',
  'Premium Audio',
  '3rd Row Seating',
];

export function CreateListing() {
  const {
    createListing,
    openCarDetail,
    setView,
    dealers,
    isSignedIn,
    accountUser,
    isSuperAdmin,
    platformSettings,
    openAuthModal,
  } = useMarketplace();
  const isDealer = isSignedIn && accountUser?.role === 'dealer';
  const currentDealer = dealers.find((d) => d.id === accountUser?.dealerId);
  const dealerVerificationBlocked =
    isDealer && !isSuperAdmin && currentDealer && (!currentDealer.verified || currentDealer.status === 'SUSPENDED');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Identity & VIN
  const [make, setMake] = useState('Toyota');
  const [model, setModel] = useState('');
  const [trim, setTrim] = useState('');
  const [year, setYear] = useState('2021');
  const [bodyType, setBodyType] = useState<BodyType>('SUV');
  const [vin, setVin] = useState('');
  const [city, setCity] = useState('Lagos');
  const [neighborhood, setNeighborhood] = useState('Lekki Phase 1');

  // Step 2: Specs & Condition
  const [mileageKm, setMileageKm] = useState('32000');
  const [transmission, setTransmission] = useState<TransmissionType>('Automatic');
  const [fuelType, setFuelType] = useState<FuelType>('Petrol');
  const [drivetrain, setDrivetrain] = useState('AWD');
  const [engine, setEngine] = useState('3.5L V6');
  const [exteriorColor, setExteriorColor] = useState('Pearl White');
  const [exteriorHex, setExteriorHex] = useState('#334155');
  const [interiorColor, setInteriorColor] = useState('Black Leather');
  const [accidentFree, setAccidentFree] = useState(true);
  const [customsCleared, setCustomsCleared] = useState(true);
  const [serviceHistory, setServiceHistory] = useState(true);
  const [firstBodyPaint, setFirstBodyPaint] = useState(true);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([
    'Apple CarPlay',
    'Keyless Entry',
    'Leather Interior',
  ]);
  const [description, setDescription] = useState('');

  // Step 3: Media
  const [mediaSlides, setMediaSlides] = useState<VehicleMediaSlide[]>([]);

  // Step 4: Pricing & Seller
  const [priceNgn, setPriceNgn] = useState('38500000');
  const [negotiable, setNegotiable] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [dealerId, setDealerId] = useState(accountUser?.dealerId ?? dealers[0]?.id ?? '');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setMediaSlides((prev) => [
            ...prev,
            {
              id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              type: 'photo',
              url: reader.result as string,
              label: file.name.replace(/\.[^/.]+$/, ''),
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };


  const removeSlide = (id: string) => {
    setMediaSlides((prev) => prev.filter((item) => item.id !== id));
  };

  const setPrimarySlide = (id: string) => {
    setMediaSlides((prev) => {
      const target = prev.find((s) => s.id === id);
      if (!target) return prev;
      return [target, ...prev.filter((s) => s.id !== id)];
    });
  };

  const toggleFeature = (feat: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(feat) ? prev.filter((f) => f !== feat) : [...prev, feat]
    );
  };

  const validateAndNext = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!make.trim() || !model.trim() || !year.trim() || !vin.trim()) {
        setErrorMsg('Please enter Make, Model, Year, and VIN before continuing.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!mileageKm || Number(mileageKm) < 0) {
        setErrorMsg('Please enter a valid vehicle mileage in km.');
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      setStep(4);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsedPrice = Number(priceNgn);
    if (!parsedPrice || parsedPrice < 500000) {
      setErrorMsg('Please enter a realistic asking price in Naira.');
      return;
    }

    const finalMedia: VehicleMediaSlide[] =
      mediaSlides.length > 0
        ? mediaSlides
        : [
            {
              id: `studio-${Date.now()}`,
              type: 'studio_svg',
              label: `${make} ${model} Studio Profile`,
              bodyStyle: bodyType,
              colorHex: exteriorHex,
              accentLabel: `${year} ${make} ${model}`,
            },
          ];

    const created = createListing({
      make: make.trim(),
      model: model.trim(),
      trim: trim.trim() || 'Standard',
      year: Number(year) || 2021,
      priceNgn: parsedPrice,
      negotiable,
      mileageKm: Number(mileageKm) || 0,
      transmission,
      fuelType,
      drivetrain,
      engine: engine.trim() || '2.5L I4',
      exteriorColor: exteriorColor.trim() || 'Silver',
      exteriorHex,
      interiorColor: interiorColor.trim() || 'Black Leather',
      bodyType,
      vin: vin.trim().toUpperCase(),
      location: `${neighborhood.trim() || city}, ${city}`,
      city,
      description:
        description.trim() ||
        `Verified ${year} ${make} ${model} in clean condition. Ready for physical inspection in ${city}.`,
      features: selectedFeatures,
      media: finalMedia,
      condition: {
        overallGrade: accidentFree && firstBodyPaint ? 'A' : 'B+',
        engineScore: 94,
        exteriorScore: firstBodyPaint ? 94 : 86,
        interiorScore: 93,
        accidentFree,
        serviceHistory,
        customsCleared,
        firstBodyPaint,
        summaryNotes: `Seller-attested condition report. ${
          customsCleared ? 'Customs duty cleared.' : 'Customs pending.'
        }`,
      },
      dealerId: accountUser?.dealerId ?? dealerId,
      featured,
      status: 'active',
    });

    if (created) {
      openCarDetail(created.id);
    }
  };

  if (!isDealer) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-28 md:pb-20">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#1450E8] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Only Verified Dealers Can List Cars for Sale
          </h1>
          <p className="mt-2.5 text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
            {isSignedIn
              ? 'Your current account is registered as a Buyer. To protect marketplace trust, only verified dealerships can publish vehicles for sale.'
              : 'Sign in with a Verified Dealer account or register your dealership to publish vehicles for sale on Karvo Automobile.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => openAuthModal('signup', 'dealer')}
              className="h-10 px-5 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSignedIn ? 'Register as Verified Dealer' : 'Become a Verified Dealer'}
            </button>
            <button
              type="button"
              onClick={() => setView('marketplace')}
              className="h-10 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              Browse Marketplace
            </button>
            <button
              type="button"
              onClick={() => setView('community')}
              className="h-10 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              Visit Community
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (dealerVerificationBlocked && currentDealer) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-28 md:pb-20">
        <VerificationBanner />
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {currentDealer.status === 'SUSPENDED'
              ? 'Dealership Account Suspended'
              : 'Dealer KYC Verification Pending Super Admin Review'}
          </h1>
          <p className="mt-2.5 text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
            {currentDealer.status === 'SUSPENDED'
              ? 'Your dealership listing privileges have been suspended by KARVO Administration. Contact support for compliance review.'
              : `Your Nigerian CAC & NIN verification package for ${currentDealer.name} is currently ${
                  currentDealer.status ?? 'PENDING'
                }. Once approved by the KARVO Super Admin, you can publish vehicles immediately.`}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setView('dashboard')}
              className="h-10 px-5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold cursor-pointer"
            >
              View Verification Status
            </button>
            <button
              type="button"
              onClick={() => setView('marketplace')}
              className="h-10 px-5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-medium cursor-pointer"
            >
              Browse Marketplace
            </button>
          </div>
        </div>
      </main>
    );
  }

  const steps = [
    { num: 1 as const, label: 'Vehicle & VIN' },
    { num: 2 as const, label: 'Specs & Condition' },
    { num: 3 as const, label: 'Photos' },
    { num: 4 as const, label: 'Pricing & Publish' },
  ];

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-16">
      <VerificationBanner />
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <button
            type="button"
            onClick={() => setView('marketplace')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Marketplace</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            List a Vehicle for Sale
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Publish to the verified Karvo Automobile showroom in four quick steps.
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-6">
        <div className="grid grid-cols-4 gap-2">
          {steps.map((s) => {
            const active = s.num === step;
            const completed = s.num < step;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  if (s.num <= step) setStep(s.num);
                }}
                className={`flex items-center gap-2 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1E40AF]'
                    : completed
                    ? 'bg-emerald-50/70 text-emerald-800'
                    : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-mono font-semibold flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[#1E40AF] text-white'
                      : completed
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {completed ? <Check className="w-3.5 h-3.5" /> : s.num}
                </span>
                <span className="text-xs font-semibold hidden sm:inline truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Multi-Step Form Card */}
      <form onSubmit={handlePublish} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">1. Vehicle Identity & Location</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Make *</label>
                <input
                  type="text"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="e.g. Toyota, Lexus, Mercedes-Benz"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Model *</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="e.g. RAV4, Camry, RX 350"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Trim / Edition</label>
                <input
                  type="text"
                  value={trim}
                  onChange={(e) => setTrim(e.target.value)}
                  placeholder="e.g. XSE, AMG Line, TX-L"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Year *</label>
                <input
                  type="number"
                  min={1995}
                  max={2027}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm font-mono tabular-nums focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Body Type</label>
                <select
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value as BodyType)}
                  className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                >
                  {(['SUV', 'Sedan', 'Crossover', 'Pickup', 'Coupe', 'Hatchback'] as BodyType[]).map(
                    (b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  17-Character VIN *
                </label>
                <input
                  type="text"
                  value={vin}
                  onChange={(e) => setVin(e.target.value.toUpperCase())}
                  placeholder="e.g. JTMRWRFV9ND148920"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm font-mono uppercase focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                >
                  <option value="Lagos">Lagos</option>
                  <option value="Abuja">Abuja</option>
                  <option value="Port Harcourt">Port Harcourt</option>
                  <option value="Ibadan">Ibadan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Showroom / Area
                </label>
                <input
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="e.g. Victoria Island, Wuse II"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">
              2. Technical Specs & Condition Disclosures
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mileage (km) *</label>
                <input
                  type="number"
                  min={0}
                  value={mileageKm}
                  onChange={(e) => setMileageKm(e.target.value)}
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm font-mono tabular-nums focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Transmission</label>
                <select
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value as TransmissionType)}
                  className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                >
                  <option value="Automatic">Automatic</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Fuel Type</label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value as FuelType)}
                  className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                >
                  <option value="Petrol">Petrol</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Electric">Electric</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Drivetrain</label>
                <input
                  type="text"
                  value={drivetrain}
                  onChange={(e) => setDrivetrain(e.target.value)}
                  placeholder="AWD / 4WD / FWD"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Engine</label>
                <input
                  type="text"
                  value={engine}
                  onChange={(e) => setEngine(e.target.value)}
                  placeholder="e.g. 2.5L Hybrid / 219 hp"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Exterior Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={exteriorHex}
                    onChange={(e) => setExteriorHex(e.target.value)}
                    aria-label="Color swatch"
                    className="w-11 h-11 p-1 rounded-xl border border-slate-200 cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={exteriorColor}
                    onChange={(e) => setExteriorColor(e.target.value)}
                    className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-medium text-slate-700 mb-2">Condition Verification</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { label: 'Accident-Free History', val: accidentFree, set: setAccidentFree },
                  { label: 'Customs Duty Cleared', val: customsCleared, set: setCustomsCleared },
                  { label: 'Service Log Available', val: serviceHistory, set: setServiceHistory },
                  { label: 'Original First-Body Paint', val: firstBodyPaint, set: setFirstBodyPaint },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 text-sm text-slate-700 cursor-pointer hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={item.val}
                      onChange={(e) => item.set(e.target.checked)}
                      className="w-4 h-4 accent-[#1E40AF]"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-700 mb-2">Key Equipment</p>
              <div className="flex flex-wrap gap-2">
                {FEATURE_OPTIONS.map((feat) => {
                  const active = selectedFeatures.includes(feat);
                  return (
                    <button
                      key={feat}
                      type="button"
                      onClick={() => toggleFeature(feat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EFF6FF] border-[#1E40AF]/40 text-[#1E40AF]'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {feat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Seller Description & Inspection Notes
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Highlight maintenance history, customs papers, or notable trim features..."
                className="w-full p-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">3. Vehicle Photos</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload clear exterior, interior, and odometer photos from your device.
              </p>
            </div>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-[#1E40AF] rounded-2xl p-8 text-center cursor-pointer bg-slate-50/70 transition-colors">
              <Upload className="w-8 h-8 text-[#1E40AF] mb-2" />
              <span className="text-sm font-semibold text-slate-900">
                Click to upload vehicle photos
              </span>
              <span className="text-xs text-slate-500 mt-1">
                PNG or JPG · Exterior, interior, and odometer shots recommended
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>

            {mediaSlides.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-700 mb-2">
                  Selected Photos ({mediaSlides.length}) — First image is your cover photo
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {mediaSlides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="border border-slate-200 rounded-xl overflow-hidden bg-white"
                    >
                      <div className="aspect-[4/3] bg-slate-100">
                        <VehicleVisual
                          slide={slide}
                          title={slide.label}
                          bodyType={bodyType}
                          colorHex={exteriorHex}
                        />
                      </div>
                      <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        {idx === 0 ? (
                          <span className="font-semibold text-[#1E40AF]">Cover Photo</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPrimarySlide(slide.id)}
                            className="font-medium text-slate-600 hover:text-[#1E40AF] cursor-pointer"
                          >
                            Make Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeSlide(slide.id)}
                          aria-label="Remove photo"
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-slate-900">
              4. Pricing, Verification & Publish
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Asking Price (₦) *
                  </label>
                  <input
                    type="number"
                    min={500000}
                    step={100000}
                    value={priceNgn}
                    onChange={(e) => setPriceNgn(e.target.value)}
                    className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-base font-mono tabular-nums font-semibold focus:outline-none focus:border-[#1E40AF]"
                  />
                  <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    Formatted: {formatNaira(Number(priceNgn) || 0)}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Verified Dealer Account
                  </label>
                  <select
                    value={dealerId}
                    onChange={(e) => setDealerId(e.target.value)}
                    className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                  >
                    {dealers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.cacNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={negotiable}
                    onChange={(e) => setNegotiable(e.target.checked)}
                    className="w-4 h-4 accent-[#1E40AF]"
                  />
                  <span>Open to buyer offers (In-App Negotiation)</span>
                </label>

                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#1E40AF]"
                  />
                  <span>Feature in top showroom placement</span>
                </label>

                <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Karvo Automobile V1 Seller Terms</span>
                  </p>
                  <p>
                    1–3% sale commission applies only upon a closed sale.{' '}
                    {platformSettings.requireListingApproval
                      ? 'Company moderation is enabled: new vehicles enter PENDING REVIEW until approved by Super Admin.'
                      : 'Listings publish immediately to the public showroom upon submission.'}
                  </p>
                </div>
              </div>

              {/* Live Card Preview */}
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">Live Marketplace Preview</p>
                <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  <div className="aspect-[4/3] bg-slate-100">
                    <VehicleVisual
                      slide={mediaSlides[0]}
                      title={`${year} ${make} ${model}`}
                      bodyType={bodyType}
                      colorHex={exteriorHex}
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-slate-500">
                      {make || 'Make'} · {bodyType}
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                      {year} {model || 'Model'} {trim}
                    </h3>
                    <p className="mt-2 text-lg font-bold font-mono tabular-nums text-slate-900">
                      {formatNaira(Number(priceNgn) || 0)}
                    </p>
                    <p className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
                      {formatMileage(Number(mileageKm) || 0)} · {transmission} · {city}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
              className="h-11 px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={validateAndNext}
              className="h-11 px-5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              className="h-11 px-6 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Publish Listing</span>
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
