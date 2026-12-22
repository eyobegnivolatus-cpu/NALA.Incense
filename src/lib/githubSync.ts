import { NalaAnnouncement, NalaProduct, NalaSettings } from '../data/nalaCatalog';

export interface ScrollShowcaseOverride {
  wordLeft?: string;
  wordRight?: string;
  arabic?: string;
  cardTitle?: string;
  cardSubtitle?: string;
  cardDescription?: string;
  sizeLabel?: string;
  priceLabel?: string;
  notes?: string[];
}

export interface GitHubStorePayload {
  settings: NalaSettings;
  announcements: NalaAnnouncement[];
  products: NalaProduct[];
  scrollShowcaseOverrides?: Record<string, ScrollShowcaseOverride>;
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

function encodeRepoPath(rawPath: string): string {
  return rawPath
    .replace(/^\/+/, '')
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildContentsUrl(cfg: GitHubConfig, customPath?: string): string {
  const path = encodeRepoPath(customPath || cfg.path || 'data.json');
  return `https://api.github.com/repos/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}/contents/${path}`;
}

export function parseStorePayload(
  parsed: Partial<GitHubStorePayload>,
): GitHubStorePayload | null {
  if (!parsed || !Array.isArray(parsed.products) || !parsed.settings) {
    return null;
  }
  return {
    settings: parsed.settings,
    announcements: Array.isArray(parsed.announcements)
      ? parsed.announcements.map((a) => ({
          ...a,
          imageUrl: a.imageUrl ? normalizeImageUrl(a.imageUrl) : undefined,
        }))
      : [],
    products: parsed.products,
    scrollShowcaseOverrides:
      parsed.scrollShowcaseOverrides && typeof parsed.scrollShowcaseOverrides === 'object'
        ? parsed.scrollShowcaseOverrides
        : {},
  };
}

export async function fetchPublicRawData(
  cfg: GitHubConfig,
): Promise<GitHubStorePayload | null> {
  if (!cfg.owner.trim() || !cfg.repo.trim()) return null;
  const path = encodeRepoPath(cfg.path || 'data.json');
  const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}/${encodeURIComponent(cfg.branch.trim() || 'main')}/${path}?t=${Date.now()}`;
  try {
    const res = await fetch(rawUrl, { cache: 'no-store' });
    if (!res.ok) return null;
    const parsed = (await res.json()) as Partial<GitHubStorePayload>;
    return parseStorePayload(parsed);
  } catch {
    return null;
  }
}

export async function pullStoreDataFromGitHub(
  cfg: GitHubConfig,
): Promise<{ payload: GitHubStorePayload; sha: string | null }> {
  if (!cfg.owner.trim() || !cfg.repo.trim()) {
    throw new Error('Enter Repository Owner and Name first.');
  }
  const url = `${buildContentsUrl(cfg)}?ref=${encodeURIComponent(cfg.branch.trim() || 'main')}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (cfg.token.trim()) {
    headers.Authorization = `Bearer ${cfg.token.trim()}`;
  }
  const res = await fetch(url, { headers, cache: 'no-store' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message || `HTTP ${res.status}`);
  }
  const file = (await res.json()) as { content: string; sha: string };
  const parsed = JSON.parse(base64ToUtf8(file.content)) as Partial<GitHubStorePayload>;
  const payload = parseStorePayload(parsed);
  if (!payload) {
    throw new Error('Remote JSON is missing required products or settings fields.');
  }
  return {
    payload,
    sha: file.sha || null,
  };
}

async function refreshRemoteSha(cfg: GitHubConfig): Promise<string | null> {
  const url = `${buildContentsUrl(cfg)}?ref=${encodeURIComponent(cfg.branch.trim() || 'main')}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token.trim()}`,
    },
    cache: 'no-store',
  });
  if (!res.ok) return cfg.sha;
  const file = (await res.json()) as { sha?: string };
  return file.sha || cfg.sha;
}

export async function pushStoreDataToGitHub(
  cfg: GitHubConfig,
  payload: GitHubStorePayload,
): Promise<{ sha: string | null }> {
  if (!cfg.owner.trim() || !cfg.repo.trim() || !cfg.token.trim()) {
    throw new Error('Set Repository Owner, Name, and Personal Access Token to push.');
  }
  const apiUrl = buildContentsUrl(cfg);
  const snapshot = JSON.stringify(payload, null, 2);

  let sha = await refreshRemoteSha(cfg);

  const sendPut = async (currentSha: string | null) => {
    const body: Record<string, string> = {
      message: `Update NALA store data (${new Date().toISOString()})`,
      content: utf8ToBase64(snapshot),
      branch: cfg.branch.trim() || 'main',
    };
    if (currentSha) body.sha = currentSha;
    return fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cfg.token.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  };

  let res = await sendPut(sha);
  if (res.status === 409 || res.status === 422) {
    sha = await refreshRemoteSha(cfg);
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
  folder: 'products' | 'slides',
): Promise<{ url: string; uploadedToGitHub: boolean; repoPath: string }> {
  const safeName = (file.name || 'upload.jpg')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const repoPath = `assets/uploads/${folder}/${Date.now()}-${safeName}`;
  const { dataUrl, base64 } = await fileToBase64(file);

  if (!cfg.owner.trim() || !cfg.repo.trim() || !cfg.token.trim()) {
    return { url: dataUrl, uploadedToGitHub: false, repoPath };
  }

  const apiUrl = buildContentsUrl(cfg, repoPath);
  const res = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: `Upload NALA ${folder} image: ${safeName}`,
      content: base64,
      branch: cfg.branch.trim() || 'main',
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { message?: string }).message || `HTTP ${res.status}`);
  }
  const encodedPath = encodeRepoPath(repoPath);
  const rawUrl = `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner.trim())}/${encodeURIComponent(cfg.repo.trim())}/${encodeURIComponent(cfg.branch.trim() || 'main')}/${encodedPath}`;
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
