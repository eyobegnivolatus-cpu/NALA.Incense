import {
  NALA_SETTINGS,
  NalaAnnouncement,
  NalaProduct,
  NalaSettings,
  ProductCategory,
  SCROLL_CHAPTERS,
  ScrollChapter,
} from '../data/nalaCatalog';

export interface GitHubStorePayload {
  settings: NalaSettings;
  announcements: NalaAnnouncement[];
  products: NalaProduct[];
  showcaseChapters?: ScrollChapter[];
  heroSlides?: unknown[];
}

export interface GitHubConfig {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  token: string;
  autoSync: boolean;
  sha: string | null;
  lastSynced: string | null;
}

const VALID_CATEGORIES = new Set<Exclude<ProductCategory, 'all'>>([
  'bakhoor',
  'mastic',
  'burners',
  'mists',
]);

const VALID_VISUALS = new Set<NalaProduct['visualType']>([
  'valea-bottle',
  'igneus-bottle',
  'dossari-jar',
  'mastic-gems',
  'ceramic-burner',
  'resin-shavings',
  'gift-box',
]);

const VALID_ANN_CATEGORIES = new Set<NalaAnnouncement['category']>([
  'EVENT',
  'NEW PRODUCT',
  'PROMO',
  'UPDATE',
]);

const KEY_OWNER = 'nala_gh_owner';
const KEY_REPO = 'nala_gh_repo';
const KEY_BRANCH = 'nala_gh_branch';
const KEY_PATH = 'nala_gh_path';
const KEY_TOKEN = 'nala_gh_token';
const KEY_AUTO = 'nala_gh_auto_sync';

/**
 * Converts Google Drive share links into direct embeddable image URLs.
 */
export function normalizeImageUrl(rawUrl?: string): string {
  const url = (rawUrl || '').trim();
  if (!url) return '';
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch && fileMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${fileMatch[1]}&sz=w1600`;
  }
  const idMatch = url.match(
    /drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/,
  );
  if (idMatch && idMatch[1]) {
    return `https://drive.google.com/thumbnail?id=${idMatch[1]}&sz=w1600`;
  }
  return url;
}

export function isGoogleDriveUrl(rawUrl?: string): boolean {
  return /drive\.google\.com/i.test((rawUrl || '').trim());
}

export function normalizeShowcaseChapters(raw: unknown): ScrollChapter[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return SCROLL_CHAPTERS.map((c) => ({ ...c, notes: [...c.notes] }));
  }
  return SCROLL_CHAPTERS.map((fallback, idx) => {
    const match =
      (raw.find(
        (item) =>
          item &&
          typeof item === 'object' &&
          (item as { id?: string }).id === fallback.id,
      ) as Partial<ScrollChapter> | undefined) ??
      (raw[idx] && typeof raw[idx] === 'object'
        ? (raw[idx] as Partial<ScrollChapter>)
        : undefined);

    if (!match) return { ...fallback, notes: [...fallback.notes] };

    return {
      ...fallback,
      productId:
        typeof match.productId === 'string' && match.productId.trim()
          ? match.productId.trim()
          : fallback.productId,
      wordLeft:
        typeof match.wordLeft === 'string' && match.wordLeft.trim()
          ? match.wordLeft.trim()
          : fallback.wordLeft,
      wordRight:
        typeof match.wordRight === 'string' && match.wordRight.trim()
          ? match.wordRight.trim()
          : fallback.wordRight,
      arabic:
        typeof match.arabic === 'string' ? match.arabic : fallback.arabic,
      cardTitle:
        typeof match.cardTitle === 'string' && match.cardTitle.trim()
          ? match.cardTitle.trim()
          : fallback.cardTitle,
      cardSubtitle:
        typeof match.cardSubtitle === 'string'
          ? match.cardSubtitle
          : fallback.cardSubtitle,
      cardDescription:
        typeof match.cardDescription === 'string'
          ? match.cardDescription
          : fallback.cardDescription,
      sizeLabel:
        typeof match.sizeLabel === 'string' && match.sizeLabel.trim()
          ? match.sizeLabel.trim()
          : fallback.sizeLabel,
      priceLabel:
        typeof match.priceLabel === 'string' && match.priceLabel.trim()
          ? match.priceLabel.trim()
          : fallback.priceLabel,
      priceNumeric:
        typeof match.priceNumeric === 'number' && Number.isFinite(match.priceNumeric)
          ? match.priceNumeric
          : fallback.priceNumeric,
      notes: Array.isArray(match.notes)
        ? match.notes.map((n) => String(n).trim()).filter(Boolean)
        : [...fallback.notes],
    };
  });
}

