import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { AdminConsoleView } from './components/AdminConsoleView';
import { AdminGateModal } from './components/AdminGateModal';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { ProductVisual } from './components/ProductVisual';
import { ScrollShowcaseHero } from './components/ScrollShowcaseHero';
import {
  NALA_PRODUCTS,
  NALA_SETTINGS,
  NalaAnnouncement,
  NalaProduct,
  NalaSettings,
  ProductCategory,
  RITUAL_METHODS,
  ScrollChapter,
} from './data/nalaCatalog';
import {
  GitHubConfig,
  GitHubStorePayload,
  ScrollShowcaseOverride,
  downloadDataJson,
  fetchPublicRawData,
  loadGitHubConfig,
  normalizeImageUrl,
  pullStoreDataFromGitHub,
  pushStoreDataToGitHub,
  saveGitHubConfig,
  uploadImageToGitHub,
} from './lib/githubSync';

const STORAGE_PRODUCTS = 'nala_store_products_v2';
const STORAGE_ANNOUNCEMENTS = 'nala_store_announcements_v2';
const STORAGE_SETTINGS = 'nala_store_settings_v2';
const SESSION_ADMIN_KEY = 'nala_admin_unlocked';

const BRAND_TAP_THRESHOLD = 5;
const BRAND_TAP_WINDOW_MS = 3000;

const CATEGORY_TABS: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'bakhoor', label: "Bakhoor & Ma'amoul" },
  { id: 'mastic', label: 'Scented Mastic' },
  { id: 'burners', label: 'Burners' },
  { id: 'mists', label: 'Eau de Mist' },
];

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getSafeHref(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return null;
}

