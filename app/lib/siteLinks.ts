/**
 * Outbound links to the project's own GitHub repository, and the links and
 * text the site uses to point back at itself.
 *
 * Every page and component imports these rather than spelling the URL,
 * so an owner or repository rename is a one-line change here.
 * Guarded by __tests__/lib/siteLinks.test.ts.
 */

export const GITHUB_OWNER = 'LexiCipher-Admin';
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_OWNER}/LexiCipher.org`;
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;

/** The reading test on the live site, in the form the site serves without a redirect. */
export const SITE_TEST_URL = 'https://www.lexicipher.org/test/';

/** Pre-filled text for the "Share my results" button; the link is sent alongside it. */
export const SHARE_RESULTS_TEXT =
  'I just found my perfect reading font on LexiCipher! It tunes font weight and spacing specifically for my brain. Find yours for free:';
