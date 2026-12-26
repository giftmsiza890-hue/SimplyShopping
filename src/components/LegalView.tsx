import { LegalTab } from '../types';
import { LEGAL_DOCUMENTS } from '../data/legalDocs';

interface LegalViewProps {
  activeTab: LegalTab;
  onSelectTab: (tab: LegalTab) => void;
  onOpenCookieSettings: () => void;
}

export function LegalView({
  activeTab,
  onSelectTab,
  onOpenCookieSettings,
}: LegalViewProps) {
  const currentDoc =
    LEGAL_DOCUMENTS.find((d) => d.id === activeTab) || LEGAL_DOCUMENTS[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 text-balance mb-3">
          Legal &amp; Compliance Center
        </h1>
        <p className="text-base text-gray-600 leading-relaxed">
          Transparent policies covering FTC affiliate disclosures, privacy rights, terms of use, intellectual property, and web accessibility.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <nav
          aria-label="Legal documents"
          className="lg:col-span-3 flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0"
        >
          {LEGAL_DOCUMENTS.map((docItem) => {
            const active = docItem.id === currentDoc.id;
            return (
              <button
                key={docItem.id}
                type="button"
                onClick={() => onSelectTab(docItem.id)}
                aria-current={active ? 'page' : undefined}
                className={`text-left px-3.5 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F5132] text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {docItem.title}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenCookieSettings}
            className="text-left px-3.5 py-2.5 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-100 whitespace-nowrap shrink-0"
          >
            Cookie Settings
          </button>
        </nav>

        <article className="lg:col-span-9 bg-white border border-gray-200 rounded-xl p-6 sm:p-10 space-y-6">
          <div className="pb-6 border-b border-gray-100">
            <div className="text-xs text-gray-500 mb-2">
              Last updated {currentDoc.updated}
            </div>
            <h2 className="font-display text-2xl font-bold text-gray-900 mb-2">
              {currentDoc.title}
            </h2>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed max-w-2xl">
              {currentDoc.summary}
            </p>
          </div>

          <div className="space-y-6">
            {currentDoc.sections.map((section) => (
              <section key={section.heading} className="space-y-2.5">
                <h3 className="font-display text-lg font-semibold text-gray-900">
                  {section.heading}
                </h3>
                {section.body.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-sm text-gray-700 leading-relaxed max-w-[70ch]"
                  >
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
