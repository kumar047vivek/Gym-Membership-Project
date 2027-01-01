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

describe('Member Management API', () => {
  test('registers a member, generates memberCode, and calculates expiry date', async () => {
    const today = getGymDateKey(new Date());
    const res = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Amit Sharma',
        phone: '9876543210',
        email: 'amit@example.com',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
        attendanceSchedule: { type: 'daily', days: [], enabled: true },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.member.memberCode).toBe('FT-0001');
    expect(res.body.data.member.membershipStatus).toBe('active');
    expect(res.body.data.member.loyaltyPoints).toBe(0);
  });

  test('rejects duplicate phone numbers', async () => {
    const today = getGymDateKey(new Date());
    await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Member One',
        phone: '9999988888',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
      });

    const dupRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Member Two',
        phone: '9999988888',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
      });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.success).toBe(false);
  });

  test('searches, filters, and updates members', async () => {
    const today = getGymDateKey(new Date());
    const created = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Priya Verma',
        phone: '9123456789',
        email: 'priya@example.com',
        membershipPlanId: fixtures.annualPlan._id.toString(),
        membershipStartDate: today,
      });

    const memberId = created.body.data.member._id;

    const searchRes = await request(app)
      .get('/api/members?search=Priya')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.members).toHaveLength(1);

    const updateRes = await request(app)
      .put(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ address: 'MG Road, Bengaluru' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.member.address).toBe('MG Road, Bengaluru');
  });

  test('prevents staff from deleting members but allows admin', async () => {
    const today = getGymDateKey(new Date());
    const created = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Delete Target',
        phone: '9000011111',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
      });

    const memberId = created.body.data.member._id;

    const staffDelete = await request(app)
      .delete(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(staffDelete.status).toBe(403);

    const adminDelete = await request(app)
      .delete(`/api/members/${memberId}`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`);
    expect(adminDelete.status).toBe(200);
  });

  test('rejects invalid MongoDB ObjectIds gracefully', async () => {
    const res = await request(app)
      .get('/api/members/not-a-valid-id')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
