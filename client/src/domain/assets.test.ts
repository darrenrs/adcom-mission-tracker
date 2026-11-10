import { describe, expect, it } from 'vitest';
import { createAssetResolver } from './assets';
import { TITLES } from './titles';

describe('gameIcon', () => {
  it("gives each game's own icon at the root of its asset folder", () => {
    const assets = createAssetResolver({
      assetBaseByTitleId: { '6bf5': 'https://assets.test/assets/6bf5', dc4bb: 'https://assets.test/assets/dc4bb/' },
      title: TITLES.adcom,
      mode: 'evergreen'
    });
    expect(assets.gameIcon('adcom')).toBe('https://assets.test/assets/6bf5/icon.png');
    expect(assets.gameIcon('ages')).toBe('https://assets.test/assets/dc4bb/icon.png');
  });

  it('adds the title id when the base lacks it, and gives nothing without a base', () => {
    const assets = createAssetResolver({ assetBaseByTitleId: { '6bf5': 'https://assets.test/assets' }, title: TITLES.adcom, mode: 'evergreen' });
    expect(assets.gameIcon('adcom')).toBe('https://assets.test/assets/6bf5/icon.png');
    expect(assets.gameIcon('ages')).toBe('');
  });
});
