export const CRO_PREVIEW_ORIGIN = 'https://codex-matjari-growth-cro.daidarsite2.pages.dev';
export function croPreviewEnv<E extends object>(env: E, origin: string): E {
  if (origin !== CRO_PREVIEW_ORIGIN) return env;
  return {
    ...env,
    ECOSYSTEM_HUB_ORIGIN: CRO_PREVIEW_ORIGIN,
    ECOSYSTEM_STORE_ORIGIN: CRO_PREVIEW_ORIGIN,
    HUB_GOOGLE_CLIENT_ID: undefined,
    HUB_GOOGLE_CLIENT_SECRET: undefined,
    KASHIER_MODE: 'test',
    KASHIER_API_KEY: undefined,
    KASHIER_SECRET_KEY: undefined,
    RESEND_API_KEY: undefined,
    MATJARI_META_ENABLED: '0',
  };
}