function normalizeStorePayload(raw: unknown): GitHubStorePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.products)) return null;

  const rawSettings =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Partial<NalaSettings>)
      : {};

  const settings: NalaSettings = {
    brand: rawSettings.brand?.trim() || NALA_SETTINGS.brand,
    arabicBrand: rawSettings.arabicBrand?.trim() || NALA_SETTINGS.arabicBrand,
    tagline: rawSettings.tagline?.trim() || NALA_SETTINGS.tagline,
    location: rawSettings.location?.trim() || NALA_SETTINGS.location,
    instagram: (rawSettings.instagram || NALA_SETTINGS.instagram)
      .replace(/^@/, '')
      .trim(),
    phone: rawSettings.phone?.trim() || NALA_SETTINGS.phone,
    whatsapp:
      (rawSettings.whatsapp || NALA_SETTINGS.whatsapp).replace(/[^\d]/g, '') ||
      NALA_SETTINGS.whatsapp,
  };

  const products: NalaProduct[] = obj.products.map((item, idx) => {
    const p = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const rawCat = String(p.category || 'mists') as Exclude<ProductCategory, 'all'>;
    const category = VALID_CATEGORIES.has(rawCat) ? rawCat : 'mists';
    const rawVisual = String(p.visualType || 'dossari-jar') as NalaProduct['visualType'];
    const visualType = VALID_VISUALS.has(rawVisual) ? rawVisual : 'dossari-jar';

    const rawVariants = Array.isArray(p.variants) ? p.variants : [];
    const variants =
      rawVariants.length > 0
        ? rawVariants.map((v) => {
            const vo = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
            return {
              label: String(vo.label || 'Standard'),
              price: Math.max(0, Number(vo.price) || 0),
            };
          })
        : [{ label: 'Standard', price: Math.max(0, Number(p.price) || 0) }];

    const rawNotes = Array.isArray(p.notes)
      ? p.notes.map((n) => String(n).trim()).filter(Boolean)
      : [];

    const img = normalizeImageUrl(
      typeof p.customImageUrl === 'string' && p.customImageUrl.trim()
        ? p.customImageUrl
        : typeof p.imageUrl === 'string'
          ? p.imageUrl
          : '',
    );

    return {
      id: String(p.id || `item-${idx + 1}`),
      code: String(p.code || String(idx + 1).padStart(2, '0')),
      name: String(p.name || 'Untitled Item'),
      arabic: typeof p.arabic === 'string' ? p.arabic : '',
      category,
      subtitle: typeof p.subtitle === 'string' ? p.subtitle : '',
      notes: rawNotes,
      description: typeof p.description === 'string' ? p.description : '',
      burnGuide:
        typeof p.burnGuide === 'string'
          ? p.burnGuide
          : 'Warm gently using charcoal or an electric diffuser.',
      variants,
      visualType,
      customImageUrl: img || undefined,
      imageUrl: img || undefined,
    };
  });

  const announcements: NalaAnnouncement[] = Array.isArray(obj.announcements)
    ? obj.announcements.map((item, idx) => {
        const a = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const rawCat = String(a.category || 'UPDATE') as NalaAnnouncement['category'];
        const normalizedAnnImg = normalizeImageUrl(
          typeof a.imageUrl === 'string' ? a.imageUrl : '',
        );
        return {
          id: String(a.id || `ann-${idx + 1}`),
          title: String(a.title || ''),
          category: VALID_ANN_CATEGORIES.has(rawCat) ? rawCat : 'UPDATE',
          message: String(a.message || ''),
          date: String(a.date || new Date().toISOString().slice(0, 10)),
          showInBanner: Boolean(a.showInBanner),
          published: a.published === undefined ? true : Boolean(a.published),
          featured: Boolean(a.featured),
          imageUrl: normalizedAnnImg || undefined,
          ctaLabel:
            typeof a.ctaLabel === 'string' && a.ctaLabel.trim()
              ? a.ctaLabel.trim()
              : undefined,
          ctaLink:
            typeof a.ctaLink === 'string' && a.ctaLink.trim()
              ? a.ctaLink.trim()
              : undefined,
        };
      })
    : [];

  return {
    settings,
    announcements,
    products,
    showcaseChapters: normalizeShowcaseChapters(obj.showcaseChapters),
    ...(Array.isArray(obj.heroSlides) ? { heroSlides: obj.heroSlides } : {}),
  };
}

