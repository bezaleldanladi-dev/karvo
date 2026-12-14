import type {
  CarListing,
  ChatThread,
  CommunityPost,
  DealerProfile,
  MarketplaceFilters,
} from '../types/marketplace';

export const DEFAULT_FILTERS: MarketplaceFilters = {
  query: '',
  make: 'All',
  model: '',
  bodyType: 'All',
  yearMin: '',
  yearMax: '',
  priceMin: '',
  priceMax: '',
  maxMileage: '',
  transmission: 'All',
  transmissions: [],
  fuelTypes: [],
  usageConditions: [],
  verifiedOnly: false,
  location: 'All',
  locations: [],
  condition: 'All',
  dealerId: 'All',
  sortBy: 'newest',
};

export const SEED_DEALERS: DealerProfile[] = [];

export const SEED_LISTINGS: CarListing[] = [];

export const SEED_CHAT_THREADS: ChatThread[] = [];

export const SEED_COMMUNITY_POSTS: CommunityPost[] = [];
