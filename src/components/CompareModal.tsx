import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BadgeCheck,
  Check,
  MessageSquare,
  Minus,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMileage, formatNaira, formatResponseTime } from '../utils/formatters';
import { VehicleVisual } from './VehicleVisual';
import type { CarListing } from '../types/marketplace';

interface SpecRow {
  id: string;
  label: string;
  getValue: (car: CarListing) => string;
  renderCell: (car: CarListing) => React.ReactNode;
}

export function CompareModal() {
  const {
    listings,
    compareIds,
    compareOpen,
    setCompareOpen,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    getDealerById,
    openCarDetail,
    sendMessageOrOffer,
    setDashboardTab,
    setView,
    accountUser,
  } = useMarketplace();

  const [highlightDiffs, setHighlightDiffs] = useState(true);
  const [pickerSlotIndex, setPickerSlotIndex] = useState<number | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  const compareCars = useMemo(
    () =>
      compareIds
        .map((id) => listings.find((car) => car.id === id))
        .filter((car): car is CarListing => Boolean(car)),
    [compareIds, listings]
  );

  const availableToAdd = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return listings
      .filter((car) => car.status === 'active' && !compareIds.includes(car.id))
      .filter((car) => {
        if (!q) return true;
        return `${car.year} ${car.make} ${car.model} ${car.trim} ${car.city}`
          .toLowerCase()
          .includes(q);
      });
  }, [listings, compareIds, pickerQuery]);

  useEffect(() => {
    if (!compareOpen) {
      setPickerSlotIndex(null);
      setPickerQuery('');
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCompareOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [compareOpen, setCompareOpen]);

  if (compareCars.length === 0) {
    return null;
  }

  const lowestPrice = Math.min(...compareCars.map((c) => c.priceNgn));
  const lowestMileage = Math.min(...compareCars.map((c) => c.mileageKm));
  const newestYear = Math.max(...compareCars.map((c) => c.year));
  const hasMultiple = compareCars.length >= 2;

  const allFeatures = Array.from(new Set(compareCars.flatMap((c) => c.features))).sort();

  const sections: { title: string; rows: SpecRow[] }[] = [
    {
      title: 'Price & Value',
      rows: [
        {
          id: 'price',
          label: 'Asking Price',
          getValue: (c) => String(c.priceNgn),
          renderCell: (c) => (
            <div>
              <span className="font-mono tabular-nums font-bold text-slate-900">
                {formatNaira(c.priceNgn)}
              </span>
              {hasMultiple && c.priceNgn === lowestPrice && (
                <span className="block text-[11px] font-semibold text-emerald-700 mt-0.5">
                  Lowest Price
                </span>
              )}
            </div>
          ),
        },
        {
          id: 'price-diff',
          label: 'Price Difference',
          getValue: (c) => String(c.priceNgn - lowestPrice),
          renderCell: (c) => {
            const diff = c.priceNgn - lowestPrice;
            if (!hasMultiple) return <span className="text-slate-400">—</span>;
            return diff === 0 ? (
              <span className="text-xs font-semibold text-emerald-700">Baseline (Lowest)</span>
            ) : (
              <span className="font-mono tabular-nums text-xs text-slate-700">
                +{formatNaira(diff)}
              </span>
            );
          },
        },
        {
          id: 'negotiable',
          label: 'Negotiable',
          getValue: (c) => (c.negotiable ? 'Yes' : 'Fixed'),
          renderCell: (c) => (
            <span className="text-xs font-medium text-slate-700">
              {c.negotiable ? 'Yes — Open to offers' : 'Fixed price'}
            </span>
          ),
        },
        {
          id: 'mileage',
          label: 'Mileage',
          getValue: (c) => String(c.mileageKm),
          renderCell: (c) => (
            <div>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatMileage(c.mileageKm)}
              </span>
              {hasMultiple && c.mileageKm === lowestMileage && (
                <span className="block text-[11px] font-semibold text-emerald-700 mt-0.5">
                  Lowest Mileage
                </span>
              )}
            </div>
          ),
        },
        {
          id: 'year',
          label: 'Model Year',
          getValue: (c) => String(c.year),
          renderCell: (c) => (
            <div>
              <span className="font-mono tabular-nums font-semibold text-slate-900">{c.year}</span>
              {hasMultiple && c.year === newestYear && (
                <span className="block text-[11px] font-semibold text-[#1450E8] mt-0.5">
                  Newest Year
                </span>
              )}
            </div>
          ),
        },
      ],
    },
    {
      title: 'Specifications & Powertrain',
      rows: [
        {
          id: 'bodyType',
          label: 'Body Type',
          getValue: (c) => c.bodyType,
          renderCell: (c) => <span className="text-slate-800">{c.bodyType}</span>,
        },
        {
          id: 'transmission',
          label: 'Transmission',
          getValue: (c) => c.transmission,
          renderCell: (c) => <span className="text-slate-800">{c.transmission}</span>,
        },
        {
          id: 'fuelType',
          label: 'Fuel Type',
          getValue: (c) => c.fuelType,
          renderCell: (c) => <span className="text-slate-800">{c.fuelType}</span>,
        },
        {
          id: 'engine',
          label: 'Engine',
          getValue: (c) => c.engine,
          renderCell: (c) => <span className="text-slate-800">{c.engine}</span>,
        },
        {
          id: 'drivetrain',
          label: 'Drivetrain',
          getValue: (c) => c.drivetrain,
          renderCell: (c) => <span className="text-slate-800">{c.drivetrain}</span>,
        },
        {
          id: 'exteriorColor',
          label: 'Exterior Color',
          getValue: (c) => c.exteriorColor,
          renderCell: (c) => (
            <span className="inline-flex items-center gap-2 text-slate-800">
              <span
                className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                style={{ backgroundColor: c.exteriorHex }}
              />
              <span>{c.exteriorColor}</span>
            </span>
          ),
        },
        {
          id: 'interiorColor',
          label: 'Interior Trim',
          getValue: (c) => c.interiorColor,
          renderCell: (c) => <span className="text-slate-800">{c.interiorColor}</span>,
        },
      ],
    },
    {
      title: 'Inspection & Nigerian Verification',
      rows: [
        {
          id: 'grade',
          label: 'Overall Grade',
          getValue: (c) => c.condition.overallGrade,
          renderCell: (c) => (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-900 font-mono text-xs font-bold">
              Grade {c.condition.overallGrade}
            </span>
          ),
        },
        {
          id: 'engineScore',
          label: 'Engine Score',
          getValue: (c) => String(c.condition.engineScore),
          renderCell: (c) => (
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {c.condition.engineScore}/100
            </span>
          ),
        },
        {
          id: 'exteriorScore',
          label: 'Exterior Score',
          getValue: (c) => String(c.condition.exteriorScore),
          renderCell: (c) => (
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {c.condition.exteriorScore}/100
            </span>
          ),
        },
        {
          id: 'interiorScore',
          label: 'Interior Score',
          getValue: (c) => String(c.condition.interiorScore),
          renderCell: (c) => (
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {c.condition.interiorScore}/100
            </span>
          ),
        },
        {
          id: 'accidentFree',
          label: 'Accident-Free History',
          getValue: (c) => String(c.condition.accidentFree),
          renderCell: (c) =>
            c.condition.accidentFree ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                <Check className="w-3.5 h-3.5" />
                <span>Verified</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                <Minus className="w-3.5 h-3.5" />
                <span>Not attested</span>
              </span>
            ),
        },
        {
          id: 'customsCleared',
          label: 'Customs Duty Cleared',
          getValue: (c) => String(c.condition.customsCleared),
          renderCell: (c) =>
            c.condition.customsCleared ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                <Check className="w-3.5 h-3.5" />
                <span>Cleared</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                <Minus className="w-3.5 h-3.5" />
                <span>Pending</span>
              </span>
            ),
        },
        {
          id: 'serviceHistory',
          label: 'Service History',
          getValue: (c) => String(c.condition.serviceHistory),
          renderCell: (c) =>
            c.condition.serviceHistory ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                <Check className="w-3.5 h-3.5" />
                <span>Available</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                <Minus className="w-3.5 h-3.5" />
                <span>Unavailable</span>
              </span>
            ),
        },
        {
          id: 'firstBodyPaint',
          label: 'Factory Paint',
          getValue: (c) => String(c.condition.firstBodyPaint),
          renderCell: (c) =>
            c.condition.firstBodyPaint ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                <Check className="w-3.5 h-3.5" />
                <span>First-body</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                <Minus className="w-3.5 h-3.5" />
                <span>Repainted panel</span>
              </span>
            ),
        },
      ],
    },
    {
      title: 'Dealer & Location',
      rows: [
        {
          id: 'location',
          label: 'Location',
          getValue: (c) => c.location,
          renderCell: (c) => <span className="text-slate-800">{c.location}</span>,
        },
        {
          id: 'dealer',
          label: 'Dealership',
          getValue: (c) => getDealerById(c.dealerId)?.name ?? c.dealerId,
          renderCell: (c) => {
            const dealer = getDealerById(c.dealerId);
            return (
              <div className="space-y-0.5">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-slate-900">
                    {dealer?.name ?? 'Verified Dealer'}
                  </span>
                  {dealer?.verified && <BadgeCheck className="w-3.5 h-3.5 text-[#1450E8] shrink-0" />}
                </div>
                {dealer && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-0.5 font-mono">
                      <Star className="w-3 h-3 text-amber-500" fill="currentColor" />
                      {dealer.rating.toFixed(1)}
                    </span>
                    <span>·</span>
                    <span>{formatResponseTime(dealer.avgResponseMinutes)}</span>
                  </p>
                )}
              </div>
            );
          },
        },
      ],
    },
    ...(allFeatures.length > 0
      ? [
          {
            title: 'Features & Equipment',
            rows: allFeatures.map((feat) => ({
              id: `feat-${feat}`,
              label: feat,
              getValue: (c: CarListing) => (c.features.includes(feat) ? 'Yes' : 'No'),
              renderCell: (c: CarListing) =>
                c.features.includes(feat) ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium text-xs">
                    <Check className="w-3.5 h-3.5" />
                    <span>Included</span>
                  </span>
                ) : (
                  <span className="text-slate-300 text-xs">—</span>
                ),
            })),
          },
        ]
      : []),
  ];

  const handleMessageDealer = (car: CarListing) => {
    sendMessageOrOffer({
      listingId: car.id,
      dealerId: car.dealerId,
      buyerName: accountUser?.name ?? 'Buyer',
      text: `Hello, I am comparing the ${car.year} ${car.make} ${car.model} (${formatNaira(
        car.priceNgn
      )}) and would like to confirm availability and inspection timing.`,
    });
    setCompareOpen(false);
    setDashboardTab('messages');
    setView('dashboard');
  };

  const emptySlotCount = Math.max(0, 3 - compareCars.length);

  return (
    <>
      {/* Floating Comparison Dock (when modal is closed) */}
      {!compareOpen && (
        <div
          role="region"
          aria-label="Vehicle comparison tray"
          className="fixed bottom-[72px] md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-[0_16px_44px_rgba(15,23,42,0.16)] p-2.5 sm:px-4 sm:py-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto min-w-0 flex-1">
              {[0, 1, 2].map((slotIdx) => {
                const car = compareCars[slotIdx];
                if (!car) {
                  return (
                    <div
                      key={`empty-${slotIdx}`}
                      className="hidden sm:flex items-center justify-center h-11 px-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-[11px] font-medium text-slate-400 shrink-0"
                    >
                      + Car {slotIdx + 1}
                    </div>
                  );
                }
                return (
                  <div
                    key={car.id}
                    className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-xl border border-slate-200 bg-slate-50 shrink-0 max-w-[185px]"
                  >
                    <div className="w-11 h-8 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                      <VehicleVisual
                        slide={car.media[0]}
                        title={`${car.year} ${car.make} ${car.model}`}
                        bodyType={car.bodyType}
                        colorHex={car.exteriorHex}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-slate-900 truncate">
                        {car.year} {car.model}
                      </p>
                      <p className="text-[10px] font-mono tabular-nums text-slate-500 truncate">
                        {formatNaira(car.priceNgn)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(car.id)}
                      aria-label={`Remove ${car.year} ${car.make} ${car.model} from comparison`}
                      className="p-1 text-slate-400 hover:text-slate-800 rounded-md cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={clearCompare}
                className="hidden sm:inline-flex px-2.5 h-9 items-center text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="h-9 px-3.5 sm:px-4 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Compare ({compareCars.length}/3)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Side-by-Side Comparison Modal */}
      {compareOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-vehicles-title"
          onClick={() => setCompareOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl max-h-[92vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
              <div>
                <h2
                  id="compare-vehicles-title"
                  className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2"
                >
                  <ArrowLeftRight className="w-4 h-4 text-[#1450E8]" />
                  <span>Side-by-Side Vehicle Comparison</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Comparing {compareCars.length} of 3 vehicles across specifications, mileage, and
                  asking price.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {hasMultiple && (
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={highlightDiffs}
                      onChange={(e) => setHighlightDiffs(e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-[#1450E8]"
                    />
                    <span>Highlight differences</span>
                  </label>
                )}

                <button
                  type="button"
                  onClick={clearCompare}
                  className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-600 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear All</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  aria-label="Close comparison"
                  className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Comparison Table */}
            <div className="flex-1 overflow-auto">
              <table className="w-full border-collapse text-left min-w-[680px]">
                <thead className="sticky top-0 z-20 bg-white border-b border-slate-200 shadow-[0_2px_8px_rgba(15,23,42,0.04)]">
                  <tr>
                    <th className="w-44 sm:w-52 p-4 align-bottom bg-slate-50/90 border-r border-slate-200 sticky left-0 z-30">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Selected Vehicles
                      </p>
                      <p className="text-xs text-slate-500 mt-1 font-normal">
                        Select up to 3 listings to compare side by side.
                      </p>
                    </th>

                    {compareCars.map((car) => (
                      <th
                        key={car.id}
                        className="p-4 align-top font-normal border-r border-slate-100 last:border-r-0 min-w-[220px]"
                      >
                        <div className="space-y-3">
                          <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                            <button
                              type="button"
                              onClick={() => {
                                setCompareOpen(false);
                                openCarDetail(car.id);
                              }}
                              className="w-full h-full block cursor-pointer"
                            >
                              <VehicleVisual
                                slide={car.media[0]}
                                title={`${car.year} ${car.make} ${car.model}`}
                                bodyType={car.bodyType}
                                colorHex={car.exteriorHex}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromCompare(car.id)}
                              aria-label={`Remove ${car.year} ${car.make} ${car.model}`}
                              className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 hover:bg-white text-slate-600 hover:text-rose-600 shadow-xs flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div>
                            <button
                              type="button"
                              onClick={() => {
                                setCompareOpen(false);
                                openCarDetail(car.id);
                              }}
                              className="text-left group cursor-pointer"
                            >
                              <p className="text-[11px] text-slate-400 font-medium">{car.make}</p>
                              <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1450E8] truncate">
                                {car.year} {car.model} {car.trim}
                              </h3>
                            </button>
                            <div className="mt-1 flex items-baseline justify-between gap-2">
                              <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                                {formatNaira(car.priceNgn)}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                                {formatMileage(car.mileageKm)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCompareOpen(false);
                                openCarDetail(car.id);
                              }}
                              className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                            >
                              View Car
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMessageDealer(car)}
                              className="flex-1 h-8 px-2.5 rounded-lg bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>Message</span>
                            </button>
                          </div>
                        </div>
                      </th>
                    ))}

                    {Array.from({ length: emptySlotCount }).map((_, idx) => {
                      const isPicking = pickerSlotIndex === idx;
                      return (
                        <th
                          key={`slot-add-${idx}`}
                          className="p-4 align-top font-normal border-r border-slate-100 last:border-r-0 min-w-[220px] bg-slate-50/40"
                        >
                          {!isPicking ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPickerSlotIndex(idx);
                                setPickerQuery('');
                              }}
                              className="w-full h-full min-h-[190px] rounded-xl border-2 border-dashed border-slate-200 hover:border-[#1450E8] hover:bg-[#EFF6FF]/40 flex flex-col items-center justify-center gap-2 p-4 text-center transition-colors cursor-pointer"
                            >
                              <span className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#1450E8] shadow-2xs">
                                <Plus className="w-4 h-4" />
                              </span>
                              <span className="text-xs font-semibold text-slate-800">
                                Add Vehicle #{compareCars.length + idx + 1}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                Pick from marketplace listings
                              </span>
                            </button>
                          ) : (
                            <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm space-y-2">
                              <div className="flex items-center gap-1.5">
                                <div className="relative flex-1">
                                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                  <input
                                    type="text"
                                    value={pickerQuery}
                                    onChange={(e) => setPickerQuery(e.target.value)}
                                    placeholder="Search make or model..."
                                    autoFocus
                                    className="w-full h-8 pl-8 pr-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#1450E8]"
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setPickerSlotIndex(null)}
                                  aria-label="Cancel add vehicle"
                                  className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100">
                                {availableToAdd.length === 0 ? (
                                  <p className="py-4 text-center text-[11px] text-slate-400">
                                    No other active vehicles found.
                                  </p>
                                ) : (
                                  availableToAdd.map((candidate) => (
                                    <button
                                      key={candidate.id}
                                      type="button"
                                      onClick={() => {
                                        toggleCompare(candidate.id);
                                        setPickerSlotIndex(null);
                                        setPickerQuery('');
                                      }}
                                      className="w-full py-2 px-1.5 flex items-center gap-2 hover:bg-slate-50 rounded-lg text-left cursor-pointer"
                                    >
                                      <div className="w-10 h-7 rounded bg-slate-100 overflow-hidden shrink-0">
                                        <VehicleVisual
                                          slide={candidate.media[0]}
                                          title={`${candidate.year} ${candidate.make} ${candidate.model}`}
                                          bodyType={candidate.bodyType}
                                          colorHex={candidate.exteriorHex}
                                        />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-slate-900 truncate">
                                          {candidate.year} {candidate.make} {candidate.model}
                                        </p>
                                        <p className="text-[11px] font-mono text-slate-500">
                                          {formatNaira(candidate.priceNgn)} ·{' '}
                                          {formatMileage(candidate.mileageKm)}
                                        </p>
                                      </div>
                                    </button>
                                  ))
                                )}
                              </div>
                            </div>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody>
                  {sections.map((section) => (
                    <FragmentSection
                      key={section.title}
                      title={section.title}
                      rows={section.rows}
                      compareCars={compareCars}
                      emptySlotCount={emptySlotCount}
                      highlightDiffs={highlightDiffs && hasMultiple}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FragmentSection({
  title,
  rows,
  compareCars,
  emptySlotCount,
  highlightDiffs,
}: {
  title: string;
  rows: SpecRow[];
  compareCars: CarListing[];
  emptySlotCount: number;
  highlightDiffs: boolean;
}) {
  const totalCols = 1 + compareCars.length + emptySlotCount;
  return (
    <>
      <tr className="bg-slate-50 border-y border-slate-200">
        <td
          colSpan={totalCols}
          className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500"
        >
          {title}
        </td>
      </tr>
      {rows.map((row) => {
        const distinctValues = new Set(compareCars.map((c) => row.getValue(c)));
        const differs = highlightDiffs && distinctValues.size > 1;
        return (
          <tr
            key={row.id}
            className={`border-b border-slate-100 text-xs sm:text-sm ${
              differs ? 'bg-[#EFF6FF]/45' : 'bg-white'
            }`}
          >
            <th
              scope="row"
              className={`px-4 py-3 font-medium text-slate-600 border-r border-slate-200 sticky left-0 z-10 ${
                differs ? 'bg-[#F4F8FF]' : 'bg-slate-50/80'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span>{row.label}</span>
                {differs && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[#1450E8] shrink-0"
                    title="Differs across vehicles"
                  />
                )}
              </div>
            </th>
            {compareCars.map((car) => (
              <td
                key={car.id}
                className="px-4 py-3 border-r border-slate-100 last:border-r-0 align-middle"
              >
                {row.renderCell(car)}
              </td>
            ))}
            {Array.from({ length: emptySlotCount }).map((_, idx) => (
              <td
                key={`empty-cell-${row.id}-${idx}`}
                className="px-4 py-3 border-r border-slate-100 last:border-r-0 text-slate-300 bg-slate-50/20"
              >
                —
              </td>
            ))}
          </tr>
        );
      })}
    </>
  );
}
