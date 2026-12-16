import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { generateFallbackRoadmap } from '../services/fallbackService.js';
import { fork } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Roadmap from '../models/Roadmap.js';
import Progress from '../models/Progress.js';

const dbName = 'skillpath_test_' + randomUUID().replaceAll('-', '');
const uri = 'mongodb://127.0.0.1:27019/' + dbName;
const jwtSecret = randomUUID();
const password = 'Practice-account-123';
const client = 'http://localhost:5173';
let server, directory, base, learner, cookie, adminCookie;
let output = '';

async function request(path, { method = 'GET', body, session, origin = base } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (session) headers.Cookie = session;
  const response = await fetch(origin + path, {
    method, headers, body: JSON.stringify(body), signal: AbortSignal.timeout(10000)
  });
  const payload = await response.text();
  return { status: response.status, body: payload ? JSON.parse(payload) : null, headers: response.headers };
}
async function expectStatus(path, options, expected = 200) {
  const result = await request(path, options);
  assert.equal(result.status, expected, (options?.method ?? 'GET') + ' ' + path.split('/').slice(0, 3).join('/') + ' returned ' + result.status);
  return result;
}
const post = (path, body, session, status) => expectStatus(path, { method: 'POST', body, session }, status);
const get = (path, session = cookie) => expectStatus(path, { session });
async function seedAccount(email, role = 'user') {
  return User.create({ name: 'QA Learner', email, password, role, emailVerified: true });
}
async function signIn(email) {
  const result = await post('/auth/login', { email, password });
  const header = result.headers.get('set-cookie');
  assert.ok(header?.startsWith('jwt=') && header.includes('HttpOnly'), 'Expected an HTTP-only session cookie');
  return header.split(';')[0];
}
async function emailLink(route, start) {
  for (let i = 0; i < 100; i++) {
    const url = output.slice(start).match(/http:\/\/[^\s]+/g)?.find(value => new URL(value).pathname.startsWith('/' + route + '/'));
    if (url) {
      const link = new URL(url);
      assert.equal(link.origin, client);
      return link.pathname;
    }
    await pause(50);
  }
  assert.fail('Development email did not include the expected ' + route + ' link');
}
before(async () => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  directory = await mkdtemp(join(tmpdir(), 'skillpath-qa-'));
  server = fork(new URL('./local-server.mjs', import.meta.url), [], {
    cwd: directory, silent: true, execArgv: [],
    env: { SystemRoot: process.env.SystemRoot, NODE_ENV: 'development', MONGO_URI: uri,
           JWT_SECRET: jwtSecret, CLIENT_URL: client }
  });
  server.stdout.on('data', chunk => { output += chunk.toString(); });
  server.stderr.resume();
  const [message] = await Promise.race([
    once(server, 'message', { signal: AbortSignal.timeout(10000) }),
    once(server, 'exit').then(([code]) => { throw new Error('Local API exited with code ' + code); })
  ]);
  base = 'http://127.0.0.1:' + message.port + '/api';
  learner = await seedAccount('learner@example.test');
  await seedAccount('admin@example.test', 'admin');
  cookie = await signIn(learner.email);
  adminCookie = await signIn('admin@example.test');
});
after(async () => {
  try {
    if (server && server.exitCode === null && server.signalCode === null) {
      const stopped = once(server, 'exit');
      server.kill();
      await stopped;
    }
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
    if (directory) await rm(directory, { recursive: true, force: true });
  }
});

async function roadmap() {
  const record = await Roadmap.create({
    user: learner._id, goal: 'Web development', level: 'beginner',
    steps: [1, 2, 3, 4].map(stepNumber => ({ stepNumber, title: 'Topic ' + stepNumber, description: 'Practice', duration: '1 day' }))
  });
  await Progress.create({ user: learner._id, roadmap: record._id });
  return record.id;
}
const mark = (id, stepNumber, completed = true) => expectStatus('/progress/step', {
  method: 'PUT', session: cookie, body: { roadmapId: id, stepNumber, completed }
});
const progress = async id => (await get('/progress/' + id)).body.progress;

