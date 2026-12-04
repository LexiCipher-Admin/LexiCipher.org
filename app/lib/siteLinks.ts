/**
 * Outbound links to the project's own GitHub repository.
 *
 * Every page and component imports these rather than spelling the URL,
 * so an owner or repository rename is a one-line change here.
 * Guarded by __tests__/lib/siteLinks.test.ts.
 */

export const GITHUB_OWNER = 'LexiCipher-Admin';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_OWNER}/LexiCipher.org`;
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;
