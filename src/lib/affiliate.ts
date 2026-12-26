import { AffiliateSetting } from '../types';

export interface OutboundLinkResult {
  href: string;
  hasAffiliateTag: boolean;
  networkLabel: string;
}

export function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function buildAffiliateUrl(
  destinationUrl: string,
  setting?: AffiliateSetting
): OutboundLinkResult {
  if (!isSafeHttpsUrl(destinationUrl)) {
    return { href: '#', hasAffiliateTag: false, networkLabel: 'Invalid URL' };
  }

  if (!setting || !setting.active) {
    return {
      href: destinationUrl,
      hasAffiliateTag: false,
      networkLabel: 'Direct retailer link',
    };
  }

  const trimmedPrefix = (setting.deeplinkPrefix || '').trim();
  const trimmedKey = (setting.paramKey || '').trim();
  const trimmedTag = (setting.tagValue || '').trim();

  if (trimmedPrefix && isSafeHttpsUrl(trimmedPrefix)) {
    const encodedTarget = encodeURIComponent(destinationUrl);
    const separator = trimmedPrefix.includes('{{URL}}')
      ? trimmedPrefix.replace('{{URL}}', encodedTarget)
      : `${trimmedPrefix}${encodedTarget}`;
    return {
      href: separator,
      hasAffiliateTag: true,
      networkLabel: setting.networkName,
    };
  }

  if (trimmedKey && trimmedTag && /^[a-zA-Z0-9_-]+$/.test(trimmedKey)) {
    try {
      const url = new URL(destinationUrl);
      url.searchParams.set(trimmedKey, trimmedTag);
      return {
        href: url.toString(),
        hasAffiliateTag: true,
        networkLabel: setting.networkName,
      };
    } catch {
      return {
        href: destinationUrl,
        hasAffiliateTag: false,
        networkLabel: 'Direct retailer link',
      };
    }
  }

  return {
    href: destinationUrl,
    hasAffiliateTag: false,
    networkLabel: 'Direct retailer link',
  };
}

export function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function slugifyId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return cleaned || `item-${Date.now()}`;
}
