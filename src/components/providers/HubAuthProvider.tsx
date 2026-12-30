'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { hubState, type HubProgress, type HubState } from '../../../shared/hub-onboarding';
import type { HubAccountService } from '@/components/ecosystem/HubAuthHome';

export type HubAuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface HubAccountUser {
  id: string;
  name: string;
  email: string;
  partner?: boolean;
  platform_admin: boolean;
}

export interface HubAccountData {
  hubOffer?: import('../../../shared/dhub-plan').HubOffer;
  entitlements?:Array<import('../../../shared/hub-service-registry').UserEntitlementRecord & {plan:string}>;
  hub_link_required?: boolean;
  onboarding?: HubProgress | null;
  expiresAt?: number;
  user: HubAccountUser;
  services: HubAccountService[];
  orders: {
    id: string;
    number: string;
    service: string;
    status: string;
    created_at: number;
  }[];
  unavailable: string[];
}

export interface HubEcosystemConfig {
  store?: string;
  google?: boolean;
  [key: string]: unknown;
}

interface HubAuthSnapshot {
  expired?: boolean;
  legacyGoogle?: boolean;
  status: Exclude<HubAuthStatus, 'loading'>;
  account: HubAccountData | null;
  config: HubEcosystemConfig | null;
  error: string;
}

interface HubAuthContextValue {
  state: HubState;
  expired: boolean;
  google: boolean;
  setProgress: (progress: HubProgress) => void;
  status: HubAuthStatus;
  account: HubAccountData | null;
  config: HubEcosystemConfig | null;
  error: string;
  setError: (msg: string) => void;
  refreshSession: (force?: boolean) => Promise<void>;
  logout: (redirectHref: string) => Promise<void>;
}

const HubAuthContext = createContext<HubAuthContextValue | null>(null);

// Module-level in-memory cache + in-flight deduplication (NEVER persisted in localStorage)
let cachedSnapshot: HubAuthSnapshot | null = null;
let inFlightPromise: Promise<HubAuthSnapshot> | null = null;
let sessionResolutionCount = 0;

async function fetchSessionFromServer(): Promise<HubAuthSnapshot> {
  sessionResolutionCount += 1;
  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__DAIDAR_AUTH_FETCH_COUNT__ = sessionResolutionCount;
  }

  try {
    const c = await fetch('/api/ecosystem/config', { cache: 'no-store', credentials: 'same-origin' });
    let expired = false;
    let legacyGoogle = false;
    let current: HubAccountData | null = null;
    let config: HubEcosystemConfig | null = null;

    if (c.ok) {
      config = await c.json();
      const r = await fetch('/api/ecosystem/customer', { cache: 'no-store', credentials: 'same-origin' });
      if (r.status === 401) {
        expired = !!(await r.json().catch(() => ({}))).expired;
      } else {
        const d = await r.json();
        if (!r.ok) {
          throw new Error(d.error || 'Could not load account');
        }
        current = d;
      }
    } else if (c.status === 503) {
      const r = await fetch('/api/hub/session', { cache: 'no-store', credentials: 'same-origin' });
      const s = await r.json();
      if (!r.ok) throw new Error(s.error || 'Could not verify session');
      expired = !!s.expired;
      legacyGoogle = !!s.google;
      if (s.user) {
        const o = await fetch('/api/hub/orders', { cache: 'no-store', credentials: 'same-origin' });
        const data = await o.json();
        if (!o.ok) throw new Error(data.error || 'Could not load orders');
        current = {
          onboarding: s.onboarding, expiresAt: s.expiresAt,
          user: { ...s.user, platform_admin: false },
          orders: (data.orders || []).map((x: any) => ({
            id: x.id,
            number: x.order_number,
            service: x.snapshot.product,
            status: x.status,
            created_at: x.created_at,
          })),
          unavailable: ['store'],
          services: (data.subscriptions || []).map((sub: any) => ({
            id: sub.id,
            system: 'flow',
            title: sub.snapshot.product,
            activity: sub.snapshot.activity,
            plan: sub.snapshot.period,
            status:
              sub.expires_at && sub.expires_at <= Date.now()
                ? 'expired'
                : sub.status === 'active'
                ? 'active'
                : 'pending',
            start: sub.starts_at,
            end: sub.expires_at,
            can_access: false,
            offline: true,
          })),
        };
      }
    } else if (c.status === 404) {
      // Local Next.js dev mode without Cloudflare Pages Functions: cleanly resolve as guest
      current = null;
      config = null;
    } else {
      throw new Error('Could not verify your session. Please try again.');
    }

    const snap: HubAuthSnapshot = {
      expired, legacyGoogle,
      status: current ? 'authenticated' : 'unauthenticated',
      account: current,
      config,
      error: '',
    };
    return snap;
  } catch (e) {
    const snap: HubAuthSnapshot = {
      status: 'unauthenticated',
      account: null,
      config: null,
      error: e instanceof Error ? e.message : 'Session error',
    };
    // Failed probes are retried explicitly.
    return snap;
  }
}

