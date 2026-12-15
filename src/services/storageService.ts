import { STATE_SCHEMA_VERSION, STORAGE_KEY, THEME_STORAGE_KEY } from '../config/appConfig';
import { createSeedData } from '../data/seedData';
import type { SkillSwapState } from '../types/skillswap';

function isValidStateStructure(candidate: unknown): candidate is SkillSwapState {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Record<string, unknown>;
  if (s.version !== STATE_SCHEMA_VERSION) return false;
  if (typeof s.currentMemberId !== 'string' || !s.currentMemberId) return false;
  if (typeof s.nextBookingSeq !== 'number' || !Number.isFinite(s.nextBookingSeq)) return false;
  if (!Array.isArray(s.members) || s.members.length === 0) return false;
  if (!Array.isArray(s.offers) || s.offers.length === 0) return false;
  if (!Array.isArray(s.bookings)) return false;
  if (!Array.isArray(s.transactions)) return false;
  if (!Array.isArray(s.ratings)) return false;

  const hasCurrentMember = s.members.some(
    (m) => m && typeof m === 'object' && (m as { id?: unknown }).id === s.currentMemberId
  );
  return hasCurrentMember;
}

export function loadPersistedState(): SkillSwapState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      savePersistedState(seed);
      return seed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isValidStateStructure(parsed)) {
      return parsed;
    }
  } catch {
    // Fall through to clean seed initialization
  }
  const fallback = createSeedData();
  savePersistedState(fallback);
  return fallback;
}

export function savePersistedState(state: SkillSwapState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetPersistedState(): SkillSwapState {
  const seed = createSeedData();
  savePersistedState(seed);
  return seed;
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Default light
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore
  }
}
