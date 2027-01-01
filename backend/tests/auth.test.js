const request = require('supertest');
const { startTestDB, clearTestDB, stopTestDB, seedTestFixtures } = require('./testSetup');
const app = require('../app');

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

describe('Authentication & Authorization API', () => {
  test('allows valid staff login and returns token without password hash', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@fittrack.test', password: 'Password123!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('admin@fittrack.test');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('rejects invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@fittrack.test', password: 'WrongPassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('rejects inactive staff accounts', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'inactive@fittrack.test', password: 'Password123!' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/members');
    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me returns authenticated user details', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('staff');
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('prevents staff role from executing admin-only operations', async () => {
    const staffListRes = await request(app)
      .get('/api/staff')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(staffListRes.status).toBe(403);

    const createPlanRes = await request(app)
      .post('/api/plans')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ name: 'VIP', durationDays: 60, price: 4000 });
    expect(createPlanRes.status).toBe(403);

    const loyaltyUpdateRes = await request(app)
      .put('/api/loyalty/settings')
      .set('Authorization', `Bearer ${fixtures.staffToken}`)
      .send({ visitPoints: 25 });
    expect(loyaltyUpdateRes.status).toBe(403);
  });

  test('GET /api/health returns database status without exposing secrets', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.database).toBe('connected');
    expect(res.body.data.mongoUri).toBeUndefined();
    expect(res.body.data.jwtSecret).toBeUndefined();
  });

  test('POST /api/auth/logout succeeds for authenticated user', async () => {
    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${fixtures.staffToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
