import whitelistJson from '../content/whitelist.json';
import {
  isWhitelistedChannel,
  looksLikeLoginOrPaywall,
  normalizeText,
  quoteInText,
  tiersForUrl,
  type Whitelist,
} from '../tools/lib/topicChecks';

const whitelist = whitelistJson as unknown as Whitelist;

describe('validator helpers', () => {
  it('normalises quotes, dashes, case and spaces', () => {
    expect(normalizeText('  The “Black”  Death—1347 ’s end ')).toBe(
      'the "black" death-1347 \'s end',
    );
  });

  it('finds a quote despite typography and line breaks', () => {
    const page = 'Plants use   light energy\nto make “sugar” – glucose.';
    expect(quoteInText('use light energy to make "sugar" - glucose', page)).toBe(true);
    expect(quoteInText('use light energy to make salt', page)).toBe(false);
  });

  it('finds a quote when HTML extraction glued words together', () => {
    expect(quoteInText('end of block. Next block', 'end of block.Next block')).toBe(true);
  });

  it('maps URLs to whitelist tiers (subdomains included, paths for larousse)', () => {
    expect(tiersForUrl('https://plato.stanford.edu/entries/stoicism/', whitelist)).toContain('C');
    expect(tiersForUrl('https://www.britannica.com/science/photosynthesis', whitelist)).toEqual([
      'C',
    ]);
    expect(tiersForUrl('https://science.nasa.gov/earth/', whitelist)).toEqual(['B']);
    expect(tiersForUrl('https://pmc.ncbi.nlm.nih.gov/articles/PMC1/', whitelist)).toContain('A');
    expect(tiersForUrl('https://www.larousse.fr/encyclopedie/divers/x', whitelist)).toEqual(['C']);
    expect(tiersForUrl('https://www.larousse.fr/dictionnaires/x', whitelist)).toEqual([]);
    expect(tiersForUrl('https://en.wikipedia.org/wiki/X', whitelist)).toEqual([]);
    expect(tiersForUrl('https://notnasa.gov.evil.com/', whitelist)).toEqual([]);
  });

  it('flags login and paywall URLs', () => {
    expect(looksLikeLoginOrPaywall('https://x.org/login?next=/a')).toBe(true);
    expect(looksLikeLoginOrPaywall('https://x.org/article/1')).toBe(false);
  });

  it('recognises tier-D channels', () => {
    expect(isWhitelistedChannel('TED-Ed', whitelist)).toBe(true);
    expect(isWhitelistedChannel('ted-ed', whitelist)).toBe(true);
    expect(isWhitelistedChannel('Random Science Guy', whitelist)).toBe(false);
  });
});
