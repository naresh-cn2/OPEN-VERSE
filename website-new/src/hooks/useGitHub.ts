'use client';

import { useState, useEffect } from 'react';

interface ReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
  download_count: number;
}

interface ReleaseInfo {
  tag_name: string;
  name: string;
  published_at: string;
  assets: ReleaseAsset[];
  html_url: string;
}

interface RepoInfo {
  stargazers_count: number;
  html_url: string;
}

interface UseGitHubReturn {
  release: ReleaseInfo | null;
  repo: RepoInfo | null;
  loading: boolean;
  error: string | null;
}

export function useGitHub(): UseGitHubReturn {
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [repo, setRepo] = useState<RepoInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchGitHubData() {
      try {
        setLoading(true);
        const [releaseRes, repoRes] = await Promise.all([
          fetch('https://api.github.com/repos/cn2-dev/open-verse-releases/releases/latest', {
            headers: { Accept: 'application/vnd.github.v3+json' },
          }),
          fetch('https://api.github.com/repos/cn2-dev/open-verse-releases', {
            headers: { Accept: 'application/vnd.github.v3+json' },
          }),
        ]);

        if (releaseRes.ok) {
          const data: ReleaseInfo = await releaseRes.json();
          if (!cancelled) setRelease(data);
        }
        if (repoRes.ok) {
          const data: RepoInfo = await repoRes.json();
          if (!cancelled) setRepo(data);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to fetch GitHub data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchGitHubData();
    return () => { cancelled = true; };
  }, []);

  return { release, repo, loading, error };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
