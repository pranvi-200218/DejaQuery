import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { Cluster } from './models/Cluster.js';
import { CheatSheet } from './models/CheatSheet.js';

const PORT = Number(process.env.PORT || 4000);

function daysAgoIso(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function seedDemoData() {
  const user = await User.create({
    email: 'demo@dejaquery.dev',
    passwordHash: await bcrypt.hash('demo1234', 10),
    nudgeThreshold: 5,
  });

  const now = Date.now();
  await Cluster.insertMany([
    {
      userId: user._id,
      clientId: 'seed-cl-1',
      canonical: 'git rebase interactive squash commits',
      tokens: ['commit', 'git', 'interactive', 'rebase', 'squash'],
      count: 9,
      daysSeen: [daysAgoIso(25), daysAgoIso(18), daysAgoIso(10), daysAgoIso(4), daysAgoIso(1)],
      lastSeen: new Date(now - 86400000),
      status: 'sheeted',
      updatedAt: new Date(now - 86400000),
    },
    {
      userId: user._id,
      clientId: 'seed-cl-2',
      canonical: 'docker compose remove orphan containers',
      tokens: ['compose', 'container', 'docker', 'orphan', 'remove'],
      count: 6,
      daysSeen: [daysAgoIso(14), daysAgoIso(8), daysAgoIso(3), daysAgoIso(0)],
      lastSeen: new Date(now),
      status: 'tracking',
      updatedAt: new Date(now),
    },
    {
      userId: user._id,
      clientId: 'seed-cl-3',
      canonical: 'python list sort by key lambda',
      tokens: ['key', 'lambda', 'list', 'python', 'sort'],
      count: 5,
      daysSeen: [daysAgoIso(9), daysAgoIso(5), daysAgoIso(1)],
      lastSeen: new Date(now - 86400000),
      status: 'tracking',
      updatedAt: new Date(now - 86400000),
    },
  ]);

  await CheatSheet.insertMany([
    {
      userId: user._id,
      clientId: 'seed-sh-1',
      clusterClientId: 'seed-cl-1',
      title: 'Git Interactive Rebase (Squash Last N)',
      bodyMd:
        'Squash the last 3 commits into one:\n\n```bash\ngit rebase -i HEAD~3\n```\n\nChange `pick` to `squash` (or `s`) on the commits you want to fold.',
      tags: ['git', 'cli'],
      updatedAt: new Date(now - 86400000),
      deleted: false,
    },
  ]);
}

async function start() {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDemoData();

  const app = createApp();
  app.listen(PORT, () => {
    console.log(
      `DejaQuery server (in-memory MongoDB) listening on http://localhost:${PORT}`
    );
  });
}

start().catch((err) => {
  console.error('Failed to start dev-memory server:', err);
  process.exit(1);
});
