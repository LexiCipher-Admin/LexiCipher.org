// @vitest-environment jsdom
/**
 * useReadingSettings.test.tsx — Behaviour of the reading-settings hook.
 *
 * Tests:
 *   - nothing saved → defaults, loaded, not from the test
 *   - settings saved by the test → those settings, fromTest true
 *   - updateSetting → value changes, saved as "manual", banner flag unchanged
 *   - saveSettings → merged over defaults, saved, fromTest follows the source
 *   - resetSettings → defaults, storage cleared, fromTest false
 *   - a new mount reads storage again
 *   - saveReadingSettings called outside the hook is seen by the next mount
 *   - saveReadingSettings called outside the hook is seen by a mounted hook
 *
 * Run: npm test
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import {
  useReadingSettings,
  saveReadingSettings,
  DEFAULT_SETTINGS,
  type ReadingSettings,
} from '@/lib/hooks/useReadingSettings';

const KEY = 'lexicipher-reading-settings';

const FROM_TEST: ReadingSettings = {
  letterSpacing: 0.2,
  wordSpacing: 0.3,
  lineHeight: 1.9,
  fontWeight: 600,
  fontSize: 22,
  paragraphWidth: 50,
  bwgt: 80,
  source: 'test',
};

function stored(): ReadingSettings | null {
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as ReadingSettings) : null;
}

describe('useReadingSettings', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('gives the defaults when nothing is saved', () => {
    const { result } = renderHook(() => useReadingSettings());

    expect(result.current.isLoaded).toBe(true);
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
    expect(result.current.fromTest).toBe(false);
  });

  it('loads settings saved by the reading test', () => {
    localStorage.setItem(KEY, JSON.stringify(FROM_TEST));

    const { result } = renderHook(() => useReadingSettings());

    expect(result.current.isLoaded).toBe(true);
    expect(result.current.settings).toEqual(FROM_TEST);
    expect(result.current.fromTest).toBe(true);
  });

  it('ignores a saved value that is not a settings object', () => {
    localStorage.setItem(KEY, JSON.stringify({ letterSpacing: 'wide' }));

    const { result } = renderHook(() => useReadingSettings());

    expect(result.current.isLoaded).toBe(true);
    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('updateSetting changes one value, saves it as manual and keeps fromTest', () => {
    localStorage.setItem(KEY, JSON.stringify(FROM_TEST));
    const { result } = renderHook(() => useReadingSettings());

    act(() => result.current.updateSetting('fontSize', 28));

    expect(result.current.settings.fontSize).toBe(28);
    expect(result.current.settings.letterSpacing).toBe(FROM_TEST.letterSpacing);
    expect(result.current.settings.source).toBe('manual');
    expect(result.current.fromTest).toBe(true);
    expect(stored()).toMatchObject({ fontSize: 28, source: 'manual', bwgt: 80 });
    expect(typeof stored()?.savedAt).toBe('string');
  });

  it('applies two updates in a row on top of each other', () => {
    const { result } = renderHook(() => useReadingSettings());

    act(() => {
      result.current.updateSetting('fontSize', 30);
      result.current.updateSetting('bwgt', 10);
    });

    expect(result.current.settings).toMatchObject({ fontSize: 30, bwgt: 10 });
    expect(stored()).toMatchObject({ fontSize: 30, bwgt: 10 });
  });

  it('saveSettings merges over the defaults and saves', () => {
    const { result } = renderHook(() => useReadingSettings());

    act(() => result.current.saveSettings({ bwgt: 90, source: 'test' }));

    expect(result.current.settings).toEqual({ ...DEFAULT_SETTINGS, bwgt: 90, source: 'test' });
    expect(result.current.fromTest).toBe(true);
    expect(stored()).toMatchObject({ bwgt: 90, source: 'test' });

    act(() => result.current.saveSettings({ bwgt: 20, source: 'manual' }));

    expect(result.current.fromTest).toBe(false);
  });

  it('resetSettings goes back to the defaults and clears storage', () => {
    localStorage.setItem(KEY, JSON.stringify(FROM_TEST));
    const { result } = renderHook(() => useReadingSettings());

    act(() => result.current.resetSettings());

    expect(result.current.settings).toEqual(DEFAULT_SETTINGS);
    expect(result.current.fromTest).toBe(false);
    expect(result.current.isLoaded).toBe(true);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('reads storage again on a new mount', () => {
    localStorage.setItem(KEY, JSON.stringify(FROM_TEST));
    const first = renderHook(() => useReadingSettings());
    act(() => first.result.current.updateSetting('fontSize', 28));
    first.unmount();

    const second = renderHook(() => useReadingSettings());

    expect(second.result.current.settings.fontSize).toBe(28);
    expect(second.result.current.settings.source).toBe('manual');
    expect(second.result.current.fromTest).toBe(false);
  });

  it('sees settings saved outside the hook on the next mount', () => {
    const first = renderHook(() => useReadingSettings());
    expect(first.result.current.fromTest).toBe(false);
    first.unmount();

    saveReadingSettings(FROM_TEST);
    const second = renderHook(() => useReadingSettings());

    expect(second.result.current.settings).toMatchObject(FROM_TEST);
    expect(second.result.current.fromTest).toBe(true);
  });

  it('shows settings saved outside the hook while it is mounted', () => {
    const { result } = renderHook(() => useReadingSettings());

    act(() => saveReadingSettings(FROM_TEST));

    expect(result.current.settings).toMatchObject(FROM_TEST);
    expect(result.current.fromTest).toBe(true);
  });

  it('keeps the same function identities between renders', () => {
    const { result, rerender } = renderHook(() => useReadingSettings());
    const before = result.current;

    rerender();

    expect(result.current.updateSetting).toBe(before.updateSetting);
    expect(result.current.saveSettings).toBe(before.saveSettings);
    expect(result.current.resetSettings).toBe(before.resetSettings);
  });
});
