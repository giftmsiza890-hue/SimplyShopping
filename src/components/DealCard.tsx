import { useState } from 'react';
import { Bookmark, ExternalLink, Info } from 'lucide-react';
import { AffiliateSetting, DealItem } from '../types';
import { buildAffiliateUrl, extractDomain } from '../lib/affiliate';

interface DealCardProps {
  deal: DealItem;
  affiliateSetting?: AffiliateSetting;
  isSaved: boolean;
  onToggleSave: (dealId: string) => void;
  onShopClick: (deal: DealItem, hasAffiliateTag: boolean) => void;
  onOpenDetails: (deal: DealItem) => void;
}

const CATEGORY_SURFACE_STYLES: Record<string, { bg: string; accent: string }> = {
  'Tech & Audio': { bg: 'bg-[#EEF1F4]', accent: 'text-[#1F2937]' },
  Computers: { bg: 'bg-[#EDF0F3]', accent: 'text-[#111827]' },
  'Apparel & Shoes': { bg: 'bg-[#F0F2F1]', accent: 'text-[#0F5132]' },
  'Beauty & Care': { bg: 'bg-[#F2F0F2]', accent: 'text-[#374151]' },
  'Home & Tools': { bg: 'bg-[#F1F0EE]', accent: 'text-[#1F2937]' },
  Outdoors: { bg: 'bg-[#ECF1EE]', accent: 'text-[#0F5132]' },
  'General Deals': { bg: 'bg-[#F0F1F3]', accent: 'text-[#1F2937]' },
};

export function DealCard({
  deal,
  affiliateSetting,
  isSaved,
  onToggleSave,
  onShopClick,
  onOpenDetails,
}: DealCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const outbound = buildAffiliateUrl(deal.destinationUrl, affiliateSetting);
  const domain = extractDomain(deal.destinationUrl);
  const surface = CATEGORY_SURFACE_STYLES[deal.category] || {
    bg: 'bg-gray-100',
    accent: 'text-gray-800',
  };

  return (
    <article className="group bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:border-gray-300">
      {/* 4:3 visual area: Studio photograph OR intentional Swiss typographic retailer panel */}
      <button
        type="button"
        onClick={() => onOpenDetails(deal)}
        className="relative aspect-[4/3] w-full overflow-hidden text-left bg-gray-100 block focus-visible:outline-offset-[-2px]"
        aria-label={`View details for ${deal.title}`}
      >
        {deal.imageUrl && !imgFailed ? (
          <img
            src={deal.imageUrl}
            alt={deal.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className={`w-full h-full ${surface.bg} p-6 flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{deal.dealType}</span>
              <span className="font-mono">{domain}</span>
            </div>
            <div>
              <div
                className={`font-display text-3xl font-bold tracking-tight ${surface.accent} leading-none`}
              >
                {deal.merchantName}
              </div>
              <div className="mt-2 text-xs text-gray-600">{deal.category}</div>
            </div>
            <div className="h-px w-full bg-gray-900/10" aria-hidden="true" />
          </div>
        )}
      </button>

      {/* Card body */}
      <div className="p-5 flex flex-col flex-1">
        {/* Clean unboxed inline metadata — zero pills */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-gray-500 mb-2">
          <span className="font-medium text-gray-700">{deal.merchantName}</span>
          <span aria-hidden="true">·</span>
          <span>{deal.dealType}</span>
          <span aria-hidden="true">·</span>
          <span>{deal.category}</span>
        </div>

        <h3 className="font-display text-[17px] font-semibold text-gray-900 leading-snug line-clamp-2 mb-2">
          <button
            type="button"
            onClick={() => onOpenDetails(deal)}
            className="text-left hover:text-[#0F5132] transition-colors"
          >
            {deal.title}
          </button>
        </h3>

        <p className="text-sm text-gray-600 leading-relaxed line-clamp-2 mb-5">
          {deal.summary}
        </p>

        {/* Bottom baseline */}
        <div className="mt-auto pt-4 border-t border-gray-100 space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono text-sm font-medium text-[#0F5132] tabular-nums">
              {deal.discountLabel}
            </span>
            <span className="font-mono text-xs text-gray-500 tabular-nums whitespace-nowrap">
              {deal.priceText || 'Check live price'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={outbound.href}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              onClick={() => onShopClick(deal, outbound.hasAffiliateTag)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] transition-colors whitespace-nowrap"
            >
              <span>Shop Deal</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => onToggleSave(deal.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? `Remove ${deal.title} from saved` : `Save ${deal.title}`}
              className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border transition-colors shrink-0 ${
                isSaved
                  ? 'border-[#0F5132] bg-[#0F5132]/10 text-[#0F5132]'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenDetails(deal)}
              aria-label={`More details about ${deal.title}`}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors shrink-0"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
