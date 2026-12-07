'use client';

import { useCallback, useSyncExternalStore } from 'react';

// localStorage key
const SETTINGS_KEY = 'lexicipher-reading-settings';

export interface ReadingSettings {
  // Typography settings (CSS values)
  letterSpacing: number;    // in em (0-0.25)
  wordSpacing: number;      // in em (0-0.40)
  lineHeight: number;       // 1.3-2.0
  fontWeight: number;       // 300-700
  fontSize: number;         // in px (14-32)
  paragraphWidth: number;   // in ch (40-80)
  bwgt: number;             // 0-100 (BWGT variable font axis)
  
  // Metadata
  source: 'test' | 'manual' | 'default';
  savedAt?: string;
}

// Default settings (neutral values)
export const DEFAULT_SETTINGS: ReadingSettings = {
  letterSpacing: 0.05,
  wordSpacing: 0.10,
  lineHeight: 1.6,
  fontWeight: 400,
  fontSize: 18,
  paragraphWidth: 60,
  bwgt: 50,
  source: 'default',
};

/**
 * Load settings from localStorage
 */
export function loadReadingSettings(): ReadingSettings | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Validate the structure has required fields
      if (
        typeof parsed.letterSpacing === 'number' &&
        typeof parsed.lineHeight === 'number' &&
        typeof parsed.bwgt === 'number'
      ) {
        return parsed as ReadingSettings;
      }
    }
  } catch (error) {
    console.warn('Failed to load reading settings:', error);
  }
  return null;
}

/**
 * Save settings to localStorage
 */
export function saveReadingSettings(settings: ReadingSettings): void {
  writeReadingSettings(settings);
  invalidateSnapshot();
}

function writeReadingSettings(settings: ReadingSettings): void {
  if (typeof window === 'undefined') return;
  
  try {
    const toSave = {
      ...settings,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(toSave));
  } catch (error) {
    console.warn('Failed to save reading settings:', error);
  }
}

/**
 * Clear saved settings
 */
export function clearReadingSettings(): void {
  removeReadingSettings();
  invalidateSnapshot();
}

function removeReadingSettings(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SETTINGS_KEY);
}

/**
 * Check if user has completed the test (has saved settings from test)
 */
export function hasCompletedTest(): boolean {
  const settings = loadReadingSettings();
  return settings?.source === 'test';
}

// ---------------------------------------------------------------------------
// Store behind the hook
//
// The settings live in localStorage, which React cannot see. The hook reads
// them through useSyncExternalStore: the server (and the first client render,
// while hydrating) gets SERVER_SNAPSHOT, and the browser gets what is saved.
// ---------------------------------------------------------------------------

interface SettingsSnapshot {
  settings: ReadingSettings;
  isLoaded: boolean;
  /** Whether the settings came from the reading test when they were loaded or saved. */
  fromTest: boolean;
}

const SERVER_SNAPSHOT: SettingsSnapshot = {
  settings: DEFAULT_SETTINGS,
  isLoaded: false,
  fromTest: false,
};

let snapshot: SettingsSnapshot | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

/** Forget what is held in memory so the next read comes from localStorage. */
function invalidateSnapshot(): void {
  snapshot = null;
  emit();
}

function setSnapshot(next: SettingsSnapshot): void {
  snapshot = next;
  emit();
}

function getSnapshot(): SettingsSnapshot {
  if (!snapshot) {
    const saved = loadReadingSettings();
    snapshot = {
      settings: saved ?? DEFAULT_SETTINGS,
      isLoaded: true,
      fromTest: saved?.source === 'test',
    };
  }
  return snapshot;
}

function getServerSnapshot(): SettingsSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    // Nothing is showing the settings any more: read storage again next time.
    if (listeners.size === 0) snapshot = null;
  };
}

/**
 * React hook for managing reading settings
 */
export function useReadingSettings() {
  const { settings, isLoaded, fromTest } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  // Update a single setting
  const updateSetting = useCallback(<K extends keyof ReadingSettings>(
    key: K,
    value: ReadingSettings[K]
  ) => {
    const current = getSnapshot();
    const updated: ReadingSettings = {
      ...current.settings,
      [key]: value,
      source: 'manual', // Mark as manually adjusted
    };
    writeReadingSettings(updated);
    setSnapshot({ ...current, settings: updated });
  }, []);

  // Save all settings at once (e.g., from test results)
  const saveSettings = useCallback((newSettings: Partial<ReadingSettings> & { source: 'test' | 'manual' }) => {
    const merged = {
      ...DEFAULT_SETTINGS,
      ...newSettings,
    };
    writeReadingSettings(merged);
    setSnapshot({ settings: merged, isLoaded: true, fromTest: merged.source === 'test' });
  }, []);

  // Reset to defaults
  const resetSettings = useCallback(() => {
    removeReadingSettings();
    setSnapshot({ settings: DEFAULT_SETTINGS, isLoaded: true, fromTest: false });
  }, []);

  return {
    settings,
    isLoaded,
    fromTest,
    updateSetting,
    saveSettings,
    resetSettings,
  };
}

/**
 * Convert normalized optimization values (0-1) to CSS-ready ReadingSettings
 * This matches the ranges defined in bayesianOptimizer.ts
 */
export function normalizedToReadingSettings(normalized: {
  letterSpacing: number;
  wordSpacing: number;
  lineHeight: number;
  fontWeight: number;
  fontSize: number;
  paragraphWidth: number;
  bwgt: number;
}): Omit<ReadingSettings, 'source' | 'savedAt'> {
  return {
    // Letter spacing: 0-1 → 0-0.25em
    letterSpacing: normalized.letterSpacing * 0.25,
    // Word spacing: 0-1 → 0-0.40em
    wordSpacing: normalized.wordSpacing * 0.40,
    // Line height: 0-1 → 1.3-2.0
    lineHeight: 1.3 + normalized.lineHeight * 0.7,
    // Font weight: 0-1 → 300-700
    fontWeight: Math.round(300 + normalized.fontWeight * 400),
    // Font size: keep as px (user can adjust)
    fontSize: 18 + normalized.fontSize * 6, // 18-24px based on preference
    // Paragraph width: 0-1 → 80-40ch (inverted - 0 is wide, 1 is narrow)
    paragraphWidth: Math.round(80 - normalized.paragraphWidth * 40),
    // BWGT: 0-1 → 0-100
    bwgt: Math.round(normalized.bwgt * 100),
  };
}
