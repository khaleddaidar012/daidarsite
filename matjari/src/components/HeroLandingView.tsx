import { useEffect, useRef, useState } from 'react';
import type { User } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { TRIAL_DURATION_DAYS } from '../../lib/store-status';
import { startMatjariBehaviorSession, trackMatjariEvent, type BehaviorTrackerHandle } from '../services/analytics';
import { captureGrowthContext, growthConsent, type GrowthConsent } from '../../../shared/growth-context';
import { partnerReferralCode } from '../../../shared/partner-referral';
import { StoreDraftModal } from './StoreDraftModal';
import { CookieConsentBanner } from './CookieConsentBanner';
import { LandingHeader, LandingHero } from './LandingMasthead';
import { LandingFaq, LandingFeatures, LandingFinalCall, LandingLaunchSteps, LandingPricing, LandingProof } from './LandingContent';
import './matjari-landing.css';

interface HeroLandingViewProps {
  currentUser?: User | null;
  hasStore: boolean;
  signInFirst: boolean;
  onOpenDashboard: () => void;
  onOpenDemo?: (source: string) => void;
  onOpenSetup: () => void;
  onOpenMerchantLogin: () => void;
  onLogout?: () => void;
  pwaInstall?: {
    isInstalled: boolean;
    isMobile: boolean;
    onInstall: () => void;
  };
}

export function HeroLandingView({
  currentUser, hasStore, signInFirst, onOpenDashboard, onOpenDemo, onOpenSetup, onOpenMerchantLogin, onLogout, pwaInstall,
}: HeroLandingViewProps) {
  const [draftOpen, setDraftOpen] = useState(false);
  const [consent, setConsent] = useState<GrowthConsent>();
  const [referral] = useState(() => partnerReferralCode(new URLSearchParams(window.location.search).get('ref')));
  useEffect(() => {
    const previous = growthConsent(document.cookie);
    setConsent(previous);
  }, []);
  const { toggleLang, isArabic } = useLanguage();
  const locale = isArabic ? 'ar' : 'en';
  const text = (ar: string, en: string) => isArabic ? ar : en;
  const signedIn = hasStore || currentUser?.role === 'super_admin';

  const behaviorRef = useRef<BehaviorTrackerHandle | null>(null);

  // Send the code on first arrival and again when measurement is enabled in this tab.
  // The server validates ownership and deduplicates against the existing Matjari session.
  useEffect(() => {
    if (!referral || consent !== growthConsent(document.cookie)) return;
    captureGrowthContext();
    void fetch('/api/partners/referral-visit?ref=' + encodeURIComponent(referral), {
      method: 'POST', keepalive: true, cache: 'no-store',
    }).catch(() => {});
  }, [referral, consent]);

  useEffect(() => {
    trackMatjariEvent('campaign_visit', { meta: { locale } });
    const tracker = startMatjariBehaviorSession(locale);
    behaviorRef.current = tracker;
    return () => {
      tracker.stop();
      behaviorRef.current = null;
    };
  }, [locale]);

  const start = (source: string) => {
    behaviorRef.current?.markStep('start_free');
    behaviorRef.current?.flush();
    trackMatjariEvent('start_clicked', { meta: { locale, source_cta: source } });
    if (signedIn) onOpenDashboard();
    else if (signInFirst) onOpenSetup();
    else setDraftOpen(true);
  };

  const demo = onOpenDemo ? (source: string) => {
    behaviorRef.current?.markStep('demo');
    behaviorRef.current?.flush();
    onOpenDemo(source);
  } : undefined;

  return (
    <div className="ml-page" id="home" lang={locale} dir={isArabic ? 'rtl' : 'ltr'}>
      <LandingHeader
        isArabic={isArabic}
        signedIn={signedIn}
        onStart={() => start('header_primary')}
        onWorkspace={onOpenMerchantLogin}
        onLanguage={toggleLang}
        onInstall={pwaInstall && !pwaInstall.isInstalled ? pwaInstall.onInstall : undefined}
        onLogout={onLogout}
      />
      <LandingHero isArabic={isArabic} signedIn={signedIn} trialDays={TRIAL_DURATION_DAYS} onStart={() => start('hero_primary')} onDemo={demo && (() => demo('hero_demo'))} />
      <LandingFeatures text={text} />
      <LandingProof text={text} onDemo={demo && (() => demo('themes_demo'))} />
      <LandingPricing text={text} signedIn={signedIn} onStart={() => start('pricing_primary')} />
      <LandingLaunchSteps text={text} />
      <LandingFaq text={text} />
      <LandingFinalCall text={text} signedIn={signedIn} onStart={() => start('footer_primary')} onDemo={demo && (() => demo('footer_demo'))} />
      <CookieConsentBanner isArabic={isArabic} onConsentChange={setConsent} />
      <StoreDraftModal
        isOpen={draftOpen}
        isArabic={isArabic}
        onClose={() => setDraftOpen(false)}
        onContinueToSignup={() => { setDraftOpen(false); onOpenSetup(); }}
        onGoToExistingLogin={() => { setDraftOpen(false); onOpenMerchantLogin(); }}
      />
    </div>
  );
}
