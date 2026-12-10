import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { app } from '../src/index.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedDatabaseIfEmpty } from '../src/services/seedService.js';

let server;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

test.before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB();
  await seedDatabaseIfEmpty(true);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
});

test('Health check and seeded public stats work', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  const stats = await api('/api/items/stats');
  assert.equal(stats.status, 200);
  assert.ok(stats.data.totals.totalLost >= 10);
  assert.ok(stats.data.totals.totalFound >= 10);
});

test('Public found listing redacts sensitive PII and anonymous finder identity', async () => {
  const res = await api('/api/items/browse?type=found');
  assert.equal(res.status, 200);
  const anon = res.data.items.find((i) => i.isAnonymous);
  assert.ok(anon, 'Expected at least one anonymous found item');
  assert.equal(anon.finder.name, 'Anonymous Finder');
  assert.equal(anon.privateInspectionNotes, undefined);
});

test('Full end-to-end flow: login -> report lost -> AI matching -> verification without leaking private reference -> finder review -> dual handover confirmation', async () => {
  // 1. Login student, finder, admin
  const sLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'student@reclaim.ai', password: 'Password123!' },
  });
  assert.equal(sLogin.status, 200);
  const studentToken = sLogin.data.token;

  const fLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'finder@reclaim.ai', password: 'Password123!' },
  });
  assert.equal(fLogin.status, 200);
  const finderToken = fLogin.data.token;

  // 2. Submit a new Lost item matching the seeded Sony WH-1000XM5 headphones
  const createLost = await api('/api/items/lost', {
    method: 'POST',
    token: studentToken,
    body: {
      title: 'Sony WH-1000XM5 Wireless Headphones',
      category: 'Electronics',
      brand: 'Sony',
      color: 'Silver',
      description: 'Matte silver Sony WH-1000XM5 headphones inside hard zip travel case at Student Union Cafe Booth 4.',
      distinguishingFeatures: 'Braided USB-C cable inside inner mesh pouch',
      privateVerificationDetails: 'Left earcup interior has initials K.P. on foam rim',
      dateLost: new Date().toISOString(),
      approximateTime: '2:00 PM',
      location: {
        name: 'Student Union Plaza',
        building: 'Cafe Booth 4',
        coordinates: { lat: 37.4250, lng: -122.1710 },
      },
    },
  });
  assert.equal(createLost.status, 201);
  assert.ok(createLost.data.matchesCreated >= 1, 'Matchmaking Agent should match Sony headphones');
  assert.ok(createLost.data.topConfidence >= 65);

  // 3. Find the match
  const matchesRes = await api('/api/matches', { token: studentToken });
  const sonyMatch = matchesRes.data.matches.find(
    (m) => m.lostItem?.title?.includes('Sony WH-1000XM5') && m.foundItem?.title?.includes('Sony WH-1000XM5')
  );
  assert.ok(sonyMatch, 'Expected Sony match in matches list');

  // 4. Start Verification Session as claimant (verify reference answers are NOT leaked)
  const startVer = await api('/api/verifications/start', {
    method: 'POST',
    token: studentToken,
    body: { matchId: sonyMatch._id },
  });
  assert.equal(startVer.status, 201);
  const session = startVer.data.session;
  for (const q of session.questions) {
    assert.equal(q.referenceAnswer, undefined, 'Claimant must never see referenceAnswer');
  }

  // 5. Submit verification answers
  const submitVer = await api(`/api/verifications/${session._id}/submit`, {
    method: 'POST',
    token: studentToken,
    body: {
      answers: session.questions.map((q) => ({
        questionId: q._id,
        answer: 'Braided USB-C cable in mesh pouch and initials K.P. inside left earcup foam rim.',
      })),
    },
  });
  assert.equal(submitVer.status, 200);
  assert.equal(submitVer.data.session.status, 'under-review');

  // 6. Finder approves verification
  const approveVer = await api(`/api/verifications/${session._id}/review`, {
    method: 'POST',
    token: finderToken,
    body: { decision: 'approved', notes: 'Verified initials K.P.' },
  });
  assert.equal(approveVer.status, 200);
  assert.equal(approveVer.data.session.status, 'approved');

  // 7. Schedule collection and complete dual confirmation
  const casesRes = await api('/api/recovery', { token: studentToken });
  const sonyCase = casesRes.data.cases.find((c) => c.match?._id === sonyMatch._id);
  assert.ok(sonyCase);

  const sched = await api(`/api/recovery/${sonyCase._id}/schedule`, {
    method: 'POST',
    token: studentToken,
    body: { pickupPoint: 'Central Security Desk' },
  });
  assert.equal(sched.status, 200);
  assert.equal(sched.data.recoveryCase.currentStageIndex, 5);

  const confirm1 = await api(`/api/recovery/${sonyCase._id}/confirm`, {
    method: 'POST',
    token: studentToken,
  });
  assert.equal(confirm1.data.awaitingOtherParty, true);

  const confirm2 = await api(`/api/recovery/${sonyCase._id}/confirm`, {
    method: 'POST',
    token: finderToken,
  });
  assert.equal(confirm2.data.awaitingOtherParty, false);
  assert.equal(confirm2.data.recoveryCase.status, 'recovered');
  assert.equal(confirm2.data.recoveryCase.currentStageIndex, 6);
});

test('Admin endpoint enforces role-based access control', async () => {
  const sLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'student@reclaim.ai', password: 'Password123!' },
  });
  const forbidden = await api('/api/admin/overview', { token: sLogin.data.token });
  assert.equal(forbidden.status, 403);

  const aLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@reclaim.ai', password: 'Password123!' },
  });
  const ok = await api('/api/admin/overview', { token: aLogin.data.token });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.stats.totalUsers >= 4);
});

test('Auth providers endpoint and Google ID token verification guard work', async () => {
  const providers = await api('/api/auth/providers');
  assert.equal(providers.status, 200);
  assert.equal(typeof providers.data.googleEnabled, 'boolean');

  const badGoogle = await api('/api/auth/google', {
    method: 'POST',
    body: { idToken: 'invalid-token' },
  });
  assert.equal(badGoogle.status, 401);
});
