// Partner links and merchant-to-merchant (MTR-) invitations are separate programs.
export function partnerReferralCode(raw: string | null): string {
  const code = raw?.trim().toUpperCase() || '';
  return /^DP-[A-Z0-9]{6}$/.test(code) ? code : '';
}
