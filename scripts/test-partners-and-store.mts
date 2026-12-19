import assert from 'node:assert/strict';

// 1. Product Badges (Task 81)
import {
  parseProductBadgeInput,
  resolveEffectiveProductBadge,
  isDailyBadgeExpired,
} from '../shared/product-badges.ts';

// 2. Partner Levels Validation & Matching (LEVEL-003..016)
import {
  DEFAULT_PARTNER_LEVELS,
  PARTNER_COMMISSION_MIN,
  PARTNER_COMMISSION_MAX,
} from '../shared/partners-types.ts';
import {
  matchLevelForCount,
  validatePartnerLevelsDraft,
  validatePartnerVerificationInput,
} from '../functions/lib/partners-levels.ts';
import {
  normalizeReferralCode,
  REFERRAL_TARGET_COUNT,
  REFERRAL_GIFT_DAYS,
} from '../matjari/lib/referrals.ts';

// --- Task 81 assertions ---
assert.deepEqual(parseProductBadgeInput('offer'), { valid: true, badge: 'offer' });
assert.deepEqual(parseProductBadgeInput('available_today'), { valid: true, badge: 'available_today' });
assert.deepEqual(parseProductBadgeInput('preorder'), { valid: true, badge: 'preorder' });
assert.deepEqual(parseProductBadgeInput(''), { valid: true, badge: null });
assert.deepEqual(parseProductBadgeInput(null), { valid: true, badge: null });
assert.equal(parseProductBadgeInput('fake_discount').valid, false, 'Must reject unknown badge IDs');

assert.equal(resolveEffectiveProductBadge('available_today', '2026-12-19', '2026-12-19'), 'available_today');
assert.equal(resolveEffectiveProductBadge('available_today', '2026-12-18', '2026-12-19'), null, 'Daily badge must expire on next Cairo calendar day');
assert.equal(isDailyBadgeExpired('available_today', '2026-12-18', '2026-12-19'), true);
assert.equal(resolveEffectiveProductBadge('offer', null, '2026-12-19'), 'offer');
assert.equal(resolveEffectiveProductBadge('preorder', null, '2026-12-19'), 'preorder');

// --- Task 80 assertions ---
assert.equal(REFERRAL_TARGET_COUNT, 5);
assert.equal(REFERRAL_GIFT_DAYS, 30);
assert.equal(normalizeReferralCode('  mtr-ab12cd  '), 'MTR-AB12CD');

// --- Daidar Partners Levels assertions ---
assert.equal(DEFAULT_PARTNER_LEVELS.length, 5);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 0).commission_rate, 20);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 9).level_number, 1);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 10).level_number, 2);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 10).commission_rate, 22.5);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 24).level_number, 2);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 25).level_number, 3);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 25).commission_rate, 25);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 49).level_number, 3);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 50).level_number, 4);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 50).commission_rate, 27.5);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 99).level_number, 4);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 100).level_number, 5);
assert.equal(matchLevelForCount(DEFAULT_PARTNER_LEVELS, 100).commission_rate, 30);

assert.equal(validatePartnerLevelsDraft(DEFAULT_PARTNER_LEVELS).valid, true);
const outOfBounds = DEFAULT_PARTNER_LEVELS.map((l, i) => (i === 4 ? { ...l, commission_rate: PARTNER_COMMISSION_MAX + 5 } : l));
assert.equal(validatePartnerLevelsDraft(outOfBounds).valid, false, 'Must reject commission above 30%');
const belowMin = DEFAULT_PARTNER_LEVELS.map((l, i) => (i === 0 ? { ...l, commission_rate: PARTNER_COMMISSION_MIN - 5 } : l));
assert.equal(validatePartnerLevelsDraft(belowMin).valid, false, 'Must reject commission below 20%');
const overlapping = DEFAULT_PARTNER_LEVELS.map((l, i) => (i === 2 ? { ...l, min_qualified_customers: 10 } : l));
assert.equal(validatePartnerLevelsDraft(overlapping).valid, false, 'Must reject overlapping thresholds');

// --- Partner KYC Verification Validator assertions ---
assert.equal(
  validatePartnerVerificationInput({
    full_name: 'أحمد محمد علي',
    phone: '01012345678',
    country: 'EG',
    city: 'دمياط',
    national_id_number: '29901011234567',
    id_front_file_id: 'pvf-abc123456789',
    payout_method: 'instapay',
    payout_account: 'ahmed@instapay',
    marketing_channels: 'facebook, whatsapp',
  }).valid,
  true,
  'Valid KYC payload must pass'
);
assert.equal(
  validatePartnerVerificationInput({
    full_name: 'أحمد محمد علي',
    phone: '01012345678',
    country: 'EG',
    city: 'دمياط',
    national_id_number: '29901011234567',
    id_front_file_id: '',
    payout_method: 'instapay',
    payout_account: 'ahmed@instapay',
    marketing_channels: 'facebook',
  }).valid,
  false,
  'Missing ID front photo must be rejected'
);
assert.equal(
  validatePartnerVerificationInput({
    full_name: 'أحمد محمد علي',
    phone: '01012345678',
    country: 'EG',
    city: 'دمياط',
    national_id_number: '29901011234567',
    id_front_file_id: 'pvf-abc123456789',
    payout_method: 'crypto_scam',
    payout_account: 'wallet',
    marketing_channels: 'facebook',
  }).valid,
  false,
  'Unsupported payout method must be rejected'
);

console.log('ALL_TESTS_PASSED: Task 81 badges, Task 80 referrals, Daidar Partners 5-level thresholds & KYC verification verified!');
