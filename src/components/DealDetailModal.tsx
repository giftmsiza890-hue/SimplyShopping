import { useState } from 'react';
import { Bookmark, Check, Copy, ExternalLink, X } from 'lucide-react';
import { AffiliateSetting, DealItem } from '../types';
import { buildAffiliateUrl, extractDomain } from '../lib/affiliate';

interface DealDetailModalProps {
  deal: DealItem;
  affiliateSetting?: AffiliateSetting;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (dealId: string) => void;
  onShopClick: (deal: DealItem, hasAffiliateTag: boolean) => void;
  onOpenDisclosure: () => void;
}

export function DealDetailModal({
  deal,
  affiliateSetting,
  isSaved,
  onClose,
  onToggleSave,
  onShopClick,
  onOpenDisclosure,
}: DealDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const outbound = buildAffiliateUrl(deal.destinationUrl, affiliateSetting);
  const domain = extractDomain(deal.destinationUrl);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(deal.destinationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deal-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl bg-white border border-gray-200 rounded-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-gray-100">
          <div>
            <div className="flex items-center flex-wrap gap-x-2 text-xs text-gray-500 mb-1.5">
              <span className="font-medium text-gray-800">{deal.merchantName}</span>
              <span aria-hidden="true">·</span>
              <span>{deal.dealType}</span>
              <span aria-hidden="true">·</span>
              <span>{deal.category}</span>
            </div>
            <h2
              id="deal-modal-title"
              className="font-display text-xl sm:text-2xl font-semibold text-gray-900 leading-tight"
            >
              {deal.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deal details"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-6">
          {deal.imageUrl && (
            <div className="aspect-[16/9] w-full rounded-lg overflow-hidden bg-gray-100">
              <img
                src={deal.imageUrl}
                alt={deal.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <p className="text-sm sm:text-base text-gray-700 leading-relaxed">
            {deal.summary}
          </p>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-gray-100 text-sm">
            <div>
              <dt className="text-xs text-gray-500 mb-0.5">Offer status</dt>
              <dd className="font-mono font-medium text-[#0F5132] tabular-nums">
                {deal.discountLabel}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 mb-0.5">Price note</dt>
              <dd className="font-mono text-gray-900 tabular-nums">
                {deal.priceText || 'Check live price'}
                {deal.originalPriceText ? ` · ${deal.originalPriceText}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 mb-0.5">Official destination</dt>
              <dd className="font-mono text-gray-800">{domain}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500 mb-0.5">Link verification</dt>
              <dd className="text-gray-800">{deal.lastVerified}</dd>
            </div>
          </dl>

          <p className="text-xs text-gray-500 leading-relaxed">
            Affiliate transparency:{' '}
            {outbound.hasAffiliateTag
              ? `This outbound link includes an active ${outbound.networkLabel} referral tag. SimplyShopping may earn a small commission at no extra cost to you.`
              : 'This link currently goes directly to the retailer with no affiliate tag active. Once configured in the Dashboard, qualifying purchases can earn a small referral commission.'}{' '}
            <button
              type="button"
              onClick={onOpenDisclosure}
              className="underline text-gray-700 hover:text-[#0F5132]"
            >
              Read full disclosure
            </button>
            .
          </p>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSave(deal.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                isSaved
                  ? 'border-[#0F5132] bg-[#0F5132]/10 text-[#0F5132]'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                fill={isSaved ? 'currentColor' : 'none'}
              />
              <span>{isSaved ? 'Saved' : 'Save Deal'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#0F5132]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>

          <a
            href={outbound.href}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            onClick={() => onShopClick(deal, outbound.hasAffiliateTag)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] transition-colors whitespace-nowrap"
          >
            <span>Visit {deal.merchantName}</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}
