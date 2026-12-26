import { FormEvent, useMemo, useState } from 'react';
import { Download, ExternalLink, Plus, Trash2, Upload } from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AffiliateSetting,
  ClickEventRecord,
  CommissionLog,
  CURRENCIES,
  CurrencyCode,
  DEAL_CATEGORIES,
  DEAL_TYPES,
  DealCategory,
  DealItem,
  DealType,
} from '../types';
import { VERIFIED_MERCHANTS } from '../data/catalog';
import { buildAffiliateUrl, slugifyId } from '../lib/affiliate';
import {
  validateAffiliateSettingInput,
  validateCommissionLogInput,
  validateDealInput,
} from '../lib/validation';

interface DashboardViewProps {
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  deals: DealItem[];
  affiliateSettings: Record<string, AffiliateSetting>;
  clickEvents: ClickEventRecord[];
  commissionLogs: CommissionLog[];
  onSaveDeal: (deal: Omit<DealItem, 'createdAt' | 'updatedAt' | 'ownerId'>) => Promise<void>;
  onDeleteDeal: (dealId: string) => Promise<void>;
  onToggleDealField: (deal: DealItem, field: 'active' | 'featured') => Promise<void>;
  onSeedStarterDeals: () => Promise<void>;
  onSaveAffiliateSetting: (setting: Omit<AffiliateSetting, 'ownerId' | 'updatedAt'>) => Promise<void>;
  onAddCommissionLog: (log: Omit<CommissionLog, 'ownerId' | 'createdAt'>) => Promise<void>;
  onDeleteCommissionLog: (logId: string) => Promise<void>;
  busy: boolean;
}

type DashTab = 'overview' | 'deals' | 'affiliates' | 'commissions';

