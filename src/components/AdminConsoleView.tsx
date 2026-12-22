import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  GitBranch,
  Lock,
  Megaphone,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  NalaAnnouncement,
  NalaProduct,
  NalaSettings,
  ProductCategory,
  SCROLL_CHAPTERS,
  ScrollChapter,
} from '../data/nalaCatalog';
import {
  GitHubConfig,
  isGoogleDriveUrl,
  normalizeImageUrl,
} from '../lib/githubSync';

interface AdminConsoleViewProps {
  products: NalaProduct[];
  announcements: NalaAnnouncement[];
  settings: NalaSettings;
  showcaseChapters: ScrollChapter[];
  ghConfig: GitHubConfig;
  isConnected: boolean;
  isDirty: boolean;
  isPushing: boolean;
  isPulling: boolean;
  syncMessage: string;
  onUpdateProducts: (next: NalaProduct[]) => void;
  onUpdateAnnouncements: (next: NalaAnnouncement[]) => void;
  onUpdateSettings: (next: NalaSettings) => void;
  onUpdateShowcaseChapters: (next: ScrollChapter[]) => void;
  onResetDefaults: () => void;
  onSaveGhConfig: (next: GitHubConfig) => void;
  onPullGitHub: (overrideConfig?: GitHubConfig) => Promise<void>;
  onPushGitHub: (overrideConfig?: GitHubConfig) => Promise<void>;
  onDownloadJson: () => void;
  onUploadImage: (
    file: File,
    folder: 'products' | 'slides' | 'announcements',
  ) => Promise<{ url: string; uploadedToGitHub: boolean; repoPath: string }>;
  onBackToStore: () => void;
  onLock: () => void;
}

type AdminTab = 'github' | 'showcase' | 'announcements' | 'products' | 'settings';