/**
 * UTF-8 safe Base64 helpers (preserves Arabic calligraphy text cleanly).
 */
export function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64ToUtf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Loads GitHub config strictly from sessionStorage so PATs never persist
 * to disk or leak into committed files.
 */
export function loadGitHubConfig(): GitHubConfig {
  try {
    const savedAuto = window.sessionStorage.getItem(KEY_AUTO);
    return {
      owner: window.sessionStorage.getItem(KEY_OWNER) || '',
      repo: window.sessionStorage.getItem(KEY_REPO) || '',
      branch: window.sessionStorage.getItem(KEY_BRANCH) || 'main',
      path: window.sessionStorage.getItem(KEY_PATH) || 'data.json',
      token: window.sessionStorage.getItem(KEY_TOKEN) || '',
      autoSync: savedAuto === null ? true : savedAuto === '1',
      sha: null,
      lastSynced: null,
    };
  } catch {
    return {
      owner: '',
      repo: '',
      branch: 'main',
      path: 'data.json',
      token: '',
      autoSync: true,
      sha: null,
      lastSynced: null,
    };
  }
}

export function saveGitHubConfig(cfg: GitHubConfig): void {
  try {
    window.sessionStorage.setItem(KEY_OWNER, cfg.owner.trim());
    window.sessionStorage.setItem(KEY_REPO, cfg.repo.trim());
    window.sessionStorage.setItem(KEY_BRANCH, cfg.branch.trim() || 'main');
    window.sessionStorage.setItem(KEY_PATH, cfg.path.trim() || 'data.json');
    window.sessionStorage.setItem(KEY_TOKEN, cfg.token.trim());
    window.sessionStorage.setItem(KEY_AUTO, cfg.autoSync ? '1' : '0');
  } catch {
    // Ignore storage restriction errors
  }
}

function buildContentsUrl(cfg: GitHubConfig, customPath?: string): string {
  const path = (customPath || cfg.path || 'data.json').replace(/^\/+/, '');
  return `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${path}`;
}

export async function fetchPublicRawData(
  cfg: GitHubConfig,
): Promise<GitHubStorePayload | null> {
  if (!cfg.owner || !cfg.repo) return null;
  const path = (cfg.path || 'data.json').replace(/^\/+/, '');
  const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch || 'main')}/${path}?t=${Date.now()}`;
  try {
    const res = await fetch(rawUrl, { cache: 'no-store' });
    if (!res.ok) return null;
    const parsed = await res.json();
    return normalizeStorePayload(parsed);
  } catch {
    return null;
  }
}

export async function pullStoreDataFromGitHub(
  cfg: GitHubConfig,
): Promise<{ payload: GitHubStorePayload; sha: string | null }> {
  if (!cfg.owner || !cfg.repo) {
    throw new Error('Enter Repository Owner and Name first.');
  }
  const ref = encodeURIComponent(cfg.branch || 'main');
  const url = `${buildContentsUrl(cfg)}?ref=${ref}&_t=${Date.now()}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (cfg.token) {
    headers.Authorization = `Bearer ${cfg.token}`;
  }
  const res = await fetch(url, { headers, cache: 'no-store' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message || `HTTP ${res.status}`);
  }
  const file = (await res.json()) as { content: string; sha: string };
  const parsed = JSON.parse(base64ToUtf8(file.content));
  const payload = normalizeStorePayload(parsed);
  if (!payload) {
    throw new Error('Remote JSON is missing required products array.');
  }
  return {
    payload,
    sha: file.sha || null,
  };
}

/**
 * Fetches the uncached blob SHA directly from GitHub.
 * Uses both `cache: 'no-store'` and a timestamp param because GitHub's
 * Contents API returns `Cache-Control: private, max-age=60`.
 */
async function refreshRemoteSha(cfg: GitHubConfig): Promise<{ sha: string | null; found: boolean }> {
  const ref = encodeURIComponent(cfg.branch || 'main');
  const url = `${buildContentsUrl(cfg)}?ref=${ref}&_t=${Date.now()}`;
  const res = await fetch(url, {
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
    },
  });
  if (res.status === 404) {
    return { sha: null, found: false };
  }
  if (!res.ok) {
    return { sha: cfg.sha, found: Boolean(cfg.sha) };
  }
  const file = (await res.json()) as { sha?: string };
  return { sha: file.sha || null, found: Boolean(file.sha) };
}

