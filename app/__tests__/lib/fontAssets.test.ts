/**
 * fontAssets.test.ts — Guards the font files the site serves.
 *
 * Tests:
 *   - Every font file in public/fonts starts with a real font signature
 *     (a saved web page with a .otf name fails here)
 *   - Every /fonts/... path referenced from app source or CSS exists
 *     in public/fonts
 *
 * Run: npm test
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const APP_ROOT = join(__dirname, '..', '..');
const FONT_DIR = join(APP_ROOT, 'public', 'fonts');
const FONT_EXT = /\.(otf|ttf|woff|woff2)$/i;

// First four bytes of each container format the site may serve.
const SIGNATURES = ['00010000', '4f54544f', '74727565', '774f4646', '774f4632'];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

describe('font assets', () => {
  const fontFiles = readdirSync(FONT_DIR).filter((f) => FONT_EXT.test(f));

  it('finds font files to check', () => {
    expect(fontFiles.length).toBeGreaterThan(0);
  });

  it('serves only real font files from public/fonts', () => {
    const notFonts = fontFiles.filter((f) => {
      const magic = readFileSync(join(FONT_DIR, f)).subarray(0, 4).toString('hex');
      return !SIGNATURES.includes(magic);
    });
    expect(notFonts).toEqual([]);
  });

  it('references only font paths that exist', () => {
    const sources = ['app', 'components', 'lib']
      .flatMap((d) => walk(join(APP_ROOT, d)))
      .filter((f) => /\.(ts|tsx|css)$/.test(f));
    const missing = sources.flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(/\/fonts\/([A-Za-z0-9_.-]+\.(?:otf|ttf|woff2?))/g)]
        .filter((m) => !existsSync(join(FONT_DIR, m[1])))
        .map((m) => `${relative(APP_ROOT, f)} -> ${m[0]}`)
    );
    expect(missing).toEqual([]);
  });
});
