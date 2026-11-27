import express from 'express';
import 'dotenv/config';
import { registerLeaderboardRoutes } from './server/leaderboard/routes.js';
import { registerRevRushRoutes } from './server/revrush/routes.js';
import { registerAdminRoutes } from './server/admin/routes.js';
import { trustProxySetting } from './server/proxy.js';
import { fetchPalettes } from './server/palettes.js';

const app = express();

app.use(express.urlencoded({
  extended: false,
  limit: '5mb'
}));
app.use(express.json());
// The React app, built by `npm run build`. The admin page has its own entry and bundle.
app.use(
  express.static('dist', {
    extensions: ['html']
  })
);
app.set('trust proxy', trustProxySetting());

// Core environment settings
const PORT = process.env.PORT || 3000;
const PLAYFAB_TITLE_ID_ADCOM = process.env.PLAYFAB_TITLE_ID_ADCOM;
const PLAYFAB_TITLE_ID_AGES = process.env.PLAYFAB_TITLE_ID_AGES;
const ASSET_SERVER = process.env.ASSET_SERVER;
const ASSET_PUBLIC_BASE = process.env.ASSET_PUBLIC_BASE;

const getAllowedTitleIds = () => {
  return [PLAYFAB_TITLE_ID_ADCOM, PLAYFAB_TITLE_ID_AGES].filter(Boolean);
};

const isTitleAllowed = (titleId) => {
  return getAllowedTitleIds().includes(titleId);
};

const stripTrailingSlashes = (input) => {
  return input.replace(/\/+$/, '');
};

const normalizeAssetPublicRoot = () => {
  if (!ASSET_PUBLIC_BASE) {
    return null;
  }

  return stripTrailingSlashes(ASSET_PUBLIC_BASE);
};

const assetServerBaseForTitle = (titleId) => {
  if (!ASSET_SERVER || !titleId) {
    return null;
  }

  return `${stripTrailingSlashes(ASSET_SERVER)}/assets/${titleId}`;
};

const assetPublicBaseForTitle = (titleId) => {
  if (!titleId) {
    return '';
  }

  const normalizedPublicRoot = normalizeAssetPublicRoot();
  if (normalizedPublicRoot) {
    return `${normalizedPublicRoot}/${titleId}`;
  }

  const fallback = assetServerBaseForTitle(titleId);
  return fallback || '';
};

const mapBalanceIdForAsset = (balanceId) => {
  if (!balanceId) {
    return balanceId;
  }

  if (balanceId === 'common') {
    return 'common';
  }

  if (balanceId === 'main' || balanceId === 'evergreen') {
    return 'evergreen';
  }

  return balanceId.split('-')[0];
};

const fetchJson = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} failed with HTTP ${response.status}`);
  }

  return response.json();
};

const fetchText = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} failed with HTTP ${response.status}`);
  }

  return response.text();
};

app.get('/js/runtime-config.js', async (req, res) => {
  res.setHeader('content-type', 'application/javascript; charset=utf-8');
  res.setHeader('cache-control', 'no-store, max-age=0');

  const runtimeConfig = {
    titleIds: {
      adcom: PLAYFAB_TITLE_ID_ADCOM || '',
      ages: PLAYFAB_TITLE_ID_AGES || ''
    },
    assetBaseByTitleId: {
      ...(PLAYFAB_TITLE_ID_ADCOM ? { [PLAYFAB_TITLE_ID_ADCOM]: assetPublicBaseForTitle(PLAYFAB_TITLE_ID_ADCOM) } : {}),
      ...(PLAYFAB_TITLE_ID_AGES ? { [PLAYFAB_TITLE_ID_AGES]: assetPublicBaseForTitle(PLAYFAB_TITLE_ID_AGES) } : {})
    }
  };

  res.status(200).send(`window.__RUNTIME_CONFIG__ = ${JSON.stringify(runtimeConfig)};`);
});

app.get('/api/data/:title', async (req, res) => {
  const titleId = req.params.title;
  if (!isTitleAllowed(titleId)) {
    return res.sendStatus(400);
  }

  const titleAssetServerBase = assetServerBaseForTitle(titleId);
  if (!titleAssetServerBase) {
    return res.sendStatus(500);
  }

  try {
    const scheduleUrl = `${titleAssetServerBase}/schedule.json`;
    const localizationUrl = `${titleAssetServerBase}/localization.txt`;
    const balanceManifestUrl = `${titleAssetServerBase}/balance_manifest.json`;

    const schedule = await fetchJson(scheduleUrl);
    const localizationRaw = await fetchText(localizationUrl);
    const balanceManifest = await fetchJson(balanceManifestUrl);

    const balanceAssetIdById = new Map([
      ['common', 'common']
    ]);

    for (const balanceInfo of balanceManifest.balances || []) {
      const { balanceId, assetBalanceId } = balanceInfo;
      if (!balanceId || balanceId === 'main') {
        continue;
      }

      balanceAssetIdById.set(balanceId, assetBalanceId || mapBalanceIdForAsset(balanceId));
    }

    const balanceFetchCache = {};
    const fetchBalanceForAssetId = async (assetBalanceId) => {
      if (balanceFetchCache[assetBalanceId]) {
        return balanceFetchCache[assetBalanceId];
      }

      let balanceUrl;
      if (assetBalanceId === 'common') {
        balanceUrl = `${titleAssetServerBase}/common.json`;
      } else {
        balanceUrl = `${titleAssetServerBase}/${assetBalanceId}/balance.json`;
      }

      const parsedBalance = await fetchJson(balanceUrl);
      balanceFetchCache[assetBalanceId] = parsedBalance;
      return parsedBalance;
    };

    const sortedBalanceIds = Array.from(balanceAssetIdById.keys()).sort((a, b) => a.localeCompare(b));
    const balanceEntries = await Promise.all(
      sortedBalanceIds.map(async (balanceId) => {
        const assetBalanceId = balanceAssetIdById.get(balanceId) || mapBalanceIdForAsset(balanceId);
        const parsedBalance = await fetchBalanceForAssetId(assetBalanceId);
        return [balanceId, parsedBalance];
      })
    );
    const balanceResult = Object.fromEntries(balanceEntries);
    // Theme colours for the In-Game theme and card backgrounds. Balances without one are left out.
    const palettes = await fetchPalettes(balanceAssetIdById, titleAssetServerBase);
    // The data version for Settings → Debug. The status lives on the private asset service; a failure only hides it.
    const dataVersion = await fetchJson(stripTrailingSlashes(ASSET_SERVER))
      .then((status) => status?.titles?.[titleId]?.dataVersion)
      .catch(() => undefined);

    const responseBody = {
      Balance: balanceResult,
      Localization: Buffer.from(localizationRaw, 'utf8').toString('base64'),
      LTESchedule: schedule,
      Palette: palettes,
      ...(typeof dataVersion === 'string' && /^[\w.-]{1,32}$/.test(dataVersion) ? { DataVersion: dataVersion } : {})
    };

    return res.json(responseBody);
  } catch (error) {
    console.error(`Failed to load asset data for title "${titleId}". ${error}`);
    return res.sendStatus(502);
  }
});

registerAdminRoutes(app);

app.get('/api/build', async (req, res) => {
  const buildId = process.env.COMMIT_HASH || 'BUILD UNKNOWN';
  res.status(200).send(buildId);
});

registerLeaderboardRoutes(app);
registerRevRushRoutes(app);

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on port ${server.address().port}.`);
});
