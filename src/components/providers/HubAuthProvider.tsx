'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { HubAccountService } from '@/components/ecosystem/HubAuthHome';

export type HubAuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface HubAccountUser {
  id: string;
  name: string;
  email: string;
  platform_admin: boolean;
}

export interface HubAccountData {
  hub_link_required?: boolean;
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
  status: Exclude<HubAuthStatus, 'loading'>;
  account: HubAccountData | null;
  config: HubEcosystemConfig | null;
  error: string;
}

interface HubAuthContextValue {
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
    let current: HubAccountData | null = null;
    let config: HubEcosystemConfig | null = null;

    if (c.ok) {
      config = await c.json();
      const r = await fetch('/api/ecosystem/customer', { cache: 'no-store', credentials: 'same-origin' });
      if (r.status !== 401) {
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
      if (s.user) {
        const o = await fetch('/api/hub/orders', { cache: 'no-store', credentials: 'same-origin' });
        const data = await o.json();
        if (!o.ok) throw new Error(data.error || 'Could not load orders');
        current = {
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
      status: current ? 'authenticated' : 'unauthenticated',
      account: current,
      config,
      error: '',
    };
    cachedSnapshot = snap;
    return snap;
  } catch (e) {
    const snap: HubAuthSnapshot = {
      status: 'unauthenticated',
      account: null,
      config: null,
      error: e instanceof Error ? e.message : 'Session error',
    };
    // Do not cache transient failures so Retry works cleanly
    cachedSnapshot = null;
    return snap;
  }
}

function resolveSessionOnce(force = false): Promise<HubAuthSnapshot> {
  if (!force && cachedSnapshot) {
    return Promise.resolve(cachedSnapshot);
  }
  if (!force && inFlightPromise) {
    return inFlightPromise;
  }
  const p = fetchSessionFromServer().finally(() => {
    if (inFlightPromise === p) {
      inFlightPromise = null;
    }
  });
  inFlightPromise = p;
  return p;
}

export function clearHubAuthCache() {
  cachedSnapshot = null;
  inFlightPromise = null;
}

export function HubAuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<HubAuthStatus>(() =>
    cachedSnapshot ? cachedSnapshot.status : 'loading'
  );
  const [account, setAccount] = useState<HubAccountData | null>(() =>
    cachedSnapshot ? cachedSnapshot.account : null
  );
  const [config, setConfig] = useState<HubEcosystemConfig | null>(() =>
    cachedSnapshot ? cachedSnapshot.config : null
  );
  const [error, setError] = useState<string>(() => (cachedSnapshot ? cachedSnapshot.error : ''));

  const refreshSession = useCallback(async (force = false) => {
    if (force) {
      setStatus('loading');
      setError('');
    }
    const snap = await resolveSessionOnce(force);
    setStatus(snap.status);
    setAccount(snap.account);
    setConfig(snap.config);
    setError(snap.error);
    if (
      snap.account &&
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('ecosystem_resume')
    ) {
      window.location.assign('/api/ecosystem/continue');
    }
  }, []);

  useEffect(() => {
    let active = true;
    resolveSessionOnce(false).then((snap) => {
      if (!active) return;
      setStatus(snap.status);
      setAccount(snap.account);
      setConfig(snap.config);
      setError(snap.error);
      if (
        snap.account &&
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).has('ecosystem_resume')
      ) {
        window.location.assign('/api/ecosystem/continue');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(
    async (redirectHref: string) => {
      try {
        const endpoint = config ? '/api/ecosystem/logout' : '/api/hub/logout';
        const r = await fetch(endpoint, {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        if (!r.ok) {
          throw new Error('Could not sign out');
        }
        clearHubAuthCache();
        setAccount(null);
        setStatus('unauthenticated');
        setError('');
        window.location.assign(redirectHref);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Sign out failed');
      }
    },
    [config]
  );

  return (
    <HubAuthContext.Provider
      value={{ status, account, config, error, setError, refreshSession, logout }}
    >
      {children}
    </HubAuthContext.Provider>
  );
}

export function useHubAuth(): HubAuthContextValue {
  const ctx = useContext(HubAuthContext);
  if (!ctx) {
    throw new Error('useHubAuth must be used inside <HubAuthProvider>');
  }
  return ctx;
}
