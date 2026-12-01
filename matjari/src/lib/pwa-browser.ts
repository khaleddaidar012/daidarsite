export interface InAppBrowserInfo {
  isInApp: boolean;
  source: string | null;
  appNameAr: string;
  appNameEn: string;
}

const KNOWN_ANDROID_BROWSERS = [
  'com.android.chrome',
  'com.chrome.beta',
  'com.chrome.dev',
  'com.chrome.canary',
  'com.microsoft.emmx',
  'com.sec.android.app.sbrowser',
  'org.mozilla.firefox',
  'org.mozilla.fenix',
  'com.opera.browser',
  'com.opera.mini.native',
  'com.brave.browser',
  'com.vivaldi.browser',
  'com.duckduckgo.mobile.android',
];

const NO_IN_APP: InAppBrowserInfo = {
  isInApp: false,
  source: null,
  appNameAr: '',
  appNameEn: '',
};

export function detectInAppBrowser(input?: {
  userAgent?: string;
  referrer?: string;
  storedReferrer?: string;
}): InAppBrowserInfo {
  const ua = input?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '');
  const ref = (input?.referrer || input?.storedReferrer || '').trim();

  if (/^android-app:\/\//i.test(ref)) {
    const pkg = ref.replace(/^android-app:\/\//i, '').split('/')[0].toLowerCase();
    if (pkg && !KNOWN_ANDROID_BROWSERS.some((b) => pkg === b || pkg.startsWith(`${b}.`))) {
      if (pkg === 'com.whatsapp' || pkg === 'com.whatsapp.w4b' || pkg.startsWith('com.whatsapp.')) {
        return { isInApp: true, source: 'whatsapp', appNameAr: 'واتساب', appNameEn: 'WhatsApp' };
      }
      if (pkg === 'com.facebook.orca' || pkg === 'com.facebook.mlite') {
        return { isInApp: true, source: 'messenger', appNameAr: 'ماسنجر', appNameEn: 'Messenger' };
      }
      if (pkg.startsWith('com.facebook.')) {
        return { isInApp: true, source: 'facebook', appNameAr: 'فيسبوك', appNameEn: 'Facebook' };
      }
      if (pkg.startsWith('com.instagram.')) {
        return { isInApp: true, source: 'instagram', appNameAr: 'إنستجرام', appNameEn: 'Instagram' };
      }
      if (pkg.startsWith('org.telegram.')) {
        return { isInApp: true, source: 'telegram', appNameAr: 'تليجرام', appNameEn: 'Telegram' };
      }
      if (pkg.startsWith('com.zhiliaoapp.') || pkg.startsWith('com.ss.android.ugc.')) {
        return { isInApp: true, source: 'tiktok', appNameAr: 'تيك توك', appNameEn: 'TikTok' };
      }
      if (pkg.startsWith('com.snapchat.')) {
        return { isInApp: true, source: 'snapchat', appNameAr: 'سناب شات', appNameEn: 'Snapchat' };
      }
      if (pkg.startsWith('com.twitter.')) {
        return { isInApp: true, source: 'twitter', appNameAr: 'إكس', appNameEn: 'X' };
      }
      return { isInApp: true, source: 'android_app', appNameAr: 'المتصفح الداخلي', appNameEn: 'In-App Browser' };
    }
  }

  if (/WhatsApp/i.test(ua)) {
    return { isInApp: true, source: 'whatsapp', appNameAr: 'واتساب', appNameEn: 'WhatsApp' };
  }
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger/i.test(ua)) {
    return { isInApp: true, source: 'facebook', appNameAr: 'فيسبوك', appNameEn: 'Facebook' };
  }
  if (/Instagram/i.test(ua)) {
    return { isInApp: true, source: 'instagram', appNameAr: 'إنستجرام', appNameEn: 'Instagram' };
  }
  if (/Telegram/i.test(ua)) {
    return { isInApp: true, source: 'telegram', appNameAr: 'تليجرام', appNameEn: 'Telegram' };
  }
  if (/TikTok|BytedanceWebview|musical_ly/i.test(ua)) {
    return { isInApp: true, source: 'tiktok', appNameAr: 'تيك توك', appNameEn: 'TikTok' };
  }
  if (/Snapchat/i.test(ua)) {
    return { isInApp: true, source: 'snapchat', appNameAr: 'سناب شات', appNameEn: 'Snapchat' };
  }
  if (/Line\//i.test(ua)) {
    return { isInApp: true, source: 'line', appNameAr: 'لاين', appNameEn: 'LINE' };
  }
  if (/Twitter/i.test(ua)) {
    return { isInApp: true, source: 'twitter', appNameAr: 'إكس', appNameEn: 'X' };
  }
  if (/MicroMessenger/i.test(ua)) {
    return { isInApp: true, source: 'wechat', appNameAr: 'المتصفح الداخلي', appNameEn: 'In-App Browser' };
  }
  if (/\bAndroid\b/i.test(ua) && (/;\s*wv\)/i.test(ua) || /Version\/\d+\.\d+\s+Chrome\//i.test(ua))) {
    return { isInApp: true, source: 'webview', appNameAr: 'المتصفح الداخلي', appNameEn: 'In-App Browser' };
  }

  return NO_IN_APP;
}

export function buildAndroidChromeIntentUrl(rawUrl: string, appendInstallFlag = true): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    if (appendInstallFlag) {
      parsed.searchParams.set('pwa_install', '1');
    }
    parsed.hash = '';
    const cleanUrl = parsed.toString();
    const scheme = parsed.protocol === 'http:' ? 'http' : 'https';
    const stripped = `${parsed.host}${parsed.pathname}${parsed.search}`;
    return `intent://${stripped}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(cleanUrl)};end`;
  } catch {
    return '';
  }
}

export function stripPwaInstallParam(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('pwa_install');
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return rawUrl;
  }
}