test('API-01 | Health responds', async () => {
  assert.equal((await expectStatus('/health', {})).body.status, 'ok');
});
test('AUTH-01 | An anonymous visitor is asked to sign in', async () => {
  await expectStatus('/auth/me', {}, 401);
});
test('AUTH-02 | Registration, email verification and sign-in', async () => {
  const email = 'new@example.test';
  const start = output.length;
  await post('/auth/register', { name: 'New Learner', email, password }, undefined, 201);
  await post('/auth/login', { email, password }, undefined, 403);
  const link = await emailLink('verify-email', start);
  await post('/auth' + link, {});
  const session = await signIn(email);
  assert.equal((await get('/auth/me', session)).body.user.email, email);
});
test('AUTH-03 | A password reset replaces the old password', async () => {
  const email = 'reset@example.test';
  await seedAccount(email);
  const start = output.length;
  await post('/auth/forgot-password', { email });
  const link = await emailLink('reset-password', start);
  const replacement = 'Replacement-example-456';
  await post('/auth' + link, { password: replacement });
  await post('/auth/login', { email, password }, undefined, 401);
  const result = await post('/auth/login', { email, password: replacement });
  assert.equal(result.body.user.email, email);
  assert.ok(result.headers.get('set-cookie')?.startsWith('jwt='));
});
test('AUTH-04 | Logout instructs the browser to clear its cookie', async () => {
  const result = await post('/auth/logout', {}, cookie);
  const clearance = result.headers.get('set-cookie');
  assert.match(clearance, /^jwt=;/);
  assert.ok(/max-age=0/i.test(clearance) || Date.parse(clearance.match(/expires=([^;]+)/i)?.[1]) < Date.now());
});
test('GOAL-01 | Goal creation links its roadmap and initial progress', async () => {
  const result = await post('/profiles', { learningGoal: 'Web development', currentLevel: 'beginner', weeklyHours: 5 }, cookie, 201);
  const { profile, roadmap, progress: initial } = result.body;
  assert.equal(roadmap.profile, profile._id);
  assert.ok(roadmap.steps.length > 0);
  assert.equal(initial.roadmap, roadmap._id);
  assert.equal((await progress(roadmap._id)).percentComplete, 0);
  assert.ok((await get('/profiles')).body.profiles.some(item => item._id === profile._id));
});
test('PROG-01 | Completion, repeated completion and undo persist', async () => {
  const id = await roadmap();
  await mark(id, 1);
  await mark(id, 1);
  const first = await progress(id);
  assert.deepEqual(first.completedSteps, [1]);
  assert.equal(first.percentComplete, 25);
  await mark(id, 1, false);
  const undone = await progress(id);
  assert.deepEqual(undone.completedSteps, []);
  assert.equal(undone.percentComplete, 0);
});
test('PROG-02 | Each goal keeps its own progress', async () => {
  const a = await roadmap(), b = await roadmap();
  await mark(a, 2);
  assert.deepEqual((await progress(a)).completedSteps, [2]);
  assert.deepEqual((await progress(b)).completedSteps, []);
});
test('PROG-03 | SP-010 | Two simultaneous completions persist at 50 percent', async () => {
  for (let attempt = 0; attempt < 8; attempt++) {
    const id = await roadmap();
    await Promise.all([mark(id, 1), mark(id, 2)]);
    const saved = await progress(id);
    assert.deepEqual(saved.completedSteps.sort(), [1, 2]);
    assert.equal(saved.percentComplete, 50);
  }
});
test('PROG-04 | SP-015 | First completion starts a one-day streak', async () => {
  const id = await roadmap();
  await mark(id, 1);
  assert.equal((await progress(id)).streak, 1);
});
test('CHAT-01 | A conversation preserves the message and reply', async () => {
  const message = 'How should I practice CSS?';
  const { sessionId, reply } = (await post('/chat', { message }, cookie)).body;
  assert.ok(reply?.trim());
  const { session } = (await get('/chat/history/' + sessionId)).body;
  assert.deepEqual(session.messages.slice(-2).map(m => [m.role, m.content]), [['user', message], ['assistant', reply]]);
  assert.ok((await get('/chat/history')).body.sessions.some(s => s.sessionId === sessionId));
});
test('PROJ-01 | A saved project appears in the learner’s list', async () => {
  const idea = { title: 'Practice timer', description: 'A timer for focused study', difficulty: 'beginner' };
  const { project } = (await post('/projects/save', idea, cookie, 201)).body;
  assert.ok((await get('/projects/saved')).body.projects.some(p => p._id === project._id && p.title === idea.title));
});
test('PROJ-02 | SP-031 | Saving the same idea twice produces one bookmark', async () => {
  const idea = { title: 'QA flashcards', description: 'Practice vocabulary' };
  await post('/projects/save', idea, cookie, 201);
  const second = await request('/projects/save', { method: 'POST', body: idea, session: cookie });
  assert.ok([200, 201, 204, 409].includes(second.status));
  assert.equal((await get('/projects/saved')).body.projects.filter(p => p.title === idea.title).length, 1);
});
test('ADMIN-01 | Only the admin fixture can read admin statistics', async () => {
  await expectStatus('/admin/stats', { session: cookie }, 403);
  assert.ok((await get('/admin/stats', adminCookie)).body.stats.totalUsers >= 2);
});
const addResource = async title => (await post('/admin/resources', {
  title, url: 'https://developer.mozilla.org/', type: 'documentation', topic: 'Web', description: 'Original note'
}, adminCookie, 201)).body.resource;
test('RES-01 | Admin edits and removes a resource and learners see the changes', async () => {
  const item = await addResource('QA Web guide');
  const path = '/admin/resources/' + item._id;
  await expectStatus(path, { method: 'PUT', session: adminCookie, body: { title: 'QA Updated Guide' } });
  const query = '/resources?type=documentation&search=Updated';
  assert.ok((await get(query)).body.resources.some(r => r._id === item._id && r.title === 'QA Updated Guide'));
  assert.ok(!(await get('/resources?type=video')).body.resources.some(r => r._id === item._id));
  await expectStatus(path, { method: 'DELETE', session: adminCookie });
  assert.ok(!(await get(query)).body.resources.some(r => r._id === item._id));
});
test('RES-02 | SP-037 | Clearing a resource description persists', async () => {
  const item = await addResource('Editable QA description');
  await expectStatus('/admin/resources/' + item._id, { method: 'PUT', session: adminCookie, body: { description: '' } });
  const saved = (await get('/resources')).body.resources.find(r => r._id === item._id);
  assert.ok(saved);
  assert.equal(saved.description ?? '', '');
});

