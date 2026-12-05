// @vitest-environment jsdom
/**
 * ShareResultsButton.test.tsx — Component tests for the "Share My Results" button.
 *
 * Tests:
 *   - Web Share API present → navigator.share called with the text and link
 *   - Web Share API absent → text and link copied, confirmation shown
 *   - Reader cancels the share sheet → nothing copied, nothing shown
 *   - Share fails for another reason → falls back to copying
 *   - Copy fails → the link is shown so it can be copied by hand
 *
 * Mocks: navigator.share, navigator.clipboard
 *
 * Run: npm test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import ShareResultsButton from '@/components/ShareResultsButton';
import { SHARE_RESULTS_TEXT, SITE_TEST_URL } from '@/lib/siteLinks';

function setNavigator(name: 'share' | 'clipboard', value: unknown) {
  Object.defineProperty(navigator, name, { value, configurable: true, writable: true });
}

function clickShare() {
  fireEvent.click(screen.getByRole('button', { name: /Share my results/i }));
}

describe('ShareResultsButton', () => {
  let writeText: ReturnType<typeof vi.fn<(text: string) => Promise<void>>>;

  beforeEach(() => {
    writeText = vi.fn<(text: string) => Promise<void>>(() => Promise.resolve());
    setNavigator('clipboard', { writeText });
    setNavigator('share', undefined);
  });

  afterEach(() => {
    cleanup();
  });

  it('links to the test page on the live site', () => {
    expect(SITE_TEST_URL).toBe('https://www.lexicipher.org/test/');
  });

  it('uses the Web Share API when the browser has it', async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>(() => Promise.resolve());
    setNavigator('share', share);
    render(<ShareResultsButton />);

    clickShare();

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(share).toHaveBeenCalledWith({
      title: 'LexiCipher',
      text: SHARE_RESULTS_TEXT,
      url: SITE_TEST_URL,
    });
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeEmptyDOMElement();
  });

  it('copies the text and link when the browser has no Web Share API', async () => {
    render(<ShareResultsButton />);

    clickShare();

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/copied/i));
    expect(writeText).toHaveBeenCalledWith(`${SHARE_RESULTS_TEXT} ${SITE_TEST_URL}`);
  });

  it('does nothing further when the reader cancels the share sheet', async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>(() =>
      Promise.reject(new DOMException('cancelled', 'AbortError')),
    );
    setNavigator('share', share);
    render(<ShareResultsButton />);

    clickShare();

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('falls back to copying when sharing fails for another reason', async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>(() =>
      Promise.reject(new Error('share target unavailable')),
    );
    setNavigator('share', share);
    render(<ShareResultsButton />);

    clickShare();

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/copied/i));
    expect(writeText).toHaveBeenCalledWith(`${SHARE_RESULTS_TEXT} ${SITE_TEST_URL}`);
  });

  it('shows the link when copying fails', async () => {
    writeText.mockImplementation(() => Promise.reject(new Error('denied')));
    render(<ShareResultsButton />);

    clickShare();

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(SITE_TEST_URL),
    );
    expect(screen.getByRole('status')).not.toHaveTextContent(/copied/i);
  });
});
