export const activities = ['shop', 'store', 'company', 'provider', 'marketer', 'explore'] as const
export const goals = ['stores', 'systems', 'crm', 'ads', 'social', 'tools', 'partners', 'services'] as const
export type Goal = typeof goals[number]
export type Activity = typeof activities[number]
export interface HubProgress {
  step: number
  activity: Activity | ''
  goals: Goal[]
  destination: string | null
  paused: boolean
  completed: boolean
  revision: number
  verified: boolean
  canVerify: boolean
}
export type HubState = 'AUTH_LOADING' | 'GUEST' | 'AUTHENTICATED' | 'ONBOARDING_REQUIRED' | 'ONBOARDING_IN_PROGRESS' | 'ONBOARDING_COMPLETED'
export function hubState(status: string, progress?: HubProgress | null): HubState {
  if (status === 'loading') return 'AUTH_LOADING'
  if (status !== 'authenticated') return 'GUEST'
  if (!progress || progress.paused) return 'AUTHENTICATED'
  if (progress.completed) return 'ONBOARDING_COMPLETED'
  return progress.step === 1 ? 'ONBOARDING_REQUIRED' : 'ONBOARDING_IN_PROGRESS'
}
