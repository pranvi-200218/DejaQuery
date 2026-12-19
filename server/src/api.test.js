import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import { getJwtSecret } from './middleware/auth.js';

let mongod;
let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const col of collections) {
    await col.deleteMany({});
  }
});

async function registerUser(email = 'dev@example.com', password = 'password123') {
  const res = await request(app)
    .post('/auth/register')
    .send({ email, password });
  return res;
}

describe('Auth & Security', () => {
  it('registers, logs in, and rejects duplicate emails or bad passwords', async () => {
    const reg = await registerUser();
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();

    const dup = await registerUser();
    expect(dup.status).toBe(409);

    const badLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'dev@example.com', password: 'wrong' });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'dev@example.com', password: 'password123' });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();
  });

  it('rejects unauthenticated requests and flags expired JWTs', async () => {
    const unauth = await request(app).get('/clusters');
    expect(unauth.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString(), email: 'x@y.com' },
      getJwtSecret(),
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get('/clusters')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.code).toBe('TOKEN_EXPIRED');
  });
});

describe('Sync, Clusters, Sheets, Stats, Export, and Me', () => {
  it('upserts via /sync idempotently with last-write-wins and returns server changes', async () => {
    const { body: auth } = await registerUser();
    const token = auth.token;
    const t1 = Date.now() - 10_000;

    const firstSync = await request(app)
      .post('/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clusters: [
          {
            clientId: 'cl-1',
            canonical: 'git rebase interactive',
            tokens: ['git', 'interactive', 'rebase'],
            count: 5,
            daysSeen: ['2026-12-01', '2026-12-02'],
            lastSeen: t1,
            status: 'tracking',
            updatedAt: t1,
          },
        ],
        sheets: [
          {
            clientId: 'sh-1',
            clusterClientId: 'cl-1',
            title: 'Git Rebase',
            bodyMd: '```bash\ngit rebase -i HEAD~3\n```',
            tags: ['git'],
            updatedAt: t1,
            deleted: false,
          },
        ],
        lastSyncAt: null,
      });

    expect(firstSync.status).toBe(200);
    expect(firstSync.body.clusters).toHaveLength(1);
    expect(firstSync.body.sheets).toHaveLength(1);
    expect(firstSync.body.serverTime).toBeTruthy();

    // Duplicate sync with older updatedAt should not overwrite or duplicate
    const staleSync = await request(app)
      .post('/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clusters: [
          {
            clientId: 'cl-1',
            canonical: 'STALE TITLE',
            tokens: ['git'],
            count: 1,
            updatedAt: t1 - 5000,
          },
        ],
        sheets: [],
        lastSyncAt: firstSync.body.serverTime,
      });

    expect(staleSync.status).toBe(200);
    expect(staleSync.body.clusters).toHaveLength(0);

    const listClusters = await request(app)
      .get('/clusters?sort=count')
      .set('Authorization', `Bearer ${token}`);
    expect(listClusters.body.clusters).toHaveLength(1);
    expect(listClusters.body.clusters[0].canonical).toBe('git rebase interactive');
  });

  it('supports sheets CRUD with soft delete and user isolation', async () => {
    const { body: userA } = await registerUser('a@example.com');
    const { body: userB } = await registerUser('b@example.com');

    const created = await request(app)
      .post('/sheets')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        title: 'Docker prune',
        bodyMd: '`docker system prune -af`',
        tags: ['docker'],
      });
    expect(created.status).toBe(201);
    const sheetId = created.body.sheet._id;

    // User B cannot see or delete User A's sheet
    const bList = await request(app)
      .get('/sheets')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(bList.body.sheets).toHaveLength(0);

    const bDelete = await request(app)
      .delete(`/sheets/${sheetId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(bDelete.status).toBe(404);

    // User A updates and soft-deletes
    const updated = await request(app)
      .put(`/sheets/${sheetId}`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ title: 'Docker cleanup' });
    expect(updated.status).toBe(200);
    expect(updated.body.sheet.title).toBe('Docker cleanup');

    const del = await request(app)
      .delete(`/sheets/${sheetId}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(del.status).toBe(200);
    expect(del.body.sheet.deleted).toBe(true);

    const aList = await request(app)
      .get('/sheets')
      .set('Authorization', `Bearer ${userA.token}`);
    expect(aList.body.sheets).toHaveLength(0);
  });

  it('supports cluster patch actions, weekly stats, export (JSON + ZIP), and DELETE /me', async () => {
    const { body: auth } = await registerUser();
    const token = auth.token;
    const today = new Date().toISOString().slice(0, 10);

    await request(app)
      .post('/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clusters: [
          {
            clientId: 'c1',
            canonical: 'python list sort',
            tokens: ['list', 'python', 'sort'],
            count: 6,
            daysSeen: [today],
            status: 'sheeted',
            updatedAt: Date.now(),
          },
          {
            clientId: 'c2',
            canonical: 'css flexbox center',
            tokens: ['center', 'css', 'flexbox'],
            count: 3,
            daysSeen: [today],
            status: 'tracking',
            updatedAt: Date.now(),
          },
        ],
        sheets: [
          {
            clientId: 's1',
            clusterClientId: 'c1',
            title: 'Python List Sort',
            bodyMd: '`list.sort(key=...)`',
            tags: ['python'],
            updatedAt: Date.now(),
          },
        ],
      });

    const stats = await request(app)
      .get('/stats/weekly')
      .set('Authorization', `Bearer ${token}`);
    expect(stats.status).toBe(200);
    expect(stats.body.sheetsCreated).toBe(1);
    expect(stats.body.repeatsPrevented).toBe(5);
    expect(stats.body.top5Clusters).toHaveLength(2);

    const exportJson = await request(app)
      .get('/export')
      .set('Authorization', `Bearer ${token}`);
    expect(exportJson.status).toBe(200);
    expect(exportJson.body.count).toBe(1);

    const exportZip = await request(app)
      .get('/export?format=zip')
      .set('Authorization', `Bearer ${token}`)
      .responseType('blob');
    expect(exportZip.status).toBe(200);
    expect(exportZip.headers['content-type']).toContain('application/zip');
    expect(exportZip.body.slice(0, 2).toString()).toBe('PK');

    const delMe = await request(app)
      .delete('/me')
      .set('Authorization', `Bearer ${token}`);
    expect(delMe.status).toBe(200);

    const afterDel = await request(app)
      .get('/me')
      .set('Authorization', `Bearer ${token}`);
    expect(afterDel.status).toBe(404);
  });

  it('returns settings in /sync, reverts cluster status on sheet delete, and validates ObjectIds', async () => {
    const rootRes = await request(app).get('/');
    expect(rootRes.status).toBe(200);
    expect(rootRes.body.status).toBe('ok');

    const { body: auth } = await registerUser('syncsettings@example.com');
    const token = auth.token;

    await request(app)
      .patch('/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ nudgeThreshold: 3, paused: true, domainDenylist: ['intranet.local'] });

    const syncRes = await request(app)
      .post('/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clusters: [
          {
            clientId: 'cl-revert',
            canonical: 'git stash pop',
            tokens: ['git', 'pop', 'stash'],
            count: 3,
            status: 'tracking',
            updatedAt: Date.now(),
          },
        ],
        sheets: [],
      });

    expect(syncRes.status).toBe(200);
    expect(syncRes.body.settings).toEqual({
      nudgeThreshold: 3,
      paused: true,
      domainDenylist: ['intranet.local'],
    });

    const sheetRes = await request(app)
      .post('/sheets')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clusterClientId: 'cl-revert',
        title: 'Git Stash',
        bodyMd: '`git stash pop`',
      });
    expect(sheetRes.status).toBe(201);

    await request(app)
      .delete(`/sheets/${sheetRes.body.sheet._id}`)
      .set('Authorization', `Bearer ${token}`);

    const clustersRes = await request(app)
      .get('/clusters')
      .set('Authorization', `Bearer ${token}`);
    expect(clustersRes.body.clusters[0].status).toBe('tracking');

    const badPatch = await request(app)
      .patch('/clusters/not-an-object-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ action: 'snooze', days: 7 });
    expect(badPatch.status).toBe(400);
  });

  it('supports cluster merge (with soft-delete tombstone) and split', async () => {
    const { body: auth } = await registerUser('mergesplit@example.com');
    const token = auth.token;

    await request(app)
      .post('/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clusters: [
          {
            clientId: 'm1',
            canonical: 'docker compose logs',
            tokens: ['compose', 'docker', 'log'],
            count: 4,
            daysSeen: ['2026-12-01'],
            updatedAt: Date.now(),
          },
          {
            clientId: 'm2',
            canonical: 'docker logs follow',
            tokens: ['docker', 'follow', 'log'],
            count: 2,
            daysSeen: ['2026-12-02'],
            updatedAt: Date.now(),
          },
        ],
        sheets: [],
      });

    const listRes = await request(app)
      .get('/clusters?sort=count')
      .set('Authorization', `Bearer ${token}`);
    const [primary, secondary] = listRes.body.clusters;

    const mergeRes = await request(app)
      .patch(`/clusters/${secondary._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ action: 'merge', targetClusterId: primary._id });

    expect(mergeRes.status).toBe(200);
    expect(mergeRes.body.cluster.count).toBe(6);
    expect(mergeRes.body.cluster.daysSeen).toEqual(['2026-12-01', '2026-12-02']);

    const afterMerge = await request(app)
      .get('/clusters?sort=count')
      .set('Authorization', `Bearer ${token}`);
    expect(afterMerge.body.clusters).toHaveLength(1);

    const splitRes = await request(app)
      .patch(`/clusters/${primary._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ action: 'split' });
    expect(splitRes.status).toBe(200);
    expect(splitRes.body.splitCluster).toBeTruthy();

    const afterSplit = await request(app)
      .get('/clusters')
      .set('Authorization', `Bearer ${token}`);
    expect(afterSplit.body.clusters).toHaveLength(2);
  });
});
