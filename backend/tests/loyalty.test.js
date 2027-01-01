const request = require('supertest');
const { startTestDB, clearTestDB, stopTestDB, seedTestFixtures } = require('./testSetup');
const app = require('../app');
const { getGymDateKey } = require('../utils/calculateExpiry');

let fixtures;

beforeAll(async () => {
  await startTestDB();
});

beforeEach(async () => {
  await clearTestDB();
  fixtures = await seedTestFixtures();
});

afterAll(async () => {
  await stopTestDB();
});

describe('Loyalty & Referrals API', () => {
  test('awards referral points once when referred member activates a paid membership', async () => {
    const today = getGymDateKey(new Date());

    // Amit registers
    const amitRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Amit Referrer',
        phone: '9222211111',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
      });
    const amitId = amitRes.body.data.member._id;

    // Rahul registers referred by Amit on a paid plan
    const rahulRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Rahul Referred',
        phone: '9111100000',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
        referredBy: amitId,
      });
    const rahulId = rahulRes.body.data.member._id;

    expect(rahulRes.status).toBe(201);
    expect(rahulRes.body.data.referral.status).toBe('rewarded');

    // Verify Amit got 100 points and transaction recorded
    const amitLoyalty = await request(app)
      .get(`/api/members/${amitId}/loyalty`)
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(amitLoyalty.body.data.breakdown.currentPoints).toBe(100);
    expect(amitLoyalty.body.data.breakdown.referralPoints).toBe(100);

    // Duplicate referral attempt must be rejected
    const dupRef = await request(app)
      .post('/api/referrals')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ referrerId: amitId, referredMemberId: rahulId });
    expect(dupRef.status).toBe(409);

    // Self-referral attempt must be rejected
    const selfRef = await request(app)
      .post('/api/referrals')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ referrerId: amitId, referredMemberId: amitId });
    expect(selfRef.status).toBe(400);
  });

  test('admin can manually adjust loyalty points and cannot drive balance negative', async () => {
    const today = getGymDateKey(new Date());
    const memberRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Loyalty Member',
        phone: '9888112233',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
      });
    const memberId = memberRes.body.data.member._id;

    // Staff cannot adjust
    const staffAdj = await request(app)
      .post('/api/loyalty/adjust')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ memberId, points: 40, description: 'Bonus' });
    expect(staffAdj.status).toBe(403);

    // Admin adds 40
    const addRes = await request(app)
      .post('/api/loyalty/adjust')
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ memberId, points: 40, description: 'Challenge winner', idempotencyKey: 'adj-1' });
    expect(addRes.status).toBe(201);
    expect(addRes.body.data.loyaltyPoints).toBe(40);

    // Duplicate idempotency key rejected
    const dupAdj = await request(app)
      .post('/api/loyalty/adjust')
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ memberId, points: 40, description: 'Challenge winner', idempotencyKey: 'adj-1' });
    expect(dupAdj.status).toBe(409);

    // Deduction larger than balance rejected
    const overDeduct = await request(app)
      .post('/api/loyalty/adjust')
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ memberId, points: -100, description: 'Too large deduction' });
    expect(overDeduct.status).toBe(400);

    // Valid deduction succeeds
    const deductRes = await request(app)
      .post('/api/loyalty/adjust')
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ memberId, points: -15, description: 'Merchandise redemption' });
    expect(deductRes.status).toBe(201);
    expect(deductRes.body.data.loyaltyPoints).toBe(25);
  });

  test('dashboard overview reflects live database records', async () => {
    const today = getGymDateKey(new Date());
    const memberRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Dash Member',
        phone: '9777112233',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
      });

    await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ memberId: memberRes.body.data.member._id });

    const overviewRes = await request(app)
      .get('/api/dashboard/overview')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.data.totalMembers).toBe(1);
    expect(overviewRes.body.data.todayCheckIns).toBe(1);
    expect(overviewRes.body.data.totalLoyaltyPointsIssued).toBe(10);
  });
});
