'use client';

import { useEffect, useRef, useState } from 'react';
import { SHARE_RESULTS_TEXT, SITE_TEST_URL } from '@/lib/siteLinks';

/** How long the confirmation stays on screen. */
const MESSAGE_MS = 4000;

/**
 * "Share my results" — a secondary action for the results screen.
 *
 * Shares a fixed sentence and a link to the reading test. Nothing about the
 * reader's own results or settings is included.
 *
 * Uses the Web Share API where the browser has it; otherwise copies the
 * sentence and link, and says so in a status line that screen readers announce.
 */
export default function ShareResultsButton() {
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function show(text: string) {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), MESSAGE_MS);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${SHARE_RESULTS_TEXT} ${SITE_TEST_URL}`);
      show('Copied — paste it anywhere to share.');
    } catch {
      show(`Share this link: ${SITE_TEST_URL}`);
    }
  }

  async function handleShare() {
    if (typeof navigator.share !== 'function') {
      await copy();
      return;
    }
    try {
      await navigator.share({
        title: 'LexiCipher',
        text: SHARE_RESULTS_TEXT,
        url: SITE_TEST_URL,
      });
    } catch (err) {
      // The reader closed the share sheet: not an error, nothing to say.
      if (err instanceof DOMException && err.name === 'AbortError') return;
      await copy();
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={handleShare}
        className="text-sm text-blue-100 underline hover:text-white"
      >
        Share my results
      </button>
      <p role="status" aria-live="polite" className="mt-2 min-h-[1.25rem] text-sm text-blue-100">
        {message}
      </p>
    </div>
  );
}