/**
 * Fallback SHA lookup via the Git Trees/Commits API (not cached like Contents GET).
 */
async function fetchShaViaGitRef(cfg: GitHubConfig): Promise<string | null> {
  const branch = encodeURIComponent(cfg.branch || 'main');
  const path = (cfg.path || 'data.json').replace(/^\/+/, '');
  const refUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/commits/${branch}?_t=${Date.now()}`;
  try {
    const commitRes = await fetch(refUrl, {
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cfg.token}`,
      },
    });
    if (!commitRes.ok) return null;
    const commitData = (await commitRes.json()) as { commit?: { tree?: { sha?: string } } };
    const treeSha = commitData.commit?.tree?.sha;
    if (!treeSha) return null;
    const treeUrl = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/git/trees/${treeSha}?recursive=1&_t=${Date.now()}`;
    const treeRes = await fetch(treeUrl, {
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cfg.token}`,
      },
    });
    if (!treeRes.ok) return null;
    const treeData = (await treeRes.json()) as { tree?: Array<{ path?: string; sha?: string }> };
    const entry = treeData.tree?.find((t) => t.path === path);
    return entry?.sha || null;
  } catch {
    return null;
  }
}

export async function pushStoreDataToGitHub(
  cfg: GitHubConfig,
  payload: GitHubStorePayload,
): Promise<{ sha: string | null }> {
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    throw new Error('Set Repository Owner, Name, and Personal Access Token to push.');
  }
  const apiUrl = buildContentsUrl(cfg);
  const encodedContent = utf8ToBase64(JSON.stringify(payload, null, 2));

  const sendPut = async (currentSha: string | null) => {
    const body: Record<string, string> = {
      message: `Update NALA store data (${new Date().toISOString()})`,
      content: encodedContent,
      branch: cfg.branch || 'main',
    };
    if (currentSha) body.sha = currentSha;
    return fetch(apiUrl, {
      method: 'PUT',
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  };

  // Fast path: reuse the known SHA first (1 round trip instead of 2)
  let sha: string | null = cfg.sha || null;
  if (!sha) {
    const latest = await refreshRemoteSha(cfg);
    sha = latest.found ? latest.sha : null;
  }

  let res = await sendPut(sha);
  let attempts = 0;

  while ((res.status === 409 || res.status === 422) && attempts < 3) {
    attempts += 1;
    // Brief pause so GitHub's edge reflects the latest commit
    await new Promise((r) => setTimeout(r, attempts * 150));

    let nextSha: string | null = null;
    if (attempts === 1) {
      const latest = await refreshRemoteSha(cfg);
      nextSha = latest.found ? latest.sha : null;
    } else {
      // On repeated 409, bypass Contents GET cache completely via Git tree API
      nextSha = await fetchShaViaGitRef(cfg);
    }

    // If we got the exact same stale SHA again, fall through to Git tree lookup
    if (nextSha && nextSha === sha && attempts === 1) {
      const treeSha = await fetchShaViaGitRef(cfg);
      if (treeSha) nextSha = treeSha;
    }

    sha = nextSha;
    res = await sendPut(sha);
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message || `HTTP ${res.status}`);
  }
  const data = (await res.json()) as { content?: { sha?: string } };
  return { sha: data.content?.sha || sha };
}

function fileToBase64(file: File): Promise<{ dataUrl: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve({
        dataUrl: result,
        base64: commaIdx >= 0 ? result.slice(commaIdx + 1) : result,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageToGitHub(
  cfg: GitHubConfig,
  file: File,
  folder: 'products' | 'slides' | 'announcements',
): Promise<{ url: string; uploadedToGitHub: boolean; repoPath: string }> {
  const safeName = (file.name || 'upload.jpg')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const repoPath = `assets/uploads/${folder}/${Date.now()}-${safeName}`;
  const { dataUrl, base64 } = await fileToBase64(file);

  if (!cfg.owner || !cfg.repo || !cfg.token) {
    return { url: dataUrl, uploadedToGitHub: false, repoPath };
  }

  const apiUrl = buildContentsUrl(cfg, repoPath);
  const res = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: `Upload NALA ${folder} image: ${safeName}`,
      content: base64,
      branch: cfg.branch || 'main',
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message || `HTTP ${res.status}`);
  }
  const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch || 'main')}/${repoPath}`;
  return { url: rawUrl, uploadedToGitHub: true, repoPath };
}

export function downloadDataJson(payload: GitHubStorePayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'data.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
