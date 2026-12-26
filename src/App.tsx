import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { ArrowRight, Bookmark, Search } from 'lucide-react';
import {
  ActiveRoute,
  ADMIN_EMAIL,
  AffiliateSetting,
  ClickEventRecord,
  CommissionLog,
  CookiePreferences,
  DEAL_CATEGORIES,
  DealCategory,
  DealItem,
  LegalTab,
} from './types';
import { HERO_IMAGE, INITIAL_VERIFIED_DEALS, VERIFIED_MERCHANTS } from './data/catalog';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';
import { Header } from './components/Header';
import { DealCard } from './components/DealCard';
import { DealDetailModal } from './components/DealDetailModal';
import { StoresView } from './components/StoresView';
import { LegalView } from './components/LegalView';
import { DashboardView } from './components/DashboardView';
import { CookieBanner } from './components/CookieBanner';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';

const LS_SAVED_KEY = 'priceledger_saved_deals_v1';
const LS_CLICKS_KEY = 'priceledger_local_clicks_v1';
const LS_COOKIE_KEY = 'priceledger_cookie_prefs_v1';

function parseHash(): { route: ActiveRoute; legalTab: LegalTab } {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('legal/')) {
    const sub = hash.split('/')[1] as LegalTab;
    return { route: 'legal', legalTab: sub || 'disclosure' };
  }
  if (hash === 'stores' || hash === 'saved' || hash === 'dashboard' || hash === 'legal') {
    return { route: hash, legalTab: 'disclosure' };
  }
  return { route: 'deals', legalTab: 'disclosure' };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const initialHash = useMemo(() => parseHash(), []);
  const [route, setRoute] = useState<ActiveRoute>(initialHash.route);
  const [legalTab, setLegalTab] = useState<LegalTab>(initialHash.legalTab);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Data state
  const [cloudDeals, setCloudDeals] = useState<DealItem[]>([]);
  const [affiliateSettings, setAffiliateSettings] = useState<Record<string, AffiliateSetting>>({});
  const [cloudClicks, setCloudClicks] = useState<ClickEventRecord[]>([]);
  const [localClicks, setLocalClicks] = useState<ClickEventRecord[]>(() =>
    readJsonStorage<ClickEventRecord[]>(LS_CLICKS_KEY, [])
  );
  const [commissionLogs, setCommissionLogs] = useState<CommissionLog[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(LS_SAVED_KEY, [])
  );

  // UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedMerchant, setSelectedMerchant] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'store' | 'title'>('featured');
  const [activeDealModal, setActiveDealModal] = useState<DealItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [heroImgError, setHeroImgError] = useState(false);

  // Cookie consent
  const [cookiePrefs, setCookiePrefs] = useState<CookiePreferences | null>(() =>
    readJsonStorage<CookiePreferences | null>(LS_COOKIE_KEY, null)
  );
  const [showCookieBanner, setShowCookieBanner] = useState(
    () => !readJsonStorage<CookiePreferences | null>(LS_COOKIE_KEY, null)
  );

  const isAdmin = Boolean(
    user && user.email === ADMIN_EMAIL && user.emailVerified
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Hash navigation sync
  const navigate = useCallback((nextRoute: ActiveRoute, nextLegalTab?: LegalTab) => {
    setRoute(nextRoute);
    if (nextLegalTab) setLegalTab(nextLegalTab);
    const targetHash =
      nextRoute === 'legal' ? `#legal/${nextLegalTab || 'disclosure'}` : `#${nextRoute}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHash = () => {
      const parsed = parseHash();
      setRoute(parsed.route);
      setLegalTab(parsed.legalTab);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Dynamic SEO titles & canonical update per section
  useEffect(() => {
    const titles: Record<ActiveRoute, string> = {
      deals: 'SimplyShopping – Daily Deals, Clearance & Online Sales',
      stores: 'Verified Retail Deal & Clearance Stores | SimplyShopping',
      saved: 'Saved Deals & Watchlist | SimplyShopping',
      dashboard: 'Publisher Dashboard & Affiliate Tags | SimplyShopping',
      legal: 'Legal, FTC Affiliate Disclosure & Privacy | SimplyShopping',
    };
    document.title = titles[route];
  }, [route]);

  // Boot Firebase connection check + auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public deals & affiliate tags (gracefully falls back to verified starter catalog)
  const loadPublicCatalog = useCallback(async () => {
    try {
      const dealsSnap = await getDocs(query(collection(db, 'deals'), limit(100)));
      const loadedDeals: DealItem[] = dealsSnap.docs.map((d) => ({
        ...(d.data() as DealItem),
        id: d.id,
        source: 'firestore',
      }));
      setCloudDeals(loadedDeals);
    } catch {
      // Public catalog may be empty or rules still initializing; fallback starter catalog remains usable
    }

    try {
      const affSnap = await getDocs(query(collection(db, 'affiliateSettings'), limit(50)));
      const map: Record<string, AffiliateSetting> = {};
      affSnap.docs.forEach((d) => {
        map[d.id] = { ...(d.data() as AffiliateSetting), merchantId: d.id };
      });
      setAffiliateSettings(map);
    } catch {
      // Ignore quietly before tags are configured
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    loadPublicCatalog();
  }, [authReady, loadPublicCatalog]);

  // Merge cloud deals over curated verified directory (no duplicates by ID)
  const allDeals = useMemo(() => {
    const byId = new Map<string, DealItem>();
    INITIAL_VERIFIED_DEALS.forEach((d) => byId.set(d.id, d));
    cloudDeals.forEach((d) => byId.set(d.id, d));
    return Array.from(byId.values());
  }, [cloudDeals]);

  // Dynamic Schema.org ItemList JSON-LD for search engines
  useEffect(() => {
    const scriptId = 'simplyshopping-itemlist-ldjson';
    const existingEl = document.getElementById(scriptId);
    const activeItems = allDeals.filter((d) => d.active).slice(0, 12);
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'SimplyShopping Verified Daily Deals & Clearance Hubs',
      itemListElement: activeItems.map((deal, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Offer',
          name: deal.title,
          url: deal.destinationUrl,
          seller: { '@type': 'Organization', name: deal.merchantName },
          description: deal.summary,
        },
      })),
    };
    const el = existingEl || document.createElement('script');
    el.id = scriptId;
    el.setAttribute('type', 'application/ld+json');
    el.textContent = JSON.stringify(schema);
    if (!existingEl) document.head.appendChild(el);
  }, [allDeals]);

  // Load authenticated user saved deals, click events, and (for admin) commission logs
  useEffect(() => {
    if (!authReady || !user) {
      setCloudClicks([]);
      setCommissionLogs([]);
      return;
    }

    const loadUserScopedData = async () => {
      try {
        const savedPath = `users/${user.uid}/savedDeals`;
        const savedSnap = await getDocs(
          query(
            collection(db, savedPath),
            where('ownerId', '==', user.uid),
            limit(100)
          )
        );
        if (!savedSnap.empty) {
          const remoteIds = savedSnap.docs.map((d) => d.id);
          setSavedIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remoteIds]));
            localStorage.setItem(LS_SAVED_KEY, JSON.stringify(merged));
            return merged;
          });
        }
      } catch {
        // Keep local bookmarks usable
      }

      try {
        const q = isAdmin
          ? query(collection(db, 'clickEvents'), orderBy('createdAt', 'desc'), limit(100))
          : query(
              collection(db, 'clickEvents'),
              where('userId', '==', user.uid),
              limit(100)
            );
        const clicksSnap = await getDocs(q);
        const loaded: ClickEventRecord[] = clicksSnap.docs.map((d) => {
          const data = d.data();
          const ts = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            dealId: String(data.dealId || ''),
            merchantId: String(data.merchantId || ''),
            category: (data.category as DealCategory) || 'General Deals',
            hasAffiliateTag: Boolean(data.hasAffiliateTag),
            userId: String(data.userId || ''),
            timestampIso: ts,
            source: 'firestore',
          };
        });
        setCloudClicks(loaded);
      } catch {
        // Index or empty collection safe fallback
      }

      if (isAdmin) {
        try {
          const commSnap = await getDocs(query(collection(db, 'commissionLogs'), limit(100)));
          setCommissionLogs(
            commSnap.docs.map((d) => ({ ...(d.data() as CommissionLog), id: d.id }))
          );
        } catch {
          // Safe empty state
        }
      }
    };

    loadUserScopedData();
  }, [authReady, user, isAdmin]);

  // Combined clicks (avoid double-counting only cloud + local session clicks clearly)
  const combinedClicks = useMemo(() => {
    const merged = [...cloudClicks, ...localClicks];
    return merged.sort(
      (a, b) => new Date(b.timestampIso).getTime() - new Date(a.timestampIso).getTime()
    );
  }, [cloudClicks, localClicks]);

  // Filtered storefront deals
  const visibleDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allDeals.filter((deal) => {
      if (!deal.active) return false;
      const matchesCat = selectedCategory === 'All' || deal.category === selectedCategory;
      const matchesMerchant = selectedMerchant === 'All' || deal.merchantId === selectedMerchant;
      const matchesQ =
        !q ||
        deal.title.toLowerCase().includes(q) ||
        deal.summary.toLowerCase().includes(q) ||
        deal.merchantName.toLowerCase().includes(q) ||
        deal.category.toLowerCase().includes(q);
      return matchesCat && matchesMerchant && matchesQ;
    });

    if (sortBy === 'store') {
      return [...list].sort((a, b) => a.merchantName.localeCompare(b.merchantName));
    }
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [allDeals, searchQuery, selectedCategory, selectedMerchant, sortBy]);

  const savedDeals = useMemo(
    () => allDeals.filter((d) => savedIds.includes(d.id)),
    [allDeals, savedIds]
  );

  // Handlers
  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully.');
    } catch {
      showToast('Sign-in was cancelled or blocked.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Signed out.');
    } catch {
      showToast('Could not sign out.');
    }
  };

  const handleSaveCookiePrefs = (prefs: CookiePreferences) => {
    setCookiePrefs(prefs);
    localStorage.setItem(LS_COOKIE_KEY, JSON.stringify(prefs));
    setShowCookieBanner(false);
    showToast(prefs.analytics ? 'Analytics preference saved.' : 'Essential storage only.');
  };

  const handleToggleSave = async (dealId: string) => {
    const exists = savedIds.includes(dealId);
    const next = exists ? savedIds.filter((id) => id !== dealId) : [...savedIds, dealId];
    setSavedIds(next);
    localStorage.setItem(LS_SAVED_KEY, JSON.stringify(next));
    showToast(exists ? 'Removed from saved deals.' : 'Saved for later.');

    if (user && user.emailVerified) {
      const path = `users/${user.uid}/savedDeals/${dealId}`;
      try {
        if (exists) {
          await deleteDoc(doc(db, 'users', user.uid, 'savedDeals', dealId));
        } else {
          await setDoc(doc(db, 'users', user.uid, 'savedDeals', dealId), {
            dealId,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, exists ? OperationType.DELETE : OperationType.WRITE, path);
      }
    }
  };

  const recordClick = async (
    dealId: string,
    merchantId: string,
    category: DealCategory,
    hasAffiliateTag: boolean
  ) => {
    const analyticsAllowed = cookiePrefs?.analytics !== false;
    if (!analyticsAllowed) return;

    const record: ClickEventRecord = {
      id: `local-${Date.now()}`,
      dealId,
      merchantId,
      category,
      hasAffiliateTag,
      timestampIso: new Date().toISOString(),
      source: 'local',
    };

    if (user && user.emailVerified) {
      try {
        const ref = await addDoc(collection(db, 'clickEvents'), {
          dealId,
          merchantId,
          category,
          hasAffiliateTag,
          userId: user.uid,
          createdAt: serverTimestamp(),
        });
        setCloudClicks((prev) => [
          { ...record, id: ref.id, userId: user.uid, source: 'firestore' },
          ...prev,
        ]);
        return;
      } catch {
        // Fall through to local click record if rules deny
      }
    }

    setLocalClicks((prev) => {
      const updated = [record, ...prev].slice(0, 100);
      localStorage.setItem(LS_CLICKS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleSaveDeal = async (
    deal: Omit<DealItem, 'createdAt' | 'updatedAt' | 'ownerId'>
  ) => {
    if (!user || !isAdmin) throw new Error('Administrator sign-in required.');
    setBusy(true);
    try {
      await setDoc(doc(db, 'deals', deal.id), {
        ...deal,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadPublicCatalog();
      showToast('Deal published.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `deals/${deal.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'deals', dealId));
      setCloudDeals((prev) => prev.filter((d) => d.id !== dealId));
      showToast('Deal deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `deals/${dealId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleDealField = async (deal: DealItem, field: 'active' | 'featured') => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      const nextVal = !deal[field];
      await updateDoc(doc(db, 'deals', deal.id), {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
      setCloudDeals((prev) =>
        prev.map((d) => (d.id === deal.id ? { ...d, [field]: nextVal } : d))
      );
      showToast('Deal updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `deals/${deal.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSeedStarterDeals = async () => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      const batch = writeBatch(db);
      INITIAL_VERIFIED_DEALS.slice(0, 10).forEach((d) => {
        const ref = doc(db, 'deals', d.id);
        batch.set(ref, {
          id: d.id,
          title: d.title,
          summary: d.summary,
          merchantId: d.merchantId,
          merchantName: d.merchantName,
          category: d.category,
          dealType: d.dealType,
          discountLabel: d.discountLabel,
          destinationUrl: d.destinationUrl,
          imageUrl: d.imageUrl || '',
          priceText: d.priceText || 'Check live price',
          originalPriceText: d.originalPriceText || '',
          commissionRateEstimate: d.commissionRateEstimate ?? 0.03,
          featured: d.featured,
          active: d.active,
          lastVerified: d.lastVerified,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await loadPublicCatalog();
      showToast('Starter deals saved to Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'deals');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAffiliateSetting = async (
    setting: Omit<AffiliateSetting, 'ownerId' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) throw new Error('Administrator sign-in required.');
    setBusy(true);
    try {
      await setDoc(doc(db, 'affiliateSettings', setting.merchantId), {
        ...setting,
        ownerId: user.uid,
        updatedAt: serverTimestamp(),
      });
      setAffiliateSettings((prev) => ({
        ...prev,
        [setting.merchantId]: { ...setting, ownerId: user.uid },
      }));
      showToast(`${setting.merchantName} affiliate tag saved.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `affiliateSettings/${setting.merchantId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddCommissionLog = async (
    log: Omit<CommissionLog, 'ownerId' | 'createdAt'>
  ) => {
    if (!user || !isAdmin) throw new Error('Administrator sign-in required.');
    setBusy(true);
    try {
      await setDoc(doc(db, 'commissionLogs', log.id), {
        ...log,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      setCommissionLogs((prev) => [{ ...log, ownerId: user.uid }, ...prev]);
      showToast('Payout recorded.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `commissionLogs/${log.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCommissionLog = async (logId: string) => {
    if (!user || !isAdmin) return;
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'commissionLogs', logId));
      setCommissionLogs((prev) => prev.filter((l) => l.id !== logId));
      showToast('Record deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `commissionLogs/${logId}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111827]">
        {/* Skip link for keyboard/screen-reader accessibility */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0F5132] focus:text-white focus:rounded-lg"
        >
          Skip to main content
        </a>

        <Header
          activeRoute={route}
          onNavigate={(r) => navigate(r)}
          savedCount={savedIds.length}
          user={user}
          authReady={authReady}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        <main id="main-content" className="flex-1">
          {route === 'deals' && (
            <>
              {/* Editorial split hero */}
              <section className="bg-white border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                    <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                      <div className="text-xs font-medium text-gray-500">
                        Verified daily deals · Clearance · Refurbished stores
                      </div>
                      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-gray-900 leading-[1.08] text-balance">
                        Real retail sales, linked straight to the source.
                      </h1>
                      <p className="text-base text-gray-600 leading-relaxed max-w-xl">
                        Browse official daily deals, outlet shelves, and certified refurbished stores across {VERIFIED_MERCHANTS.length} trusted retailers—with transparent pricing notes and direct checkout links.
                      </p>

                      {/* Integrated live search bar */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          document
                            .getElementById('deals-catalog')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
                      >
                        <div className="relative flex-1">
                          <Search
                            className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search headphones, laptops, Nike, clearance..."
                            aria-label="Search verified deals and retailers"
                            className="w-full pl-10 pr-4 py-3 text-sm bg-[#F8F9FA] border border-gray-200 rounded-lg text-gray-900 placeholder:text-gray-500 focus:bg-white focus:border-[#0F5132] focus:outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26] transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Browse Deals</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </form>

                      {/* Conspicuous FTC affiliate disclosure right below primary CTA */}
                      <p className="text-xs text-gray-500 leading-relaxed max-w-lg">
                        Affiliate disclosure: Some links may earn SimplyShopping a small commission on qualifying purchases at no extra cost to you.{' '}
                        <button
                          type="button"
                          onClick={() => navigate('legal', 'disclosure')}
                          className="underline text-gray-700 hover:text-[#0F5132]"
                        >
                          Learn more
                        </button>
                        .
                      </p>
                    </div>

                    <div className="lg:col-span-6">
                      <div className="relative aspect-[16/10] lg:aspect-auto lg:h-full min-h-[240px] rounded-xl overflow-hidden bg-gray-100">
                        {!heroImgError ? (
                          <img
                            src={HERO_IMAGE}
                            alt="Curated modern tech, headphones, running sneaker, and everyday items on a neutral stone surface"
                            referrerPolicy="no-referrer"
                            onError={() => setHeroImgError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-[#EEF1F4] flex items-end p-8">
                            <span className="font-display text-3xl font-bold text-gray-800">
                              Official retailer markdowns
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Deals Catalog */}
              <section
                id="deals-catalog"
                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                      Current Deal Destinations
                    </h2>
                    <p className="text-sm text-gray-600 mt-1 tabular-nums">
                      Showing {visibleDeals.length} verified retail {visibleDeals.length === 1 ? 'listing' : 'listings'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={selectedMerchant}
                      onChange={(e) => setSelectedMerchant(e.target.value)}
                      aria-label="Filter by store"
                      className="px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg text-gray-800 focus:border-[#0F5132] focus:outline-none"
                    >
                      <option value="All">All Stores</option>
                      {VERIFIED_MERCHANTS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'featured' | 'store' | 'title')}
                      aria-label="Sort deals"
                      className="px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg text-gray-800 focus:border-[#0F5132] focus:outline-none"
                    >
                      <option value="featured">Featured First</option>
                      <option value="store">Store (A–Z)</option>
                      <option value="title">Title (A–Z)</option>
                    </select>
                  </div>
                </div>

                {/* Category segmented filter buttons */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-6 border-b border-gray-200">
                  {['All', ...DEAL_CATEGORIES].map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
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

                {visibleDeals.length === 0 ? (
                  <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                    <h3 className="font-display text-lg font-semibold text-gray-900 mb-2">
                      No matching deals found
                    </h3>
                    <p className="text-sm text-gray-600 mb-5">
                      Try clearing your search or choosing a different category or store.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('All');
                        setSelectedMerchant('All');
                      }}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26]"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {visibleDeals.map((deal) => (
                      <DealCard
                        key={deal.id}
                        deal={deal}
                        affiliateSetting={affiliateSettings[deal.merchantId]}
                        isSaved={savedIds.includes(deal.id)}
                        onToggleSave={handleToggleSave}
                        onShopClick={(d, tagged) =>
                          recordClick(d.id, d.merchantId, d.category, tagged)
                        }
                        onOpenDetails={(d) => setActiveDealModal(d)}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* Editorial transparency / how it works section */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
                <div className="bg-white border border-gray-200 rounded-xl p-8 sm:p-10">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                      <h3 className="font-display text-base font-semibold text-gray-900 mb-2">
                        01. Official Store Destinations
                      </h3>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        Every link opens an authentic retailer sales, outlet, or certified refurbished page—no shady coupon redirects or invented prices.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-display text-base font-semibold text-gray-900 mb-2">
                        02. Free Affiliate Model
                      </h3>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        SimplyShopping runs at zero cost using free publisher affiliate programs. Shoppers never pay extra; retailers share a small referral commission on qualifying orders.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-display text-base font-semibold text-gray-900 mb-2">
                        03. Full Compliance &amp; Privacy
                      </h3>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        Built with FTC endorsement disclosures, sponsored link attributes, GDPR/CCPA cookie consent controls, and search-engine structured data.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {route === 'stores' && (
            <StoresView
              affiliateSettings={affiliateSettings}
              onStoreClick={(merchantId, cat, tagged) =>
                recordClick(`store-${merchantId}`, merchantId, cat, tagged)
              }
            />
          )}

          {route === 'saved' && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
              <div className="max-w-2xl mb-8">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-3">
                  Saved Deals
                </h1>
                <p className="text-base text-gray-600 leading-relaxed">
                  {user
                    ? 'Your saved items sync automatically to your account across devices.'
                    : 'Your saved items are stored locally in this browser. Sign in with Google to sync them across devices.'}
                </p>
              </div>

              {savedDeals.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                  <Bookmark
                    className="w-8 h-8 text-gray-400 mx-auto mb-3"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-lg font-semibold text-gray-900 mb-2">
                    No saved deals yet
                  </h2>
                  <p className="text-sm text-gray-600 mb-6">
                    Click the bookmark button on any deal to keep it handy before you buy.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('deals')}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F5132] rounded-lg hover:bg-[#0B3D26]"
                  >
                    Browse Deals
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedDeals.map((deal) => (
                    <DealCard
                      key={deal.id}
                      deal={deal}
                      affiliateSetting={affiliateSettings[deal.merchantId]}
                      isSaved
                      onToggleSave={handleToggleSave}
                      onShopClick={(d, tagged) =>
                        recordClick(d.id, d.merchantId, d.category, tagged)
                      }
                      onOpenDetails={(d) => setActiveDealModal(d)}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {route === 'dashboard' && (
            <DashboardView
              user={user}
              isAdmin={isAdmin}
              onSignIn={handleSignIn}
              deals={allDeals}
              affiliateSettings={affiliateSettings}
              clickEvents={combinedClicks}
              commissionLogs={commissionLogs}
              onSaveDeal={handleSaveDeal}
              onDeleteDeal={handleDeleteDeal}
              onToggleDealField={handleToggleDealField}
              onSeedStarterDeals={handleSeedStarterDeals}
              onSaveAffiliateSetting={handleSaveAffiliateSetting}
              onAddCommissionLog={handleAddCommissionLog}
              onDeleteCommissionLog={handleDeleteCommissionLog}
              busy={busy}
            />
          )}

          {route === 'legal' && (
            <LegalView
              activeTab={legalTab}
              onSelectTab={(t) => navigate('legal', t)}
              onOpenCookieSettings={() => setShowCookieBanner(true)}
            />
          )}
        </main>

        <Footer
          onNavigate={(r) => navigate(r)}
          onOpenLegal={(t) => navigate('legal', t)}
          onOpenCookieSettings={() => setShowCookieBanner(true)}
        />

        {activeDealModal && (
          <DealDetailModal
            deal={activeDealModal}
            affiliateSetting={affiliateSettings[activeDealModal.merchantId]}
            isSaved={savedIds.includes(activeDealModal.id)}
            onClose={() => setActiveDealModal(null)}
            onToggleSave={handleToggleSave}
            onShopClick={(d, tagged) =>
              recordClick(d.id, d.merchantId, d.category, tagged)
            }
            onOpenDisclosure={() => {
              setActiveDealModal(null);
              navigate('legal', 'disclosure');
            }}
          />
        )}

        <CookieBanner
          visible={showCookieBanner}
          onSave={handleSaveCookiePrefs}
          onOpenPrivacy={() => {
            setShowCookieBanner(false);
            navigate('legal', 'privacy');
          }}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-16 right-4 z-50 px-4 py-2.5 text-sm font-medium text-white bg-gray-900 rounded-lg shadow-lg"
          >
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
