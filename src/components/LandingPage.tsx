import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Search,
  Share2,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatNaira, formatRelativeDate } from '../utils/formatters';
import { VehicleVisual } from './VehicleVisual';

const QUICK_MAKES = [
  { label: 'Mercedes Benz Cars', make: 'Mercedes-Benz' },
  { label: 'Toyota Cars', make: 'Toyota' },
  { label: 'Honda Cars', make: 'Honda' },
  { label: 'Lexus Cars', make: 'Lexus' },
];

export function LandingPage() {
  const {
    publicListings,
    dealers,
    getDealerById,
    savedIds,
    toggleSaved,
    compareIds,
    toggleCompare,
    openCarDetail,
    openDealerProfile,
    setFilters,
    setView,
    setLoginModalOpen,
    openAuthModal,
    isSignedIn,
    accountUser,
    setDashboardTab,
    posts,
    togglePostLike,
    openCommunityPost,
    showToast,
  } = useMarketplace();

  const [heroQuery, setHeroQuery] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [activePostIdx, setActivePostIdx] = useState(0);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const featuredCars = publicListings
    .filter((car) => car.status === 'active' && car.media[0]?.type === 'photo')
    .slice(0, 6);

  const spotlightDealer = dealers[0];
  const currentPost = posts[activePostIdx % Math.max(posts.length, 1)];

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      make: 'All',
      dealerId: 'All',
      query: heroQuery.trim(),
    }));
    setView('marketplace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickMakeClick = (make: string) => {
    setFilters((prev) => ({
      ...prev,
      make,
      query: '',
      dealerId: 'All',
    }));
    setView('marketplace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrowseMarketplace = () => {
    setFilters((prev) => ({ ...prev, query: '', make: 'All', dealerId: 'All' }));
    setView('marketplace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewDealerStore = (dealerId: string) => {
    openDealerProfile(dealerId);
  };

  const handleLoginOrHub = () => {
    if (isSignedIn) {
      setDashboardTab('listings');
      setView('dashboard');
    } else {
      setLoginModalOpen(true);
    }
  };

  return (
    <div className="bg-white text-slate-900">
      {/* 1. HERO SECTION */}
      <section className="relative bg-white overflow-x-clip pt-12 sm:pt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-30 pb-24 sm:pb-32">
          <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight text-slate-900 leading-[1.08] [text-wrap:balance]">
            Find your Perfect Car
          </h1>
          <p className="mt-3.5 text-sm sm:text-base text-slate-500 max-w-md mx-auto leading-relaxed">
            Buy, compare, and chat directly with trusted car dealers — all in one place.
          </p>

          {/* Centered Search Bar (Dropdown displays ONLY when clicked/focused) */}
          <div ref={searchContainerRef} className="mt-8 max-w-[430px] mx-auto relative text-left">
            <form
              onSubmit={handleHeroSearchSubmit}
              onClick={() => setSearchDropdownOpen(true)}
              className="flex items-center px-3.5 h-11 bg-white border border-slate-200 rounded-xl shadow-[0_8px_24px_rgba(15,23,42,0.05)] focus-within:border-[#1450E8] focus-within:ring-2 focus-within:ring-[#1450E8]/15 transition-all"
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
              <input
                type="text"
                value={heroQuery}
                onFocus={() => setSearchDropdownOpen(true)}
                onChange={(e) => {
                  setHeroQuery(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                placeholder="Search Result here"
                aria-label="Search cars"
                aria-expanded={searchDropdownOpen}
                className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
            </form>

            {searchDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-slate-200 rounded-xl shadow-[0_14px_38px_rgba(15,23,42,0.12)] overflow-hidden divide-y divide-slate-100">
                {heroQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchDropdownOpen(false);
                      setFilters((prev) => ({
                        ...prev,
                        make: 'All',
                        dealerId: 'All',
                        query: heroQuery.trim(),
                      }));
                      setView('marketplace');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#1450E8] hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span>Search &ldquo;{heroQuery.trim()}&rdquo;</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                {QUICK_MAKES.map((item) => (
                  <button
                    key={item.make}
                    type="button"
                    onClick={() => {
                      setSearchDropdownOpen(false);
                      handleQuickMakeClick(item.make);
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Hero Dual CTA */}
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleBrowseMarketplace}
              className="h-10 px-5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Browse Marketplace
            </button>
            <button
              type="button"
              onClick={() => {
                if (isSignedIn && accountUser?.role === 'dealer') {
                  setView('create');
                } else {
                  openAuthModal('signup', 'dealer');
                }
              }}
              className="h-10 px-5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Become a Dealer
            </button>
          </div>
        </div>

        {/* Bottom Zebra Crossing Image Strip + Top-Down Car Overlay */}
        <div className="relative w-full">
          <div className="w-full h-16 sm:h-20 md:h-24 overflow-hidden bg-slate-900">
            <img
              src="/assets/aistudio/7442f3a3b8f3b06aea9b6d7243d633fd5b54afb7_48704ef3.png"
              alt="Pedestrian crosswalk street backdrop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Top-Down White Car Asset with crisp, unblurred directional sunlight shadow */}
          <img
            src="/assets/aistudio/0aaab5016c13cd6714e572e5054840f83050396b_4e7fde06.png"
            alt="Top-down view of a white luxury sedan"
            referrerPolicy="no-referrer"
            className="hidden sm:block absolute right-0 lg:right-8 bottom-3 md:bottom-4 h-48 md:h-60 lg:h-72 w-auto object-contain z-20 pointer-events-none select-none drop-shadow-[-14px_12px_0px_rgba(15,23,42,0.45)]"
          />
        </div>
      </section>

      {/* 2. BUY FROM DEALERS YOU CAN TRUST */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="text-center max-w-lg mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Buy From Dealers You Can Trust
          </h2>
          <p className="mt-2.5 text-sm text-slate-500">
            Every dealership goes through a manual verification process before listing vehicles on the platform.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-xs">
          {/* Left Showroom Image */}
          <div className="relative min-h-[260px] md:min-h-[360px] bg-slate-100">
            <img
              src="/src/assets/images/car_toyota_prado_1796832336931.jpg"
              alt="Verified showroom vehicle ready for handover"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-white text-xs">
              <span className="font-medium">Manual CAC & ID Verification</span>
              <span className="font-mono">{spotlightDealer?.cacNumber}</span>
            </div>
          </div>

          {/* Right Testimonial Quote or Verified Onboarding Invite */}
          <div className="p-8 sm:p-10 lg:p-14 flex flex-col justify-center bg-[#FAFAFA]">
            {spotlightDealer ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {spotlightDealer.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-900">
                        {spotlightDealer.name}
                      </span>
                      {spotlightDealer.verified && (
                        <BadgeCheck className="w-4 h-4 text-[#1450E8]" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{spotlightDealer.city}, Nigeria</p>
                  </div>
                </div>

                <blockquote className="mt-6 text-lg sm:text-xl text-slate-800 italic leading-relaxed">
                  &ldquo;Joining Karvo Automobile connects verified Nigerian dealerships directly with
                  serious buyers through transparent CAC and showroom verification.&rdquo;
                </blockquote>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => handleViewDealerStore(spotlightDealer.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors cursor-pointer"
                  >
                    <span>View Store</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1450E8]">
                  <BadgeCheck className="w-4 h-4" />
                  <span>Nigerian CAC &amp; NIMC KYC Protocol</span>
                </div>
                <h3 className="mt-3 text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Verified Dealership Onboarding Open
                </h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  Only dealerships verified through CAC business registration, director NIMC (NIN)
                  ID, and physical showroom review can publish inventory for sale on KARVO.
                </p>
                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup', 'dealer')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Apply as a Verified Dealer</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 3. EXPLORE FEATURED CARS THIS WEEK */}
      <section className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="text-center max-w-lg mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Explore Featured Cars This Week
          </h2>
          <p className="mt-2.5 text-sm text-slate-500">
            Browse verified vehicles from trusted dealerships across Nigeria.
          </p>
        </div>

        {featuredCars.length === 0 ? (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-slate-900">No vehicles listed yet</p>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
              Verified dealerships can submit vehicles with full VIN, customs clearance, and
              inspection photos once KYC-approved.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => openAuthModal('signup', 'dealer')}
                className="px-4 py-2 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
              >
                Become a Dealer
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredCars.map((car) => {
            const dealer = getDealerById(car.dealerId);
            const isSaved = savedIds.includes(car.id);
            const isCompared = compareIds.includes(car.id);
            const initials = dealer
              ? dealer.name
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
              : 'KA';

            return (
              <article
                key={car.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5"
              >
                {/* Inset Rounded Photo + Heart Button */}
                <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100">
                  <button
                    type="button"
                    onClick={() => openCarDetail(car.id)}
                    className="w-full h-full block cursor-pointer"
                  >
                    <VehicleVisual
                      slide={car.media[0]}
                      title={`${car.year} ${car.make} ${car.model}`}
                      bodyType={car.bodyType}
                      colorHex={car.exteriorHex}
                    />
                  </button>
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(car.id)}
                      aria-label={isCompared ? 'Remove from comparison' : 'Compare vehicle'}
                      title={isCompared ? 'Remove from comparison' : 'Add to compare (up to 3)'}
                      className={`h-9 px-2.5 rounded-full flex items-center gap-1 shadow-sm text-[11px] font-semibold transition-colors cursor-pointer ${
                        isCompared
                          ? 'bg-[#1450E8] text-white'
                          : 'bg-white/95 text-slate-700 hover:text-[#1450E8]'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>{isCompared ? 'Added' : 'Compare'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSaved(car.id)}
                      aria-label={isSaved ? 'Remove from saved' : 'Save vehicle'}
                      className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-white text-rose-600'
                          : 'bg-white/95 text-slate-600 hover:text-rose-600'
                      }`}
                    >
                      <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>

                {/* Title + Price */}
                <div className="mt-3.5 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openCarDetail(car.id)}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 hover:text-[#1450E8] truncate">
                      {car.model} {car.year}
                    </h3>
                    <p className="text-xs text-slate-400">{car.make}</p>
                  </button>
                  <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 shrink-0">
                    {formatNaira(car.priceNgn)}
                  </p>
                </div>

                {/* 2-line description */}
                <p className="mt-2.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                  {car.description}
                </p>

                {/* Bottom Dealer Row */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {dealer?.name ?? 'Verified Dealer'}
                        </span>
                        <BadgeCheck className="w-3.5 h-3.5 text-[#1450E8] shrink-0" />
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{car.location}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => (dealer ? handleViewDealerStore(dealer.id) : openCarDetail(car.id))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    View Store
                  </button>
                </div>
              </article>
            );
          })}
          </div>
        )}

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={handleBrowseMarketplace}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-800 transition-colors cursor-pointer"
          >
            <span>View All Cars</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. MORE THAN A CAR LISTING WEBSITE */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14 items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              More Than A Car Listing Website
            </h2>
            <p className="mt-3.5 text-sm sm:text-base text-slate-500 leading-relaxed max-w-md">
              Karvo Automobile connects buyers and verified dealers through trusted conversations,
              community, and transparency.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={handleLoginOrHub}
                className="h-10 px-5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer"
              >
                {isSignedIn ? 'Open Dashboard' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => setView('create')}
                className="h-10 px-5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-medium cursor-pointer"
              >
                Become a Dealer
              </button>
            </div>
          </div>

          {/* Speech-Bubble Framed Car Visual */}
          <div className="relative">
            <div className="relative rounded-[40px] rounded-bl-md overflow-hidden border border-slate-200 shadow-lg aspect-[4/3] bg-slate-100">
              <img
                src="/src/assets/images/car_toyota_camry_1796832337309.jpg"
                alt="Karvo Automobile verified dealership vehicle"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. DARK SECTION: COMMUNITY FEED + ABOUT US + STATS */}
      <section className="bg-[#141414] text-white py-20 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">
          {/* Community Preview Block */}
          <div>
            <div className="text-center max-w-lg mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Join Cars Conversations Across Nigeria.
              </h2>
              <p className="mt-2.5 text-sm text-neutral-400">
                Discover updates from dealers, buying tips, maintenance advice, and trending automotive news.
              </p>
            </div>

            {currentPost ? (
              <div className="max-w-2xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => openCommunityPost(currentPost.id)}
                  className="w-full sm:w-[460px] rounded-2xl overflow-hidden border border-white/10 bg-[#1C1C1C] relative aspect-[4/3] text-left cursor-pointer group"
                >
                  <img
                    src={
                      currentPost.imageUrl ??
                      '/src/assets/images/car_mercedes_c300_1796832336900.jpg'
                    }
                    alt={currentPost.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                  <div className="absolute bottom-0 inset-x-0 p-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-white text-slate-900 text-xs font-bold flex items-center justify-center shrink-0">
                        {currentPost.authorName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          <span>{currentPost.authorName}</span>
                          {currentPost.authorRole === 'Verified Dealer' && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#3B82F6]" />
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-300">
                          {currentPost.category} · {formatRelativeDate(currentPost.createdAt)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs sm:text-sm font-medium text-white line-clamp-2">
                      {currentPost.title} — {currentPost.body}
                    </p>
                  </div>
                </button>

                {/* Vertical Social Rail */}
                <div className="flex sm:flex-col items-center gap-4 text-neutral-300">
                  <button
                    type="button"
                    aria-label="Previous community post"
                    onClick={() =>
                      setActivePostIdx((i) => (i - 1 + posts.length) % Math.max(posts.length, 1))
                    }
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePostLike(currentPost.id)}
                    className="flex flex-col items-center gap-1 text-[11px] hover:text-white cursor-pointer"
                  >
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        currentPost.likedByMe ? 'bg-rose-600 text-white' : 'bg-white/10'
                      }`}
                    >
                      <Heart
                        className="w-4 h-4"
                        fill={currentPost.likedByMe ? 'currentColor' : 'none'}
                      />
                    </span>
                    <span className="font-mono tabular-nums">{currentPost.likes} Likes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openCommunityPost(currentPost.id)}
                    className="flex flex-col items-center gap-1 text-[11px] hover:text-white cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
                      <MessageCircle className="w-4 h-4" />
                    </span>
                    <span className="font-mono tabular-nums">
                      {currentPost.comments.reduce((s, c) => s + 1 + (c.replies?.length ?? 0), 0)}{' '}
                      Replies
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => showToast('Community post link copied')}
                    className="flex flex-col items-center gap-1 text-[11px] hover:text-white cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
                      <Share2 className="w-4 h-4" />
                    </span>
                    <span>Share</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Next community post"
                    onClick={() => setActivePostIdx((i) => (i + 1) % Math.max(posts.length, 1))}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-lg mx-auto rounded-2xl border border-white/10 bg-[#1C1C1C] p-8 text-center">
                <p className="text-sm font-semibold text-white">No community posts yet</p>
                <p className="mt-1.5 text-xs text-neutral-400">
                  Buyers and verified dealers can share car reviews, ownership tips, and showroom
                  spotlights.
                </p>
              </div>
            )}

            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setView('community')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                <span>View Community</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* About Us Split Block */}
          <div id="about-us-section" className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14 items-center">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                A Safer Way To Buy And Sell Cars In Nigeria
              </h2>
              <p className="mt-4 text-sm text-neutral-300 leading-relaxed">
                We believe buying a car should start with trust, not uncertainty. Karvo Automobile
                helps buyers discover verified dealerships, compare listings, and connect directly
                with dealers through one secure platform.
              </p>
              <p className="mt-3 text-sm text-neutral-400 leading-relaxed">
                Whether you&apos;re searching for your first car or growing a dealership, we&apos;re
                creating a marketplace where transparency comes first.
              </p>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleLoginOrHub}
                  className="h-10 px-5 rounded-lg border border-white/20 hover:bg-white/10 text-xs sm:text-sm font-medium text-white cursor-pointer"
                >
                  {isSignedIn ? 'Open Dashboard' : 'Login'}
                </button>
                <button
                  type="button"
                  onClick={() => setView('create')}
                  className="h-10 px-5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-medium cursor-pointer"
                >
                  Become a Dealer
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-neutral-300">
                <a
                  href="mailto:Karvogroup@outlook.com"
                  className="hover:text-white transition-colors truncate"
                >
                  Email: Karvogroup@outlook.com
                </a>
                <a
                  href="tel:+2348071286725"
                  className="hover:text-white transition-colors font-mono"
                >
                  Phone: +2348071286725
                </a>
                <p className="sm:col-span-2 text-neutral-400">
                  Address: Army estate, Effurun Warri, Delta state
                </p>
              </div>
            </div>

            <div className="relative">
              <div className="rounded-[40px] rounded-bl-md overflow-hidden border border-white/15 aspect-[4/3] bg-neutral-900">
                <img
                  src="/src/assets/images/car_lexus_rx350_1796832336408.jpg"
                  alt="Verified showroom crossover on Karvo Automobile"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 3 Dark Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              { value: '100%', label: 'Verified Dealers' },
              { value: '24/7', label: 'Buyer & Dealer Chat' },
              { value: '1', label: 'Trusted Marketplace' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-[#1C1C1C] border border-white/10 rounded-2xl p-6 text-center"
              >
                <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-white">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-neutral-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. BLUE BLUEPRINT CTA BANNER */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-5xl mx-auto relative overflow-hidden rounded-3xl bg-[#1450E8] text-white px-6 py-14 sm:py-16 text-center">
          {/* Subtle Blueprint Circles */}
          <div
            className="absolute inset-0 pointer-events-none opacity-15"
            aria-hidden="true"
            style={{
              backgroundImage:
                'radial-gradient(circle at center, transparent 36%, rgba(255,255,255,0.5) 36.5%, transparent 37%), linear-gradient(to right, rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.25) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 72px 72px, 72px 72px',
            }}
          />

          <div className="relative z-10 max-w-lg mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Grow Your Dealership With Verified Buyers
            </h2>
            <p className="mt-3 text-sm text-blue-100 leading-relaxed">
              List your inventory, receive qualified buyer enquiries, and build trust through a
              verified dealership profile.
            </p>
            <div className="mt-7 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleLoginOrHub}
                className="h-10 px-5 rounded-lg border border-white/40 hover:bg-white/10 text-white text-xs sm:text-sm font-medium cursor-pointer"
              >
                {isSignedIn ? 'Open Dashboard' : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => setView('create')}
                className="h-10 px-5 rounded-lg bg-white hover:bg-blue-50 text-[#1450E8] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Become a Dealer
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
