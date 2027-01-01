const request = require('supertest');
const { startTestDB, clearTestDB, stopTestDB, seedTestFixtures } = require('./testSetup');
const app = require('../app');
const {
  toNormalizedUTCDate,
  addUTCDays,
  utcDateToKey,
} = require('../utils/calculateExpiry');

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

describe('Memberships & Plans API', () => {
  test('admin can create and update plans, preserving historical snapshots on renewals', async () => {
    const createPlanRes = await request(app)
      .post('/api/plans')
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ name: 'Quarterly', description: '90 day plan', durationDays: 90, price: 3500 });

    expect(createPlanRes.status).toBe(201);
    const planId = createPlanRes.body.data.plan._id;

    const today = utcDateToKey(toNormalizedUTCDate(new Date()));
    const memberRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Snapshot Member',
        phone: '9555544444',
        membershipPlanId: planId,
        membershipStartDate: today,
      });

    const memberId = memberRes.body.data.member._id;

    // Update plan price
    const updatePlanRes = await request(app)
      .put(`/api/plans/${planId}`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ price: 4200 });
    expect(updatePlanRes.status).toBe(200);

    // Original membership history must retain price 3500
    const detailRes = await request(app)
      .get(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(detailRes.body.data.membershipHistory[0].price).toBe(3500);
  });

  test('renews an unexpired membership starting after current expiry and awards 50 loyalty points', async () => {
    const startKey = utcDateToKey(addUTCDays(toNormalizedUTCDate(new Date()), -25));
    const memberRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Renew Member',
        phone: '9444433333',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: startKey,
      });

    const memberId = memberRes.body.data.member._id;
    const oldExpiry = memberRes.body.data.member.membershipExpiryDate;
    expect(memberRes.body.data.member.membershipStatus).toBe('expiring_soon');

    // Should appear in expiring memberships endpoint
    const expiringRes = await request(app)
      .get('/api/memberships/expiring')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(expiringRes.status).toBe(200);
    expect(expiringRes.body.data.members.some((m) => m._id === memberId)).toBe(true);

    // Renew
    const renewRes = await request(app)
      .post(`/api/memberships/${memberId}/renew`)
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ planId: fixtures.basicPlan._id.toString() });

    expect(renewRes.status).toBe(201);
    expect(renewRes.body.data.pointsAwarded).toBe(50);
    expect(renewRes.body.data.member.loyaltyPoints).toBe(50);
    expect(new Date(renewRes.body.data.membership.startDate).getTime()).toBeGreaterThan(
      new Date(oldExpiry).getTime()
    );

    // Membership history preserves both initial and renewal records
    const detailRes = await request(app)
      .get(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(detailRes.body.data.membershipHistory).toHaveLength(2);
  });

  test('lists expired memberships accurately', async () => {
    const startKey = utcDateToKey(addUTCDays(toNormalizedUTCDate(new Date()), -60));
    await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Past Member',
        phone: '9333322222',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: startKey,
      });

    const expiredRes = await request(app)
      .get('/api/memberships/expired')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(expiredRes.status).toBe(200);
    expect(expiredRes.body.data.members).toHaveLength(1);
    expect(expiredRes.body.data.members[0].name).toBe('Past Member');
  });
});
