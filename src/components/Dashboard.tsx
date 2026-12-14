import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowUpRight,
  Bookmark,
  Car,
  Check,
  CheckCircle2,
  Edit3,
  Headphones,
  Heart,
  ImagePlus,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMileage, formatNaira, formatRelativeDate } from '../utils/formatters';
import { VehicleVisual } from './VehicleVisual';
import type { DashboardTab, ListingStatus } from '../types/marketplace';

export function Dashboard() {
  const {
    dashboardTab,
    setDashboardTab,
    listings,
    publicListings,
    dealers,
    dealerVerifications,
    getDealerById,
    savedIds,
    toggleSaved,
    compareIds,
    toggleCompare,
    savedSearches,
    applySavedSearch,
    deleteSavedSearch,
    openCarDetail,
    openBuyerProfile,
    openDealerProfile,
    updateListingStatus,
    updateListingPrice,
    toggleListingFeatured,
    deleteListing,
    threads,
    activeThreadId,
    setActiveThreadId,
    replyInThread,
    respondToOffer,
    markThreadRead,
    markDealerUnavailable,
    recordBuyerUpload,
    accountUser,
    isSuperAdmin,
    setView,
  } = useMarketplace();

  const [listingFilter, setListingFilter] = useState<'all' | ListingStatus>('all');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyAsRole, setReplyAsRole] = useState<'buyer' | 'dealer'>(
    accountUser?.role === 'buyer' ? 'buyer' : 'dealer'
  );
  const [attachedListingId, setAttachedListingId] = useState<string | null>(null);
  const [attachPickerOpen, setAttachPickerOpen] = useState(false);
  const [attachSearch, setAttachSearch] = useState('');
  const attachPickerRef = useRef<HTMLDivElement | null>(null);
  const chatPhotoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (accountUser?.role === 'buyer') {
      setReplyAsRole('buyer');
    } else if (accountUser?.role === 'dealer') {
      setReplyAsRole('dealer');
    }
  }, [accountUser?.role]);

  useEffect(() => {
    if (!attachPickerOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (attachPickerRef.current && !attachPickerRef.current.contains(event.target as Node)) {
        setAttachPickerOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAttachPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [attachPickerOpen]);

  const savedCars = listings.filter((car) => savedIds.includes(car.id));
  const activeDealerId = accountUser?.dealerId;
  const myListings = listings.filter(
    (car) => car.isOwnListing || (Boolean(activeDealerId) && car.dealerId === activeDealerId)
  );
  const filteredMyListings =
    listingFilter === 'all' ? myListings : myListings.filter((l) => l.status === listingFilter);

  const activeCount = myListings.filter((l) => l.status === 'active').length;
  const soldCount = myListings.filter((l) => l.status === 'sold').length;
  const totalViews = myListings.reduce((sum, l) => sum + l.views, 0);
  const totalInquiries = myListings.reduce((sum, l) => sum + l.inquiries, 0);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];
  const activeThreadCar = activeThread
    ? listings.find((l) => l.id === activeThread.listingId)
    : undefined;
  const activeThreadDealer = activeThread ? getDealerById(activeThread.dealerId) : undefined;
  const pendingAttachment = attachedListingId
    ? listings.find((l) => l.id === attachedListingId)
    : undefined;

  const attachableCars = useMemo(() => {
    const q = attachSearch.trim().toLowerCase();
    return publicListings
      .filter((car) => car.status === 'active')
      .filter((car) => {
        if (!q) return true;
        return (
          `${car.year} ${car.make} ${car.model} ${car.trim} ${car.city}`
            .toLowerCase()
            .includes(q)
        );
      })
      .sort((a, b) => {
        if (activeThread && a.dealerId === activeThread.dealerId && b.dealerId !== activeThread.dealerId) {
          return -1;
        }
        if (activeThread && b.dealerId === activeThread.dealerId && a.dealerId !== activeThread.dealerId) {
          return 1;
        }
        return 0;
      });
  }, [publicListings, attachSearch, activeThread]);

  const isDealer = accountUser?.role === 'dealer';
  const primaryDealer = accountUser?.dealerId ? getDealerById(accountUser.dealerId) : undefined;

  useEffect(() => {
    if (!isDealer && (dashboardTab === 'listings' || dashboardTab === 'verification')) {
      setDashboardTab('saved');
    }
  }, [isDealer, dashboardTab, setDashboardTab]);

  const tabs: { id: DashboardTab; label: string; count?: number }[] = isDealer
    ? [
        { id: 'saved', label: 'Saved Cars', count: savedCars.length },
        { id: 'listings', label: 'My Listings', count: myListings.length },
        { id: 'messages', label: 'Messages & Offers', count: threads.length },
        { id: 'verification', label: 'Verification & Rank' },
      ]
    : [
        { id: 'saved', label: 'Saved Cars', count: savedCars.length },
        { id: 'messages', label: 'Messages & Offers', count: threads.length },
      ];

  const handleSavePrice = (carId: string) => {
    const val = Number(priceDraft);
    if (val >= 500000) {
      updateListingPrice(carId, val);
    }
    setEditingPriceId(null);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || (!replyText.trim() && !attachedListingId)) return;
    replyInThread(activeThread.id, replyText, replyAsRole, attachedListingId ?? undefined);
    setReplyText('');
    setAttachedListingId(null);
    setAttachPickerOpen(false);
    setAttachSearch('');
  };

  const handleChatPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeThread) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void recordBuyerUpload({
          source: 'chat_attachment',
          relatedId: activeThread.id,
          title: `Chat upload for ${activeThread.buyerName}`,
          fileName: file.name,
          fileType: file.type || 'image/jpeg',
          fileUrl: reader.result.slice(0, 220000),
        });
        replyInThread(
          activeThread.id,
          `[Uploaded photo attachment: ${file.name}]`,
          replyAsRole
        );
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const activeDealerVerification = primaryDealer
    ? dealerVerifications.find((v) => v.dealerId === primaryDealer.id)
    : undefined;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-16">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {isDealer ? 'Account & Seller Hub' : 'Saved Cars & Messages'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isDealer
              ? 'Manage saved vehicles, active inventory, direct buyer chats, and dealer verification.'
              : 'Access your shortlisted cars, saved searches, and direct dealer conversations.'}
          </p>
        </div>

        {isDealer && (
          <button
            type="button"
            onClick={() => setView('create')}
            className="h-11 px-4 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Listing</span>
          </button>
        )}
      </div>

      {/* Segmented Dashboard Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto mb-8">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setDashboardTab(tab.id)}
            className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              dashboardTab === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-400">
                ({tab.count})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: SAVED CARS & SAVED SEARCHES */}
      {dashboardTab === 'saved' && (
        <div className="space-y-8">
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">Saved Vehicles</h2>
              <button
                type="button"
                onClick={() => setView('marketplace')}
                className="text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
              >
                Browse more cars
              </button>
            </div>

            {savedCars.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <Heart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-900">No saved cars yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Tap the heart icon on any listing to build your shortlist.
                </p>
                <button
                  type="button"
                  onClick={() => setView('marketplace')}
                  className="mt-4 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                >
                  Explore Marketplace
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedCars.map((car) => (
                  <article
                    key={car.id}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => openCarDetail(car.id)}
                      className="aspect-[4/3] bg-slate-100 block w-full cursor-pointer"
                    >
                      <VehicleVisual
                        slide={car.media[0]}
                        title={`${car.year} ${car.make} ${car.model}`}
                        bodyType={car.bodyType}
                        colorHex={car.exteriorHex}
                      />
                    </button>
                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() => openCarDetail(car.id)}
                          className="text-left cursor-pointer"
                        >
                          <p className="text-xs text-slate-500">{car.make}</p>
                          <h3 className="text-base font-semibold text-slate-900 hover:text-[#1E40AF]">
                            {car.year} {car.model} {car.trim}
                          </h3>
                        </button>
                        <p className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900">
                          {formatNaira(car.priceNgn)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                          {formatMileage(car.mileageKm)} · {car.location}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openCarDetail(car.id)}
                            className="text-xs font-semibold text-[#1E40AF] hover:underline cursor-pointer"
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(car.id)}
                            className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                              compareIds.includes(car.id)
                                ? 'text-[#1450E8]'
                                : 'text-slate-600 hover:text-[#1450E8]'
                            }`}
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            <span>{compareIds.includes(car.id) ? 'Comparing' : 'Compare'}</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSaved(car.id)}
                          className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Saved Search Presets</h2>
            {savedSearches.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-500">
                Save any filter combination on the Marketplace to jump back to it quickly.
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
                {savedSearches.map((search) => (
                  <div
                    key={search.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <Bookmark className="w-4 h-4 text-[#1E40AF] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{search.label}</p>
                        <p className="text-xs text-slate-500">
                          Saved {formatRelativeDate(search.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => applySavedSearch(search)}
                        className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#1E40AF] text-xs font-semibold hover:bg-blue-100 cursor-pointer"
                      >
                        Run Search
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSavedSearch(search.id)}
                        aria-label="Delete saved search"
                        className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: SELLER INVENTORY */}
      {dashboardTab === 'listings' && (
        <div className="space-y-6">
          {/* Seller KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Listings', value: activeCount },
              { label: 'Sold Vehicles', value: soldCount },
              { label: 'Total Views', value: totalViews },
              { label: 'Qualified Leads', value: totalInquiries },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-5">
                <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'active', 'sold'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setListingFilter(status)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                    listingFilter === status
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredMyListings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="text-sm font-semibold text-slate-900">No listings in this view</p>
              <button
                type="button"
                onClick={() => setView('create')}
                className="mt-4 px-4 py-2 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
              >
                List a Vehicle
              </button>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
              {filteredMyListings.map((car) => (
                <div
                  key={car.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <button
                      type="button"
                      onClick={() => openCarDetail(car.id)}
                      className="w-28 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 shrink-0 cursor-pointer"
                    >
                      <VehicleVisual
                        slide={car.media[0]}
                        title={car.model}
                        bodyType={car.bodyType}
                        colorHex={car.exteriorHex}
                      />
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={`font-semibold ${
                            car.status === 'active' ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {car.status === 'active'
                            ? 'Active'
                            : car.status === 'pending_review'
                            ? 'Pending Review'
                            : 'Sold'}
                        </span>
                        {car.moderationStatus && car.moderationStatus !== 'APPROVED' && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${
                              car.moderationStatus === 'REJECTED' ||
                              car.moderationStatus === 'SUSPENDED'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {car.moderationStatus.replace('_', ' ')}
                          </span>
                        )}
                        <span className="text-slate-300">·</span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {car.views} views · {car.inquiries} leads
                        </span>
                      </div>
                      {car.moderationReason && car.moderationStatus !== 'APPROVED' && (
                        <p className="mt-1 text-[11px] text-amber-800">
                          Moderation note: {car.moderationReason}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => openCarDetail(car.id)}
                        className="mt-0.5 text-base font-semibold text-slate-900 hover:text-[#1E40AF] truncate block text-left cursor-pointer"
                      >
                        {car.year} {car.make} {car.model} {car.trim}
                      </button>

                      {editingPriceId === car.id ? (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="number"
                            value={priceDraft}
                            onChange={(e) => setPriceDraft(e.target.value)}
                            className="w-40 h-9 px-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePrice(car.id)}
                            className="h-9 px-3 rounded-lg bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPriceId(null)}
                            className="h-9 px-2.5 rounded-lg border border-slate-200 text-xs text-slate-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                            {formatNaira(car.priceNgn)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPriceId(car.id);
                              setPriceDraft(String(car.priceNgn));
                            }}
                            aria-label="Edit price"
                            className="text-slate-400 hover:text-[#1E40AF] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleListingFeatured(car.id)}
                      className={`h-9 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                        car.featured
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {car.featured ? 'Featured' : 'Boost'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateListingStatus(car.id, car.status === 'active' ? 'sold' : 'active')
                      }
                      className={`h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                        car.status === 'active'
                          ? 'bg-slate-900 text-white hover:bg-slate-800'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {car.status === 'active' ? 'Mark as Sold' : 'Relist Active'}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteListing(car.id)}
                      aria-label="Delete listing"
                      className="h-9 w-9 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: IN-APP MESSAGES & OFFERS */}
      {dashboardTab === 'messages' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
          {/* Thread List */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100">
            <div className="p-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-slate-900">In-App Conversations</h2>
              <p className="text-xs text-slate-500">Logged buyer & dealer inquiries</p>
            </div>
            {threads.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">
                No conversations yet. Open any vehicle and click Contact Seller In-App.
              </div>
            ) : (
              threads.map((thread) => {
                const car = listings.find((l) => l.id === thread.listingId);
                const lastMsg = thread.messages[thread.messages.length - 1];
                const isSelected = activeThread?.id === thread.id;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => {
                      setActiveThreadId(thread.id);
                      markThreadRead(thread.id);
                      setAttachPickerOpen(false);
                    }}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {thread.buyerName}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatRelativeDate(thread.updatedAt)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#1E40AF] mt-0.5 truncate">
                      {car ? `${car.year} ${car.make} ${car.model}` : 'Vehicle Inquiry'}
                    </p>
                    {lastMsg && (
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        {lastMsg.text || (lastMsg.attachedListingId ? 'Shared a car listing' : '')}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Active Chat Pane */}
          <div className="lg:col-span-8 flex flex-col">
            {activeThread ? (
              <>
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openBuyerProfile(activeThread.buyerName)}
                        className="hover:text-[#1450E8] hover:underline cursor-pointer"
                      >
                        {activeThread.buyerName}
                      </button>
                      <span className="text-slate-400">↔</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeThreadDealer) openDealerProfile(activeThreadDealer.id);
                        }}
                        className="hover:text-[#1450E8] hover:underline cursor-pointer"
                      >
                        {activeThreadDealer?.name ?? 'Dealer'}
                      </button>
                    </h3>
                    {activeThreadCar && (
                      <button
                        type="button"
                        onClick={() => openCarDetail(activeThreadCar.id)}
                        className="text-xs text-[#1E40AF] hover:underline cursor-pointer"
                      >
                        {activeThreadCar.year} {activeThreadCar.make} {activeThreadCar.model} ·{' '}
                        {formatNaira(activeThreadCar.priceNgn)}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void markDealerUnavailable(
                          activeThread.id,
                          !activeThread.dealerUnavailable
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                        activeThread.dealerUnavailable
                          ? 'bg-zinc-950 border-zinc-950 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5" />
                      <span>
                        {activeThread.dealerUnavailable
                          ? 'KARVO Support Active'
                          : 'Dealer Unavailable?'}
                      </span>
                    </button>

                    {isSuperAdmin && (
                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
                        <span className="px-2 text-slate-500">Reply as:</span>
                        {(['dealer', 'buyer'] as const).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setReplyAsRole(role)}
                            className={`px-2.5 py-1 rounded-md font-medium capitalize cursor-pointer ${
                              replyAsRole === role
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600'
                            }`}
                          >
                            {role}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {(activeThread.dealerUnavailable ||
                  (activeThread.supportStatus && activeThread.supportStatus !== 'none')) && (
                  <div className="px-4 py-2.5 bg-zinc-950 text-white text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Headphones className="w-4 h-4 shrink-0" />
                      <span>
                        <strong>KARVO Support Assisting</strong> —{' '}
                        {activeThread.assignedAgentName
                          ? `Agent ${activeThread.assignedAgentName} is responding while the dealer is unavailable.`
                          : 'Your request is routed to KARVO Support while the dealer is unavailable.'}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px] uppercase">
                      {activeThread.supportStatus ?? 'open'}
                    </span>
                  </div>
                )}

                <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[380px] bg-slate-50/50">
                  {activeThread.messages.map((msg) => {
                    const isSupportMsg =
                      Boolean(msg.isKarvoSupport) ||
                      msg.senderRole === 'support_agent' ||
                      msg.senderRole === 'super_admin_support';
                    const isDealer = msg.senderRole === 'dealer' || isSupportMsg;
                    const attachedCar = msg.attachedListingId
                      ? listings.find((l) => l.id === msg.attachedListingId)
                      : undefined;

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isDealer ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm ${
                            isSupportMsg
                              ? 'bg-zinc-950 text-white border border-zinc-800'
                              : isDealer
                              ? 'bg-[#1E40AF] text-white'
                              : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {isSupportMsg && (
                              <span className="px-1.5 py-0.5 rounded bg-white text-zinc-950 text-[10px] font-bold uppercase tracking-wide">
                                KARVO Support
                              </span>
                            )}
                            <p className="text-[11px] opacity-75">
                              {msg.senderName} · {formatRelativeDate(msg.timestamp)}
                            </p>
                          </div>

                          {msg.text && <p className="leading-relaxed">{msg.text}</p>}

                          {attachedCar && (
                            <button
                              type="button"
                              onClick={() => openCarDetail(attachedCar.id)}
                              className={`${
                                msg.text ? 'mt-2.5' : 'mt-1'
                              } w-full text-left rounded-xl p-2.5 border flex items-center gap-3 transition-colors cursor-pointer ${
                                isDealer
                                  ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                                  : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900'
                              }`}
                            >
                              <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                                <VehicleVisual
                                  slide={attachedCar.media[0]}
                                  title={`${attachedCar.year} ${attachedCar.make} ${attachedCar.model}`}
                                  bodyType={attachedCar.bodyType}
                                  colorHex={attachedCar.exteriorHex}
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold truncate">
                                  {attachedCar.year} {attachedCar.make} {attachedCar.model}
                                </p>
                                <p
                                  className={`text-xs font-bold font-mono tabular-nums mt-0.5 ${
                                    isDealer ? 'text-white' : 'text-[#1450E8]'
                                  }`}
                                >
                                  {formatNaira(attachedCar.priceNgn)}
                                </p>
                                <p
                                  className={`text-[10px] truncate mt-0.5 ${
                                    isDealer ? 'text-white/75' : 'text-slate-500'
                                  }`}
                                >
                                  {formatMileage(attachedCar.mileageKm)} · {attachedCar.city}
                                </p>
                              </div>
                              <ArrowUpRight
                                className={`w-4 h-4 shrink-0 ${
                                  isDealer ? 'text-white/80' : 'text-slate-400'
                                }`}
                              />
                            </button>
                          )}

                          {msg.offerAmountNgn && (
                            <div
                              className={`mt-2.5 pt-2.5 border-t ${
                                isDealer ? 'border-white/20' : 'border-slate-200'
                              }`}
                            >
                              <p className="text-xs font-mono font-semibold tabular-nums">
                                Formal Offer: {formatNaira(msg.offerAmountNgn)} ·{' '}
                                <span className="capitalize">
                                  {msg.offerStatus ?? 'pending'}
                                </span>
                              </p>
                              {msg.offerStatus === 'pending' && (
                                <div className="mt-2 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      respondToOffer(activeThread.id, msg.id, 'accepted')
                                    }
                                    className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Accept Offer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      respondToOffer(activeThread.id, msg.id, 'declined')
                                    }
                                    className="px-2.5 py-1 rounded-md bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Chat Composer with Car Listing Attachment Picker */}
                <div ref={attachPickerRef} className="relative border-t border-slate-200 bg-white">
                  {attachPickerOpen && (
                    <div
                      role="dialog"
                      aria-label="Attach car listing"
                      className="absolute left-3 right-3 sm:right-auto sm:w-[380px] bottom-full mb-2 bg-white border border-slate-200 rounded-2xl shadow-[0_16px_42px_rgba(15,23,42,0.14)] overflow-hidden z-30"
                    >
                      <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                          <Car className="w-4 h-4 text-[#1450E8]" />
                          <span>Attach a Car Listing</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAttachPickerOpen(false)}
                          aria-label="Close car listing picker"
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="p-2.5 border-b border-slate-100">
                        <div className="relative flex items-center">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                          <input
                            type="text"
                            value={attachSearch}
                            onChange={(e) => setAttachSearch(e.target.value)}
                            placeholder="Search by make, model, or city..."
                            className="w-full h-9 pl-8 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#1450E8]"
                          />
                        </div>
                      </div>

                      <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                        {attachableCars.length === 0 ? (
                          <p className="p-4 text-xs text-slate-500 text-center">
                            No matching active listings found.
                          </p>
                        ) : (
                          attachableCars.map((car) => {
                            const selected = attachedListingId === car.id;
                            return (
                              <button
                                key={car.id}
                                type="button"
                                onClick={() => {
                                  setAttachedListingId(car.id);
                                  setAttachPickerOpen(false);
                                }}
                                className={`w-full p-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                                  selected ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                                }`}
                              >
                                <div className="w-14 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                  <VehicleVisual
                                    slide={car.media[0]}
                                    title={`${car.year} ${car.make} ${car.model}`}
                                    bodyType={car.bodyType}
                                    colorHex={car.exteriorHex}
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-slate-900 truncate">
                                    {car.year} {car.make} {car.model} {car.trim}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {car.city} ·{' '}
                                    <span className="font-mono font-semibold text-[#1450E8] tabular-nums">
                                      {formatNaira(car.priceNgn)}
                                    </span>
                                  </p>
                                </div>
                                {selected && (
                                  <Check className="w-4 h-4 text-[#1450E8] shrink-0" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {pendingAttachment && (
                    <div className="px-3 sm:px-4 pt-3">
                      <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-9 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                            <VehicleVisual
                              slide={pendingAttachment.media[0]}
                              title={`${pendingAttachment.year} ${pendingAttachment.make} ${pendingAttachment.model}`}
                              bodyType={pendingAttachment.bodyType}
                              colorHex={pendingAttachment.exteriorHex}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {pendingAttachment.year} {pendingAttachment.make}{' '}
                              {pendingAttachment.model}
                            </p>
                            <p className="text-[11px] font-mono font-semibold text-[#1450E8] tabular-nums">
                              {formatNaira(pendingAttachment.priceNgn)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAttachedListingId(null)}
                          aria-label="Remove attached car listing"
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  <form
                    onSubmit={handleSendReply}
                    className="p-3 sm:p-4 flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setAttachPickerOpen((prev) => !prev)}
                      aria-expanded={attachPickerOpen}
                      aria-label="Attach car listing"
                      title="Attach car listing"
                      className={`h-11 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                        attachPickerOpen || attachedListingId
                          ? 'bg-[#EFF6FF] border-[#1450E8] text-[#1450E8]'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Paperclip className="w-4 h-4" />
                      <span className="hidden sm:inline">Attach Car</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => chatPhotoInputRef.current?.click()}
                      aria-label="Attach photo or document"
                      title="Upload photo or inspection document"
                      className="h-11 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span className="hidden md:inline">Photo</span>
                    </button>
                    <input
                      ref={chatPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleChatPhotoUpload}
                      className="hidden"
                    />

                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={
                        pendingAttachment
                          ? `Add a note about ${pendingAttachment.year} ${pendingAttachment.model}...`
                          : `Message as ${replyAsRole}...`
                      }
                      className="flex-1 h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:border-[#1E40AF]"
                    />

                    <button
                      type="submit"
                      disabled={!replyText.trim() && !attachedListingId}
                      className="h-11 px-4 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                <MessageSquare className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-sm font-medium text-slate-600">Select a conversation</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: DEALER VERIFICATION & RANKING */}
      {dashboardTab === 'verification' && !primaryDealer && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <p className="text-base font-semibold text-slate-900">
            No dealership profile linked to this account yet
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Register as a Verified Dealer via the Nigerian KYC flow to track verification status.
          </p>
        </div>
      )}
      {dashboardTab === 'verification' && primaryDealer && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    primaryDealer.verified ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {primaryDealer.verified ? (
                    <ShieldCheck className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  <span>
                    {primaryDealer.verified
                      ? 'KYC Verified by KARVO Super Admin'
                      : `KYC Status: ${
                          activeDealerVerification?.status ?? primaryDealer.status ?? 'PENDING'
                        }`}
                  </span>
                </div>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{primaryDealer.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{primaryDealer.location}</p>
              </div>
              <span className="text-xs font-mono font-semibold text-[#1E40AF]">
                {primaryDealer.planTier}
              </span>
            </div>

            {activeDealerVerification?.requestedAdditionalDocs && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <p className="font-semibold">Additional Documentation Requested by Super Admin:</p>
                <p className="mt-0.5">{activeDealerVerification.requestedAdditionalDocs}</p>
              </div>
            )}

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {[
                {
                  title: 'CAC Business Registration',
                  detail: accountUser?.dealerKyc
                    ? `${accountUser.dealerKyc.cacNumber} (${accountUser.dealerKyc.cacType}) · ${
                        accountUser.dealerKyc.cacDocName || 'Certificate verified'
                      }`
                    : `Certificate ${primaryDealer.cacNumber} manually reviewed`,
                  verified: primaryDealer.businessProofVerified,
                },
                {
                  title: 'Director NIN & Government ID (NIMC)',
                  detail: accountUser?.dealerKyc
                    ? `${accountUser.dealerKyc.directorName} · NIN •••••••${accountUser.dealerKyc.nin.slice(
                        -4
                      )} · ${accountUser.dealerKyc.govIdType}`
                    : 'NIN / International Passport match confirmed',
                  verified: primaryDealer.idVerified,
                },
                {
                  title: 'Showroom Address & Utility Proof',
                  detail: accountUser?.dealerKyc
                    ? `${accountUser.dealerKyc.showroomAddress}, ${accountUser.dealerKyc.city}, ${accountUser.dealerKyc.state}`
                    : primaryDealer.location,
                  verified: true,
                },
                {
                  title: 'FIRS TIN & SCUML (EFCC DNFBP)',
                  detail: accountUser?.dealerKyc
                    ? `${
                        accountUser.dealerKyc.tin
                          ? `TIN ${accountUser.dealerKyc.tin}`
                          : 'TIN optional'
                      } · ${
                        accountUser.dealerKyc.scumlNumber
                          ? `SCUML ${accountUser.dealerKyc.scumlNumber}`
                          : 'AML Compliance Attested'
                      }`
                    : 'FIRS Tax ID & EFCC SCUML DNFBP compliance on file',
                  verified: true,
                },
                {
                  title: 'Nigerian Phone & Email OTP Auth',
                  detail: accountUser?.dealerKyc
                    ? `${accountUser.dealerKyc.phone} · ${accountUser.email}`
                    : 'Primary showroom hotline verified',
                  verified: primaryDealer.phoneVerified,
                },
              ].map((doc) => (
                <div key={doc.title} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{doc.title}</p>
                    <p className="text-xs text-slate-500 truncate">{doc.detail}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{doc.verified ? 'Verified' : 'Pending'}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">Earned Dealer Ranking</h3>
                <Trophy className="w-5 h-5 text-[#F59E0B]" />
              </div>
              <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900">
                #{primaryDealer.rank}{' '}
                <span className="text-sm font-sans font-normal text-slate-500">
                  across Karvo Automobile
                </span>
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Closed Sales</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {primaryDealer.closedSales} cars
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Avg Chat Response</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {primaryDealer.avgResponseMinutes} mins
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Buyer Rating</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {primaryDealer.rating.toFixed(1)} / 5.0
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-xs text-slate-600 space-y-2">
              <p className="text-sm font-semibold text-slate-900">Marketplace Commercial Terms</p>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Sale Commission</span>
                <span className="font-mono font-semibold text-slate-900">1–3%</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span>Onboarding Verification Fee</span>
                <span className="font-mono font-semibold text-slate-900">₦5k–20k</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Qualified Lead Protection</span>
                <span className="font-medium text-slate-900 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Active
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
