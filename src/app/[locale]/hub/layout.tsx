import React from 'react';
import { HubAuthProvider } from '@/components/providers/HubAuthProvider';

export default function HubLayout({ children }: { children: React.ReactNode }) {
  return <HubAuthProvider>{children}</HubAuthProvider>;
}
