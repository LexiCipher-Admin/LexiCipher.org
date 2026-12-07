// @vitest-environment jsdom
/**
 * TestPage.test.tsx — How the reading-test page starts up and resumes.
 *
 * Tests:
 *   - no saved session → setup screen, a new session is saved
 *   - saved session older than 24 hours → treated as no session
 *   - saved session in progress → "Welcome Back" with its progress, session untouched
 *   - "Start Fresh" → setup screen with a new session
 *   - "Continue Test" resumes at setup / calibration / testing / fine-tuning / results
 *   - rating a test sample saves the response and shows the next reference sample
 *
 * ResearchOptIn is stubbed (crypto and fetch).
 *
 * Run: npm test
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import TestPage from '@/app/test/page';
import type { Session, TestResponse, DOEResults } from '@/lib/types/session';
import { generateDesignMatrix } from '@/lib/doe/designMatrix';
import { getPassagesByLevel, getPassageById } from '@/lib/passages/passageBank';

vi.mock('@/components/ResearchOptIn', () => ({
  default: () => <div data-testid="research-opt-in">ResearchOptIn stub</div>,
}));

const KEY = 'lexicipher_session';

const DOE_RESULTS: DOEResults = {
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
};

function responses(n: number): TestResponse[] {
  return Array.from({ length: n }, (_, i) => ({
    runNumber: i + 1,
    rating: 0 as const,
    viewDuration: 0,
    respondedAt: new Date().toISOString(),
  }));
}

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    id: 'session_saved',
    phase: 'setup',
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    currentTestIndex: 0,
    doeResponses: [],
    optimizationResponses: [],
    ...overrides,
  };
}

function withSetup(overrides: Partial<Session> = {}): Session {
  const doeMatrix = generateDesignMatrix(getPassagesByLevel('3rd').map((p) => p.id));
  return makeSession({
    phase: 'calibration',
    setup: {
      ageGroup: 'adult',
      consentGiven: true,
      readingLevel: '3rd',
      completedAt: new Date().toISOString(),
    },
    doeMatrix,
    ...overrides,
  });
}

function withCalibration(overrides: Partial<Session> = {}): Session {
  return withSetup({
    phase: 'baseline',
    calibration: {
      screenDiagonalInches: 15.6,
      ppi: 96,
      screenWidth: 1920,
      screenHeight: 1080,
      calibratedAt: new Date().toISOString(),
    },
    ...overrides,
  });
}

function save(session: Session) {
  localStorage.setItem(KEY, JSON.stringify(session));
}

function storedSession(): Session {
  return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session;
}

describe('TestPage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('starts a new session on the setup screen when nothing is saved', () => {
    render(<TestPage />);

    expect(screen.getByRole('heading', { name: "Let's Get Started" })).toBeInTheDocument();
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
    const stored = storedSession();
    expect(stored.phase).toBe('setup');
    expect(stored.id).toMatch(/^session_/);
    expect(stored.doeResponses).toEqual([]);
  });

  it('treats a session older than 24 hours as no session', () => {
    const old = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    save(withCalibration({ startedAt: old, doeResponses: responses(3), currentTestIndex: 3 }));

    render(<TestPage />);

    expect(screen.getByRole('heading', { name: "Let's Get Started" })).toBeInTheDocument();
    expect(storedSession().id).not.toBe('session_saved');
  });

  it('offers to resume a session in progress and leaves it untouched', () => {
    const saved = withCalibration({ doeResponses: responses(3), currentTestIndex: 3 });
    save(saved);
    const before = localStorage.getItem(KEY);

    render(<TestPage />);

    expect(screen.getByRole('heading', { name: 'Welcome Back!' })).toBeInTheDocument();
    expect(screen.getByText('Your Progress: 3 of 16 tests (19%)')).toBeInTheDocument();
    expect(screen.getByText('Reading level: 3rd')).toBeInTheDocument();
    expect(localStorage.getItem(KEY)).toBe(before);
  });

  it('starts fresh from the resume prompt', () => {
    save(withCalibration({ doeResponses: responses(3), currentTestIndex: 3 }));
    render(<TestPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Fresh' }));

    expect(screen.getByRole('heading', { name: "Let's Get Started" })).toBeInTheDocument();
    const stored = storedSession();
    expect(stored.id).not.toBe('session_saved');
    expect(stored.doeResponses).toEqual([]);
  });

  it('resumes at setup when setup was not finished', () => {
    save(makeSession());
    render(<TestPage />);

    fireEvent.click(screen.getByRole('button', { name: /Continue Test/ }));

    expect(screen.getByRole('heading', { name: "Let's Get Started" })).toBeInTheDocument();
    expect(storedSession().id).toBe('session_saved');
  });

  it('resumes at calibration when calibration was not finished', () => {
    save(withSetup());
    render(<TestPage />);

    fireEvent.click(screen.getByRole('button', { name: /Continue Test/ }));

    expect(screen.getByRole('heading', { name: 'Screen Calibration' })).toBeInTheDocument();
  });

  it('resumes testing at the reference sample of the next test', () => {
    const saved = withCalibration({ doeResponses: responses(3), currentTestIndex: 3 });
    save(saved);
    const passage = getPassageById(saved.doeMatrix![3].passageId)!;
    render(<TestPage />);

    fireEvent.click(screen.getByRole('button', { name: /Continue Test/ }));

    expect(screen.getByText('Step 1 of 2: Reference sample')).toBeInTheDocument();
    expect(screen.getByText(passage.text)).toBeInTheDocument();
  });

  it('saves a rating and moves to the next reference sample', () => {
    const saved = withCalibration({ doeResponses: responses(3), currentTestIndex: 3 });
    save(saved);
    const next = getPassageById(saved.doeMatrix![4].passageId)!;
    render(<TestPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue Test/ }));
    fireEvent.click(screen.getByRole('button', { name: /Show Test Sample/ }));
    expect(screen.getByText('Step 2 of 2: Compare to reference')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Better/ }));

    const stored = storedSession();
    expect(stored.doeResponses).toHaveLength(4);
    expect(stored.doeResponses[3]).toMatchObject({ runNumber: saved.doeMatrix![3].runNumber, rating: 1 });
    expect(stored.currentTestIndex).toBe(4);
    expect(screen.getByText('Step 1 of 2: Reference sample')).toBeInTheDocument();
    expect(screen.getByText(next.text)).toBeInTheDocument();
  });

  it('resumes at fine-tuning when the 16 tests are done', () => {
    save(withCalibration({
      phase: 'optimization',
      doeResponses: responses(16),
      currentTestIndex: 16,
      doeResults: DOE_RESULTS,
    }));
    render(<TestPage />);

    fireEvent.click(screen.getByRole('button', { name: /Continue Test/ }));

    expect(screen.getByRole('heading', { name: 'Fine-Tune Your Settings' })).toBeInTheDocument();
  });

  it('resumes at the results when fine-tuning is done', () => {
    save(withCalibration({
      phase: 'results',
      doeResponses: responses(16),
      currentTestIndex: 16,
      doeResults: DOE_RESULTS,
      optimizationResult: {
        optimalValues: {
          letterSpacing: 1,
          wordSpacing: 0,
          lineHeight: 0,
          fontWeight: 0,
          fontSize: 0,
          paragraphWidth: 0,
          bwgt: 0,
        },
        bestRating: 0,
        trialsRun: 0,
        skipped: true,
      },
    }));
    render(<TestPage />);

    fireEvent.click(screen.getByRole('button', { name: /Continue Test/ }));

    expect(screen.getByRole('heading', { name: 'Your Results Are Ready!' })).toBeInTheDocument();
  });
});
