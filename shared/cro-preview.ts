export const CRO_PREVIEW_ORIGIN = 'https://codex-matjari-growth-cro.daidarsite2.pages.dev';
interface CroPreviewBindings {
  CRO_PREVIEW_GOOGLE_CLIENT_ID?: string;
  CRO_PREVIEW_GOOGLE_CLIENT_SECRET?: string;
  CRO_PREVIEW_META_PIXEL_ID?: string;
  CRO_PREVIEW_META_CAPI_TOKEN?: string;
  CRO_PREVIEW_META_GRAPH_VERSION?: string;
  CRO_PREVIEW_META_TEST_EVENT_CODE?: string;
}

export function croPreviewEnv<E extends object>(env: E, origin: string): E {
  if (origin !== CRO_PREVIEW_ORIGIN) return env;
  const preview = env as CroPreviewBindings;
  const pixelId = preview.CRO_PREVIEW_META_PIXEL_ID?.trim();
  const token = preview.CRO_PREVIEW_META_CAPI_TOKEN?.trim();
  const version = preview.CRO_PREVIEW_META_GRAPH_VERSION?.trim();
  const testCode = preview.CRO_PREVIEW_META_TEST_EVENT_CODE?.trim();
  const metaReady = pixelId && /^\d{5,24}$/.test(pixelId) && token &&
    version && /^v\d+\.\d+$/.test(version) && testCode;
  return {
    ...env,
    ECOSYSTEM_HUB_ORIGIN: CRO_PREVIEW_ORIGIN,
    ECOSYSTEM_STORE_ORIGIN: CRO_PREVIEW_ORIGIN,
    HUB_GOOGLE_CLIENT_ID: preview.CRO_PREVIEW_GOOGLE_CLIENT_ID?.trim(),
    HUB_GOOGLE_CLIENT_SECRET: preview.CRO_PREVIEW_GOOGLE_CLIENT_SECRET?.trim(),
    ECOSYSTEM_GOOGLE_CALLBACK_PATH: '/api/ecosystem/google/callback',
    KASHIER_MODE: 'test',
    KASHIER_API_KEY: undefined,
    KASHIER_SECRET_KEY: undefined,
    RESEND_API_KEY: undefined,
    MATJARI_META_ENABLED: metaReady ? '1' : '0',
    MATJARI_META_PIXEL_ID: pixelId,
    MATJARI_META_CAPI_TOKEN: token,
    MATJARI_META_GRAPH_VERSION: version,
    MATJARI_META_TEST_EVENT_CODE: testCode,
  };
}
