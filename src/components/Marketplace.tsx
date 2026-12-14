import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatNaira } from '../utils/formatters';
import { filterAndSortListings, inferUsageCondition } from '../utils/filterListings';
import { VehicleVisual } from './VehicleVisual';
import type {
  BodyType,
  CarListing,
  FuelType,
  MarketplaceFilters,
  TransmissionType,
} from '../types/marketplace';

const CITIES = ['Lagos', 'Abuja', 'Port Harcourt', 'Ibadan', 'Warri', 'Kano'];

const QUICK_MAKES = [
  { label: 'Mercedes Benz Cars', make: 'Mercedes-Benz' },
  { label: 'Toyota Cars', make: 'Toyota' },
  { label: 'Honda Cars', make: 'Honda' },
  { label: 'Lexus Cars', make: 'Lexus' },
];

const BUDGET_PRESETS = [
  { label: 'Any Budget', min: '', max: '' },
  { label: 'Under ₦25,000,000', min: '', max: '25000000' },
  { label: '₦25M – ₦45M', min: '25000000', max: '45000000' },
  { label: '₦45M – ₦75M', min: '45000000', max: '75000000' },
  { label: '₦75,000,000+', min: '75000000', max: '' },
];

const PAGE_SIZE = 6;

type OpenMenu = 'hero' | 'priceSort' | 'location' | 'condition' | 'budget' | null;

