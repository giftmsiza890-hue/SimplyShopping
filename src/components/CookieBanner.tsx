import { CookiePreferences } from '../types';

interface CookieBannerProps {
  visible: boolean;
  onSave: (prefs: CookiePreferences) => void;
  onOpenPrivacy: () => void;
}

export function CookieBanner({
  visible,
  onSave,
  onOpenPrivacy,
}: CookieBannerProps) {
  if (!visible) return null;

  return (
    <aside
      aria-label="Cookie and privacy preferences"
      className="fixed bottom-0 inset-x-0 z-50 bg-white border-t border-gray-200 px-4 py-3 sm:px-6"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-gray-600 leading-relaxed max-w-3xl">
          SimplyShopping uses essential browser storage for saved deals and optional click analytics only with your consent.{' '}
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="underline text-gray-900 hover:text-[#0F5132]"
          >
            Privacy Policy
          </button>
          .
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onSave({
                essential: true,
                analytics: false,
                decidedAt: new Date().toISOString(),
              })
            }
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() =>
              onSave({
                essential: true,
                analytics: true,
                decidedAt: new Date().toISOString(),
              })
            }
            className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] transition-colors whitespace-nowrap"
          >
            Accept Analytics
          </button>
        </div>
      </div>
    </aside>
  );
}
