import { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Share2,
  ShieldCheck,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  formatMileage,
  formatNaira,
  formatRelativeDate,
  formatResponseTime,
} from '../utils/formatters';
import { VehicleVisual } from './VehicleVisual';

export function CarDetail() {
  const {
    listings,
    selectedCarId,
    isSignedIn,
    accountUser,
    setView,
    getDealerById,
    savedIds,
    toggleSaved,
    compareIds,
    toggleCompare,
    sendMessageOrOffer,
    setDashboardTab,
    openDealerProfile,
    openAuthModal,
    reportListing,
    showToast,
  } = useMarketplace();

  const car = listings.find((c) => c.id === selectedCarId) ?? listings[0];
  const dealer = car ? getDealerById(car.dealerId) : undefined;
  const isSaved = car ? savedIds.includes(car.id) : false;
  const isCompared = car ? compareIds.includes(car.id) : false;

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactMode, setContactMode] = useState<'message' | 'offer'>('message');
  const [buyerName, setBuyerName] = useState(accountUser?.name ?? '');
  const [messageText, setMessageText] = useState(
    'Hello, is this vehicle still available? I would like to schedule an inspection.'
  );
  const [offerAmount, setOfferAmount] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Suspicious pricing or mileage');
  const [reportDetails, setReportDetails] = useState('');
  const [copiedVin, setCopiedVin] = useState(false);

  if (!car) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <p className="text-base font-semibold text-slate-900">Vehicle not found</p>
        <button
          type="button"
          onClick={() => setView('marketplace')}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#1E40AF] rounded-lg cursor-pointer"
        >
          Back to Marketplace
        </button>
      </main>
    );
  }

  const slides = car.media.length > 0 ? car.media : [{ id: 'fallback', type: 'studio_svg' as const, label: 'Vehicle Profile' }];
  const currentSlide = slides[Math.min(activeSlideIndex, slides.length - 1)];

  const handleCopyVin = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(car.vin).catch(() => {});
    }
    setCopiedVin(true);
    showToast('VIN copied to clipboard');
    window.setTimeout(() => setCopiedVin(false), 2000);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast('Listing link copied');
  };

  const handleOpenContact = (mode: 'message' | 'offer') => {
    if (!isSignedIn || !accountUser) {
      showToast('Please sign in to message verified dealers or submit an offer');
      openAuthModal('login');
      return;
    }
    if (!buyerName.trim() && accountUser.name) {
      setBuyerName(accountUser.name);
    }
    setContactMode(mode);
    if (mode === 'offer' && !offerAmount) {
      setOfferAmount(String(Math.round(car.priceNgn * 0.95)));
    }
    setContactOpen(true);
  };

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    const numericOffer = contactMode === 'offer' ? Number(offerAmount) : undefined;
    const finalText =
      contactMode === 'offer' && numericOffer
        ? `${messageText.trim() || 'Submitting an offer for this vehicle.'} (Offer: ${formatNaira(numericOffer)})`
        : messageText.trim();

    if (!finalText) return;

    sendMessageOrOffer({
      listingId: car.id,
      dealerId: car.dealerId,
      buyerName: buyerName.trim() || 'Buyer',
      text: finalText,
      offerAmountNgn: numericOffer && Number.isFinite(numericOffer) ? numericOffer : undefined,
    });
    setContactOpen(false);
    setDashboardTab('messages');
    setView('dashboard');
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    reportListing(car.id, reportReason, reportDetails.trim() || 'Flagged for manual team review.');
    setReportOpen(false);
    setReportDetails('');
  };

  const specItems = [
    { label: 'Make', value: car.make },
    { label: 'Model & Trim', value: `${car.model} ${car.trim}` },
    { label: 'Model Year', value: String(car.year), mono: true },
    { label: 'Mileage', value: formatMileage(car.mileageKm), mono: true },
    { label: 'Transmission', value: car.transmission },
    { label: 'Fuel Type', value: car.fuelType },
    { label: 'Drivetrain', value: car.drivetrain },
    { label: 'Engine', value: car.engine },
    { label: 'Body Type', value: car.bodyType },
    { label: 'Exterior Color', value: car.exteriorColor },
    { label: 'Interior Trim', value: car.interiorColor },
    { label: 'Location', value: car.location },
  ];

  const conditionChecks = [
    { label: 'Accident-Free History', passed: car.condition.accidentFree },
    { label: 'Customs Duty Cleared', passed: car.condition.customsCleared },
    { label: 'Verified Service Log', passed: car.condition.serviceHistory },
    { label: 'First-Body Factory Paint', passed: car.condition.firstBodyPaint },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 md:pb-16">
      {/* Back Breadcrumb */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={() => setView('marketplace')}
          className="inline-flex items-center gap-2 min-h-[44px] px-2 -ml-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleCompare(car.id)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#EFF6FF] border-[#1450E8]/35 text-[#1450E8]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{isCompared ? 'In Compare' : 'Compare'}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share</span>
          </button>
          <button
            type="button"
            onClick={() => toggleSaved(car.id)}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              isSaved
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Heart className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Gallery, Overview, Specs, Condition Report */}
        <div className="lg:col-span-8 space-y-6">
          {/* Interactive Gallery */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="relative aspect-[4/3] bg-slate-100">
              <VehicleVisual
                slide={currentSlide}
                title={`${car.year} ${car.make} ${car.model}`}
                bodyType={car.bodyType}
                colorHex={car.exteriorHex}
              />

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActiveSlideIndex((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setActiveSlideIndex((prev) => (prev + 1) % slides.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-slate-900/75 text-white text-xs font-mono tabular-nums">
                {activeSlideIndex + 1} / {slides.length}
              </div>
            </div>

            {slides.length > 1 && (
              <div className="p-3 border-t border-slate-100 flex items-center gap-3 overflow-x-auto">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      idx === activeSlideIndex
                        ? 'border-[#1E40AF] ring-2 ring-[#1E40AF]/20'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <VehicleVisual
                      slide={slide}
                      title={slide.label}
                      bodyType={car.bodyType}
                      colorHex={car.exteriorHex}
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Description & Key Features */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">Vehicle Overview</h2>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Listed {formatRelativeDate(car.createdAt)} · {car.views} views
              </span>
            </div>
            <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              {car.description}
            </p>

            {car.features.length > 0 && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Equipped Features
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {car.features.map((feat) => (
                    <div key={feat} className="flex items-center gap-2 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-[#1E40AF] shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Full Specifications */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-900">Technical Specifications</h2>
              <button
                type="button"
                onClick={handleCopyVin}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 hover:text-[#1E40AF] cursor-pointer"
              >
                <span>VIN: {car.vin}</span>
                {copiedVin ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
              {specItems.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between py-2 border-b border-slate-100 text-sm"
                >
                  <dt className="text-slate-500">{spec.label}</dt>
                  <dd
                    className={`font-medium text-slate-900 text-right ${
                      spec.mono ? 'font-mono tabular-nums' : ''
                    }`}
                  >
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Condition & Verification Report */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Inspection & Condition Report</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dealer self-audit & document verification summary
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 block">Overall Grade</span>
                <span className="text-2xl font-bold font-mono text-emerald-700">
                  {car.condition.overallGrade}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-4">
              {[
                { label: 'Engine & Gearbox', score: car.condition.engineScore },
                { label: 'Exterior Body', score: car.condition.exteriorScore },
                { label: 'Cabin & Electronics', score: car.condition.interiorScore },
              ].map((metric) => (
                <div key={metric.label} className="bg-slate-50 rounded-xl p-3.5">
                  <p className="text-xs text-slate-500">{metric.label}</p>
                  <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                    {metric.score}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {conditionChecks.map((chk) => (
                <div
                  key={chk.label}
                  className="flex items-center justify-between text-sm py-2 px-3 rounded-lg bg-slate-50"
                >
                  <span className="text-slate-700">{chk.label}</span>
                  <span
                    className={`font-medium text-xs ${
                      chk.passed ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {chk.passed ? 'Verified' : 'Disclosure Note'}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-4 text-sm text-slate-600">{car.condition.summaryNotes}</p>
          </section>
        </div>

        {/* Right Sticky Purchase & Dealer Module */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <p className="text-xs font-medium text-slate-500">
              {car.year} · {car.make} · {car.bodyType}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {car.model} {car.trim}
            </h1>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                  {formatNaira(car.priceNgn)}
                </p>
                <span className="text-xs font-medium text-slate-500">
                  {car.negotiable ? 'Negotiable' : 'Fixed Price'}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{car.location}</span>
              </div>
            </div>

            {car.status === 'sold' ? (
              <div className="mt-5 p-3.5 rounded-xl bg-slate-100 text-center text-sm font-semibold text-slate-700">
                This vehicle has been marked as Sold
              </div>
            ) : (
              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenContact('message')}
                  className="w-full h-12 px-4 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Contact Seller In-App</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenContact('offer')}
                  className="w-full h-11 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Tag className="w-4 h-4 text-[#F59E0B]" />
                  <span>Make an Offer</span>
                </button>
              </div>
            )}

            <p className="mt-3 text-[11px] text-slate-500 text-center">
              All inquiries are logged in-app first to protect buyers and dealers.
            </p>
          </div>

          {/* Verified Dealer Card */}
          {dealer && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="w-4 h-4" />
                    <span>CAC Verified Dealer</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{dealer.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{dealer.location}</p>
                </div>
                <span className="text-xs font-mono font-semibold text-[#1E40AF]">
                  Rank #{dealer.rank}
                </span>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-sm font-bold font-mono tabular-nums text-slate-900 inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-[#F59E0B]" fill="#F59E0B" />
                    {dealer.rating.toFixed(1)}
                  </p>
                  <p className="text-[11px] text-slate-500">{dealer.reviewCount} reviews</p>
                </div>
                <div>
                  <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                    {dealer.closedSales}
                  </p>
                  <p className="text-[11px] text-slate-500">Closed sales</p>
                </div>
                <div>
                  <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                    {dealer.avgResponseMinutes}m
                  </p>
                  <p className="text-[11px] text-slate-500">Avg reply</p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>CAC: {dealer.cacNumber}</span>
                <button
                  type="button"
                  onClick={() => openDealerProfile(dealer.id)}
                  className="font-medium text-[#1E40AF] hover:underline cursor-pointer"
                >
                  View Store
                </button>
              </div>
            </div>
          )}

          {/* Security Report Action */}
          <div className="flex items-center justify-between px-2 text-xs text-slate-500">
            <span>{dealer ? formatResponseTime(dealer.avgResponseMinutes) : 'Verified account'}</span>
            <button
              type="button"
              onClick={() => {
                if (!isSignedIn || !accountUser) {
                  showToast('Please sign in to report a listing');
                  openAuthModal('login');
                  return;
                }
                setReportOpen(true);
              }}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Report listing</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      {car.status !== 'sold' && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-4 py-2.5 bg-white/95 backdrop-blur-md border-t border-slate-200 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-slate-500">Asking Price</p>
            <p className="text-base font-bold font-mono tabular-nums text-slate-900">
              {formatNaira(car.priceNgn)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenContact('offer')}
              className="h-11 px-3.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 bg-white cursor-pointer"
            >
              Make Offer
            </button>
            <button
              type="button"
              onClick={() => handleOpenContact('message')}
              className="h-11 px-4 rounded-xl bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
            >
              Contact Seller
            </button>
          </div>
        </div>
      )}

      {/* Contact Seller / Make Offer Modal */}
      {contactOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 id="contact-modal-title" className="text-base font-semibold text-slate-900">
                  {contactMode === 'offer' ? 'Submit an Offer' : 'Message Dealer In-App'}
                </h2>
                <p className="text-xs text-slate-500">
                  {car.year} {car.make} {car.model} · {dealer?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContactOpen(false)}
                aria-label="Close dialog"
                className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitContact} className="p-6 space-y-4">
              <div className="flex items-center p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setContactMode('message')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    contactMode === 'message'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ask a Question
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setContactMode('offer');
                    if (!offerAmount) setOfferAmount(String(Math.round(car.priceNgn * 0.95)));
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    contactMode === 'offer'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Make Price Offer
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>

              {contactMode === 'offer' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-700">Your Offer (₦)</label>
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      Asking: {formatNaira(car.priceNgn)}
                    </span>
                  </div>
                  <input
                    type="number"
                    required
                    min={1000000}
                    step={100000}
                    value={offerAmount}
                    onChange={(e) => setOfferAmount(e.target.value)}
                    className="w-full h-11 px-3.5 border border-slate-200 rounded-xl text-sm font-mono tabular-nums focus:outline-none focus:border-[#1E40AF]"
                  />
                  <div className="mt-2 flex items-center gap-2">
                    {[0.97, 0.94, 0.9].map((ratio) => {
                      const suggested = Math.round((car.priceNgn * ratio) / 100000) * 100000;
                      return (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setOfferAmount(String(suggested))}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-mono tabular-nums text-slate-700 cursor-pointer"
                        >
                          {formatNaira(suggested)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
                <textarea
                  rows={3}
                  required
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  className="w-full p-3.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-[#1E40AF]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  className="h-11 px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 px-5 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  {contactMode === 'offer' ? 'Send Offer & Open Chat' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Listing Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Report Listing or Dealer</h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReportSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm"
                >
                  <option>Suspicious pricing or mileage</option>
                  <option>Duplicate or misleading photos</option>
                  <option>Dealer requested off-app payment</option>
                  <option>Vehicle already sold</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Details</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide context for our verification review team..."
                  className="w-full p-3 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