test('QA-04 | Only real steps count, including on previously inconsistent records', async () => {
  const id = await roadmap();
  for (const stepNumber of [0, 5, 1.5, '1']) {
    await expectStatus('/progress/step', {
      method: 'PUT', session: cookie, body: { roadmapId: id, stepNumber, completed: true }
    }, 400);
  }
  await Progress.updateOne({ roadmap: id }, { completedSteps: [1, 1, 5], percentComplete: 125 });
  assert.equal((await progress(id)).percentComplete, 25);
  await mark(id, 2);
  const saved = await Progress.findOne({ roadmap: id });
  assert.deepEqual([...saved.completedSteps], [1, 2]);
  assert.equal(saved.percentComplete, 50);
});

test('QA-11, QA-36 | A password typo keeps the signed-in account and join date', async () => {
  await expectStatus('/users/password', {
    method: 'PUT', session: cookie, body: { currentPassword: 'typo', newPassword: randomUUID() }
  }, 400);
  assert.equal((await get('/auth/me')).body.user.createdAt, learner.createdAt.toISOString());
});

test('QA-18 | Deleted goals cannot be regenerated', async () => {
  const id = await roadmap();
  await expectStatus('/roadmaps/' + id, { method: 'DELETE', session: cookie });
  const count = await Roadmap.countDocuments({ user: learner.id });
  await post('/roadmaps/regenerate', { roadmapId: id, goal: 'Web Development', level: 'beginner' }, cookie, 404);
  assert.equal(await Roadmap.countDocuments({ user: learner.id }), count);
});

