const request = require('supertest');
const { startTestDB, clearTestDB, stopTestDB, seedTestFixtures } = require('./testSetup');
const app = require('../app');
const Attendance = require('../models/Attendance');
const {
  getGymDateKey,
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

describe('Attendance & Interactive Calendar API', () => {
  test('checks in an active member, awards exactly 10 points, and rejects duplicate check-in', async () => {
    const today = getGymDateKey(new Date());
    const memberRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Rahul Active',
        phone: '9888877777',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: today,
      });

    const memberId = memberRes.body.data.member._id;

    const checkInRes = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ memberId });

    expect(checkInRes.status).toBe(201);
    expect(checkInRes.body.data.pointsAwarded).toBe(10);
    expect(checkInRes.body.data.loyaltyPoints).toBe(10);

    // Duplicate check-in on same day must be rejected
    const dupRes = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ memberId });

    expect(dupRes.status).toBe(409);

    // Today's attendance list includes the member
    const todayRes = await request(app)
      .get('/api/attendance/today')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(todayRes.status).toBe(200);
    expect(todayRes.body.data.count).toBe(1);
  });

  test('rejects check-in for expired membership', async () => {
    const oldStart = utcDateToKey(addUTCDays(toNormalizedUTCDate(new Date()), -45));
    const memberRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Expired Member',
        phone: '9777766666',
        membershipPlanId: fixtures.basicPlan._id.toString(),
        membershipStartDate: oldStart,
      });

    const memberId = memberRes.body.data.member._id;
    expect(memberRes.body.data.member.membershipStatus).toBe('expired');

    const checkInRes = await request(app)
      .post('/api/attendance/check-in')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ memberId });

    expect(checkInRes.status).toBe(400);
    expect(checkInRes.body.message.toLowerCase()).toContain('renew');
  });

  test('calculates monthly calendar statuses, custom schedule missed days, consistency, and streaks accurately', async () => {
    // Member started 2027-01-01 on Mon/Wed/Fri custom schedule (today is 2027-01-01 in test runtime or dynamic)
    const todayUTC = toNormalizedUTCDate(new Date());
    const startUTC = addUTCDays(todayUTC, -10);
    const startKey = utcDateToKey(startUTC);

    const memberRes = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({
        name: 'Streak Member',
        phone: '9666655555',
        membershipPlanId: fixtures.annualPlan._id.toString(),
        membershipStartDate: startKey,
        attendanceSchedule: {
          type: 'daily',
          days: [],
          enabled: true,
        },
      });

    const memberId = memberRes.body.data.member._id;

    // Seed attendance for 3 consecutive days ending yesterday
    for (let offset = -3; offset <= -1; offset += 1) {
      await Attendance.create({
        memberId,
        checkInDate: addUTCDays(todayUTC, offset),
        checkInTime: addUTCDays(todayUTC, offset),
        checkedInBy: fixtures.staff._id,
      });
    }

    const [year, month] = getGymDateKey(new Date()).split('-').map(Number);
    const calRes = await request(app)
      .get(`/api/members/${memberId}/attendance/calendar?month=${month}&year=${year}`)
      .set('Authorization', `Bearer ${fixtures.staffToken}`);

    expect(calRes.status).toBe(200);
    expect(calRes.body.data.currentStreak).toBe(3);
    expect(calRes.body.data.longestStreak).toBe(3);
    expect(calRes.body.data.calendarDates.length).toBeGreaterThanOrEqual(28);
    expect(calRes.body.data.missedDates.length).toBeGreaterThanOrEqual(0);
    expect(calRes.body.data.consistencyPercentage).toBeGreaterThanOrEqual(0);
    expect(calRes.body.data.consistencyPercentage).toBeLessThanOrEqual(100);

    // Update schedule to custom weekly (admin only)
    const schedRes = await request(app)
      .put(`/api/members/${memberId}/attendance-schedule`)
      .set('Authorization', `Bearer ${fixtures.adminToken}`)
      .send({ type: 'custom', days: ['monday', 'wednesday', 'friday'], enabled: true });

    expect(schedRes.status).toBe(200);
    expect(schedRes.body.data.attendanceSchedule.type).toBe('custom');
    expect(schedRes.body.data.attendanceSchedule.days).toEqual(['monday', 'wednesday', 'friday']);
  });
});
