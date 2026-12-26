import { ActiveRoute, LegalTab } from '../types';

interface FooterProps {
  onNavigate: (route: ActiveRoute) => void;
  onOpenLegal: (tab: LegalTab) => void;
  onOpenCookieSettings: () => void;
}

export function Footer({
  onNavigate,
  onOpenLegal,
  onOpenCookieSettings,
}: FooterProps) {
  return (
    <footer className="border-t border-gray-200 bg-white mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-gray-100">
          <div className="md:col-span-5 space-y-3">
            <div className="font-display text-lg font-bold text-gray-900">
              SimplyShopping
            </div>
            <p className="text-sm text-gray-600 leading-relaxed max-w-md">
              An independent directory pointing shoppers directly to official daily deals, clearance hubs, and refurbished stores across major online retailers.
            </p>
            <p className="text-xs text-gray-500 leading-relaxed max-w-md">
              Affiliate disclosure: When you buy through qualifying links on this site, SimplyShopping may earn a small commission at no additional cost to you. Prices and stock are verified on the retailer’s website.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold text-gray-900">Browse</h2>
            <ul className="space-y-2 text-sm text-gray-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('deals')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Daily Deals &amp; Sales
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('stores')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Verified Store Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('saved')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Saved Deals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Owner Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="text-xs font-semibold text-gray-900">
              Legal &amp; Compliance
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('disclosure')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Affiliate Disclosure
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('dmca')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Copyright &amp; DMCA
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('accessibility')}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Accessibility
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="hover:text-[#0F5132] transition-colors"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} SimplyShopping. All trademarks belong to their respective owners.</p>
          <p>
            <a href="/sitemap.xml" className="hover:text-gray-900 underline">
              Sitemap
            </a>
            <span className="mx-2" aria-hidden="true">·</span>
            <a href="/robots.txt" className="hover:text-gray-900 underline">
              Robots.txt
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
