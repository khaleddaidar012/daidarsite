export interface HubBusiness {
  companyName: string
  multiBranch: boolean
  revision: number
}

export function companyName(value: unknown): string {
  if (typeof value !== 'string' || value.length > 120 || /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(value)) return ''
  const name = value.normalize('NFC').trim().replace(/\s+/g, ' ')
  return /[\p{L}\p{N}]/u.test(name) ? name : ''
}
