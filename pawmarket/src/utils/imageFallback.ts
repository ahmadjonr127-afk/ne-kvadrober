const DEFAULT_VECTOR = {
  bg1: '#FF6B35',
  bg2: '#AB3500',
  path: 'M32 34c-9 0-16 6.2-16 13.5 0 4.6 3.5 7.5 8 7.5 3 0 5-1.1 8-1.1s5 1.1 8 1.1c4.5 0 8-2.9 8-7.5C48 40.2 41 34 32 34zm-13-4c2.8 0 5-2.7 5-6s-2.2-6-5-6-5 2.7-5 6 2.2 6 5 6zm26 0c2.8 0 5-2.7 5-6s-2.2-6-5-6-5 2.7-5 6 2.2 6 5 6zm-19-8c2.6 0 4.6-2.5 4.6-5.5S28.6 11 26 11s-4.6 2.5-4.6 5.5S23.4 22 26 22zm12 0c2.6 0 4.6-2.5 4.6-5.5S40.6 11 38 11s-4.6 2.5-4.6 5.5S35.4 22 38 22z',
};

const categoryVectors: Record<string, { bg1: string; bg2: string; path: string }> = {
  dogs: DEFAULT_VECTOR,
  cats: {
    bg1: '#0070EB',
    bg2: '#004493',
    path: 'M18 16l9 7.5c1.5-.6 3.2-1 5-1s3.5.4 5 1L46 16l-2.5 13c1.6 2.3 2.5 5 2.5 8 0 8.3-6.3 15-14 15s-14-6.7-14-15c0-3 .9-5.7 2.5-8L18 16zm9 20a2.2 2.2 0 100-4.4 2.2 2.2 0 000 4.4zm10 0a2.2 2.2 0 100-4.4 2.2 2.2 0 000 4.4z',
  },
  birds: {
    bg1: '#08B146',
    bg2: '#006E28',
    path: 'M46 22c-2.5 0-4.8.9-6.6 2.4-2.8-5.5-8.5-9.4-15.4-9.4v5c4.7 0 8.8 2.8 10.6 6.8L18 43h10l9-8.5c2.3 3.2 5.4 5.5 9.4 5.5 5.8 0 10.6-4.7 10.6-10.5C57 25 52 22 46 22z',
  },
  rodents: {
    bg1: '#F59E0B',
    bg2: '#B45309',
    path: 'M32 18c-8.8 0-16 6.7-16 15s7.2 15 16 15 16-6.7 16-15-7.2-15-16-15zm-9-2c0-3.3 2.7-6 6-6 2 0 3.8 1 4.9 2.5A6 6 0 0141 10c3.3 0 6 2.7 6 6',
  },
  exotics: {
    bg1: '#14B8A6',
    bg2: '#0F766E',
    path: 'M18 42c6-12 18-20 30-20-2 8-8 16-16 20s-10 4-14 0z',
  },
  accessories: {
    bg1: '#7C3AED',
    bg2: '#4C1D95',
    path: 'M20 22h24l-2 22H22l-2-22zm5-2a7 7 0 0114 0h-3.5a3.5 3.5 0 00-7 0H25z',
  },
};

export function getImageFallback(category: string): string {
  const entry = categoryVectors[category] ?? DEFAULT_VECTOR;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><defs><linearGradient id="bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="${entry.bg1}"/><stop offset="1" stop-color="${entry.bg2}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#bg)"/><path d="${entry.path}" fill="rgba(255,255,255,0.9)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