export function Marketplace() {
  const {
    listings,
    dealers,
    getDealerById,
    filters,
    setFilters,
    resetFilters,
    filteredListings,
    savedIds,
    toggleSaved,
    compareIds,
    toggleCompare,
    openCarDetail,
    openDealerProfile,
    saveCurrentSearch,
    sendMessageOrOffer,
    setDashboardTab,
    setView,
  } = useMarketplace();

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [draftFilters, setDraftFilters] = useState<MarketplaceFilters>(filters);
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [matchModalOpen, setMatchModalOpen] = useState(false);
  const [matchResults, setMatchResults] = useState<CarListing[]>([]);
  const [matchIndex, setMatchIndex] = useState(0);
  const [matchSlideIndex, setMatchSlideIndex] = useState(0);
  const [quickChatOpen, setQuickChatOpen] = useState(false);
  const [quickChatText, setQuickChatText] = useState('');

  const heroSearchRef = useRef<HTMLDivElement | null>(null);
  const filterRowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inHero = heroSearchRef.current?.contains(target);
      const inFilters = filterRowRef.current?.contains(target);
      if (!inHero && !inFilters) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setShowAdvanced(false);
        setMatchModalOpen(false);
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
    setCurrentPage(1);
  }, [filters]);

  const openAdvancedDrawer = () => {
    setDraftFilters(filters);
    setOpenMenu(null);
    setShowAdvanced(true);
  };

  const makes = useMemo(() => {
    const set = new Set(listings.map((c) => c.make));
    return ['All', ...Array.from(set).sort()];
  }, [listings]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.make !== 'All') count++;
    if (filters.bodyType !== 'All') count++;
    if (filters.model.trim()) count++;
    if (filters.yearMin) count++;
    if (filters.yearMax) count++;
    if (filters.priceMin) count++;
    if (filters.priceMax) count++;
    if (filters.maxMileage) count++;
    if (filters.transmission !== 'All') count++;
    if (filters.transmissions.length > 0) count++;
    if (filters.fuelTypes.length > 0) count++;
    if (filters.usageConditions.length > 0) count++;
    if (filters.verifiedOnly) count++;
    if (filters.location !== 'All') count++;
    if (filters.locations.length > 0) count++;
    if (filters.condition !== 'All') count++;
    if (filters.dealerId !== 'All') count++;
    return count;
  }, [filters]);

  const selectedDealer = filters.dealerId !== 'All' ? getDealerById(filters.dealerId) : undefined;

  const totalPages = Math.max(1, Math.ceil(filteredListings.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedListings = filteredListings.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const visibleCities = CITIES.filter((c) =>
    c.toLowerCase().includes(locationQuery.trim().toLowerCase())
  );

  const toggleCityFilter = (city: string) => {
    setFilters((prev) => {
      const exists = prev.locations.includes(city);
      const next = exists
        ? prev.locations.filter((item) => item !== city)
        : [...prev.locations, city];
      return { ...prev, location: 'All', locations: next };
    });
  };

  const activeBudgetLabel = useMemo(() => {
    const match = BUDGET_PRESETS.find(
      (b) => b.min === filters.priceMin && b.max === filters.priceMax
    );
    return match && match.label !== 'Any Budget' ? match.label : 'Budget Range';
  }, [filters.priceMin, filters.priceMax]);

  const activeConditionLabel = useMemo(() => {
    switch (filters.condition) {
      case 'A+':
        return 'Grade A+';
      case 'A':
        return 'Grade A & Above';
      case 'accident_free':
        return 'Accident-Free';
      case 'customs_cleared':
        return 'Customs Cleared';
      default:
        return 'Condition';
    }
  }, [filters.condition]);

  const priceSortLabel = filters.sortBy === 'price_desc' ? 'Highest Price' : 'Lowest Price';
  const isPriceSortActive = filters.sortBy === 'price_asc' || filters.sortBy === 'price_desc';

  return (
    <main className="bg-white min-h-[75vh]">
      {/* Centered Marketplace Hero */}
      <section className="pt-12 sm:pt-16 pb-10 px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full border border-[#1450E8]/35 bg-[#EFF6FF] text-[#1450E8] text-xs font-medium">
            Marketplace
          </span>

          <h1 className="mt-5 text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
            Find Verified Cars
            <br />
            Across Nigeria
          </h1>

          <p className="mt-3.5 text-sm sm:text-base text-slate-500 max-w-lg mx-auto leading-relaxed">
            Browse thousands of cars from verified dealerships across Nigeria. Filter by brand,
            budget, location, and vehicle type to find the perfect match.
          </p>

          {/* Centered Hero Search Bar (Dropdown displays ONLY when clicked/focused) */}
          <div ref={heroSearchRef} className="mt-8 max-w-[430px] mx-auto relative text-left">
            <div
              onClick={() => setOpenMenu('hero')}
              className="flex items-center px-3.5 h-11 bg-white border border-slate-200 rounded-xl shadow-[0_8px_24px_rgba(15,23,42,0.05)] focus-within:border-[#1450E8] focus-within:ring-2 focus-within:ring-[#1450E8]/15 transition-all"
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
              <input
                type="text"
                value={filters.query}
                onFocus={() => setOpenMenu('hero')}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, query: e.target.value }));
                  setOpenMenu('hero');
                }}
                placeholder="Search Result here"
                aria-label="Search cars"
                aria-expanded={openMenu === 'hero'}
                className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              {filters.query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {openMenu === 'hero' && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white border border-slate-200 rounded-xl shadow-[0_14px_38px_rgba(15,23,42,0.12)] overflow-hidden divide-y divide-slate-100">
                {QUICK_MAKES.map((item) => (
                  <button
                    key={item.make}
                    type="button"
                    onClick={() => {
                      setFilters((prev) => ({ ...prev, make: item.make, query: '' }));
                      setOpenMenu(null);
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
        </div>
      </section>

      {/* Catalog Section Matching Reference Screenshot */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 md:pb-16">
        {/* Top Title + Search & Advanced Search Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              <span className="font-mono tabular-nums">{filteredListings.length}</span>{' '}
              {filteredListings.length === 1 ? 'Car Available' : 'Cars Available'}
              {filters.query.trim() ? ` for “${filters.query.trim()}”` : ''}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Updated daily from verified dealerships across Nigeria.
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 md:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filters.query}
                onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                placeholder="Search Result here"
                aria-label="Filter results by keyword"
                className="w-full h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
              />
            </div>

            <button
              type="button"
              onClick={openAdvancedDrawer}
              className={`h-10 px-3.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                showAdvanced || activeFilterCount > 0
                  ? 'bg-[#EFF6FF] border-[#1450E8]/35 text-[#1450E8]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>Advanced Search</span>
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Sort Chips (Left) + Click-Only Filter Popovers (Right) */}
        <div
          ref={filterRowRef}
          className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-7"
        >
          {/* Left Sort Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFilters((prev) => ({ ...prev, sortBy: 'newest' }));
                setOpenMenu(null);
              }}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filters.sortBy === 'newest' || filters.sortBy === 'featured'
                  ? 'bg-[#141414] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Newest Listings
            </button>

            {/* Lowest Price Click-Only Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'priceSort' ? null : 'priceSort')}
                className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  isPriceSortActive
                    ? 'bg-[#141414] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{priceSortLabel}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {openMenu === 'priceSort' && (
                <div className="absolute left-0 top-full mt-1.5 z-40 w-44 bg-white border border-slate-200 rounded-xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-1.5 space-y-1">
                  {[
                    { value: 'price_asc' as const, label: 'Lowest Price' },
                    { value: 'price_desc' as const, label: 'Highest Price' },
                  ].map((opt) => {
                    const selected = filters.sortBy === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFilters((prev) => ({ ...prev, sortBy: opt.value }));
                          setOpenMenu(null);
                        }}
                        className="w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer text-left"
                      >
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            selected ? 'border-[#1450E8]' : 'border-slate-300'
                          }`}
                        >
                          {selected && <span className="w-2 h-2 rounded-full bg-[#1450E8]" />}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setFilters((prev) => ({ ...prev, sortBy: 'popular' }));
                setOpenMenu(null);
              }}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filters.sortBy === 'popular'
                  ? 'bg-[#141414] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Most Popular
            </button>

            <button
              type="button"
              onClick={() => {
                setFilters((prev) => ({ ...prev, sortBy: 'updated' }));
                setOpenMenu(null);
              }}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filters.sortBy === 'updated'
                  ? 'bg-[#141414] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Recently Updated
            </button>
          </div>

          {/* Right Click-Only Filter Popovers */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Location Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'location' ? null : 'location')}
                className={`h-9 px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  filters.locations.length > 0 || filters.location !== 'All'
                    ? 'bg-[#EFF6FF] border-[#1450E8]/35 text-[#1450E8]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>
                  {filters.locations.length > 0
                    ? `Location (${filters.locations.length})`
                    : filters.location !== 'All'
                    ? filters.location
                    : 'Location'}
                </span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {openMenu === 'location' && (
                <div className="absolute left-0 lg:left-auto lg:right-0 top-full mt-1.5 z-40 w-56 bg-white border border-slate-200 rounded-xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] overflow-hidden">
                  <div className="p-2.5 border-b border-slate-100 flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder="Search Location"
                      className="w-full text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                  <div className="p-1.5 max-h-52 overflow-y-auto divide-y divide-slate-50">
                    {visibleCities.map((city) => {
                      const checked = filters.locations.includes(city);
                      return (
                        <button
                          key={city}
                          type="button"
                          onClick={() => toggleCityFilter(city)}
                          className="w-full px-2.5 py-2 flex items-center justify-between text-xs text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
                        >
                          <span>{city}</span>
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center ${
                              checked
                                ? 'bg-[#1450E8] border-[#1450E8] text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Condition Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'condition' ? null : 'condition')}
                className={`h-9 px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  filters.condition !== 'All'
                    ? 'bg-[#EFF6FF] border-[#1450E8]/35 text-[#1450E8]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{activeConditionLabel}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {openMenu === 'condition' && (
                <div className="absolute left-0 lg:left-auto lg:right-0 top-full mt-1.5 z-40 w-48 bg-white border border-slate-200 rounded-xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-1.5 space-y-0.5">
                  {(
                    [
                      { value: 'All', label: 'All Conditions' },
                      { value: 'A+', label: 'Grade A+ (Showroom)' },
                      { value: 'A', label: 'Grade A & Above' },
                      { value: 'accident_free', label: 'Accident-Free Only' },
                      { value: 'customs_cleared', label: 'Customs Cleared' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setFilters((prev) => ({ ...prev, condition: opt.value }));
                        setOpenMenu(null);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-left text-xs font-medium cursor-pointer ${
                        filters.condition === opt.value
                          ? 'bg-[#EFF6FF] text-[#1450E8]'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Budget Range Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'budget' ? null : 'budget')}
                className={`h-9 px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  filters.priceMin || filters.priceMax
                    ? 'bg-[#EFF6FF] border-[#1450E8]/35 text-[#1450E8]'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{activeBudgetLabel}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {openMenu === 'budget' && (
                <div className="absolute right-0 top-full mt-1.5 z-40 w-48 bg-white border border-slate-200 rounded-xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] p-1.5 space-y-0.5">
                  {BUDGET_PRESETS.map((preset) => {
                    const selected =
                      filters.priceMin === preset.min && filters.priceMax === preset.max;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setFilters((prev) => ({
                            ...prev,
                            priceMin: preset.min,
                            priceMax: preset.max,
                          }));
                          setOpenMenu(null);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-xs font-medium cursor-pointer ${
                          selected
                            ? 'bg-[#EFF6FF] text-[#1450E8]'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Active Dealer / Reset Pills */}
        {(selectedDealer || activeFilterCount > 0 || filters.query) && (
          <div className="flex flex-wrap items-center gap-3 mb-5 text-xs">
            {selectedDealer && (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, dealerId: 'All' }))}
                className="inline-flex items-center gap-1.5 font-medium text-[#1450E8] hover:underline cursor-pointer"
              >
                <span>Store: {selectedDealer.name}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="font-medium text-slate-500 hover:text-slate-900 underline cursor-pointer"
            >
              Clear all filters
            </button>
          </div>
        )}

        {/* Empty State */}
        {paginatedListings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <p className="text-base font-semibold text-slate-900">
              {listings.length === 0
                ? 'No vehicles listed on the marketplace yet'
                : 'No vehicles match your filters'}
            </p>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              {listings.length === 0
                ? 'Verified dealerships can publish vehicles for sale after completing Nigerian KYC verification.'
                : 'Try adjusting your budget range, clearing selected cities, or searching another make.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {listings.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#1450E8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                >
                  Reset All Filters
                </button>
              )}
              <button
                type="button"
                onClick={() => setView('create')}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                Become a Dealer
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 3-Column Flush-Top Card Grid Matching image_f22fb3c7.png */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedListings.map((car) => {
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
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5"
                  >
                    {/* Flush Edge-to-Edge Photo Header */}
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

                    {/* Card Body */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => openCarDetail(car.id)}
                            className="text-left min-w-0 cursor-pointer"
                          >
                            <h3 className="text-base font-semibold text-slate-900 hover:text-[#1450E8] truncate">
                              {car.model} {car.year}
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">{car.make}</p>
                          </button>

                          <p className="text-base font-bold font-mono tabular-nums text-slate-900 shrink-0">
                            {formatNaira(car.priceNgn)}
                          </p>
                        </div>

                        <p className="mt-3 text-xs text-slate-500 leading-relaxed line-clamp-2">
                          {car.description}
                        </p>
                      </div>

                      {/* Bottom Dealer & View Store Row */}
                      <div className="mt-5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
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
                          onClick={() =>
                            dealer ? openDealerProfile(dealer.id) : openCarDetail(car.id)
                          }
                          className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-800 shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          View Store
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination Bar Matching image_f22fb3c7.png */}
            <div className="mt-10 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-8 h-8 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                        pageNum === safePage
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
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </section>

      {/* Slide-Over Advanced Search Drawer over Blurred Backdrop (image_4fd32ad6.png) */}
      {showAdvanced && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-md flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="advanced-search-title"
          onClick={() => setShowAdvanced(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col justify-between overflow-y-auto"
          >
            <div className="p-6 sm:p-7 space-y-5">
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="advanced-search-title" className="text-xl font-bold text-slate-900">
                    Advanced Search
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Advanced Search to get your results
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close Advanced Search"
                  onClick={() => setShowAdvanced(false)}
                  className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 4 Dropdown Selects */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Budget</label>
                  <select
                    value={
                      BUDGET_PRESETS.find(
                        (b) => b.min === draftFilters.priceMin && b.max === draftFilters.priceMax
                      )?.label ?? 'Any Budget'
                    }
                    onChange={(e) => {
                      const preset = BUDGET_PRESETS.find((b) => b.label === e.target.value);
                      if (preset) {
                        setDraftFilters((prev) => ({
                          ...prev,
                          priceMin: preset.min,
                          priceMax: preset.max,
                        }));
                      }
                    }}
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-[#1450E8]"
                  >
                    {BUDGET_PRESETS.map((b) => (
                      <option key={b.label} value={b.label}>
                        {b.label === 'Any Budget' ? 'Select budget range' : b.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Brand</label>
                  <select
                    value={draftFilters.make}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({ ...prev, make: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-[#1450E8]"
                  >
                    {makes.map((make) => (
                      <option key={make} value={make}>
                        {make === 'All' ? 'Select Brand' : make}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Body Type
                  </label>
                  <select
                    value={draftFilters.bodyType}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        bodyType: e.target.value as 'All' | BodyType,
                      }))
                    }
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-[#1450E8]"
                  >
                    <option value="All">Select Body Type</option>
                    {(['SUV', 'Sedan', 'Crossover', 'Pickup', 'Coupe', 'Hatchback'] as BodyType[]).map(
                      (bt) => (
                        <option key={bt} value={bt}>
                          {bt}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Location
                  </label>
                  <select
                    value={draftFilters.location}
                    onChange={(e) =>
                      setDraftFilters((prev) => ({
                        ...prev,
                        location: e.target.value,
                        locations: [],
                      }))
                    }
                    className="w-full h-11 px-3.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-[#1450E8]"
                  >
                    <option value="All">Select Location</option>
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Checkbox Groups */}
              <div className="space-y-4 pt-1">
                <div>
                  <p className="text-xs font-medium text-slate-700 mb-2">Condition</p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {(['Foreign Used', 'Nigerian Used', 'Brand New'] as const).map((item) => {
                      const checked = draftFilters.usageConditions.includes(item);
                      return (
                        <label
                          key={item}
                          className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setDraftFilters((prev) => ({
                                ...prev,
                                usageConditions: checked
                                  ? prev.usageConditions.filter((u) => u !== item)
                                  : [...prev.usageConditions, item],
                              }))
                            }
                            className="w-4 h-4 rounded border-slate-300 accent-[#1450E8]"
                          />
                          <span>{item}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 mb-2">Fuel Type</p>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {(['Petrol', 'Diesel', 'Electric', 'Hybrid'] as FuelType[]).map((fuel) => {
                      const checked = draftFilters.fuelTypes.includes(fuel);
                      return (
                        <label
                          key={fuel}
                          className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setDraftFilters((prev) => ({
                                ...prev,
                                fuelTypes: checked
                                  ? prev.fuelTypes.filter((f) => f !== fuel)
                                  : [...prev.fuelTypes, fuel],
                              }))
                            }
                            className="w-4 h-4 rounded border-slate-300 accent-[#1450E8]"
                          />
                          <span>{fuel}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 mb-2">Transmission</p>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    {(['Automatic', 'Manual'] as TransmissionType[]).map((tr) => {
                      const checked = draftFilters.transmissions.includes(tr);
                      return (
                        <label
                          key={tr}
                          className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setDraftFilters((prev) => ({
                                ...prev,
                                transmission: 'All',
                                transmissions: checked
                                  ? prev.transmissions.filter((item) => item !== tr)
                                  : [...prev.transmissions, tr],
                              }))
                            }
                            className="w-4 h-4 rounded border-slate-300 accent-[#1450E8]"
                          />
                          <span>{tr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 mb-2">Dealer Status</p>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftFilters.verifiedOnly}
                        onChange={() =>
                          setDraftFilters((prev) => ({ ...prev, verifiedOnly: true }))
                        }
                        className="w-4 h-4 rounded border-slate-300 accent-[#1450E8]"
                      />
                      <span>Verified Dealers Only</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!draftFilters.verifiedOnly}
                        onChange={() =>
                          setDraftFilters((prev) => ({ ...prev, verifiedOnly: false }))
                        }
                        className="w-4 h-4 rounded border-slate-300 accent-[#1450E8]"
                      />
                      <span>All Dealers</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="p-6 border-t border-slate-100 flex items-center justify-between gap-3 bg-white sticky bottom-0">
              <button
                type="button"
                onClick={() => {
                  saveCurrentSearch();
                }}
                title="Save this search preset"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#1450E8] cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetFilters();
                    setShowAdvanced(false);
                  }}
                  className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matched = filterAndSortListings(listings, draftFilters, dealers);
                    setFilters(draftFilters);
                    setShowAdvanced(false);
                    if (matched.length > 0) {
                      setMatchResults(matched);
                      setMatchIndex(0);
                      setMatchSlideIndex(0);
                      setQuickChatOpen(false);
                      setQuickChatText(
                        `Hello, I found this ${matched[0].year} ${matched[0].make} ${matched[0].model} via Advanced Search and would like to schedule an inspection.`
                      );
                      setMatchModalOpen(true);
                    }
                  }}
                  className="h-10 px-5 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Centered Advanced Search Match Quick-View Modal (image_7fe530d3.png) */}
      {matchModalOpen && matchResults.length > 0 && (() => {
        const safeMatchIdx = Math.min(matchIndex, matchResults.length - 1);
        const car = matchResults[safeMatchIdx];
        const dealer = getDealerById(car.dealerId);
        const initials = dealer
          ? dealer.name
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
          : 'KA';
        const slides =
          car.media.length > 0
            ? car.media
            : [
                {
                  id: `${car.id}-fallback`,
                  type: 'studio_svg' as const,
                  label: `${car.year} ${car.make} ${car.model}`,
                  bodyStyle: car.bodyType,
                  colorHex: car.exteriorHex,
                },
              ];
        const safeSlideIdx = Math.min(matchSlideIndex, slides.length - 1);
        const currentSlide = slides[safeSlideIdx];
        const usageCondition = inferUsageCondition(car.mileageKm);

        const switchMatch = (nextIdx: number) => {
          const target = matchResults[nextIdx];
          setMatchIndex(nextIdx);
          setMatchSlideIndex(0);
          setQuickChatOpen(false);
          setQuickChatText(
            `Hello, I found this ${target.year} ${target.make} ${target.model} via Advanced Search and would like to schedule an inspection.`
          );
        };

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="match-modal-title"
            onClick={() => setMatchModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[780px] bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-6 sm:p-8 my-auto"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
                {/* Left Details Column */}
                <div className="md:col-span-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            setMatchModalOpen(false);
                            openCarDetail(car.id);
                          }}
                          className="text-left cursor-pointer"
                        >
                          <h2
                            id="match-modal-title"
                            className="text-lg font-bold text-slate-900 hover:text-[#1450E8] transition-colors"
                          >
                            {car.model} {car.year}
                          </h2>
                        </button>
                        <p className="text-xs text-slate-400 mt-0.5">{car.make}</p>
                      </div>
                      <p className="text-lg font-bold font-mono tabular-nums text-slate-900 shrink-0">
                        {formatNaira(car.priceNgn)}
                      </p>
                    </div>

                    <div className="mt-5">
                      <h3 className="text-xs font-semibold text-slate-900">Vehicle Overview</h3>
                      <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                        {car.description}
                      </p>
                    </div>

                    {/* 2x2 Spec Grid with Concentric Radio Indicators */}
                    <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4">
                      <div>
                        <p className="text-[11px] text-slate-400">Transmission</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full border-[1.5px] border-slate-800 flex items-center justify-center shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                          </span>
                          <span className="text-xs font-medium text-slate-800">
                            {car.transmission}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] text-slate-400">Condition</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full border-[1.5px] border-slate-800 flex items-center justify-center shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                          </span>
                          <span className="text-xs font-medium text-slate-800">
                            {usageCondition}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] text-slate-400">Fuel Type</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full border-[1.5px] border-slate-800 flex items-center justify-center shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                          </span>
                          <span className="text-xs font-medium text-slate-800">
                            {car.fuelType}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] text-slate-400">Body Type</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="w-4 h-4 rounded-full border-[1.5px] border-slate-800 flex items-center justify-center shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                          </span>
                          <span className="text-xs font-medium text-slate-800">
                            {car.bodyType}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dealer Info + CTAs */}
                  <div className="mt-7">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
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

                    {quickChatOpen && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const trimmed = quickChatText.trim();
                          if (!trimmed) return;
                          sendMessageOrOffer({
                            listingId: car.id,
                            dealerId: car.dealerId,
                            text: trimmed,
                          });
                          setMatchModalOpen(false);
                          setDashboardTab('messages');
                          setView('dashboard');
                        }}
                        className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                      >
                        <textarea
                          rows={2}
                          value={quickChatText}
                          onChange={(e) => setQuickChatText(e.target.value)}
                          placeholder="Write your message to the dealer..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-[#1450E8]"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setQuickChatOpen(false)}
                            className="px-3 py-1.5 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-3.5 py-1.5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Send & Open Chat
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="mt-5 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setQuickChatOpen((prev) => !prev)}
                        className="h-10 px-5 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Chat Dealer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMatchModalOpen(false);
                          if (dealer) {
                            openDealerProfile(dealer.id);
                          } else {
                            openCarDetail(car.id);
                          }
                        }}
                        className="h-10 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        View Store
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Gallery Column */}
                <div className="md:col-span-6">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {matchResults.length > 1 ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Previous matched vehicle"
                          onClick={() =>
                            switchMatch(
                              (safeMatchIdx - 1 + matchResults.length) % matchResults.length
                            )
                          }
                          className="w-7 h-7 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[11px] font-mono tabular-nums text-slate-500 px-1">
                          {safeMatchIdx + 1} / {matchResults.length} matches
                        </span>
                        <button
                          type="button"
                          aria-label="Next matched vehicle"
                          onClick={() => switchMatch((safeMatchIdx + 1) % matchResults.length)}
                          className="w-7 h-7 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-700">1 Match Found</span>
                    )}

                    <button
                      type="button"
                      aria-label="Close match preview"
                      onClick={() => setMatchModalOpen(false)}
                      className="w-8 h-8 rounded-full border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Main Preview Image */}
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-100">
                    <VehicleVisual
                      slide={currentSlide}
                      title={`${car.year} ${car.make} ${car.model}`}
                      bodyType={car.bodyType}
                      colorHex={car.exteriorHex}
                    />
                  </div>

                  {/* Thumbnail Strip */}
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    {slides.slice(0, 3).map((slide, idx) => {
                      const active = idx === safeSlideIdx;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => setMatchSlideIndex(idx)}
                          aria-label={`View ${slide.label}`}
                          className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                            active
                              ? 'border-[#1450E8] ring-2 ring-[#1450E8]/15'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <VehicleVisual
                            slide={slide}
                            title={slide.label}
                            bodyType={car.bodyType}
                            colorHex={car.exteriorHex}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setMatchModalOpen(false);
                        openCarDetail(car.id);
                      }}
                      className="text-[11px] font-medium text-[#1450E8] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>View full specs & inspection report</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