export default function App() {
  const [view, setView] = useState<'website' | 'admin'>('website');
  const [adminGateOpen, setAdminGateOpen] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SESSION_ADMIN_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [products, setProducts] = useState<NalaProduct[]>(() =>
    readJsonStorage<NalaProduct[]>(STORAGE_PRODUCTS, NALA_PRODUCTS),
  );
  const [announcements, setAnnouncements] = useState<NalaAnnouncement[]>(() =>
    readJsonStorage<NalaAnnouncement[]>(STORAGE_ANNOUNCEMENTS, []),
  );
  const [settings, setSettings] = useState<NalaSettings>(() =>
    readJsonStorage<NalaSettings>(STORAGE_SETTINGS, { ...NALA_SETTINGS }),
  );
  const [showcaseOverrides, setShowcaseOverrides] = useState<
    Record<string, ScrollShowcaseOverride>
  >({});

  // GitHub Sync state
  const [ghConfig, setGhConfig] = useState<GitHubConfig>(() => loadGitHubConfig());
  const [isConnected, setIsConnected] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  // Storefront UI state
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [variantMap, setVariantMap] = useState<Record<string, number>>({});
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);

  // Secret 5-tap trigger state
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  // Serialized push queue refs
  const latestPayloadRef = useRef<GitHubStorePayload>({
    settings,
    announcements,
    products,
    scrollShowcaseOverrides: showcaseOverrides,
  });
  const ghConfigRef = useRef<GitHubConfig>(ghConfig);
  const isDirtyRef = useRef(isDirty);
  const isPushingRef = useRef(false);
  const pendingPushRef = useRef(false);
  const autoSyncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    latestPayloadRef.current = {
      settings,
      announcements,
      products,
      scrollShowcaseOverrides: showcaseOverrides,
    };
  }, [settings, announcements, products, showcaseOverrides]);

  useEffect(() => {
    ghConfigRef.current = ghConfig;
  }, [ghConfig]);

  useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    return () => {
      if (autoSyncTimerRef.current !== null) {
        window.clearTimeout(autoSyncTimerRef.current);
      }
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
    };
  }, []);

  // Persist local cache
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ANNOUNCEMENTS, JSON.stringify(announcements));
    } catch {
      // Ignore storage quota errors
    }
  }, [announcements]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const openAdmin = useCallback(() => {
    if (adminUnlocked) {
      setView('admin');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else {
      setAdminGateOpen(true);
    }
  }, [adminUnlocked]);

  // Support #admin URL hash routing
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#admin') {
        if (adminUnlocked) {
          setView('admin');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        } else {
          setAdminGateOpen(true);
        }
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [adminUnlocked]);

  // Secret 5-tap within 3 seconds unlock handler on "NALA | نالا"
  const handleBrandTap = useCallback(
    (e: React.MouseEvent) => {
      tapCountRef.current += 1;
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current);
      }
      if (tapCountRef.current >= BRAND_TAP_THRESHOLD) {
        e.preventDefault();
        tapCountRef.current = 0;
        tapTimerRef.current = null;
        openAdmin();
        return;
      }
      tapTimerRef.current = window.setTimeout(() => {
        tapCountRef.current = 0;
        tapTimerRef.current = null;
      }, BRAND_TAP_WINDOW_MS);
    },
    [openAdmin],
  );

  // Pull public raw data.json on boot if owner/repo configured in session
  useEffect(() => {
    let cancelled = false;
    const cfg = ghConfigRef.current;
    if (!cfg.owner || !cfg.repo) return;
    fetchPublicRawData(cfg).then((remote) => {
      if (cancelled || !remote || isDirtyRef.current || isPushingRef.current) return;
      setProducts(remote.products);
      setAnnouncements(remote.announcements);
      setSettings(remote.settings);
      if (remote.scrollShowcaseOverrides && typeof remote.scrollShowcaseOverrides === 'object') {
        setShowcaseOverrides(remote.scrollShowcaseOverrides);
      }
      setIsConnected(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveGhConfig = useCallback((next: GitHubConfig) => {
    saveGitHubConfig(next);
    setGhConfig(next);
  }, []);

  const handlePullGitHub = useCallback(async (overrideConfig?: GitHubConfig) => {
    const cfg = overrideConfig ?? ghConfigRef.current;
    setIsPulling(true);
    setSyncMessage('Pulling latest data.json from GitHub...');
    try {
      const { payload, sha } = await pullStoreDataFromGitHub(cfg);
      setProducts(payload.products);
      setAnnouncements(payload.announcements);
      setSettings(payload.settings);
      if (payload.scrollShowcaseOverrides && typeof payload.scrollShowcaseOverrides === 'object') {
        setShowcaseOverrides(payload.scrollShowcaseOverrides);
      }
      const updated: GitHubConfig = {
        ...cfg,
        sha,
        lastSynced: new Date().toLocaleString(),
      };
      saveGitHubConfig(updated);
      setGhConfig(updated);
      setIsConnected(true);
      setIsDirty(false);
      setSyncMessage(`Connected and pulled ${payload.products.length} products from GitHub.`);
    } catch (err) {
      setSyncMessage(
        `Pull failed: ${err instanceof Error ? err.message : 'Unable to connect to GitHub.'}`,
      );
    } finally {
      setIsPulling(false);
    }
  }, []);

  const handlePushGitHub = useCallback(async (overrideConfig?: GitHubConfig) => {
    const cfg = overrideConfig ?? ghConfigRef.current;
    if (!cfg.owner || !cfg.repo || !cfg.token) {
      setSyncMessage('Enter Repository Owner, Name, and Personal Access Token to push.');
      return;
    }

    if (isPushingRef.current) {
      pendingPushRef.current = true;
      return;
    }

    isPushingRef.current = true;
    setIsPushing(true);
    setSyncMessage('Committing data.json to GitHub...');

    try {
      const { sha } = await pushStoreDataToGitHub(cfg, latestPayloadRef.current);
      const updated: GitHubConfig = {
        ...cfg,
        sha,
        lastSynced: new Date().toLocaleString(),
      };
      saveGitHubConfig(updated);
      setGhConfig(updated);
      setIsConnected(true);
      setIsDirty(false);
      setSyncMessage(`Committed changes to ${cfg.owner}/${cfg.repo}/${cfg.path}.`);
    } catch (err) {
      setSyncMessage(
        `Push failed: ${err instanceof Error ? err.message : 'Unable to push to GitHub.'}`,
      );
    } finally {
      isPushingRef.current = false;
      setIsPushing(false);
      if (pendingPushRef.current) {
        pendingPushRef.current = false;
        void handlePushGitHub(ghConfigRef.current);
      }
    }
  }, []);

  const scheduleAutoSync = useCallback(() => {
    setIsDirty(true);
    const cfg = ghConfigRef.current;
    if (!cfg.autoSync || !cfg.owner || !cfg.repo || !cfg.token) return;
    if (autoSyncTimerRef.current !== null) {
      window.clearTimeout(autoSyncTimerRef.current);
    }
    autoSyncTimerRef.current = window.setTimeout(() => {
      autoSyncTimerRef.current = null;
      void handlePushGitHub(ghConfigRef.current);
    }, 900);
  }, [handlePushGitHub]);

  const handleAdminUpdateProducts = useCallback(
    (next: NalaProduct[]) => {
      setProducts(next);
      scheduleAutoSync();
    },
    [scheduleAutoSync],
  );

  const handleAdminUpdateAnnouncements = useCallback(
    (next: NalaAnnouncement[]) => {
      setAnnouncements(next);
      scheduleAutoSync();
    },
    [scheduleAutoSync],
  );

  const handleAdminUpdateSettings = useCallback(
    (next: NalaSettings) => {
      setSettings(next);
      scheduleAutoSync();
    },
    [scheduleAutoSync],
  );

  const handleUpdateShowcaseDescription = useCallback(
    (chapterId: string, cardDescription: string) => {
      setShowcaseOverrides((prev) => ({
        ...prev,
        [chapterId]: {
          ...prev[chapterId],
          cardDescription,
        },
      }));
      scheduleAutoSync();
    },
    [scheduleAutoSync],
  );

  const handleResetDefaults = useCallback(() => {
    setProducts(NALA_PRODUCTS);
    setAnnouncements([]);
    setSettings({ ...NALA_SETTINGS });
    setShowcaseOverrides({});
    scheduleAutoSync();
  }, [scheduleAutoSync]);

  const handleUploadImage = useCallback(
    async (file: File, folder: 'products' | 'slides') => {
      return uploadImageToGitHub(ghConfigRef.current, file, folder);
    },
    [],
  );

  const handleDownloadJson = useCallback(() => {
    downloadDataJson(latestPayloadRef.current);
    setSyncMessage('Downloaded data.json snapshot.');
  }, []);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'all') return products;
    return products.filter((p) => p.category === activeCategory);
  }, [activeCategory, products]);

  const liveBanner = useMemo(
    () => announcements.find((a) => a.published && a.showInBanner) ?? null,
    [announcements],
  );

  const safeBannerHref = getSafeHref(liveBanner?.ctaLink);
  const bagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleUnlockAdmin = () => {
    setAdminUnlocked(true);
    setAdminGateOpen(false);
    try {
      window.sessionStorage.setItem(SESSION_ADMIN_KEY, '1');
    } catch {
      // Ignore
    }
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleCloseGate = () => {
    setAdminGateOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleLockAdmin = () => {
    setAdminUnlocked(false);
    try {
      window.sessionStorage.removeItem(SESSION_ADMIN_KEY);
    } catch {
      // Ignore
    }
    setView('website');
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const addProductToBag = (product: NalaProduct, variantIndex = 0) => {
    const variant = product.variants[variantIndex] || product.variants[0];
    if (!variant) return;
    const key = `${product.id}::${variant.label}`;
    setBagItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          arabic: product.arabic,
          variantLabel: variant.label,
          unitPrice: variant.price,
          quantity: 1,
        },
      ];
    });
    setBagOpen(true);
  };

  const handleAddChapterToBag = (chapter: ScrollChapter) => {
    const matched = products.find((p) => p.id === chapter.productId) || products[0];
    if (matched) addProductToBag(matched, 0);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (key: string) => {
    setBagItems((prev) => prev.filter((item) => item.key !== key));
  };

  if (view === 'admin') {
    return (
      <AdminConsoleView
        products={products}
        announcements={announcements}
        settings={settings}
        showcaseOverrides={showcaseOverrides}
        onUpdateShowcaseDescription={handleUpdateShowcaseDescription}
        ghConfig={ghConfig}
        isConnected={isConnected}
        isDirty={isDirty}
        isPushing={isPushing}
        isPulling={isPulling}
        syncMessage={syncMessage}
        onUpdateProducts={handleAdminUpdateProducts}
        onUpdateAnnouncements={handleAdminUpdateAnnouncements}
        onUpdateSettings={handleAdminUpdateSettings}
        onResetDefaults={handleResetDefaults}
        onSaveGhConfig={handleSaveGhConfig}
        onPullGitHub={handlePullGitHub}
        onPushGitHub={handlePushGitHub}
        onDownloadJson={handleDownloadJson}
        onUploadImage={handleUploadImage}
        onBackToStore={() => {
          setView('website');
          if (window.location.hash === '#admin') {
            window.history.replaceState(
              null,
              '',
              window.location.pathname + window.location.search,
            );
          }
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }}
        onLock={handleLockAdmin}
      />
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#050B18] text-[#F5F0E6]">
      {/* TOP BAR CONTRACT: 3 clean single-line zones (Admin hidden; tap NALA 5x to unlock) */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between gap-8 border-b border-white/12 bg-[#050B18]/78 px-5 backdrop-blur-xl sm:px-8">
        <a
          href="#showcase"
          onClick={handleBrandTap}
          className="flex shrink-0 cursor-pointer select-none items-baseline gap-2.5 whitespace-nowrap focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#DFC58B]"
        >
          <span className="font-display text-2xl font-medium tracking-[0.22em] text-[#F5F0E6]">
            {settings.brand}
          </span>
          <span className="text-white/25">|</span>
          <span className="font-arabic text-xl text-[#DFC58B]">
            {settings.arabicBrand}
          </span>
        </a>

        <nav className="hidden items-center gap-7 md:flex">
          <a
            href="#showcase"
            className="shrink-0 whitespace-nowrap text-xs font-medium tracking-[0.12em] text-slate-200 transition-colors hover:text-[#DFC58B]"
          >
            Showcase
          </a>
          <a
            href="#collection"
            className="shrink-0 whitespace-nowrap text-xs font-medium tracking-[0.12em] text-slate-300 transition-colors hover:text-[#F5F0E6]"
          >
            Collection
          </a>
          <a
            href="#ritual"
            className="shrink-0 whitespace-nowrap text-xs font-medium tracking-[0.12em] text-slate-300 transition-colors hover:text-[#F5F0E6]"
          >
            Ritual
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="flex h-9 shrink-0 items-center gap-2 whitespace-nowrap bg-[#F5F0E6] px-4 text-xs font-semibold tracking-[0.1em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </header>

      {/* Live Announcement Banner managed from Admin Console */}
      {liveBanner && (
        <div className="fixed inset-x-0 top-16 z-30 flex items-center justify-center gap-3 border-b border-[#DFC58B]/30 bg-[#0B183E]/92 px-4 py-2 text-center text-xs text-[#F5F0E6] backdrop-blur-md">
          {liveBanner.imageUrl && (
            <img
              src={normalizeImageUrl(liveBanner.imageUrl)}
              alt={liveBanner.title}
              className="h-7 w-7 shrink-0 rounded-sm border border-white/15 object-cover"
            />
          )}
          <div className="truncate">
            <span className="mr-2 text-[10px] font-semibold tracking-[0.18em] text-[#DFC58B]">
              {liveBanner.category}
            </span>
            <span className="font-medium">{liveBanner.title}</span>
            {liveBanner.message && (
              <span className="ml-2 hidden text-slate-300 sm:inline">
                — {liveBanner.message}
              </span>
            )}
          </div>
          {liveBanner.ctaLabel && safeBannerHref && (
            <a
              href={safeBannerHref}
              target={safeBannerHref.startsWith('http') ? '_blank' : undefined}
              rel={safeBannerHref.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="shrink-0 font-semibold text-[#DFC58B] underline underline-offset-4 hover:text-white"
            >
              {liveBanner.ctaLabel}
            </a>
          )}
        </div>
      )}

      {/* SECTION 1: Interactive 3D Scroll Showcase Stage */}
      <main>
        <ScrollShowcaseHero
          onAddChapterToBag={handleAddChapterToBag}
          showcaseOverrides={showcaseOverrides}
        />

        {/* SECTION 2: Featured Apothecary Collection */}
        <section
          id="collection"
          className="relative border-t border-white/12 bg-[#050B18] px-5 py-20 sm:px-8 sm:py-28"
        >
          <div className="mx-auto max-w-[1240px]">
            <div className="flex flex-col justify-between gap-6 border-b border-white/12 pb-8 lg:flex-row lg:items-end">
              <div>
                <p className="text-xs tracking-[0.18em] text-[#DFC58B]">
                  {settings.location} · Small-Batch Apothecary
                </p>
                <h2 className="font-display mt-2 text-4xl font-medium text-[#F5F0E6] sm:text-5xl">
                  The Collection
                </h2>
              </div>

              <div className="flex flex-wrap border border-white/15 bg-[#070E20]">
                {CATEGORY_TABS.map((tab, idx) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id)}
                    className={`h-10 shrink-0 whitespace-nowrap px-4 text-xs font-medium transition-colors ${
                      idx > 0 ? 'border-l border-white/12' : ''
                    } ${
                      activeCategory === tab.id
                        ? 'bg-[#F5F0E6] font-semibold text-[#050B18]'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => {
                const selectedIdx = variantMap[product.id] ?? 0;
                const activeVariant =
                  product.variants[selectedIdx] || product.variants[0];

                return (
                  <article
                    key={product.id}
                    className="group flex flex-col border border-white/12 bg-[#070F22] transition-colors duration-200 hover:border-white/28"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-white/10">
                      <ProductVisual
                        visualType={product.visualType}
                        alt={product.name}
                        customImageUrl={product.customImageUrl}
                        imageUrl={product.imageUrl}
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-baseline justify-between gap-2 text-xs text-slate-400">
                          <span>{product.subtitle}</span>
                          <span className="shrink-0 font-mono text-[11px] text-[#DFC58B] tabular-nums">
                            {product.code}
                          </span>
                        </div>

                        <div className="mt-2 flex items-baseline justify-between gap-3">
                          <h3 className="font-display text-2xl font-medium text-[#F5F0E6]">
                            {product.name}
                          </h3>
                          {product.arabic && (
                            <span className="font-arabic text-lg text-[#DFC58B]">
                              {product.arabic}
                            </span>
                          )}
                        </div>

                        {product.description && (
                          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                            {product.description}
                          </p>
                        )}

                        {product.variants.length > 1 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {product.variants.map((variant, idx) => (
                              <button
                                key={variant.label}
                                type="button"
                                onClick={() =>
                                  setVariantMap((prev) => ({
                                    ...prev,
                                    [product.id]: idx,
                                  }))
                                }
                                className={`border px-2.5 py-1 text-[11px] transition-colors ${
                                  idx === selectedIdx
                                    ? 'border-[#DFC58B] bg-[#DFC58B]/15 text-[#F5F0E6]'
                                    : 'border-white/12 text-slate-400 hover:border-white/30 hover:text-slate-200'
                                }`}
                              >
                                {variant.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                        <span className="font-mono text-sm text-[#F5F0E6] tabular-nums">
                          {activeVariant
                            ? `${activeVariant.price} ${settings.currency || 'ETB'}`
                            : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => addProductToBag(product, selectedIdx)}
                          className="bg-[#F5F0E6] px-4 py-2 text-xs font-semibold tracking-[0.08em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
                        >
                          Add to Bag
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: Ritual Guide */}
        <section
          id="ritual"
          className="relative border-t border-white/12 bg-[#060D1E] px-5 py-20 sm:px-8 sm:py-24"
        >
          <div className="mx-auto max-w-[1240px]">
            <div className="border-b border-white/12 pb-6">
              <p className="text-xs tracking-[0.18em] text-[#DFC58B]">
                Evening Preparation
              </p>
              <h2 className="font-display mt-2 text-4xl font-medium text-[#F5F0E6]">
                The Ritual
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {RITUAL_METHODS.map((method, index) => (
                <div
                  key={method.id ?? method.title ?? index}
                  className="border border-white/12 bg-[#071024] p-6"
                >
                  <span className="font-mono text-xs text-[#DFC58B]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-display mt-2 text-2xl text-[#F5F0E6]">
                    {method.title}
                  </h3>
                  {method.description && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {method.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <BagDrawer
        open={bagOpen}
        items={bagItems}
        settings={settings}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setBagItems([])}
      />

      <AdminGateModal
        open={adminGateOpen}
        onClose={handleCloseGate}
        onUnlock={handleUnlockAdmin}
      />
    </div>
  );
}