test('QA-19 | Concurrent and repeated submissions create one linked goal', async () => {
  const body = { learningGoal: 'Concurrency', currentLevel: 'beginner', weeklyHours: 2 };
  const send = () => request('/profiles', { session: cookie, method: 'POST', body });
  const results = await Promise.all([send(), send()]);
  assert.equal(results.filter(r => r.status === 201).length, 1);
  assert.ok(results.every(r => [200, 201, 409].includes(r.status)));
  const replay = await send();
  assert.equal(replay.status, 200);
  assert.equal(replay.body.roadmap._id, results.find(r => r.status === 201).body.roadmap._id);
  assert.equal(await Roadmap.countDocuments({ user: learner.id, goal: body.learningGoal }), 1);
  assert.equal(await Progress.countDocuments({ roadmap: replay.body.roadmap._id }), 1);
});

test('QA-27 | Fallback duration equals the step total and follows study hours', () => {
  for (const goal of ['Web Development', 'Data Science', 'Design']) {
    for (const level of ['beginner', 'intermediate', 'advanced']) {
      const durations = [2, 5, 10].map(hours => {
        const plan = generateFallbackRoadmap(goal, level, hours);
        const total = plan.steps.reduce((sum, step) => sum + parseInt(step.duration, 10), 0);
        assert.equal(parseInt(plan.estimatedDuration, 10), total);
        return total;
      });
      assert.ok(durations[0] > durations[1] && durations[1] > durations[2]);
    }
  }
});

test('QA-28 | Resource searches treat punctuation literally', async () => {
  await addResource('C++ guide');
  await addResource('CSS intro');
  assert.deepEqual((await get('/resources?search=C%2B%2B')).body.resources.map(r => r.title), ['C++ guide']);
  assert.deepEqual((await get('/resources?search=React%20%28')).body.resources, []);
});

