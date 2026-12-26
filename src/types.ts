export type DealCategory =
  | 'Tech & Audio'
  | 'Computers'
  | 'Apparel & Shoes'
  | 'Beauty & Care'
  | 'Home & Tools'
  | 'Outdoors'
  | 'General Deals';

export type DealType =
  | 'Daily Deal'
  | 'Clearance'
  | 'Refurbished'
  | 'Seasonal Sale'
  | 'Member Offer';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'ZAR' | 'CAD' | 'AUD';

export interface DealItem {
  id: string;
  title: string;
  summary: string;
  merchantId: string;
  merchantName: string;
  category: DealCategory;
  dealType: DealType;
  discountLabel: string;
  destinationUrl: string;
  imageUrl?: string;
  priceText?: string;
  originalPriceText?: string;
  commissionRateEstimate?: number;
  featured: boolean;
  active: boolean;
  lastVerified: string;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  source?: 'curated' | 'firestore';
}

export interface MerchantDirectoryEntry {
  id: string;
  name: string;
  domain: string;
  dealsUrl: string;
  categories: DealCategory[];
  affiliateNetwork: string;
  affiliateSignupUrl: string;
  defaultParamKey: string;
  typicalCommissionText: string;
  summary: string;
}

export interface AffiliateSetting {
  merchantId: string;
  merchantName: string;
  networkName: string;
  paramKey: string;
  tagValue: string;
  deeplinkPrefix?: string;
  active: boolean;
  ownerId?: string;
  updatedAt?: unknown;
}

export interface ClickEventRecord {
  id?: string;
  dealId: string;
  merchantId: string;
  category: DealCategory;
  hasAffiliateTag: boolean;
  userId?: string;
  timestampIso: string;
  source: 'local' | 'firestore';
}

export interface CommissionLog {
  id: string;
  networkName: string;
  merchantName: string;
  amount: number;
  currency: CurrencyCode;
  period: string;
  note?: string;
  ownerId?: string;
  createdAt?: unknown;
}

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  decidedAt: string;
}

export type ActiveRoute =
  | 'deals'
  | 'stores'
  | 'saved'
  | 'dashboard'
  | 'legal';

export type LegalTab =
  | 'disclosure'
  | 'privacy'
  | 'terms'
  | 'dmca'
  | 'accessibility'
  | 'contact';

export const DEAL_CATEGORIES: DealCategory[] = [
  'Tech & Audio',
  'Computers',
  'Apparel & Shoes',
  'Beauty & Care',
  'Home & Tools',
  'Outdoors',
  'General Deals',
];

export const DEAL_TYPES: DealType[] = [
  'Daily Deal',
  'Clearance',
  'Refurbished',
  'Seasonal Sale',
  'Member Offer',
];

export const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'ZAR', 'CAD', 'AUD'];

export const ADMIN_EMAIL = 'giftmsiza890@gmail.com';
