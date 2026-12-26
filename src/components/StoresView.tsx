import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { AffiliateSetting, DealCategory, DEAL_CATEGORIES } from '../types';
import { VERIFIED_MERCHANTS } from '../data/catalog';
import { buildAffiliateUrl } from '../lib/affiliate';

interface StoresViewProps {
  affiliateSettings: Record<string, AffiliateSetting>;
  onStoreClick: (merchantId: string, category: DealCategory, hasTag: boolean) => void;
}

export function StoresView({
  affiliateSettings,
  onStoreClick,
}: StoresViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const filtered = useMemo(() => {
    return VERIFIED_MERCHANTS.filter((m) => {
      const matchesCat =
        selectedCategory === 'All' ||
        m.categories.includes(selectedCategory as DealCategory);
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.affiliateNetwork.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [query, selectedCategory]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 text-balance mb-3">
          Verified Online Stores
        </h1>
        <p className="text-base text-gray-600 leading-relaxed">
          Browse official daily deals, outlet, and clearance destinations across {VERIFIED_MERCHANTS.length} major retailers. Every link opens the retailer’s real public website directly.
        </p>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 mb-8 border-b border-gray-200">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['All', ...DEAL_CATEGORIES].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F5132] text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search
            className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter stores or networks..."
            aria-label="Filter stores or affiliate networks"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-lg text-gray-900 placeholder:text-gray-400 focus:border-[#0F5132] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
          <p className="text-sm text-gray-600 mb-4">
            No retailers match your current search.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('All');
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-500">
                  <th className="py-3 px-5">Retailer</th>
                  <th className="py-3 px-5">Categories</th>
                  <th className="py-3 px-5">Affiliate Program</th>
                  <th className="py-3 px-5 text-right">Typical Rate</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filtered.map((merchant) => {
                  const setting = affiliateSettings[merchant.id];
                  const outbound = buildAffiliateUrl(merchant.dealsUrl, setting);
                  const primaryCategory = merchant.categories[0] || 'General Deals';
                  return (
                    <tr
                      key={merchant.id}
                      className="hover:bg-gray-50/70 transition-colors"
                    >
                      <td className="py-4 px-5 align-top min-w-[230px]">
                        <div className="font-display font-semibold text-gray-900">
                          {merchant.name}
                        </div>
                        <div className="font-mono text-xs text-gray-500 mb-1">
                          {merchant.domain}
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed max-w-sm">
                          {merchant.summary}
                        </p>
                      </td>
                      <td className="py-4 px-5 align-top text-xs text-gray-600 whitespace-nowrap">
                        {merchant.categories.join(' · ')}
                      </td>
                      <td className="py-4 px-5 align-top whitespace-nowrap">
                        <div className="text-xs font-medium text-gray-800">
                          {merchant.affiliateNetwork}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {outbound.hasAffiliateTag
                            ? 'Tag active'
                            : 'Direct link (untagged)'}
                        </div>
                        <a
                          href={merchant.affiliateSignupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#0F5132] hover:underline mt-1"
                        >
                          <span>Free signup</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </td>
                      <td className="py-4 px-5 align-top text-right font-mono text-xs text-gray-700 tabular-nums whitespace-nowrap">
                        {merchant.typicalCommissionText}
                      </td>
                      <td className="py-4 px-5 align-top text-right whitespace-nowrap">
                        <a
                          href={outbound.href}
                          target="_blank"
                          rel="sponsored nofollow noopener noreferrer"
                          onClick={() =>
                            onStoreClick(
                              merchant.id,
                              primaryCategory,
                              outbound.hasAffiliateTag
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] transition-colors"
                        >
                          <span>Open Deals</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
