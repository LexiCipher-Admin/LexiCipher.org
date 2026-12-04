/**
 * siteLinks.test.ts — Guards the project's outbound GitHub links.
 *
 * Tests:
 *   - The repository URL constants point at the real repository
 *   - No page, component, or lib file hardcodes a github.com URL
 *     (they must import from lib/siteLinks so a rename is one edit)
 *   - Markdown docs at the repo root do not link to a GitHub owner
 *     other than the project's own
 *
 * Run: npm test
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { GITHUB_ISSUES_URL, GITHUB_OWNER, GITHUB_REPO_URL } from '@/lib/siteLinks';

const APP_ROOT = join(__dirname, '..', '..');
const REPO_ROOT = join(APP_ROOT, '..');
const LINKS_MODULE = join('lib', 'siteLinks.ts');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe('siteLinks', () => {
  it('points at the real repository', () => {
    expect(GITHUB_REPO_URL).toBe('https://github.com/LexiCipher-Admin/LexiCipher.org');
    expect(GITHUB_ISSUES_URL).toBe(`${GITHUB_REPO_URL}/issues`);
  });

  it('is the only place in app source that spells a github.com URL', () => {
    const offenders = ['app', 'components', 'lib']
      .flatMap((d) => sourceFiles(join(APP_ROOT, d)))
      .filter((f) => relative(APP_ROOT, f) !== LINKS_MODULE)
      .filter((f) => /github\.com\//.test(readFileSync(f, 'utf8')))
      .map((f) => relative(APP_ROOT, f));
    expect(offenders).toEqual([]);
  });

  it('is the only GitHub owner the data use agreement links to', () => {
    const text = readFileSync(join(REPO_ROOT, 'DATA_USE_AGREEMENT.md'), 'utf8');
    const owners = [...text.matchAll(/https:\/\/github\.com\/([A-Za-z0-9_.-]+)/g)].map((m) => m[1]);
    expect(owners.length).toBeGreaterThan(0);
    expect(owners.filter((o) => o !== GITHUB_OWNER)).toEqual([]);
  });
});
