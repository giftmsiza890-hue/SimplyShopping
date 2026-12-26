import { CurrencyCode, DealCategory, DealType, DEAL_CATEGORIES, DEAL_TYPES, CURRENCIES } from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HTTPS_URL_PATTERN = /^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/;
export const PARAM_KEY_PATTERN = /^[a-zA-Z0-9_-]*$/;

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateDealInput(input: {
  id: string;
  title: string;
  summary: string;
  merchantId: string;
  merchantName: string;
  category: string;
  dealType: string;
  discountLabel: string;
  destinationUrl: string;
  imageUrl?: string;
  priceText?: string;
  originalPriceText?: string;
  commissionRateEstimate?: number;
}): ValidationResult {
  if (!ID_PATTERN.test(input.id) || input.id.length < 1 || input.id.length > 128) {
    return { valid: false, error: 'Deal ID must use letters, numbers, hyphens, or underscores only (max 128 characters).' };
  }
  if (input.title.trim().length < 3 || input.title.trim().length > 140) {
    return { valid: false, error: 'Title must be between 3 and 140 characters.' };
  }
  if (input.summary.trim().length < 5 || input.summary.trim().length > 420) {
    return { valid: false, error: 'Summary must be between 5 and 420 characters.' };
  }
  if (!ID_PATTERN.test(input.merchantId) || input.merchantId.length > 64) {
    return { valid: false, error: 'Store ID must be alphanumeric with hyphens or underscores (max 64 characters).' };
  }
  if (input.merchantName.trim().length < 1 || input.merchantName.trim().length > 80) {
    return { valid: false, error: 'Store name is required (max 80 characters).' };
  }
  if (!DEAL_CATEGORIES.includes(input.category as DealCategory)) {
    return { valid: false, error: 'Choose a valid category.' };
  }
  if (!DEAL_TYPES.includes(input.dealType as DealType)) {
    return { valid: false, error: 'Choose a valid deal type.' };
  }
  if (input.discountLabel.trim().length < 1 || input.discountLabel.trim().length > 60) {
    return { valid: false, error: 'Savings label is required (max 60 characters).' };
  }
  if (
    input.destinationUrl.trim().length < 12 ||
    input.destinationUrl.trim().length > 500 ||
    !HTTPS_URL_PATTERN.test(input.destinationUrl.trim())
  ) {
    return { valid: false, error: 'Destination link must be a valid https:// URL.' };
  }
  if (input.imageUrl && input.imageUrl.length > 300) {
    return { valid: false, error: 'Image path must be 300 characters or fewer.' };
  }
  if (input.priceText && input.priceText.length > 60) {
    return { valid: false, error: 'Price label must be 60 characters or fewer.' };
  }
  if (input.originalPriceText && input.originalPriceText.length > 60) {
    return { valid: false, error: 'Original price label must be 60 characters or fewer.' };
  }
  if (
    typeof input.commissionRateEstimate === 'number' &&
    (Number.isNaN(input.commissionRateEstimate) ||
      input.commissionRateEstimate < 0 ||
      input.commissionRateEstimate > 0.5)
  ) {
    return { valid: false, error: 'Estimated commission rate must be between 0% and 50%.' };
  }
  return { valid: true };
}

export function validateAffiliateSettingInput(input: {
  merchantId: string;
  merchantName: string;
  networkName: string;
  paramKey: string;
  tagValue: string;
  deeplinkPrefix?: string;
}): ValidationResult {
  if (!ID_PATTERN.test(input.merchantId) || input.merchantId.length > 64) {
    return { valid: false, error: 'Invalid merchant ID.' };
  }
  if (!input.merchantName.trim() || input.merchantName.length > 80) {
    return { valid: false, error: 'Merchant name is required (max 80 chars).' };
  }
  if (!input.networkName.trim() || input.networkName.length > 80) {
    return { valid: false, error: 'Affiliate network name is required (max 80 chars).' };
  }
  if (!PARAM_KEY_PATTERN.test(input.paramKey) || input.paramKey.length > 64) {
    return { valid: false, error: 'Query parameter name may only use letters, numbers, hyphens, or underscores.' };
  }
  if (input.tagValue.length > 160) {
    return { valid: false, error: 'Affiliate tag value must be 160 characters or fewer.' };
  }
  if (input.deeplinkPrefix && input.deeplinkPrefix.trim().length > 0) {
    if (input.deeplinkPrefix.length > 300 || !HTTPS_URL_PATTERN.test(input.deeplinkPrefix.trim().replace('{{URL}}', 'https://example.com'))) {
      return { valid: false, error: 'Deeplink prefix must start with https:// (optional {{URL}} placeholder allowed).' };
    }
  }
  return { valid: true };
}

export function validateCommissionLogInput(input: {
  networkName: string;
  merchantName: string;
  amount: number;
  currency: string;
  period: string;
  note?: string;
}): ValidationResult {
  if (!input.networkName.trim() || input.networkName.length > 80) {
    return { valid: false, error: 'Network name is required (max 80 characters).' };
  }
  if (!input.merchantName.trim() || input.merchantName.length > 80) {
    return { valid: false, error: 'Store name is required (max 80 characters).' };
  }
  if (!Number.isFinite(input.amount) || input.amount < 0 || input.amount > 1000000) {
    return { valid: false, error: 'Enter a valid commission amount between 0 and 1,000,000.' };
  }
  if (!CURRENCIES.includes(input.currency as CurrencyCode)) {
    return { valid: false, error: 'Choose a supported currency.' };
  }
  if (input.period.trim().length < 3 || input.period.trim().length > 40) {
    return { valid: false, error: 'Period must be between 3 and 40 characters (for example, Dec 2026).' };
  }
  if (input.note && input.note.length > 240) {
    return { valid: false, error: 'Note must be 240 characters or fewer.' };
  }
  return { valid: true };
}