test('Local provider responses', async t => {
  let answer;
  const provider = createServer((req, res) => {
    req.resume();
    res.writeHead(answer === null ? 400 : 200, { 'Content-Type': 'application/json' });
    const content = typeof answer === 'string' ? answer : JSON.stringify(answer);
    res.end(JSON.stringify(answer === null ? { error: { message: 'Offline' } } : { choices: [{ message: { content } }] }));
  });
  provider.listen(0, '127.0.0.1');
  await once(provider, 'listening');
  const child = fork(new URL('./local-server.mjs', import.meta.url), [], {
    cwd: directory, silent: true, execArgv: [],
    env: {
      SystemRoot: process.env.SystemRoot, NODE_ENV: 'production', MONGO_URI: uri, JWT_SECRET: jwtSecret,
      CLIENT_URL: client, SMTP_HOST: '127.0.0.1', SMTP_PORT: '1', GROQ_API_KEY: 'local-fixture',
      GROQ_BASE_URL: 'http://127.0.0.1:' + provider.address().port
    }
  });
  child.stdout.resume();
  child.stderr.resume();
  t.after(async () => {
    provider.close();
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, 'exit');
      child.kill();
      await stopped;
    }
  });
  const [message] = await once(child, 'message', { signal: AbortSignal.timeout(10000) });
  const origin = 'http://127.0.0.1:' + message.port;
  const call = (path, body, expected, method = body ? 'POST' : 'GET') =>
    expectStatus(path, { method, session: cookie, body, origin: origin + '/api' }, expected);
  const plan = {
    estimatedDuration: '6 weeks',
    steps: Array.from({ length: 6 }, (_, i) => ({
      stepNumber: i + 1, title: 'Topic ' + i, description: 'Read and practice.', duration: '1 week'
    }))
  };

  await t.test('QA-08 | The API root works without a frontend build', async () => {
    assert.equal((await expectStatus('/', { origin })).body.health, '/api/health');
  });
  await t.test('QA-01 | Bad replacement plans preserve progress, good ones advance the revision', async () => {
    answer = plan;
    const result = await call('/profiles', { learningGoal: 'Revision test', currentLevel: 'beginner', weeklyHours: 5 }, 201);
    const { _id: roadmapId, __v: revision } = result.body.roadmap;
    for (const step of [1, 2, 3]) await mark(roadmapId, step);
    for (answer of [{ steps: [] }, null]) {
      await call('/roadmaps/regenerate', { roadmapId, revision }, 503);
      assert.equal((await progress(roadmapId)).percentComplete, 50);
      assert.deepEqual((await get('/roadmaps/' + roadmapId)).body.roadmap, result.body.roadmap);
    }
    answer = plan;
    const replacement = await call('/roadmaps/regenerate', { roadmapId, revision }, 200);
    assert.equal(replacement.body.progress.percentComplete, 0);
    assert.equal(replacement.body.roadmap.__v, revision + 1);
    await call('/progress/step', { roadmapId, revision, stepNumber: 1, completed: true }, 409, 'PUT');
  });
  await t.test('QA-05 | Incomplete generated steps leave no profile or roadmap', async () => {
    const before = (await get('/profiles')).body.profiles.length;
    answer = { ...plan, steps: plan.steps.map(step => ({ ...step, description: '' })) };
    await call('/profiles', { learningGoal: 'Rejected plan', currentLevel: 'advanced', weeklyHours: 5 }, 502);
    assert.equal((await get('/profiles')).body.profiles.length, before);
    assert.equal(await Roadmap.countDocuments({ goal: 'Rejected plan' }), 0);
  });
  await t.test('QA-06 | Malformed recommendations return usable suggestions', async () => {
    answer = { ideas: [] };
    const { projects } = (await call('/projects/recommendations', undefined, 200)).body;
    assert.ok(Array.isArray(projects) && projects[0].title);
  });
  await t.test('QA-07 | Mail failure leaves an unverified account with a resend path', async () => {
    const email = 'delivery@example.test';
    const response = await call('/auth/register', { email, password, name: 'Delivery' }, 503);
    assert.equal(response.body.code, 'VERIFICATION_PENDING');
    await call('/auth/login', { email, password }, 403);
    await call('/auth/resend-verification', { email }, 503);
  });
  await t.test('QA-22 | Retrying a failed chat saves the question exactly once', async () => {
    answer = null;
    const message = 'What is a closure?';
    const { sessionId } = (await call('/chat', { message }, 503)).body;
    const history = async () => (await get('/chat/history/' + sessionId)).body.session.messages;
    assert.equal((await history()).at(-1).content, message);
    answer = 'A function that retains access to its lexical environment.';
    await call('/chat', { sessionId, message }, 200);
    assert.deepEqual((await history()).map(m => m.role), ['assistant', 'user', 'assistant']);
  });
  await t.test('QA-25, QA-26 | Incomplete quizzes and unavailable lessons fail clearly', async () => {
    const topic = { topic: 'Testing' };
    answer = null;
    await call('/learning/lesson', topic, 503);
    const questions = Array.from({ length: 5 }, (_, i) => ({
      question: 'Which number equals ' + i + '?', options: [String(i), '7', '8', '9'], correctIndex: 0
    }));
    answer = { questions: questions.slice(0, 1) };
    await call('/learning/quiz', topic, 503);
    answer = { questions };
    assert.equal((await call('/learning/quiz', topic, 200)).body.quiz.length, 5);
  });
});