function resolveSessionOnce(force = false): Promise<HubAuthSnapshot> {
  if (inFlightPromise) return inFlightPromise;
  if (!force && cachedSnapshot && (!cachedSnapshot.account?.expiresAt || cachedSnapshot.account.expiresAt > Date.now())) {
    return Promise.resolve(cachedSnapshot);
  }
  const p = fetchSessionFromServer().then(snap => {
    if (inFlightPromise === p) cachedSnapshot = snap.error ? null : snap;
    return snap;
  }).finally(() => {
    if (inFlightPromise === p) inFlightPromise = null;
  });
  inFlightPromise = p;
  return p;
}

export function clearHubAuthCache() {
  cachedSnapshot = null;
  inFlightPromise = null;
}

export function HubAuthProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<HubAuthSnapshot | null>(null);
  const [error, setError] = useState('');
  const account = snapshot?.account ?? null;
  const config = snapshot?.config ?? null;
  const status = snapshot?.status ?? 'loading';
  const state = hubState(status, account?.onboarding);
  const refreshSession = useCallback(async (force = false) => {
    if (force) setSnapshot(null);
    const snap = await resolveSessionOnce(force);
    setSnapshot(snap);
    setError(snap.error);
  }, []);

  useEffect(() => {
    void refreshSession();
    const restored = (event: PageTransitionEvent) => { if (event.persisted) void refreshSession(true); };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, [refreshSession]);

  useEffect(() => {
    if (!account) return;
    const expire = () => {
      clearHubAuthCache();
      setSnapshot({status:'unauthenticated', account:null, config, error:'', expired:true, legacyGoogle:snapshot?.legacyGoogle});
    };
    const expiry = account.expiresAt;
    let timer: number | undefined;
    const check = () => {
      window.clearTimeout(timer);
      if (!expiry) return;
      if (Date.now() >= expiry) expire();
      else timer = window.setTimeout(check, Math.min(2147483647, expiry - Date.now()));
    };
    check();
    document.addEventListener('visibilitychange', check);
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('daidar-hub-session') : null;
    if (channel) channel.onmessage = () => void refreshSession(true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      channel?.close();
    };
  }, [account, config, snapshot?.legacyGoogle, refreshSession]);

  const setProgress = useCallback((onboarding: HubProgress) => {
    if (!snapshot?.account) return;
    const updated = { ...snapshot, account: { ...snapshot.account, onboarding } };
    cachedSnapshot = updated;
    setSnapshot(updated);
  }, [snapshot]);

  const logout = useCallback(async (redirectHref: string) => {
    try {
      const r = await fetch(config ? '/api/ecosystem/logout' : '/api/hub/logout', {
        method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
      if (!r.ok) throw new Error('Could not sign out');
      clearHubAuthCache();
      setSnapshot(null);
      if (typeof BroadcastChannel === 'function') {
        const channel = new BroadcastChannel('daidar-hub-session');
        channel.postMessage('logout');
        channel.close();
      }
      window.location.replace(redirectHref);
    } catch (e) { setError(e instanceof Error ? e.message : 'Sign out failed'); }
  }, [config]);

  return <HubAuthContext.Provider value={{
    status, state, account, config, error, setError, refreshSession, logout, setProgress,
    expired: !!snapshot?.expired, google: !!(config?.google || snapshot?.legacyGoogle),
  }}>{children}</HubAuthContext.Provider>;
}

export function useHubAuth(): HubAuthContextValue {
  const ctx = useContext(HubAuthContext);
  if (!ctx) {
    throw new Error('useHubAuth must be used inside <HubAuthProvider>');
  }
  return ctx;
}
