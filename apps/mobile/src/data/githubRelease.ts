import Constants from 'expo-constants';

export const GITHUB_API = 'https://api.github.com/repos/theyhatedxve/biyahe-trike-app/releases/latest';
export const RELEASES_PAGE = 'https://github.com/theyhatedxve/biyahe-trike-app/releases/latest';
export const CURRENT_VERSION = Constants.expoConfig?.version || '1.0.0';

export type ReleaseInfo = {
  version: string;
  notes: string;
  htmlUrl: string;
  downloadUrl: string | null;
  fileSize: number;
};

export function compareVersions(latest: string, current: string): number {
  const a = latest.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const b = current.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  }
  return 0;
}

export async function fetchLatestGithubRelease(): Promise<ReleaseInfo | null> {
  const res = await fetch(GITHUB_API, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Could not reach GitHub Releases right now.');
  const data = (await res.json()) as {
    tag_name?: string;
    body?: string;
    html_url?: string;
    assets?: { name: string; browser_download_url: string; size: number }[];
  };
  const version = (data.tag_name || CURRENT_VERSION).replace(/^v/i, '');
  const apk = data.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'));
  return {
    version,
    notes: (data.body || '').trim().slice(0, 140),
    htmlUrl: data.html_url || RELEASES_PAGE,
    downloadUrl: apk?.browser_download_url || null,
    fileSize: apk?.size || 0,
  };
}
