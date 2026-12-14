import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Calendar,
  Heart,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatNaira, formatRelativeDate } from '../utils/formatters';
import { VehicleVisual } from './VehicleVisual';

const LISTINGS_PAGE_SIZE = 4;
const COMMUNITY_PAGE_SIZE = 4;

export function DealerProfile() {
  const {
    dealers,
    selectedDealerId,
    listings,
    posts,
    savedIds,
    toggleSaved,
    compareIds,
    toggleCompare,
    openCarDetail,
    togglePostLike,
    openCommunityPost,
    sendMessageOrOffer,
    setDashboardTab,
    setView,
  } = useMarketplace();

  const dealer = dealers.find((d) => d.id === selectedDealerId) ?? dealers[0];

  const [activeTab, setActiveTab] = useState<'listings' | 'community'>('listings');
  const [searchQuery, setSearchQuery] = useState('');
  const [listingsPage, setListingsPage] = useState(1);
  const [communityPage, setCommunityPage] = useState(1);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');

  useEffect(() => {
    setActiveTab('listings');
    setSearchQuery('');
    setListingsPage(1);
    setCommunityPage(1);
    setChatOpen(false);
    setChatText(
      dealer
        ? `Hello ${dealer.name}, I would like to inquire about your verified vehicles in ${dealer.city}.`
        : ''
    );
  }, [dealer?.id]);

  const dealerListings = useMemo(() => {
    if (!dealer) return [];
    return listings.filter((car) => car.dealerId === dealer.id && car.status !== 'sold');
  }, [listings, dealer]);

  const filteredDealerListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dealerListings;
    return dealerListings.filter((car) =>
      `${car.year} ${car.make} ${car.model} ${car.trim} ${car.bodyType} ${car.location}`
        .toLowerCase()
        .includes(q)
    );
  }, [dealerListings, searchQuery]);

  const dealerPosts = useMemo(() => {
    if (!dealer) return [];
    return posts.filter(
      (post) => post.dealerId === dealer.id || post.authorName === dealer.name
    );
  }, [posts, dealer]);

  if (!dealer) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <p className="text-base font-semibold text-slate-900">Dealer profile not found</p>
        <button
          type="button"
          onClick={() => setView('marketplace')}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-[#1450E8] rounded-lg cursor-pointer"
        >
          Back to Marketplace
        </button>
      </main>
    );
  }

  const initials = dealer.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const totalListingsPages = Math.max(
    1,
    Math.ceil(filteredDealerListings.length / LISTINGS_PAGE_SIZE)
  );
  const safeListingsPage = Math.min(listingsPage, totalListingsPages);
  const paginatedCars = filteredDealerListings.slice(
    (safeListingsPage - 1) * LISTINGS_PAGE_SIZE,
    safeListingsPage * LISTINGS_PAGE_SIZE
  );

  const totalCommunityPages = Math.max(1, Math.ceil(dealerPosts.length / COMMUNITY_PAGE_SIZE));
  const safeCommunityPage = Math.min(communityPage, totalCommunityPages);
  const paginatedPosts = dealerPosts.slice(
    (safeCommunityPage - 1) * COMMUNITY_PAGE_SIZE,
    safeCommunityPage * COMMUNITY_PAGE_SIZE
  );

  const fallbackPhotoUrl =
    dealerListings.find((c) => c.media[0]?.type === 'photo')?.media[0]?.url ??
    '/src/assets/images/car_toyota_camry_1796832337309.jpg';

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    const targetListing = dealerListings[0] ?? listings.find((c) => c.dealerId === dealer.id) ?? listings[0];
    if (!targetListing) return;
    sendMessageOrOffer({
      listingId: targetListing.id,
      dealerId: dealer.id,
      text: trimmed,
    });
    setChatOpen(false);
    setDashboardTab('messages');
    setView('dashboard');
  };

  return (
    <main className="bg-white min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-16">
        <div className="mb-4">
          <button
            type="button"
            onClick={() => setView('marketplace')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Marketplace</span>
          </button>
        </div>

        {/* Framed Two-Column Dealer Profile Container Matching Attached Figma Screens */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col lg:flex-row">
          {/* Left Dealer Profile Sidebar */}
          <aside className="w-full lg:w-[300px] xl:w-[320px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 p-6 sm:p-7">
            <div className="w-16 h-16 rounded-full bg-[#18181B] text-white text-lg font-bold flex items-center justify-center">
              {initials}
            </div>

            <div className="mt-4 flex items-center gap-1.5">
              <h1 className="text-base font-bold text-slate-900">{dealer.name}</h1>
              {dealer.verified && <BadgeCheck className="w-4 h-4 text-[#1450E8] shrink-0" />}
            </div>

            <div className="mt-2.5 space-y-1.5 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{dealer.city}, Nigeria</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{dealer.verified ? 'Verified Dealer' : 'Standard Dealer'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Joined {dealer.memberSince}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setChatOpen((prev) => !prev)}
              className="mt-5 w-full h-10 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Chat Dealer
            </button>

            {chatOpen && (
              <form
                onSubmit={handleChatSubmit}
                className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Message {dealer.name}
                  </span>
                  <button
                    type="button"
                    aria-label="Close quick chat"
                    onClick={() => setChatOpen(false)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={3}
                  required
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Ask about availability, inspection, or pricing..."
                  className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-[#1450E8]"
                />
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                >
                  Send & Open Chat
                </button>
              </form>
            )}

            {/* About Dealer */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <h2 className="text-xs font-semibold text-slate-900">About Dealer</h2>
              <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                {dealer.bio ??
                  `${dealer.name} is a trusted automobile dealership based in ${dealer.location}, specializing in quality foreign-used sedans, SUVs, and family vehicles with verified inspection records.`}
              </p>
            </div>

            {/* Overview */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <h2 className="text-xs font-semibold text-slate-900 mb-3">Overview</h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Cars Listed</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {dealerListings.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Verified Listings</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {dealerListings.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Community Posts</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {dealerPosts.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Response Rate</dt>
                  <dd className="font-medium text-slate-900">
                    {dealer.avgResponseMinutes <= 60
                      ? 'Within 1 Hour'
                      : `~${dealer.avgResponseMinutes} mins`}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>

          {/* Right Tabbed Content Area */}
          <section className="flex-1 min-w-0 p-6 sm:p-7">
            {/* Listings / Community Tabs */}
            <div className="flex items-center gap-2 mb-6" role="tablist" aria-label="Dealer profile sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'listings'}
                onClick={() => setActiveTab('listings')}
                className={`h-9 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'listings'
                    ? 'bg-[#141414] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Listings
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'community'}
                onClick={() => setActiveTab('community')}
                className={`h-9 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'community'
                    ? 'bg-[#141414] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Community
              </button>
            </div>

            {activeTab === 'listings' ? (
              <div>
                {/* Header + Search Input */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                      <span className="font-mono tabular-nums">
                        {filteredDealerListings.length}
                      </span>{' '}
                      {filteredDealerListings.length === 1 ? 'Available Car' : 'Available Cars'} from{' '}
                      {dealer.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Browse all verified vehicles currently available from this dealership.
                    </p>
                  </div>

                  <div className="relative w-full sm:w-52 shrink-0">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setListingsPage(1);
                      }}
                      placeholder="Search Result here"
                      aria-label="Search dealer listings"
                      className="w-full h-9 pl-8 pr-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
                    />
                  </div>
                </div>

                {paginatedCars.length === 0 ? (
                  <div className="border border-slate-200 rounded-2xl p-10 text-center">
                    <p className="text-sm font-semibold text-slate-900">
                      No matching vehicles in this showroom
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try clearing your search keyword or browse all Marketplace listings.
                    </p>
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="mt-4 px-4 py-2 rounded-lg bg-[#1450E8] text-white text-xs font-semibold cursor-pointer"
                      >
                        Clear Search
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {/* 2-Column Flush-Top Vehicle Cards Matching image_f7f6c09a.png */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {paginatedCars.map((car) => {
                        const isSaved = savedIds.includes(car.id);
                        const isCompared = compareIds.includes(car.id);
                        return (
                          <article
                            key={car.id}
                            className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5"
                          >
                            <div className="relative aspect-[16/10] bg-slate-100 border-b border-slate-100">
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

                              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => toggleCompare(car.id)}
                                  aria-label={isCompared ? 'Remove from comparison' : 'Compare vehicle'}
                                  title={isCompared ? 'Remove from comparison' : 'Add to compare (up to 3)'}
                                  className={`h-8 px-2.5 rounded-full flex items-center gap-1 shadow-sm text-[11px] font-semibold transition-colors cursor-pointer ${
                                    isCompared
                                      ? 'bg-[#1450E8] text-white'
                                      : 'bg-white/95 text-slate-700 hover:text-[#1450E8]'
                                  }`}
                                >
                                  <ArrowLeftRight className="w-3 h-3" />
                                  <span>{isCompared ? 'Added' : 'Compare'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleSaved(car.id)}
                                  aria-label={isSaved ? 'Remove from saved' : 'Save vehicle'}
                                  className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
                                    isSaved
                                      ? 'bg-white text-rose-600'
                                      : 'bg-white/95 text-slate-600 hover:text-rose-600'
                                  }`}
                                >
                                  <Heart
                                    className="w-4 h-4"
                                    fill={isSaved ? 'currentColor' : 'none'}
                                  />
                                </button>
                              </div>
                            </div>

                            <div className="p-4 flex-1 flex flex-col justify-between">
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openCarDetail(car.id)}
                                    className="text-left min-w-0 cursor-pointer"
                                  >
                                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 hover:text-[#1450E8] truncate">
                                      {car.model} {car.year}
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5">{car.make}</p>
                                  </button>

                                  <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 shrink-0">
                                    {formatNaira(car.priceNgn)}
                                  </p>
                                </div>

                                <p className="mt-2.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                                  {car.description}
                                </p>
                              </div>

                              <div className="mt-4 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-7 h-7 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs font-semibold text-slate-900 truncate">
                                        {dealer.name}
                                      </span>
                                      <BadgeCheck className="w-3.5 h-3.5 text-[#1450E8] shrink-0" />
                                    </div>
                                    <p className="text-[11px] text-slate-400 truncate">
                                      {car.location}
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => openCarDetail(car.id)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800 shrink-0 cursor-pointer whitespace-nowrap"
                                >
                                  View Car
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* Pagination Bar */}
                    <div className="mt-8 flex items-center justify-between gap-4">
                      <button
                        type="button"
                        disabled={safeListingsPage <= 1}
                        onClick={() => setListingsPage((p) => Math.max(1, p - 1))}
                        className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalListingsPages }).map((_, idx) => {
                          const pageNum = idx + 1;
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => setListingsPage(pageNum)}
                              className={`w-8 h-8 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                                pageNum === safeListingsPage
                                  ? 'bg-slate-100 text-slate-900 font-semibold'
                                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={safeListingsPage >= totalListingsPages}
                        onClick={() =>
                          setListingsPage((p) => Math.min(totalListingsPages, p + 1))
                        }
                        className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div>
                {/* Community Tab Header Matching image_7d82279d.png */}
                <div className="mb-6">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    Updates from {dealer.name}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Stay updated with announcements directly from this verified dealership.
                  </p>
                </div>

                {paginatedPosts.length === 0 ? (
                  <div className="border border-slate-200 rounded-2xl p-10 text-center">
                    <p className="text-sm font-semibold text-slate-900">
                      No community updates yet from {dealer.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Explore general buyer & dealer discussions in the Community Hub.
                    </p>
                    <button
                      type="button"
                      onClick={() => setView('community')}
                      className="mt-4 px-4 py-2 rounded-lg bg-[#1450E8] text-white text-xs font-semibold cursor-pointer"
                    >
                      Open Community Feed
                    </button>
                  </div>
                ) : (
                  <>
                    {/* 2-Column Dark Overlay Photo Post Cards Matching image_7d82279d.png */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {paginatedPosts.map((post) => {
                        const cardPhoto = post.imageUrl ?? fallbackPhotoUrl;
                        const totalCommentCount = post.comments.reduce(
                          (sum, c) => sum + 1 + (c.replies?.length ?? 0),
                          0
                        );

                        return (
                          <article key={post.id} className="flex flex-col">
                            <button
                              type="button"
                              onClick={() => openCommunityPost(post.id, dealer.id)}
                              className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-slate-900 text-white text-left cursor-pointer"
                            >
                              <img
                                src={cardPhoto}
                                alt={post.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15" />

                              <div className="absolute inset-x-0 bottom-0 p-5">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-slate-950/90 border border-white/25 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                    {initials}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1">
                                      <span className="text-xs font-semibold text-white truncate">
                                        {dealer.name}
                                      </span>
                                      <BadgeCheck className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                                    </div>
                                    <p className="text-[11px] text-white/75 truncate">
                                      {dealer.city} • {formatRelativeDate(post.createdAt)}
                                    </p>
                                  </div>
                                </div>

                                <p className="mt-3 text-xs text-white/95 leading-relaxed line-clamp-4">
                                  {post.body}
                                </p>
                              </div>
                            </button>

                            {/* Likes & Comments Bar Below Card */}
                            <div className="mt-2.5 px-1 flex items-center gap-5 text-xs text-slate-600">
                              <button
                                type="button"
                                onClick={() => togglePostLike(post.id)}
                                className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900 cursor-pointer"
                              >
                                <Heart
                                  className={`w-4 h-4 ${
                                    post.likedByMe ? 'text-rose-500' : 'text-slate-400'
                                  }`}
                                  fill={post.likedByMe ? 'currentColor' : 'none'}
                                />
                                <span className="font-mono tabular-nums">{post.likes} Likes</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => openCommunityPost(post.id, dealer.id)}
                                className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                <MessageCircle className="w-4 h-4 text-slate-500" />
                                <span className="font-mono tabular-nums">
                                  {totalCommentCount}{' '}
                                  {totalCommentCount === 1 ? 'Comment' : 'Comments'}
                                </span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {/* Pagination Bar */}
                    <div className="mt-8 flex items-center justify-between gap-4">
                      <button
                        type="button"
                        disabled={safeCommunityPage <= 1}
                        onClick={() => setCommunityPage((p) => Math.max(1, p - 1))}
                        className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalCommunityPages }).map((_, idx) => {
                          const pageNum = idx + 1;
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => setCommunityPage(pageNum)}
                              className={`w-8 h-8 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                                pageNum === safeCommunityPage
                                  ? 'bg-slate-100 text-slate-900 font-semibold'
                                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={safeCommunityPage >= totalCommunityPages}
                        onClick={() =>
                          setCommunityPage((p) => Math.min(totalCommunityPages, p + 1))
                        }
                        className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
