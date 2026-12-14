import type { CarListing, DealerProfile, MarketplaceFilters } from '../types/marketplace';

export function inferUsageCondition(
  mileageKm: number
): 'Foreign Used' | 'Nigerian Used' | 'Brand New' {
  if (mileageKm < 5000) return 'Brand New';
  if (mileageKm > 50000) return 'Nigerian Used';
  return 'Foreign Used';
}

export function filterAndSortListings(
  listings: CarListing[],
  filters: MarketplaceFilters,
  dealers: DealerProfile[]
): CarListing[] {
  const q = filters.query.trim().toLowerCase();
  const modelQ = filters.model.trim().toLowerCase();
  const minY = filters.yearMin ? Number(filters.yearMin) : null;
  const maxY = filters.yearMax ? Number(filters.yearMax) : null;
  const minP = filters.priceMin ? Number(filters.priceMin) : null;
  const maxP = filters.priceMax ? Number(filters.priceMax) : null;
  const maxM = filters.maxMileage ? Number(filters.maxMileage) : null;

  const active = listings.filter((car) => {
    if (car.status === 'sold') return false;
    if (q) {
      const haystack =
        `${car.year} ${car.make} ${car.model} ${car.trim} ${car.location} ${car.vin} ${car.bodyType}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (filters.make !== 'All' && car.make !== filters.make) return false;
    if (filters.bodyType && filters.bodyType !== 'All' && car.bodyType !== filters.bodyType) {
      return false;
    }
    if (
      modelQ &&
      !car.model.toLowerCase().includes(modelQ) &&
      !car.trim.toLowerCase().includes(modelQ)
    ) {
      return false;
    }
    if (minY !== null && car.year < minY) return false;
    if (maxY !== null && car.year > maxY) return false;
    if (minP !== null && car.priceNgn < minP) return false;
    if (maxP !== null && car.priceNgn > maxP) return false;
    if (maxM !== null && car.mileageKm > maxM) return false;
    if (filters.transmission !== 'All' && car.transmission !== filters.transmission) return false;
    if (
      filters.transmissions &&
      filters.transmissions.length > 0 &&
      !filters.transmissions.includes(car.transmission)
    ) {
      return false;
    }
    if (
      filters.fuelTypes &&
      filters.fuelTypes.length > 0 &&
      !filters.fuelTypes.includes(car.fuelType)
    ) {
      return false;
    }
    if (filters.usageConditions && filters.usageConditions.length > 0) {
      const inferredUsage = inferUsageCondition(car.mileageKm);
      if (!filters.usageConditions.includes(inferredUsage)) return false;
    }
    if (filters.verifiedOnly) {
      const dealer = dealers.find((d) => d.id === car.dealerId);
      if (!dealer?.verified) return false;
    }
    if (filters.location !== 'All' && car.city !== filters.location) return false;
    if (filters.locations && filters.locations.length > 0 && !filters.locations.includes(car.city)) {
      return false;
    }
    if (filters.condition === 'A+' && car.condition.overallGrade !== 'A+') return false;
    if (
      filters.condition === 'A' &&
      car.condition.overallGrade !== 'A' &&
      car.condition.overallGrade !== 'A+'
    ) {
      return false;
    }
    if (filters.condition === 'accident_free' && !car.condition.accidentFree) return false;
    if (filters.condition === 'customs_cleared' && !car.condition.customsCleared) return false;
    if (filters.dealerId !== 'All' && car.dealerId !== filters.dealerId) return false;
    return true;
  });

  const sorted = [...active];
  switch (filters.sortBy) {
    case 'price_asc':
      sorted.sort((a, b) => a.priceNgn - b.priceNgn);
      break;
    case 'price_desc':
      sorted.sort((a, b) => b.priceNgn - a.priceNgn);
      break;
    case 'popular':
      sorted.sort((a, b) => b.views - a.views);
      break;
    case 'updated':
      sorted.sort((a, b) => b.inquiries - a.inquiries || b.views - a.views);
      break;
    case 'mileage_asc':
      sorted.sort((a, b) => a.mileageKm - b.mileageKm);
      break;
    case 'year_desc':
      sorted.sort((a, b) => b.year - a.year || b.priceNgn - a.priceNgn);
      break;
    case 'newest':
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        const rankA = dealers.find((d) => d.id === a.dealerId)?.rank ?? 99;
        const rankB = dealers.find((d) => d.id === b.dealerId)?.rank ?? 99;
        return rankA - rankB;
      });
      break;
  }
  return sorted;
}
