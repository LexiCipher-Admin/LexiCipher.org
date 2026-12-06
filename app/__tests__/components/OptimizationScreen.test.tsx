// @vitest-environment jsdom
/**
 * OptimizationScreen.test.tsx — Start-up and flow of the fine-tuning screen.
 *
 * Tests:
 *   - fresh session → intro shown, no comparison yet
 *   - "Fine-Tune Settings" → first comparison (1/10) with a passage
 *   - session with earlier fine-tuning runs → intro skipped, resumes at the next run
 *   - resumed session prefers a passage not used before
 *   - rating a comparison saves the run and moves to the next
 *   - "Skip to Results" → skipped result saved, onComplete called
 *
 * Run: npm test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import OptimizationScreen from '@/app/test/components/OptimizationScreen';
import type { Session, BayesianRun } from '@/lib/types/session';
import type { Passage } from '@/lib/passages/passageBank';

const PASSAGES: Passage[] = ['one', 'two', 'three'].map((n) => ({
  id: `p-${n}`,
  title: `Passage ${n}`,
  text: `Text of passage ${n}.`,
  wordCount: 4,
  readingLevel: '5th',
  genre: 'fiction',
  topic: 'test',
}));

const PARAMS = {
  letterSpacing: 0.5,
  wordSpacing: 0.5,
  lineHeight: 0.5,
  fontWeight: 0.5,
  fontSize: 0.5,
  paragraphWidth: 0.5,
  bwgt: 0.5,
};

function makeSession(bayesianRuns?: BayesianRun[]): Session {
  return {
    id: 'session_test',
    phase: 'optimization',
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    currentTestIndex: 16,
    doeResponses: [],
    optimizationResponses: [],
    doeResults: {
      effects: {
        letterSpacing: 0.8,
        wordSpacing: 0,
        lineHeight: -0.6,
        fontWeight: 0,
        fontSize: 0,
        paragraphWidth: 0,
        bwgt: 0,
      },
      standardError: 0.1,
      significantFactors: ['letterSpacing', 'lineHeight'],
    },
    bayesianRuns,
  };
}

function shownPassageIds(): string[] {
  return PASSAGES.filter((p) => screen.queryAllByText(p.text).length > 0).map((p) => p.id);
}

describe('OptimizationScreen', () => {
  let onUpdate: ReturnType<typeof vi.fn<(session: Session) => void>>;
  let onComplete: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    localStorage.clear();
    onUpdate = vi.fn<(session: Session) => void>();
    onComplete = vi.fn<() => void>();
  });

  afterEach(() => {
    cleanup();
  });

  it('shows the intro for a fresh session', () => {
    render(<OptimizationScreen session={makeSession()} onUpdate={onUpdate} onComplete={onComplete} passages={PASSAGES} />);

    expect(screen.getByRole('heading', { name: 'Fine-Tune Your Settings' })).toBeInTheDocument();
    expect(screen.getByText('Letter Spacing')).toBeInTheDocument();
    expect(screen.getByText('Line Height')).toBeInTheDocument();
    expect(shownPassageIds()).toEqual([]);
  });

  it('starts the first comparison from the intro', () => {
    render(<OptimizationScreen session={makeSession()} onUpdate={onUpdate} onComplete={onComplete} passages={PASSAGES} />);

    fireEvent.click(screen.getByRole('button', { name: 'Fine-Tune Settings' }));

    expect(screen.getByText('Testing optimized settings (1/10)')).toBeInTheDocument();
    expect(shownPassageIds()).toHaveLength(1);
    expect(screen.getByRole('button', { name: /Better/ })).toBeInTheDocument();
  });

  it('skips the intro and resumes at the next run when earlier runs exist', () => {
    const runs: BayesianRun[] = [
      { index: 0, params: PARAMS, rating: 1, passageId: 'p-one' },
      { index: 1, params: { ...PARAMS, letterSpacing: 0.9 }, rating: 0, passageId: 'p-two' },
    ];

    render(<OptimizationScreen session={makeSession(runs)} onUpdate={onUpdate} onComplete={onComplete} passages={PASSAGES} />);

    expect(screen.queryByRole('heading', { name: 'Fine-Tune Your Settings' })).not.toBeInTheDocument();
    expect(screen.getByText('Testing optimized settings (3/10)')).toBeInTheDocument();
    expect(shownPassageIds()).toEqual(['p-three']);
  });

  it('saves a rated comparison and moves to the next', () => {
    render(<OptimizationScreen session={makeSession()} onUpdate={onUpdate} onComplete={onComplete} passages={PASSAGES} />);
    fireEvent.click(screen.getByRole('button', { name: 'Fine-Tune Settings' }));
    const firstShown = shownPassageIds()[0];

    fireEvent.click(screen.getByRole('button', { name: /Better/ }));

    expect(onUpdate).toHaveBeenCalledTimes(1);
    const updated = onUpdate.mock.calls[0][0];
    expect(updated.bayesianRuns).toHaveLength(1);
    expect(updated.bayesianRuns?.[0]).toMatchObject({ index: 0, rating: 1, passageId: firstShown });
    expect(updated.bayesianIndex).toBe(1);
    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByText('Testing optimized settings (2/10)')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('lexicipher_session') ?? '{}').bayesianRuns).toHaveLength(1);
  });

  it('finishes after the last run', () => {
    const runs: BayesianRun[] = Array.from({ length: 9 }, (_, i) => ({
      index: i,
      params: { ...PARAMS, letterSpacing: i / 10 },
      rating: i === 4 ? 1 : 0,
      passageId: 'p-one',
    }));
    render(<OptimizationScreen session={makeSession(runs)} onUpdate={onUpdate} onComplete={onComplete} passages={PASSAGES} />);
    expect(screen.getByText('Testing optimized settings (10/10)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Same/ }));

    const updated = onUpdate.mock.calls[0][0];
    expect(updated.phase).toBe('results');
    expect(updated.optimizationResult?.trialsRun).toBe(10);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('skips to results with a result built from the test effects', () => {
    render(<OptimizationScreen session={makeSession()} onUpdate={onUpdate} onComplete={onComplete} passages={PASSAGES} />);

    fireEvent.click(screen.getByRole('button', { name: 'Skip to Results' }));

    const updated = onUpdate.mock.calls[0][0];
    expect(updated.optimizationResult).toMatchObject({
      skipped: true,
      trialsRun: 0,
      optimalValues: { letterSpacing: 1, lineHeight: 0, bwgt: 0 },
    });
    expect(updated.phase).toBe('results');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
