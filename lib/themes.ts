export type ThemeConfig = {
  name: string;
  primary: string;
  hover: string;
  bgSoft: string;
};

export const THEMES: Record<string, ThemeConfig> = {
  pink: { name: 'Sweet Pink', primary: '#F472B6', hover: '#DB2777', bgSoft: '#FDF2F8' },
  blue: { name: 'Sky Blue', primary: '#38BDF8', hover: '#0284C7', bgSoft: '#F0F9FF' },
  lilac: { name: 'Lilac Dream', primary: '#A78BFA', hover: '#7C3AED', bgSoft: '#F5F3FF' },
  mint: { name: 'Minty Fresh', primary: '#34D399', hover: '#059669', bgSoft: '#ECFDF5' },
  peach: { name: 'Peach Sorbet', primary: '#FB923C', hover: '#EA580C', bgSoft: '#FFF7ED' }
};

export const DEFAULT_THEME_KEY = 'pink';

/**
 * Returns the full ThemeConfig based on either a theme key ('pink') or a HEX code ('#F472B6').
 * Falls back to Sweet Pink if no exact match is found.
 */
export function getThemeConfig(identifier: string | null | undefined): ThemeConfig {
  if (!identifier) return THEMES[DEFAULT_THEME_KEY];

  // Try matching by key
  if (THEMES[identifier.toLowerCase()]) {
    return THEMES[identifier.toLowerCase()];
  }

  // Try matching by HEX primary value
  const matchedKey = Object.keys(THEMES).find(
    key => THEMES[key].primary.toLowerCase() === identifier.toLowerCase()
  );

  if (matchedKey) {
    return THEMES[matchedKey];
  }

  // Fallback if it's an arbitrary HEX, we generate standard fallbacks
  // We'll treat it as primary, but bgSoft and hover will be just approximations or hardcoded
  if (identifier.startsWith('#')) {
    return {
      name: 'Custom',
      primary: identifier,
      hover: identifier, // Not ideal, but safe fallback for custom hex
      bgSoft: '#f8fafc', // Generic light gray background
    };
  }

  return THEMES[DEFAULT_THEME_KEY];
}
