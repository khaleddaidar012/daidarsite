// Public monthly offer. This is the renewal price, never proof of a payment.
export const hubOffer = { monthlyPrice: 450, currency: 'EGP' } as const

export interface HubOffer {
  monthlyPrice: number
  currency: string
}
