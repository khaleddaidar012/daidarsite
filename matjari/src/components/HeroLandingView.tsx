import { useEffect, useState } from 'react';
import type { User } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { TRIAL_DURATION_DAYS } from '../../lib/store-status';
import { trackMatjariEvent } from '../services/analytics';
import { StoreDraftModal } from './StoreDraftModal';
import { LandingHeader, LandingHero } from './LandingMasthead';
import { LandingFaq, LandingFeatures, LandingFinalCall, LandingLaunchSteps, LandingPricing } from './LandingContent';
import './matjari-landing.css';

interface HeroLandingViewProps {
  currentUser?: User | null;
  hasStore: boolean;
  onOpenDashboard: () => void;
  onOpenDemo?: () => void;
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
  currentUser, hasStore, onOpenDashboard, onOpenDemo, onOpenSetup, onOpenMerchantLogin, onLogout, pwaInstall,
}: HeroLandingViewProps) {
  const [draftOpen, setDraftOpen] = useState(false);
  const { toggleLang, isArabic } = useLanguage();
  const locale = isArabic ? 'ar' : 'en';
  const text = (ar: string, en: string) => isArabic ? ar : en;
  const signedIn = hasStore || currentUser?.role === 'super_admin';

  useEffect(() => {
    trackMatjariEvent('campaign_visit', { meta: { locale } });
  }, [locale]);

  const start = (source: string) => {
    trackMatjariEvent('start_clicked', { meta: { locale, source_cta: source } });
    if (signedIn) onOpenDashboard();
    else setDraftOpen(true);
  };

  const demo = onOpenDemo ? (source: string) => {
    trackMatjariEvent('demo_opened', { isDemo: true, meta: { locale, source_cta: source } });
    onOpenDemo();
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
      <LandingPricing text={text} signedIn={signedIn} onStart={() => start('pricing_primary')} />
      <LandingLaunchSteps text={text} />
      <LandingFaq text={text} />
      <LandingFinalCall text={text} signedIn={signedIn} onStart={() => start('footer_primary')} onDemo={demo && (() => demo('footer_demo'))} />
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
