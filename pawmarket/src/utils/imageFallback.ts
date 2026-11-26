const categoryIcons: Record<string, string> = {
  dogs: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="url(#gd)"/><text x="50" y="62" font-size="40" text-anchor="middle" fill="white">🐕</text><defs><linearGradient id="gd" x1="0" y1="0" x2="100" y2="100"><stop stop-color="#FF6B35"/><stop offset="1" stop-color="#FF8E53"/></linearGradient></defs></svg>`,
  cats: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="url(#gc)"/><text x="50" y="62" font-size="40" text-anchor="middle" fill="white">🐈</text><defs><linearGradient id="gc" x1="0" y1="0" x2="100" y2="100"><stop stop-color="#A78BFA"/><stop offset="1" stop-color="#7C3AED"/></linearGradient></defs></svg>`,
  birds: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="url(#gb)"/><text x="50" y="62" font-size="40" text-anchor="middle" fill="white">🦜</text><defs><linearGradient id="gb" x1="0" y1="0" x2="100" y2="100"><stop stop-color="#34D399"/><stop offset="1" stop-color="#059669"/></linearGradient></defs></svg>`,
  rodents: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="url(#gr)"/><text x="50" y="62" font-size="40" text-anchor="middle" fill="white">🐹</text><defs><linearGradient id="gr" x1="0" y1="0" x2="100" y2="100"><stop stop-color="#FBBF24"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs></svg>`,
  reptiles: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="url(#ge)"/><text x="50" y="62" font-size="40" text-anchor="middle" fill="white">🦎</text><defs><linearGradient id="ge" x1="0" y1="0" x2="100" y2="100"><stop stop-color="#2DD4BF"/><stop offset="1" stop-color="#0D9488"/></linearGradient></defs></svg>`,
  accessories: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><rect width="100" height="100" rx="20" fill="url(#ga)"/><text x="50" y="62" font-size="40" text-anchor="middle" fill="white">🎒</text><defs><linearGradient id="ga" x1="0" y1="0" x2="100" y2="100"><stop stop-color="#60A5FA"/><stop offset="1" stop-color="#3B82F6"/></linearGradient></defs></svg>`,
};

export function getImageFallback(category: string): string {
  const svg = categoryIcons[category] ?? categoryIcons['dogs']!;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