export function DashboardView({
  user,
  isAdmin,
  onSignIn,
  deals,
  affiliateSettings,
  clickEvents,
  commissionLogs,
  onSaveDeal,
  onDeleteDeal,
  onToggleDealField,
  onSeedStarterDeals,
  onSaveAffiliateSetting,
  onAddCommissionLog,
  onDeleteCommissionLog,
  busy,
}: DashboardViewProps) {
  const [tab, setTab] = useState<DashTab>('overview');
  const [formError, setFormError] = useState('');

  // Earnings projection calculator inputs (explicitly labeled as an estimate)
  const [estClicks, setEstClicks] = useState(2500);
  const [estConvPct, setEstConvPct] = useState(2.5);
  const [estOrderVal, setEstOrderVal] = useState(65);
  const [estCommPct, setEstCommPct] = useState(4.0);

  // Deal form state
  const [dealTitle, setDealTitle] = useState('');
  const [dealSummary, setDealSummary] = useState('');
  const [dealMerchantId, setDealMerchantId] = useState('amazon');
  const [dealCategory, setDealCategory] = useState<DealCategory>('General Deals');
  const [dealType, setDealType] = useState<DealType>('Daily Deal');
  const [dealDiscount, setDealDiscount] = useState('');
  const [dealUrl, setDealUrl] = useState('https://');
  const [dealPrice, setDealPrice] = useState('');
  const [dealRatePct, setDealRatePct] = useState('3');
  const [dealFeatured, setDealFeatured] = useState(false);

  // Affiliate setting draft inputs per merchant
  const [tagDrafts, setTagDrafts] = useState<Record<string, { paramKey: string; tagValue: string; deeplinkPrefix: string; active: boolean }>>({});

  // Commission log form state
  const [logNetwork, setLogNetwork] = useState('Amazon Associates');
  const [logMerchant, setLogMerchant] = useState('Amazon');
  const [logAmount, setLogAmount] = useState('');
  const [logCurrency, setLogCurrency] = useState<CurrencyCode>('USD');
  const [logPeriod, setLogPeriod] = useState('Dec 2026');
  const [logNote, setLogNote] = useState('');

  const configuredTagsCount = useMemo(
    () =>
      Object.values(affiliateSettings).filter(
        (s) => s.active && (s.tagValue.trim() || (s.deeplinkPrefix || '').trim())
      ).length,
    [affiliateSettings]
  );

  const activeDealsCount = useMemo(
    () => deals.filter((d) => d.active).length,
    [deals]
  );

  const clicksByMerchant = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of clickEvents) {
      counts.set(c.merchantId, (counts.get(c.merchantId) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([merchantId, count]) => ({
        merchantId,
        name:
          VERIFIED_MERCHANTS.find((m) => m.id === merchantId)?.name || merchantId,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [clickEvents]);

  const maxMerchantClicks = Math.max(1, ...clicksByMerchant.map((x) => x.count));

  const totalsByCurrency = useMemo(() => {
    const totals = new Map<string, number>();
    for (const log of commissionLogs) {
      totals.set(log.currency, (totals.get(log.currency) || 0) + log.amount);
    }
    return Array.from(totals.entries());
  }, [commissionLogs]);

  const estOrders = estClicks * (estConvPct / 100);
  const estRevenue = estOrders * estOrderVal * (estCommPct / 100);

  const handleDealSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const merchant = VERIFIED_MERCHANTS.find((m) => m.id === dealMerchantId);
    const id = slugifyId(`${dealMerchantId}-${dealTitle}`);
    const rate = Number(dealRatePct) / 100;
    const payload = {
      id,
      title: dealTitle.trim(),
      summary: dealSummary.trim(),
      merchantId: dealMerchantId,
      merchantName: merchant?.name || dealMerchantId,
      category: dealCategory,
      dealType,
      discountLabel: dealDiscount.trim(),
      destinationUrl: dealUrl.trim(),
      priceText: dealPrice.trim() || 'Check live price',
      originalPriceText: '',
      commissionRateEstimate: Number.isFinite(rate) ? rate : 0.03,
      featured: dealFeatured,
      active: true,
      lastVerified: `Added ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
    };

    const check = validateDealInput(payload);
    if (!check.valid) {
      setFormError(check.error || 'Please check the deal fields.');
      return;
    }

    try {
      await onSaveDeal(payload);
      setDealTitle('');
      setDealSummary('');
      setDealDiscount('');
      setDealUrl('https://');
      setDealPrice('');
      setDealFeatured(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save deal.');
    }
  };

  const handleExportCsv = () => {
    const header = ['id', 'title', 'merchantName', 'category', 'dealType', 'discountLabel', 'destinationUrl', 'active'];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = deals.map((d) =>
      [d.id, d.title, d.merchantName, d.category, d.dealType, d.discountLabel, d.destinationUrl, d.active]
        .map(escape)
        .join(',')
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'simplyshopping-deals.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getTagDraft = (merchantId: string) => {
    if (tagDrafts[merchantId]) return tagDrafts[merchantId];
    const saved = affiliateSettings[merchantId];
    const merchant = VERIFIED_MERCHANTS.find((m) => m.id === merchantId);
    return {
      paramKey: saved?.paramKey ?? merchant?.defaultParamKey ?? 'tag',
      tagValue: saved?.tagValue ?? '',
      deeplinkPrefix: saved?.deeplinkPrefix ?? '',
      active: saved?.active ?? false,
    };
  };

  const handleSaveMerchantTag = async (merchantId: string) => {
    setFormError('');
    const merchant = VERIFIED_MERCHANTS.find((m) => m.id === merchantId);
    if (!merchant) return;
    const draft = getTagDraft(merchantId);
    const payload = {
      merchantId,
      merchantName: merchant.name,
      networkName: merchant.affiliateNetwork,
      paramKey: draft.paramKey.trim(),
      tagValue: draft.tagValue.trim(),
      deeplinkPrefix: draft.deeplinkPrefix.trim(),
      active: draft.active,
    };
    const check = validateAffiliateSettingInput(payload);
    if (!check.valid) {
      setFormError(check.error || 'Invalid affiliate tag configuration.');
      return;
    }
    try {
      await onSaveAffiliateSetting(payload);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save affiliate tag.');
    }
  };

  const handleCommissionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const payload = {
      id: `comm-${Date.now()}`,
      networkName: logNetwork.trim(),
      merchantName: logMerchant.trim(),
      amount: Number(logAmount),
      currency: logCurrency,
      period: logPeriod.trim(),
      note: logNote.trim(),
    };
    const check = validateCommissionLogInput(payload);
    if (!check.valid) {
      setFormError(check.error || 'Check commission log inputs.');
      return;
    }
    try {
      await onAddCommissionLog(payload);
      setLogAmount('');
      setLogNote('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to record payout.');
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">
            Dashboard
          </h1>
          <p className="text-sm sm:text-base text-gray-600 max-w-2xl">
            Track outbound clicks, manage verified deals, connect your free affiliate program tags, and record real confirmed commissions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap self-start"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export Deals CSV</span>
        </button>
      </div>

      {/* Role notice */}
      {!user ? (
        <div className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-gray-700">
            Viewing local session stats. Sign in with your verified administrator Google account to manage cloud deals, affiliate tags, and payout logs.
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] transition-colors whitespace-nowrap shrink-0"
          >
            Sign In with Google
          </button>
        </div>
      ) : !isAdmin ? (
        <div className="bg-white border border-gray-200 rounded-xl p-5 text-sm text-gray-700">
          Signed in as <span className="font-medium text-gray-900">{user.email}</span>. You can review your own tracked outbound clicks and estimate affiliate earnings here. Only the site owner can publish deals, edit affiliate tags, or log payouts.
        </div>
      ) : null}

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="text-xs text-gray-500 mb-1">Outbound Clicks</div>
          <div className="font-mono text-2xl font-semibold text-gray-900 tabular-nums">
            {clickEvents.length}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            Tracked real clicks
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="text-xs text-gray-500 mb-1">Active Deals</div>
          <div className="font-mono text-2xl font-semibold text-gray-900 tabular-nums">
            {activeDealsCount}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {deals.length} total listings
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="text-xs text-gray-500 mb-1">Affiliate Tags Live</div>
          <div className="font-mono text-2xl font-semibold text-gray-900 tabular-nums">
            {configuredTagsCount} / {VERIFIED_MERCHANTS.length}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            Connected stores
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="text-xs text-gray-500 mb-1">Logged Commissions</div>
          <div className="font-mono text-2xl font-semibold text-[#0F5132] tabular-nums">
            {totalsByCurrency.length === 0
              ? '$0.00'
              : totalsByCurrency
                  .map(([curr, total]) => `${curr} ${total.toFixed(2)}`)
                  .join(' · ')}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            Confirmed manual entries
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-gray-200/70 rounded-lg w-fit overflow-x-auto max-w-full">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'deals', label: 'Manage Deals' },
            { id: 'affiliates', label: 'Affiliate Tags' },
            { id: 'commissions', label: 'Commissions' },
          ] as { id: DashTab; label: string }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setFormError('');
              }}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {formError && (
        <div
          role="alert"
          className="p-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {formError}
        </div>
      )}

      {/* TAB 1: Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Top retailers */}
          <div className="lg:col-span-7 bg-white border border-gray-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-gray-900">
                Clicks by Store
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Updates automatically whenever a shopper clicks through to an online store.
              </p>
            </div>

            {clicksByMerchant.length === 0 ? (
              <div className="py-10 text-center text-sm text-gray-500 border-t border-gray-100">
                No outbound clicks recorded yet. Click any “Shop Deal” link on the storefront to see live tracking appear here.
              </div>
            ) : (
              <ul className="space-y-3 pt-2 border-t border-gray-100">
                {clicksByMerchant.map((row) => (
                  <li key={row.merchantId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-gray-800">{row.name}</span>
                      <span className="font-mono text-xs text-gray-600 tabular-nums">
                        {row.count} {row.count === 1 ? 'click' : 'clicks'}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0F5132] rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(4, (row.count / maxMerchantClicks) * 100)}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Recent clicks table */}
            {clickEvents.length > 0 && (
              <div className="pt-4 border-t border-gray-100">
                <h3 className="text-xs font-semibold text-gray-700 mb-3">
                  Recent Outbound Clicks
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="text-gray-500 border-b border-gray-100">
                        <th className="py-2 pr-3 font-medium">Store</th>
                        <th className="py-2 pr-3 font-medium">Category</th>
                        <th className="py-2 pr-3 font-medium">Tag</th>
                        <th className="py-2 text-right font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {clickEvents.slice(0, 8).map((ev, i) => (
                        <tr key={ev.id || `${ev.dealId}-${i}`}>
                          <td className="py-2 pr-3 font-medium text-gray-800 capitalize">
                            {ev.merchantId}
                          </td>
                          <td className="py-2 pr-3 text-gray-600">{ev.category}</td>
                          <td className="py-2 pr-3 text-gray-600">
                            {ev.hasAffiliateTag ? 'Tagged' : 'Direct'}
                          </td>
                          <td className="py-2 text-right font-mono text-gray-500 tabular-nums whitespace-nowrap">
                            {new Date(ev.timestampIso).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Transparent Projection Calculator */}
          <div className="lg:col-span-5 bg-white border border-gray-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-gray-900">
                Earnings Estimator
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Planning calculator only — not live revenue. Adjust assumptions based on your actual traffic and affiliate network rates.
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-gray-100 text-sm">
              <label className="block">
                <div className="flex justify-between mb-1">
                  <span className="text-gray-700">Monthly outbound clicks</span>
                  <span className="font-mono text-gray-900 tabular-nums">
                    {estClicks.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={50000}
                  step={100}
                  value={estClicks}
                  onChange={(e) => setEstClicks(Number(e.target.value))}
                  className="w-full accent-[#0F5132]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between mb-1">
                  <span className="text-gray-700">Buyer conversion rate (%)</span>
                  <span className="font-mono text-gray-900 tabular-nums">
                    {estConvPct.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.5}
                  value={estConvPct}
                  onChange={(e) => setEstConvPct(Number(e.target.value))}
                  className="w-full accent-[#0F5132]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between mb-1">
                  <span className="text-gray-700">Average order value (USD)</span>
                  <span className="font-mono text-gray-900 tabular-nums">
                    ${estOrderVal}
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={300}
                  step={5}
                  value={estOrderVal}
                  onChange={(e) => setEstOrderVal(Number(e.target.value))}
                  className="w-full accent-[#0F5132]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between mb-1">
                  <span className="text-gray-700">Average commission rate (%)</span>
                  <span className="font-mono text-gray-900 tabular-nums">
                    {estCommPct.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={0.5}
                  value={estCommPct}
                  onChange={(e) => setEstCommPct(Number(e.target.value))}
                  className="w-full accent-[#0F5132]"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-gray-200 flex items-baseline justify-between">
              <div>
                <div className="text-xs text-gray-500">Projected monthly estimate</div>
                <div className="text-xs text-gray-500 tabular-nums">
                  ~{Math.round(estOrders)} qualifying orders
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-[#0F5132] tabular-nums">
                ${estRevenue.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Manage Deals */}
      {tab === 'deals' && (
        <div className="space-y-6">
          {isAdmin && (
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-gray-900">
                    Publish a New Deal
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Always link directly to an official https:// retailer product or sale page.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onSeedStarterDeals}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 whitespace-nowrap self-start"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Starter Deals to Cloud</span>
                </button>
              </div>

              <form onSubmit={handleDealSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="block text-xs font-medium text-gray-700 mb-1">
                    Deal Title
                  </span>
                  <input
                    required
                    value={dealTitle}
                    onChange={(e) => setDealTitle(e.target.value)}
                    placeholder="e.g., Best Buy Weekly Laptop Markdowns"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-gray-700 mb-1">
                    Retailer
                  </span>
                  <select
                    value={dealMerchantId}
                    onChange={(e) => setDealMerchantId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:border-[#0F5132] focus:outline-none"
                  >
                    {VERIFIED_MERCHANTS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block md:col-span-2">
                  <span className="block text-xs font-medium text-gray-700 mb-1">
                    Official HTTPS Link
                  </span>
                  <input
                    required
                    type="url"
                    value={dealUrl}
                    onChange={(e) => setDealUrl(e.target.value)}
                    placeholder="https://www.example.com/deals"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-gray-700 mb-1">
                    Category
                  </span>
                  <select
                    value={dealCategory}
                    onChange={(e) => setDealCategory(e.target.value as DealCategory)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:border-[#0F5132] focus:outline-none"
                  >
                    {DEAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-gray-700 mb-1">
                    Deal Type
                  </span>
                  <select
                    value={dealType}
                    onChange={(e) => setDealType(e.target.value as DealType)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:border-[#0F5132] focus:outline-none"
                  >
                    {DEAL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-gray-700 mb-1">
                    Savings Label
                  </span>
                  <input
                    required
                    value={dealDiscount}
                    onChange={(e) => setDealDiscount(e.target.value)}
                    placeholder="e.g., Up to 30% off select items"
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs font-medium text-gray-700 mb-1">
                      Price Note
                    </span>
                    <input
                      value={dealPrice}
                      onChange={(e) => setDealPrice(e.target.value)}
                      placeholder="Check live price"
                      className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-xs font-medium text-gray-700 mb-1">
                      Est. Comm. (%)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      step={0.5}
                      value={dealRatePct}
                      onChange={(e) => setDealRatePct(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block md:col-span-2">
                  <span className="block text-xs font-medium text-gray-700 mb-1">
                    Short Description
                  </span>
                  <textarea
                    required
                    rows={2}
                    value={dealSummary}
                    onChange={(e) => setDealSummary(e.target.value)}
                    placeholder="Describe what shoppers will find at the official retailer link."
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                  />
                </label>

                <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2">
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dealFeatured}
                      onChange={(e) => setDealFeatured(e.target.checked)}
                      className="rounded border-gray-300 text-[#0F5132] focus:ring-[#0F5132]"
                    />
                    <span>Feature near the top of the homepage</span>
                  </label>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Publish Deal</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Deals table */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-500">
                    <th className="py-3 px-4">Deal</th>
                    <th className="py-3 px-4">Store</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                    {isAdmin && <th className="py-3 px-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {deals.map((deal) => (
                    <tr key={deal.id} className="hover:bg-gray-50/60">
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900">{deal.title}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {deal.discountLabel} · {deal.category}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-700 whitespace-nowrap">
                        {deal.merchantName}
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-600 whitespace-nowrap">
                        {deal.source === 'firestore' ? 'Cloud' : 'Curated'}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={deal.active ? 'text-[#0F5132] font-medium' : 'text-gray-500'}>
                          {deal.active ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          {deal.source === 'firestore' ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onToggleDealField(deal, 'active')}
                                className="px-2.5 py-1 text-xs font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
                              >
                                {deal.active ? 'Pause' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onDeleteDeal(deal.id)}
                                aria-label={`Delete ${deal.title}`}
                                className="inline-flex items-center justify-center p-1.5 text-red-700 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-gray-400">Starter</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Affiliate Tags */}
      {tab === 'affiliates' && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <h2 className="font-display text-lg font-semibold text-gray-900">
              Affiliate Program Tags
            </h2>
            <p className="text-sm text-gray-600 mt-1 max-w-3xl leading-relaxed">
              Sign up for free affiliate programs below, then enter your public publisher ID or tracking parameter. Never paste secret API keys or passwords here—only the public query parameter appended to outbound shopping links.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50/70 border-b border-gray-200 text-gray-500 font-medium">
                  <th className="py-3 px-4">Store &amp; Network</th>
                  <th className="py-3 px-4">Param Key</th>
                  <th className="py-3 px-4">Your Affiliate Tag / ID</th>
                  <th className="py-3 px-4">Live Preview</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {VERIFIED_MERCHANTS.map((m) => {
                  const draft = getTagDraft(m.id);
                  const preview = buildAffiliateUrl(m.dealsUrl, {
                    merchantId: m.id,
                    merchantName: m.name,
                    networkName: m.affiliateNetwork,
                    paramKey: draft.paramKey,
                    tagValue: draft.tagValue,
                    deeplinkPrefix: draft.deeplinkPrefix,
                    active: draft.active,
                  });
                  return (
                    <tr key={m.id} className="align-top">
                      <td className="py-3.5 px-4 min-w-[190px]">
                        <div className="font-medium text-sm text-gray-900">
                          {m.name}
                        </div>
                        <a
                          href={m.affiliateSignupUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#0F5132] hover:underline mt-0.5"
                        >
                          <span>{m.affiliateNetwork}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </td>
                      <td className="py-3.5 px-4 min-w-[120px]">
                        <input
                          type="text"
                          disabled={!isAdmin}
                          value={draft.paramKey}
                          onChange={(e) =>
                            setTagDrafts((prev) => ({
                              ...prev,
                              [m.id]: { ...draft, paramKey: e.target.value },
                            }))
                          }
                          placeholder={m.defaultParamKey}
                          aria-label={`Parameter key for ${m.name}`}
                          className="w-full px-2.5 py-1.5 font-mono border border-gray-200 rounded disabled:bg-gray-50"
                        />
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <input
                          type="text"
                          disabled={!isAdmin}
                          value={draft.tagValue}
                          onChange={(e) =>
                            setTagDrafts((prev) => ({
                              ...prev,
                              [m.id]: { ...draft, tagValue: e.target.value },
                            }))
                          }
                          placeholder="e.g., yoursite-20"
                          aria-label={`Affiliate tag for ${m.name}`}
                          className="w-full px-2.5 py-1.5 font-mono border border-gray-200 rounded disabled:bg-gray-50"
                        />
                      </td>
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <div className="font-mono text-[11px] text-gray-500 break-all line-clamp-2">
                          {preview.href}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-y-1.5">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700 mr-2">
                          <input
                            type="checkbox"
                            disabled={!isAdmin}
                            checked={draft.active}
                            onChange={(e) =>
                              setTagDrafts((prev) => ({
                                ...prev,
                                [m.id]: { ...draft, active: e.target.checked },
                              }))
                            }
                            className="rounded border-gray-300 text-[#0F5132]"
                          />
                          <span>{draft.active ? 'On' : 'Off'}</span>
                        </label>
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleSaveMerchantTag(m.id)}
                            className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F5132] rounded hover:bg-[#0B3D26] disabled:opacity-50"
                          >
                            Save
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Commissions */}
      {tab === 'commissions' && (
        <div className="space-y-6">
          {isAdmin ? (
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="font-display text-lg font-semibold text-gray-900 mb-1">
                Log Confirmed Commission Payout
              </h2>
              <p className="text-xs text-gray-500 mb-5">
                Record real verified earnings reported inside your Amazon Associates, eBay Partner Network, Impact, CJ, or Rakuten dashboard.
              </p>

              <form onSubmit={handleCommissionSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  required
                  value={logNetwork}
                  onChange={(e) => setLogNetwork(e.target.value)}
                  placeholder="Network name"
                  aria-label="Affiliate network name"
                  className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                />
                <input
                  required
                  value={logMerchant}
                  onChange={(e) => setLogMerchant(e.target.value)}
                  placeholder="Store name"
                  aria-label="Merchant name"
                  className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                />
                <div className="flex gap-2">
                  <select
                    value={logCurrency}
                    onChange={(e) => setLogCurrency(e.target.value as CurrencyCode)}
                    aria-label="Currency"
                    className="px-2 py-2 text-sm border border-gray-200 rounded-lg bg-white"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={logAmount}
                    onChange={(e) => setLogAmount(e.target.value)}
                    placeholder="Amount"
                    aria-label="Commission amount"
                    className="w-full px-3 py-2 text-sm font-mono border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                  />
                </div>
                <input
                  required
                  value={logPeriod}
                  onChange={(e) => setLogPeriod(e.target.value)}
                  placeholder="e.g., Dec 2026"
                  aria-label="Payout period"
                  className="px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] disabled:opacity-50 whitespace-nowrap"
                >
                  Record Payout
                </button>
                <input
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="Optional reference note (e.g., invoice # or batch)"
                  aria-label="Optional reference note"
                  className="sm:col-span-2 lg:col-span-5 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#0F5132] focus:outline-none"
                />
              </form>
            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-xl p-6 text-sm text-gray-600">
              Confirmed affiliate payout records are private to the site administrator.
            </div>
          )}

          {isAdmin && (
            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              {commissionLogs.length === 0 ? (
                <div className="p-10 text-center text-sm text-gray-500">
                  No confirmed payouts logged yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-gray-50/70 border-b border-gray-200 text-xs font-medium text-gray-500">
                        <th className="py-3 px-4">Period</th>
                        <th className="py-3 px-4">Network</th>
                        <th className="py-3 px-4">Store</th>
                        <th className="py-3 px-4">Note</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4 text-right">Remove</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {commissionLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-3 px-4 font-mono text-xs text-gray-600 whitespace-nowrap">
                            {log.period}
                          </td>
                          <td className="py-3 px-4 text-gray-900 font-medium">
                            {log.networkName}
                          </td>
                          <td className="py-3 px-4 text-gray-700">{log.merchantName}</td>
                          <td className="py-3 px-4 text-xs text-gray-500">
                            {log.note || '—'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-medium text-[#0F5132] tabular-nums whitespace-nowrap">
                            {log.currency} {log.amount.toFixed(2)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onDeleteCommissionLog(log.id)}
                              aria-label="Delete commission record"
                              className="inline-flex items-center justify-center p-1.5 text-red-700 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