export function AdminConsoleView({
  products,
  announcements,
  settings,
  showcaseChapters,
  ghConfig,
  isConnected,
  isDirty,
  isPushing,
  isPulling,
  syncMessage,
  onUpdateProducts,
  onUpdateAnnouncements,
  onUpdateSettings,
  onUpdateShowcaseChapters,
  onResetDefaults,
  onSaveGhConfig,
  onPullGitHub,
  onPushGitHub,
  onDownloadJson,
  onUploadImage,
  onBackToStore,
  onLock,
}: AdminConsoleViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('showcase');
  const [savedNotice, setSavedNotice] = useState('');

  // GitHub form state
  const [ghOwner, setGhOwner] = useState(ghConfig.owner);
  const [ghRepo, setGhRepo] = useState(ghConfig.repo);
  const [ghBranch, setGhBranch] = useState(ghConfig.branch || 'main');
  const [ghPath, setGhPath] = useState(ghConfig.path || 'data.json');
  const [ghToken, setGhToken] = useState(ghConfig.token);
  const [ghAutoSync, setGhAutoSync] = useState(ghConfig.autoSync);

  useEffect(() => {
    setGhOwner(ghConfig.owner);
    setGhRepo(ghConfig.repo);
    setGhBranch(ghConfig.branch || 'main');
    setGhPath(ghConfig.path || 'data.json');
    setGhToken(ghConfig.token);
    setGhAutoSync(ghConfig.autoSync);
  }, [ghConfig]);

  // Product editor state
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pArabic, setPArabic] = useState('');
  const [pCategory, setPCategory] = useState<Exclude<ProductCategory, 'all'>>('mists');
  const [pSubtitle, setPSubtitle] = useState('');
  const [pPrice, setPPrice] = useState('1800');
  const [pSizes, setPSizes] = useState('100ml');
  const [pNotes, setPNotes] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pImageUrl, setPImageUrl] = useState('');
  const [uploadStatus, setUploadStatus] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Announcement editor state
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [aTitle, setATitle] = useState('');
  const [aCategory, setACategory] = useState<NalaAnnouncement['category']>('NEW PRODUCT');
  const [aMessage, setAMessage] = useState('');
  const [aDate, setADate] = useState(() => new Date().toISOString().slice(0, 10));
  const [aImageUrl, setAImageUrl] = useState('');
  const [aImageFailed, setAImageFailed] = useState(false);
  const [aUploadStatus, setAUploadStatus] = useState('');
  const [aIsUploading, setAIsUploading] = useState(false);
  const [aCtaLabel, setACtaLabel] = useState('');
  const [aCtaLink, setACtaLink] = useState('');
  const [aFeatured, setAFeatured] = useState(true);
  const [aShowBanner, setAShowBanner] = useState(true);
  const [aPublished, setAPublished] = useState(true);

  // Showcase editor state
  const [selectedStageIdx, setSelectedStageIdx] = useState(0);
  const currentStage =
    showcaseChapters[selectedStageIdx] || SCROLL_CHAPTERS[0];
  const [scWordLeft, setScWordLeft] = useState(currentStage.wordLeft);
  const [scWordRight, setScWordRight] = useState(currentStage.wordRight);
  const [scArabic, setScArabic] = useState(currentStage.arabic);
  const [scTitle, setScTitle] = useState(currentStage.cardTitle);
  const [scSubtitle, setScSubtitle] = useState(currentStage.cardSubtitle);
  const [scDescription, setScDescription] = useState(currentStage.cardDescription);
  const [scSizeLabel, setScSizeLabel] = useState(currentStage.sizeLabel);
  const [scPriceLabel, setScPriceLabel] = useState(currentStage.priceLabel);
  const [scProductId, setScProductId] = useState(currentStage.productId);

  useEffect(() => {
    const ch = showcaseChapters[selectedStageIdx] || SCROLL_CHAPTERS[0];
    setScWordLeft(ch.wordLeft);
    setScWordRight(ch.wordRight);
    setScArabic(ch.arabic);
    setScTitle(ch.cardTitle);
    setScSubtitle(ch.cardSubtitle);
    setScDescription(ch.cardDescription);
    setScSizeLabel(ch.sizeLabel);
    setScPriceLabel(ch.priceLabel);
    setScProductId(ch.productId);
  }, [selectedStageIdx, showcaseChapters]);

  const handleSaveShowcaseStage = (e: React.FormEvent) => {
    e.preventDefault();
    const numericMatch = scPriceLabel.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    const next = showcaseChapters.map((ch, idx) =>
      idx === selectedStageIdx
        ? {
            ...ch,
            wordLeft: scWordLeft.trim() || ch.wordLeft,
            wordRight: scWordRight.trim() || ch.wordRight,
            arabic: scArabic.trim(),
            cardTitle: scTitle.trim() || ch.cardTitle,
            cardSubtitle: scSubtitle.trim(),
            cardDescription: scDescription.trim(),
            sizeLabel: scSizeLabel.trim() || ch.sizeLabel,
            priceLabel: scPriceLabel.trim() || ch.priceLabel,
            priceNumeric: numericMatch ? Number(numericMatch[0]) : ch.priceNumeric,
            productId: scProductId || ch.productId,
          }
        : ch,
    );
    onUpdateShowcaseChapters(next);
    flashNotice(`Stage 0${selectedStageIdx + 1} updated live.`);
  };

  const handleResetShowcaseStage = () => {
    const def = SCROLL_CHAPTERS[selectedStageIdx] || SCROLL_CHAPTERS[0];
    const next = showcaseChapters.map((ch, idx) =>
      idx === selectedStageIdx ? { ...def, notes: [...def.notes] } : ch,
    );
    onUpdateShowcaseChapters(next);
    flashNotice(`Stage 0${selectedStageIdx + 1} restored to default.`);
  };

  const handleResetAllShowcase = () => {
    onUpdateShowcaseChapters(
      SCROLL_CHAPTERS.map((c) => ({ ...c, notes: [...c.notes] })),
    );
    flashNotice('All showcase stages restored to default.');
  };

  // Settings editor state (kept in sync when GitHub pull updates props)
  const [sPhone, setSPhone] = useState(settings.phone);
  const [sWhatsapp, setSWhatsapp] = useState(settings.whatsapp);
  const [sInstagram, setSInstagram] = useState(settings.instagram);
  const [sLocation, setSLocation] = useState(settings.location);

  useEffect(() => {
    setSPhone(settings.phone);
    setSWhatsapp(settings.whatsapp);
    setSInstagram(settings.instagram);
    setSLocation(settings.location);
  }, [settings]);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(''), 2800);
  };

  const buildDraftGhConfig = (): GitHubConfig => ({
    ...ghConfig,
    owner: ghOwner.trim(),
    repo: ghRepo.trim(),
    branch: ghBranch.trim() || 'main',
    path: ghPath.trim() || 'data.json',
    token: ghToken.trim(),
    autoSync: ghAutoSync,
  });

  const handleSaveGhSettings = () => {
    const next = buildDraftGhConfig();
    onSaveGhConfig(next);
    flashNotice('GitHub connection saved for this session.');
    return next;
  };

  const handleTestAndPull = async () => {
    const draft = handleSaveGhSettings();
    await onPullGitHub(draft);
  };

  const handleCommitAndPush = async () => {
    const draft = handleSaveGhSettings();
    await onPushGitHub(draft);
  };

  // Product helpers
  const resetProductForm = () => {
    setEditingProdId(null);
    setPName('');
    setPArabic('');
    setPCategory('mists');
    setPSubtitle('');
    setPPrice('1800');
    setPSizes('100ml');
    setPNotes('');
    setPDesc('');
    setPImageUrl('');
    setUploadStatus('');
  };

  const handleEditProduct = (prod: NalaProduct) => {
    setEditingProdId(prod.id);
    setPName(prod.name);
    setPArabic(prod.arabic);
    setPCategory(prod.category);
    setPSubtitle(prod.subtitle);
    setPPrice(String(prod.variants[0]?.price ?? 0));
    setPSizes(prod.variants.map((v) => v.label).join(', '));
    setPNotes(prod.notes.join(', '));
    setPDesc(prod.description);
    setPImageUrl(prod.customImageUrl || prod.imageUrl || '');
    setUploadStatus('');
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const priceNum = Math.max(0, Number(pPrice) || 0);
    const notesList = pNotes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sizeLabels = pSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const normalizedImg = normalizeImageUrl(pImageUrl);

    if (editingProdId) {
      const next = products.map((p) => {
        if (p.id !== editingProdId) return p;
        const nextVariants =
          sizeLabels.length > 0
            ? sizeLabels.map((label, idx) => ({
                label,
                price: idx === 0 ? priceNum : (p.variants[idx]?.price ?? priceNum),
              }))
            : [{ label: 'Standard', price: priceNum }];
        return {
          ...p,
          name: pName.trim(),
          arabic: pArabic.trim() || p.arabic,
          category: pCategory,
          subtitle: pSubtitle.trim() || p.subtitle,
          notes: notesList.length ? notesList : p.notes,
          description: pDesc.trim() || p.description,
          customImageUrl: normalizedImg || undefined,
          imageUrl: normalizedImg || undefined,
          variants: nextVariants,
        };
      });
      onUpdateProducts(next);
      flashNotice('Product updated.');
    } else {
      const code = String(products.length + 1).padStart(2, '0');
      const id =
        pName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString(36).slice(-4);
      const nextVariants =
        sizeLabels.length > 0
          ? sizeLabels.map((label) => ({ label, price: priceNum }))
          : [{ label: 'Standard', price: priceNum }];
      const newProduct: NalaProduct = {
        id,
        code,
        name: pName.trim(),
        arabic: pArabic.trim() || 'نالا',
        category: pCategory,
        subtitle: pSubtitle.trim() || 'Small-Batch Release',
        notes: notesList.length ? notesList : ['Addis Ababa'],
        description: pDesc.trim() || 'Crafted in small batches by NALA.',
        burnGuide: 'Apply or warm gently as part of your evening ritual.',
        variants: nextVariants,
        visualType: 'igneus-bottle',
        customImageUrl: normalizedImg || undefined,
        imageUrl: normalizedImg || undefined,
      };
      onUpdateProducts([...products, newProduct]);
      flashNotice('Product added to catalog.');
    }
    resetProductForm();
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setUploadStatus(
      ghConfig.owner && ghConfig.repo && ghConfig.token
        ? 'Uploading image to GitHub repository...'
        : 'Encoding image locally (connect GitHub to host permanently)...',
    );
    try {
      const result = await onUploadImage(file, 'products');
      setPImageUrl(result.url);
      setUploadStatus(
        result.uploadedToGitHub
          ? `Uploaded to ${result.repoPath}`
          : 'Loaded locally. Connect GitHub PAT to upload directly to repo.',
      );
    } catch (err) {
      setUploadStatus(
        `Upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteProduct = (id: string) => {
    onUpdateProducts(products.filter((p) => p.id !== id));
    if (editingProdId === id) resetProductForm();
    flashNotice('Product removed.');
  };

  // Announcement helpers
  const resetAnnForm = () => {
    setEditingAnnId(null);
    setATitle('');
    setACategory('NEW PRODUCT');
    setAMessage('');
    setADate(new Date().toISOString().slice(0, 10));
    setAImageUrl('');
    setAImageFailed(false);
    setAUploadStatus('');
    setACtaLabel('');
    setACtaLink('');
    setAFeatured(announcements.length === 0);
    setAShowBanner(true);
    setAPublished(true);
  };

  const handleEditAnn = (a: NalaAnnouncement) => {
    setEditingAnnId(a.id);
    setATitle(a.title);
    setACategory(a.category);
    setAMessage(a.message);
    setADate(a.date);
    setAImageUrl(a.imageUrl || '');
    setAImageFailed(false);
    setAUploadStatus('');
    setACtaLabel(a.ctaLabel || '');
    setACtaLink(a.ctaLink || '');
    setAFeatured(Boolean(a.featured));
    setAShowBanner(a.showInBanner);
    setAPublished(a.published);
  };

  const handleAnnImageFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAIsUploading(true);
    setAUploadStatus(
      ghConfig.owner && ghConfig.repo && ghConfig.token
        ? 'Uploading image to GitHub repository...'
        : 'Encoding image locally (connect GitHub to host permanently)...',
    );
    try {
      const result = await onUploadImage(file, 'announcements');
      setAImageUrl(result.url);
      setAImageFailed(false);
      setAUploadStatus(
        result.uploadedToGitHub
          ? `Uploaded to ${result.repoPath}`
          : 'Loaded locally. Connect GitHub PAT to upload directly to repo.',
      );
    } catch (err) {
      setAUploadStatus(
        `Upload failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
    } finally {
      setAIsUploading(false);
    }
  };

  const handleSaveAnn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim()) return;
    const normalizedAnnImg = normalizeImageUrl(aImageUrl);
    const payload = {
      title: aTitle.trim(),
      category: aCategory,
      message: aMessage.trim(),
      date: aDate,
      imageUrl: normalizedAnnImg || undefined,
      ctaLabel: aCtaLabel.trim() || undefined,
      ctaLink: aCtaLink.trim() || undefined,
      featured: aFeatured,
      showInBanner: aShowBanner,
      published: aPublished,
    };
    if (editingAnnId) {
      onUpdateAnnouncements(
        announcements.map((a) => (a.id === editingAnnId ? { ...a, ...payload } : a)),
      );
      flashNotice('Announcement updated.');
    } else {
      onUpdateAnnouncements([
        {
          id: 'ann-' + Date.now().toString(36),
          ...payload,
        },
        ...announcements,
      ]);
      flashNotice('Announcement published.');
    }
    resetAnnForm();
  };

  const handleDeleteAnn = (id: string) => {
    onUpdateAnnouncements(announcements.filter((a) => a.id !== id));
    if (editingAnnId === id) resetAnnForm();
    flashNotice('Announcement deleted.');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...settings,
      phone: sPhone.trim() || settings.phone,
      whatsapp: sWhatsapp.replace(/[^\d]/g, '') || settings.whatsapp,
      instagram: sInstagram.replace(/^@/, '').trim() || settings.instagram,
      location: sLocation.trim() || settings.location,
    });
    flashNotice('Store contact settings saved.');
  };

  const badgeLabel = isPushing
    ? 'PUSHING...'
    : isDirty
      ? 'UNSAVED CHANGES'
      : isConnected
        ? 'CONNECTED'
        : 'NOT CONNECTED';

  const badgeClasses = isPushing
    ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
    : isDirty
      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
      : isConnected
        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
        : 'border-white/20 bg-white/5 text-slate-300';

  const previewImg = normalizeImageUrl(pImageUrl);
  const annPreviewImg = normalizeImageUrl(aImageUrl);
  const annIsDrive = isGoogleDriveUrl(aImageUrl);

  return (
    <div className="min-h-screen bg-[#050B18] text-[#F5F0E6]">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/12 bg-[#070E20]/95 px-4 backdrop-blur-xl sm:px-8">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex h-9 items-center gap-2 border border-white/18 px-3 text-xs tracking-[0.1em] text-slate-200 transition-colors hover:border-[#DFC58B] hover:text-[#DFC58B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Storefront</span>
          </button>
          <div>
            <p className="text-[10px] tracking-[0.22em] text-[#DFC58B]">
              NALA | نالا
            </p>
            <h1 className="font-display text-xl leading-none text-[#F5F0E6] sm:text-2xl">
              Admin Console
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`hidden border px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] lg:inline ${badgeClasses}`}
          >
            {badgeLabel}
          </span>
          {savedNotice && (
            <span className="hidden border border-[#DFC58B]/40 bg-[#DFC58B]/10 px-3 py-1 text-xs text-[#DFC58B] xl:inline">
              {savedNotice}
            </span>
          )}
          <button
            type="button"
            onClick={handleCommitAndPush}
            disabled={isPushing}
            className="flex h-9 items-center gap-1.5 border border-[#DFC58B]/50 bg-[#DFC58B]/12 px-3 text-[11px] font-semibold tracking-[0.12em] text-[#DFC58B] transition-colors hover:bg-[#DFC58B] hover:text-[#050B18] disabled:opacity-50"
          >
            <Upload className="h-3 w-3" />
            <span>{isPushing ? 'PUSHING' : 'PUSH'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onResetDefaults();
              flashNotice('Restored default catalog.');
            }}
            className="hidden h-9 items-center gap-1.5 border border-white/15 px-3 text-[11px] tracking-[0.1em] text-slate-300 transition-colors hover:border-white hover:text-white sm:flex"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Defaults</span>
          </button>
          <button
            type="button"
            onClick={onLock}
            className="flex h-9 items-center gap-1.5 bg-[#F5F0E6] px-3.5 text-[11px] font-semibold tracking-[0.12em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
          >
            <Lock className="h-3 w-3" />
            <span className="hidden sm:inline">Lock</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1240px] px-5 py-7 sm:px-8 sm:py-10">
        {/* Dirty Unsaved Changes Banner */}
        {isDirty && (
          <div className="mb-6 flex flex-col items-start justify-between gap-3 border border-amber-400/45 bg-amber-500/10 px-4 py-3 text-xs text-amber-100 sm:flex-row sm:items-center">
            <span>
              You have local changes that haven&apos;t been committed to GitHub yet.
              {ghConfig.autoSync && isConnected
                ? ' Auto-sync will push momentarily.'
                : ' Click PUSH to sync data.json to your repository.'}
            </span>
            <button
              type="button"
              onClick={handleCommitAndPush}
              disabled={isPushing}
              className="shrink-0 bg-amber-300 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.12em] text-[#050B18] hover:bg-amber-200 disabled:opacity-50"
            >
              {isPushing ? 'PUSHING...' : 'COMMIT & PUSH NOW'}
            </button>
          </div>
        )}

        {/* Sync Feedback Message */}
        {syncMessage && (
          <div className="mb-6 border border-white/15 bg-[#070E20] px-4 py-2.5 text-xs text-slate-200">
            {syncMessage}
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap border border-white/15 bg-[#070E20]">
          <button
            type="button"
            onClick={() => setActiveTab('showcase')}
            className={`flex h-11 items-center gap-2 px-5 text-xs font-medium tracking-[0.14em] transition-colors ${
              activeTab === 'showcase'
                ? 'bg-[#F5F0E6] font-semibold text-[#050B18]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Showcase Text</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('announcements')}
            className={`flex h-11 items-center gap-2 border-l border-white/15 px-5 text-xs font-medium tracking-[0.14em] transition-colors ${
              activeTab === 'announcements'
                ? 'bg-[#F5F0E6] font-semibold text-[#050B18]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Announcements ({announcements.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`flex h-11 items-center gap-2 border-l border-white/15 px-5 text-xs font-medium tracking-[0.14em] transition-colors ${
              activeTab === 'products'
                ? 'bg-[#F5F0E6] font-semibold text-[#050B18]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            <span>Products ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('github')}
            className={`flex h-11 items-center gap-2 border-l border-white/15 px-5 text-xs font-medium tracking-[0.14em] transition-colors ${
              activeTab === 'github'
                ? 'bg-[#F5F0E6] font-semibold text-[#050B18]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>GitHub Sync</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex h-11 items-center gap-2 border-l border-white/15 px-5 text-xs font-medium tracking-[0.14em] transition-colors ${
              activeTab === 'settings'
                ? 'bg-[#F5F0E6] font-semibold text-[#050B18]'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Store Settings</span>
          </button>
        </div>

        {/* SHOWCASE TEXT TAB */}
        {activeTab === 'showcase' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveShowcaseStage}
              className="space-y-4 border border-white/12 bg-[#070E20] p-6 lg:col-span-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3">
                <h2 className="font-display text-2xl text-[#F5F0E6]">
                  Edit 3D Showcase Copy
                </h2>
                <button
                  type="button"
                  onClick={handleResetAllShowcase}
                  className="text-[11px] text-slate-400 underline underline-offset-4 hover:text-[#DFC58B]"
                >
                  Reset All Stages
                </button>
              </div>

              {/* Stage Selector */}
              <div className="grid grid-cols-4 border border-white/15 bg-[#050B18]">
                {showcaseChapters.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedStageIdx(idx)}
                    className={`h-10 text-xs font-medium tabular-nums transition-colors ${
                      idx > 0 ? 'border-l border-white/15' : ''
                    } ${
                      selectedStageIdx === idx
                        ? 'bg-[#F5F0E6] font-semibold text-[#050B18]'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    Stage 0{ch.index}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                    Left Giant Word
                  </label>
                  <input
                    type="text"
                    required
                    value={scWordLeft}
                    onChange={(e) => setScWordLeft(e.target.value)}
                    placeholder="VALÈA"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                    Right Giant Word
                  </label>
                  <input
                    type="text"
                    required
                    value={scWordRight}
                    onChange={(e) => setScWordRight(e.target.value)}
                    placeholder="ESSENCE"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                    Card Title
                  </label>
                  <input
                    type="text"
                    required
                    value={scTitle}
                    onChange={(e) => setScTitle(e.target.value)}
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                    Arabic Caption
                  </label>
                  <input
                    type="text"
                    value={scArabic}
                    onChange={(e) => setScArabic(e.target.value)}
                    className="font-arabic h-10 w-full border border-white/18 bg-[#050B18] px-3 text-sm text-white focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                    Volume Label
                  </label>
                  <input
                    type="text"
                    value={scSizeLabel}
                    onChange={(e) => setScSizeLabel(e.target.value)}
                    placeholder="100 ml"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                    Price Display
                  </label>
                  <input
                    type="text"
                    value={scPriceLabel}
                    onChange={(e) => setScPriceLabel(e.target.value)}
                    placeholder="2,200 ETB"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                    Add to Bag Product
                  </label>
                  <select
                    value={scProductId}
                    onChange={(e) => setScProductId(e.target.value)}
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-2 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                  Card Subtitle (internal label)
                </label>
                <input
                  type="text"
                  value={scSubtitle}
                  onChange={(e) => setScSubtitle(e.target.value)}
                  className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] tracking-[0.12em] text-slate-400">
                  Description Text
                </label>
                <textarea
                  rows={3}
                  value={scDescription}
                  onChange={(e) => setScDescription(e.target.value)}
                  className="w-full border border-white/18 bg-[#050B18] p-3 text-xs leading-relaxed text-white focus:border-[#DFC58B] focus:outline-none"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="submit"
                  className="h-10 flex-1 bg-[#F5F0E6] text-xs font-semibold tracking-[0.14em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
                >
                  SAVE STAGE 0{currentStage.index}
                </button>
                <button
                  type="button"
                  onClick={handleResetShowcaseStage}
                  className="h-10 border border-white/18 px-4 text-xs tracking-[0.12em] text-slate-300 hover:border-white hover:text-white"
                >
                  RESET
                </button>
              </div>
            </form>

            {/* Live Visual Preview */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-[#F5F0E6]">
                  Live Stage Preview
                </h2>
                <span className="text-xs text-slate-400">
                  Stage 0{currentStage.index} of 0{showcaseChapters.length}
                </span>
              </div>

              <div
                className="relative flex min-h-[410px] flex-col justify-between overflow-hidden border border-white/14 p-6"
                style={{
                  background: `radial-gradient(ellipse 68% 66% at 50% 42%, ${currentStage.spotGlow} 0%, transparent 58%), radial-gradient(circle at 50% 42%, ${currentStage.bgCenter} 0%, ${currentStage.bgEdge} 86%)`,
                }}
              >
                <div className="flex flex-1 items-center justify-center py-8">
                  <div className="flex w-full items-center justify-center gap-6 sm:gap-10">
                    <span
                      className="font-display truncate text-right text-3xl font-semibold tracking-[0.08em] sm:text-5xl"
                      style={{ color: currentStage.textColor }}
                    >
                      {scWordLeft || 'WORD'}
                    </span>
                    <div
                      className="h-28 w-14 shrink-0 border border-white/30 bg-white/10 backdrop-blur-sm"
                      aria-hidden="true"
                    />
                    <span
                      className="font-display truncate text-left text-3xl font-semibold tracking-[0.08em] sm:text-5xl"
                      style={{ color: currentStage.textColor }}
                    >
                      {scWordRight || 'WORD'}
                    </span>
                  </div>
                </div>

                <div
                  className={`w-full max-w-md border p-4 backdrop-blur-xl ${
                    currentStage.isLightBackdrop
                      ? 'border-[#0B1324]/18 bg-[#F8F6F1]/86 text-[#0B1324]'
                      : 'border-white/18 bg-[#070E20]/80 text-[#F5F0E6]'
                  }`}
                >
                  <div className="flex items-stretch gap-4">
                    <div
                      className={`flex w-[72px] shrink-0 flex-col justify-between border-r pr-3 text-[11px] tabular-nums ${
                        currentStage.isLightBackdrop
                          ? 'border-[#0B1324]/15'
                          : 'border-white/15'
                      }`}
                    >
                      <div>
                        <p className="opacity-55">Volume</p>
                        <p className="font-semibold">{scSizeLabel || '—'}</p>
                      </div>
                      <div className="mt-2">
                        <p className="opacity-55">Stage</p>
                        <p className="font-semibold">
                          0{currentStage.index} / 0{showcaseChapters.length}
                        </p>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display truncate text-xl font-medium">
                          {scTitle || 'Title'}
                        </h3>
                        <span
                          className="font-arabic shrink-0 text-sm"
                          style={{ color: currentStage.accentColor }}
                        >
                          {scArabic}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs opacity-75">
                        {scDescription}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs font-semibold tabular-nums">
                        <span
                          className={`px-3 py-1 text-[10px] tracking-[0.08em] ${
                            currentStage.isLightBackdrop
                              ? 'bg-[#0B1324] text-[#F5F0E6]'
                              : 'bg-[#F5F0E6] text-[#050B18]'
                          }`}
                        >
                          Add to Bag
                        </span>
                        <span>{scPriceLabel}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Edits appear immediately on the storefront&apos;s live 3D stage and
                sync to GitHub <code className="text-[#DFC58B]">data.json</code>{' '}
                when connected.
              </p>
            </div>
          </div>
        )}

        {/* GITHUB SYNC TAB */}
        {activeTab === 'github' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-5 border border-white/12 bg-[#070E20] p-6 sm:p-7 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3">
                <h2 className="font-display text-3xl text-[#F5F0E6]">
                  GitHub Repository Database
                </h2>
                <span
                  className={`border px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] ${badgeClasses}`}
                >
                  {badgeLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-[11px] tracking-[0.14em] text-slate-300">
                    Repository Owner
                  </label>
                  <input
                    type="text"
                    value={ghOwner}
                    onChange={(e) => setGhOwner(e.target.value)}
                    placeholder="e.g. your-username"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] tracking-[0.14em] text-slate-300">
                    Repository Name
                  </label>
                  <input
                    type="text"
                    value={ghRepo}
                    onChange={(e) => setGhRepo(e.target.value)}
                    placeholder="e.g. nala-store"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] tracking-[0.14em] text-slate-300">
                    Branch
                  </label>
                  <input
                    type="text"
                    value={ghBranch}
                    onChange={(e) => setGhBranch(e.target.value)}
                    placeholder="main"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[11px] tracking-[0.14em] text-slate-300">
                    JSON File Path
                  </label>
                  <input
                    type="text"
                    value={ghPath}
                    onChange={(e) => setGhPath(e.target.value)}
                    placeholder="data.json"
                    className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] tracking-[0.14em] text-slate-300">
                  GitHub Personal Access Token (Fine-Grained PAT — Contents: Read &amp; Write)
                </label>
                <input
                  type="password"
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="github_pat_... (stored strictly in sessionStorage)"
                  autoComplete="off"
                  className="h-10 w-full border border-white/18 bg-[#050B18] px-3 font-mono text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
                <p className="text-[11px] text-slate-400">
                  Your token stays in this browser tab&apos;s sessionStorage only and is
                  never written to localStorage or committed to your repository.
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
                <input
                  type="checkbox"
                  checked={ghAutoSync}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setGhAutoSync(checked);
                    onSaveGhConfig({ ...buildDraftGhConfig(), autoSync: checked });
                  }}
                  className="h-4 w-4 accent-[#DFC58B]"
                />
                <span>
                  Auto-sync changes to GitHub after edits (900ms debounce)
                </span>
              </label>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleTestAndPull}
                  disabled={isPulling}
                  className="flex h-10 items-center gap-2 border border-white/22 bg-[#050B18] px-4 text-xs font-medium tracking-[0.12em] text-[#F5F0E6] transition-colors hover:border-[#DFC58B] hover:text-[#DFC58B] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isPulling ? 'animate-spin' : ''}`} />
                  <span>{isPulling ? 'PULLING...' : 'TEST CONNECTION & PULL'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCommitAndPush}
                  disabled={isPushing}
                  className="flex h-10 items-center gap-2 bg-[#F5F0E6] px-4 text-xs font-semibold tracking-[0.12em] text-[#050B18] transition-colors hover:bg-[#DFC58B] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{isPushing ? 'PUSHING...' : 'COMMIT & PUSH CHANGES'}</span>
                </button>
                <button
                  type="button"
                  onClick={onDownloadJson}
                  className="flex h-10 items-center gap-2 border border-white/18 px-4 text-xs tracking-[0.12em] text-slate-300 transition-colors hover:border-white hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>DOWNLOAD data.json</span>
                </button>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-5">
              <div className="space-y-3 border border-white/12 bg-[#070E20] p-6">
                <h3 className="font-display border-b border-white/10 pb-2 text-2xl text-[#F5F0E6]">
                  Sync Status
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2">
                    <span className="text-slate-400">Active File SHA</span>
                    <span className="font-mono text-[#DFC58B]">
                      {ghConfig.sha ? ghConfig.sha.slice(0, 12) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2">
                    <span className="text-slate-400">Last Synced</span>
                    <span className="text-slate-200">
                      {ghConfig.lastSynced || 'Never'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-2">
                    <span className="text-slate-400">Target Path</span>
                    <span className="font-mono text-slate-200">
                      {ghOwner && ghRepo
                        ? `${ghOwner}/${ghRepo}/${ghPath || 'data.json'}`
                        : 'Not configured'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Auto-Sync</span>
                    <span className={ghAutoSync ? 'text-emerald-300' : 'text-slate-400'}>
                      {ghAutoSync ? 'Enabled' : 'Manual only'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 border border-white/12 bg-[#070E20] p-6">
                <h3 className="font-display border-b border-white/10 pb-2 text-2xl text-[#F5F0E6]">
                  Quick Setup
                </h3>
                <ol className="list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-300">
                  <li>Open your GitHub repository containing <code className="text-[#DFC58B]">data.json</code> (or click Download data.json to create it).</li>
                  <li>Generate a Fine-Grained Personal Access Token with <strong>Contents: Read &amp; Write</strong> on that repository.</li>
                  <li>Enter Owner, Repo, Branch, and paste your token above.</li>
                  <li>Click <strong>Test Connection &amp; Pull</strong> to load your live catalog &amp; announcements.</li>
                  <li>Any product image uploaded in the Products tab commits directly to <code className="text-[#DFC58B]">assets/uploads/products/</code>.</li>
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveProduct}
              className="space-y-4 border border-white/12 bg-[#070E20] p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between border-b border-white/12 pb-3">
                <h2 className="font-display text-2xl text-[#F5F0E6]">
                  {editingProdId ? 'Edit Product' : 'Add Product'}
                </h2>
                {editingProdId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs text-[#DFC58B] underline underline-offset-4"
                  >
                    New Product
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Product Name"
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
                <input
                  type="text"
                  value={pArabic}
                  onChange={(e) => setPArabic(e.target.value)}
                  placeholder="Arabic Name (نالا)"
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={pCategory}
                  onChange={(e) =>
                    setPCategory(e.target.value as Exclude<ProductCategory, 'all'>)
                  }
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                >
                  <option value="mists">Eau de Mist / Parfum</option>
                  <option value="bakhoor">Bakhoor &amp; Ma&apos;amoul</option>
                  <option value="mastic">Scented Mastic</option>
                  <option value="burners">Burners &amp; Gifts</option>
                </select>
                <input
                  type="number"
                  required
                  min={0}
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  placeholder="Price (ETB)"
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={pSizes}
                  onChange={(e) => setPSizes(e.target.value)}
                  placeholder="Sizes (comma separated)"
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
                <input
                  type="text"
                  value={pSubtitle}
                  onChange={(e) => setPSubtitle(e.target.value)}
                  placeholder="Subtitle"
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={pNotes}
                onChange={(e) => setPNotes(e.target.value)}
                placeholder="Notes (comma separated, e.g. Oud, Amber, Musk)"
                className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
              />

              <div className="space-y-2 border border-white/10 bg-[#050B18]/60 p-3">
                <input
                  type="text"
                  value={pImageUrl}
                  onChange={(e) => setPImageUrl(e.target.value)}
                  placeholder="Image URL or Google Drive share link"
                  className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
                <input
                  type="file"
                  accept="image/*"
                  disabled={isUploading}
                  onChange={handleImageFileChange}
                  className="block w-full text-[11px] text-slate-300 file:mr-3 file:h-9 file:cursor-pointer file:border file:border-white/20 file:bg-[#070E20] file:px-3 file:text-[10px] file:tracking-[0.14em] file:text-[#F5F0E6]"
                />
                {uploadStatus && (
                  <p className="text-[11px] text-[#DFC58B]">{uploadStatus}</p>
                )}
                {previewImg && (
                  <div className="mt-2 h-24 w-full overflow-hidden border border-white/12 bg-[#060C1B]">
                    <img
                      src={previewImg}
                      alt="Product preview"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <textarea
                rows={3}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Description..."
                className="w-full border border-white/18 bg-[#050B18] p-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
              />

              <div className="flex gap-2.5 pt-1">
                <button
                  type="submit"
                  className="flex h-10 flex-1 items-center justify-center gap-1.5 bg-[#F5F0E6] text-xs font-semibold tracking-[0.14em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{editingProdId ? 'UPDATE PRODUCT' : 'SAVE PRODUCT'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="h-10 border border-white/18 px-4 text-xs tracking-[0.12em] text-slate-300 hover:text-white"
                >
                  CLEAR
                </button>
              </div>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-display text-2xl text-[#F5F0E6]">
                Catalog Items
              </h2>
              {products.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-4 border border-white/12 bg-[#070E20] p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs text-[#DFC58B]">
                        {prod.code}
                      </span>
                      <h3 className="truncate font-display text-xl text-[#F5F0E6]">
                        {prod.name}
                      </h3>
                      <span className="font-arabic text-sm text-[#DFC58B]">
                        {prod.arabic}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {prod.subtitle} ·{' '}
                      <span className="font-semibold text-slate-200 tabular-nums">
                        {prod.variants[0]?.price.toLocaleString()} ETB
                      </span>
                      {prod.variants.length > 1
                        ? ` (${prod.variants.length} sizes)`
                        : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditProduct(prod)}
                      className="h-8 border border-white/20 px-3 text-[11px] tracking-[0.12em] text-slate-200 transition-colors hover:border-[#DFC58B] hover:text-[#DFC58B]"
                    >
                      EDIT
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(prod.id)}
                      aria-label={`Delete ${prod.name}`}
                      className="flex h-8 w-8 items-center justify-center border border-white/15 text-slate-400 transition-colors hover:border-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS TAB */}
        {activeTab === 'announcements' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveAnn}
              className="space-y-4 border border-white/12 bg-[#070E20] p-6 lg:col-span-5"
            >
              <div className="flex items-center justify-between border-b border-white/12 pb-3">
                <h2 className="font-display text-2xl text-[#F5F0E6]">
                  {editingAnnId ? 'Edit Announcement' : 'Add Announcement'}
                </h2>
                {editingAnnId && (
                  <button
                    type="button"
                    onClick={resetAnnForm}
                    className="text-xs text-[#DFC58B] underline underline-offset-4"
                  >
                    New Story
                  </button>
                )}
              </div>

              <input
                type="text"
                required
                value={aTitle}
                onChange={(e) => setATitle(e.target.value)}
                placeholder="Headline (e.g. VALÈA Launch at Bole)"
                className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={aCategory}
                  onChange={(e) =>
                    setACategory(e.target.value as NalaAnnouncement['category'])
                  }
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                >
                  <option value="NEW PRODUCT">NEW PRODUCT</option>
                  <option value="EVENT">EVENT</option>
                  <option value="PROMO">PROMO</option>
                  <option value="UPDATE">UPDATE</option>
                </select>
                <input
                  type="date"
                  value={aDate}
                  onChange={(e) => setADate(e.target.value)}
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white focus:border-[#DFC58B] focus:outline-none"
                />
              </div>

              {/* Google Drive Image URL & Live Preview */}
              <div className="space-y-2 border border-white/10 bg-[#050B18]/60 p-3">
                <label className="block text-[11px] tracking-[0.12em] text-slate-300">
                  Announcement Photo (Google Drive Share Link or Image URL)
                </label>
                <input
                  type="text"
                  value={aImageUrl}
                  onChange={(e) => {
                    setAImageUrl(e.target.value);
                    setAImageFailed(false);
                  }}
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  className="h-10 w-full border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
                {annIsDrive && (
                  <p className="text-[11px] text-[#DFC58B]">
                    Google Drive link detected — auto-converted for high-res
                    display. Make sure file sharing is set to &quot;Anyone with
                    the link&quot;.
                  </p>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={aIsUploading}
                  onChange={handleAnnImageFileChange}
                  className="block w-full text-[11px] text-slate-300 file:mr-3 file:h-9 file:cursor-pointer file:border file:border-white/20 file:bg-[#070E20] file:px-3 file:text-[10px] file:tracking-[0.14em] file:text-[#F5F0E6]"
                />
                {aUploadStatus && (
                  <p className="text-[11px] text-[#DFC58B]">{aUploadStatus}</p>
                )}
                {annPreviewImg && !aImageFailed && (
                  <div className="relative mt-2 aspect-[16/9] w-full overflow-hidden border border-white/12 bg-[#060C1B]">
                    <img
                      src={annPreviewImg}
                      alt="Announcement preview"
                      referrerPolicy="no-referrer"
                      onError={() => setAImageFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                {annPreviewImg && aImageFailed && (
                  <p className="border border-amber-400/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                    Could not load this image preview. On Google Drive, click
                    Share → General access → Anyone with the link (Viewer).
                  </p>
                )}
              </div>

              <textarea
                rows={4}
                value={aMessage}
                onChange={(e) => setAMessage(e.target.value)}
                placeholder="Write the announcement story displayed in the editorial card and reader modal..."
                className="w-full border border-white/18 bg-[#050B18] p-3 text-xs leading-relaxed text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={aCtaLabel}
                  onChange={(e) => setACtaLabel(e.target.value)}
                  placeholder="CTA Label (e.g. Shop Now)"
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
                <input
                  type="text"
                  value={aCtaLink}
                  onChange={(e) => setACtaLink(e.target.value)}
                  placeholder="CTA Link (#collection or https://)"
                  className="h-10 border border-white/18 bg-[#050B18] px-3 text-xs text-white placeholder-slate-500 focus:border-[#DFC58B] focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={aFeatured}
                    onChange={(e) => setAFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[#DFC58B]"
                  />
                  <span>Featured Lead Story</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={aShowBanner}
                    onChange={(e) => setAShowBanner(e.target.checked)}
                    className="h-4 w-4 accent-[#DFC58B]"
                  />
                  <span>Top Banner</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={aPublished}
                    onChange={(e) => setAPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#DFC58B]"
                  />
                  <span>Published</span>
                </label>
              </div>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="submit"
                  className="h-10 flex-1 bg-[#F5F0E6] text-xs font-semibold tracking-[0.14em] text-[#050B18] hover:bg-[#DFC58B]"
                >
                  {editingAnnId ? 'UPDATE STORY' : 'PUBLISH ANNOUNCEMENT'}
                </button>
                <button
                  type="button"
                  onClick={resetAnnForm}
                  className="h-10 border border-white/18 px-4 text-xs tracking-[0.12em] text-slate-300"
                >
                  CLEAR
                </button>
              </div>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <h2 className="font-display text-2xl text-[#F5F0E6]">
                Announcements &amp; Releases
              </h2>
              {announcements.length === 0 ? (
                <p className="border border-white/12 bg-[#070E20] p-6 text-xs text-slate-400">
                  No announcements yet. Add a story with a Google Drive photo to
                  display the editorial journal section on your storefront.
                </p>
              ) : (
                announcements.map((a) => {
                  const thumb = normalizeImageUrl(a.imageUrl);
                  return (
                    <div
                      key={a.id}
                      className="flex items-start gap-4 border border-white/12 bg-[#070E20] p-4"
                    >
                      {thumb && (
                        <div className="h-20 w-28 shrink-0 overflow-hidden border border-white/12 bg-[#060C1B]">
                          <img
                            src={thumb}
                            alt={a.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] tracking-[0.16em] text-[#DFC58B]">
                          {a.category} · {a.date}
                          {a.featured ? ' · FEATURED' : ''}
                          {a.showInBanner && a.published ? ' · BANNER' : ''}
                          {!a.published ? ' · DRAFT' : ''}
                        </p>
                        <h3 className="mt-1 truncate font-display text-xl text-[#F5F0E6]">
                          {a.title}
                        </h3>
                        {a.message && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                            {a.message}
                          </p>
                        )}
                        {a.ctaLabel && a.ctaLink && (
                          <p className="mt-1 text-[11px] text-[#DFC58B]">
                            CTA: {a.ctaLabel} → {a.ctaLink}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditAnn(a)}
                          className="h-8 border border-white/20 px-3 text-[11px] text-slate-200 hover:border-[#DFC58B]"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnn(a.id)}
                          className="flex h-8 w-8 items-center justify-center border border-white/15 text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="mt-8 max-w-2xl space-y-5 border border-white/12 bg-[#070E20] p-6 sm:p-8"
          >
            <h2 className="font-display border-b border-white/12 pb-3 text-3xl text-[#F5F0E6]">
              Store Contact Settings
            </h2>
            <div className="space-y-1.5">
              <label className="block text-[11px] tracking-[0.16em] text-slate-300">
                Phone Number (calls &amp; display)
              </label>
              <input
                type="text"
                value={sPhone}
                onChange={(e) => setSPhone(e.target.value)}
                className="h-11 w-full border border-white/18 bg-[#050B18] px-3.5 text-sm text-white focus:border-[#DFC58B] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[11px] tracking-[0.16em] text-slate-300">
                WhatsApp Number (digits with country code)
              </label>
              <input
                type="text"
                value={sWhatsapp}
                onChange={(e) => setSWhatsapp(e.target.value)}
                className="h-11 w-full border border-white/18 bg-[#050B18] px-3.5 text-sm text-white focus:border-[#DFC58B] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[11px] tracking-[0.16em] text-slate-300">
                Instagram Handle (without @)
              </label>
              <input
                type="text"
                value={sInstagram}
                onChange={(e) => setSInstagram(e.target.value)}
                className="h-11 w-full border border-white/18 bg-[#050B18] px-3.5 text-sm text-white focus:border-[#DFC58B] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[11px] tracking-[0.16em] text-slate-300">
                Store Location
              </label>
              <input
                type="text"
                value={sLocation}
                onChange={(e) => setSLocation(e.target.value)}
                className="h-11 w-full border border-white/18 bg-[#050B18] px-3.5 text-sm text-white focus:border-[#DFC58B] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-11 bg-[#F5F0E6] px-6 text-xs font-semibold tracking-[0.16em] text-[#050B18] transition-colors hover:bg-[#DFC58B]"
            >
              SAVE SETTINGS
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
