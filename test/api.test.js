import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../app';
import { getToken } from '../routes/users';
import User from '../models/user';

const config = { secret: 'test-secret', tokenExpiresIn: '1h', corsOrigins: [] };

describe('getToken', () => {
  it('accepts JWT and Bearer schemes', () => {
    expect(getToken({ authorization: 'JWT abc' })).toBe('abc');
    expect(getToken({ authorization: 'Bearer abc' })).toBe('abc');
    expect(getToken({ authorization: 'Basic abc' })).toBeNull();
    expect(getToken({})).toBeNull();
  });
});

let mongo;
try {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  mongo = await MongoMemoryServer.create();
} catch (err) {
  if (process.env.CI) throw err;
  console.warn(`Skipping database tests: ${err.message}`);
}

describe.skipIf(!mongo)('users API', () => {
  const app = createApp(config);
  const alice = { name: 'Alice', email: 'alice@example.com', username: 'alice', password: 'password123' };

  beforeAll(async () => {
    await mongoose.connect(mongo.getUri());
    await User.syncIndexes();
  });
  beforeEach(() => User.deleteMany({}));
  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });

  const register = (body = alice) => request(app).post('/users/register').send(body);
  const login = (username = 'alice', password = 'password123') =>
    request(app).post('/users/authenticate').send({ username, password });

  it('registers, logs in and reads the profile', async () => {
    const reg = await register();
    expect(reg.status).toBe(201);
    expect(reg.body.success).toBe(true);

    const res = await login();
    expect(res.body.success).toBe(true);
    expect(res.body.token).toMatch(/^JWT /);
    expect(res.body.user).toMatchObject({ name: 'Alice', username: 'alice', email: 'alice@example.com' });

    const profile = await request(app).get('/users/profile').set('Authorization', res.body.token);
    expect(profile.status).toBe(200);
    expect(profile.body.user).toEqual(res.body.user);
  });

  it('never leaks the password hash', async () => {
    await register();
    const res = await login();
    expect(JSON.stringify(res.body)).not.toContain('password');
    const payload = jwt.decode(res.body.token.split(' ')[1]);
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'sub']);

    const profile = await request(app).get('/users/profile').set('Authorization', res.body.token);
    expect(JSON.stringify(profile.body)).not.toContain('password');
  });

  it('stores a bcrypt hash, not the password', async () => {
    await register();
    const user = await User.findOne({ username: 'alice' });
    expect(user.password).toMatch(/^\$2[aby]\$/);
  });

  it('validates registrations', async () => {
    await register();
    expect((await register()).status).toBe(409);
    expect((await register({ username: 'bob', password: 'password123' })).status).toBe(400);
    expect((await register({ ...alice, username: 'bob', email: 'not-an-email' })).status).toBe(400);
    expect((await register({ ...alice, username: 'bob', password: 'short' })).status).toBe(400);
  });

  it('gives the same 401 for unknown users and wrong passwords', async () => {
    await register();
    const wrong = await login('alice', 'nope-nope');
    const unknown = await login('nobody', 'password123');
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.msg).toBe(unknown.body.msg);
  });

  it('rejects missing, forged and expired tokens and deleted users', async () => {
    await register();
    expect((await request(app).get('/users/profile')).status).toBe(401);

    const user = await User.findOne({ username: 'alice' });
    const forged = jwt.sign({ sub: user.id }, 'wrong-secret');
    expect((await request(app).get('/users/profile').set('Authorization', `JWT ${forged}`)).status).toBe(401);

    const expired = jwt.sign({ sub: user.id }, config.secret, { expiresIn: -10 });
    expect((await request(app).get('/users/profile').set('Authorization', `JWT ${expired}`)).status).toBe(401);

    const token = (await login()).body.token;
    await User.deleteMany({});
    expect((await request(app).get('/users/profile').set('Authorization', token)).status).toBe(401);
  });

  it('returns 400 for malformed JSON and 404 for unknown API routes', async () => {
    const bad = await request(app).post('/users/register').set('Content-Type', 'application/json').send('{');
    expect(bad.status).toBe(400);
    expect((await request(app).get('/users/nope')).status).toBe(404);
  });
});
