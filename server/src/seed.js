import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './models/User.js';
import { Cluster } from './models/Cluster.js';
import { CheatSheet } from './models/CheatSheet.js';

const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dejaquery';

function daysAgoIso(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

async function seed() {
  await mongoose.connect(MONGO_URI);

  const email = 'demo@dejaquery.dev';
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({
      email,
      passwordHash: await bcrypt.hash('demo1234', 10),
      nudgeThreshold: 5,
    });
  }

  await Promise.all([
    Cluster.deleteMany({ userId: user._id }),
    CheatSheet.deleteMany({ userId: user._id }),
  ]);

  const now = Date.now();
  const clusters = [
    {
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
      clientId: 'seed-cl-2',
      canonical: 'css flexbox center div vertically',
      tokens: ['center', 'css', 'div', 'flexbox', 'vertically'],
      count: 7,
      daysSeen: [daysAgoIso(20), daysAgoIso(12), daysAgoIso(6), daysAgoIso(2)],
      lastSeen: new Date(now - 2 * 86400000),
      status: 'sheeted',
      updatedAt: new Date(now - 2 * 86400000),
    },
    {
      clientId: 'seed-cl-3',
      canonical: 'docker compose remove orphan containers',
      tokens: ['compose', 'container', 'docker', 'orphan', 'remove'],
      count: 6,
      daysSeen: [daysAgoIso(14), daysAgoIso(8), daysAgoIso(3), daysAgoIso(0)],
      lastSeen: new Date(now),
      status: 'tracking',
      updatedAt: new Date(now),
    },
    {
      clientId: 'seed-cl-4',
      canonical: 'python list sort by key lambda',
      tokens: ['key', 'lambda', 'list', 'python', 'sort'],
      count: 5,
      daysSeen: [daysAgoIso(9), daysAgoIso(5), daysAgoIso(1)],
      lastSeen: new Date(now - 86400000),
      status: 'tracking',
      updatedAt: new Date(now - 86400000),
    },
    {
      clientId: 'seed-cl-5',
      canonical: 'express cors credentials origin',
      tokens: ['cors', 'credential', 'express', 'origin'],
      count: 5,
      daysSeen: [daysAgoIso(15), daysAgoIso(7), daysAgoIso(4)],
      lastSeen: new Date(now - 4 * 86400000),
      status: 'sheeted',
      updatedAt: new Date(now - 4 * 86400000),
    },
    {
      clientId: 'seed-cl-6',
      canonical: 'postgres reset sequence id',
      tokens: ['id', 'postgre', 'reset', 'sequence'],
      count: 4,
      daysSeen: [daysAgoIso(11), daysAgoIso(3)],
      lastSeen: new Date(now - 3 * 86400000),
      status: 'tracking',
      updatedAt: new Date(now - 3 * 86400000),
    },
    {
      clientId: 'seed-cl-7',
      canonical: 'regex positive lookbehind javascript',
      tokens: ['javascript', 'lookbehind', 'positive', 'regex'],
      count: 3,
      daysSeen: [daysAgoIso(6), daysAgoIso(2)],
      lastSeen: new Date(now - 2 * 86400000),
      status: 'tracking',
      updatedAt: new Date(now - 2 * 86400000),
    },
  ];

  await Cluster.insertMany(clusters.map((c) => ({ ...c, userId: user._id })));

  const sheets = [
    {
      clientId: 'seed-sh-1',
      clusterClientId: 'seed-cl-1',
      title: 'Git Interactive Rebase (Squash Last N)',
      bodyMd:
        'Squash the last 3 commits into one:\n\n```bash\ngit rebase -i HEAD~3\n```\n\nChange `pick` to `squash` (or `s`) on the commits you want to fold.',
      tags: ['git', 'cli'],
      updatedAt: new Date(now - 86400000),
      deleted: false,
    },
    {
      clientId: 'seed-sh-2',
      clusterClientId: 'seed-cl-2',
      title: 'Center Anything with Flexbox',
      bodyMd:
        '```css\n.parent {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n```',
      tags: ['css', 'layout'],
      updatedAt: new Date(now - 2 * 86400000),
      deleted: false,
    },
    {
      clientId: 'seed-sh-3',
      clusterClientId: 'seed-cl-5',
      title: 'Express CORS with Credentials',
      bodyMd:
        'Never use `origin: "*"` when `credentials: true`.\n\n```js\napp.use(cors({ origin: "http://localhost:5173", credentials: true }));\n```',
      tags: ['node', 'express', 'cors'],
      updatedAt: new Date(now - 4 * 86400000),
      deleted: false,
    },
  ];

  await CheatSheet.insertMany(sheets.map((s) => ({ ...s, userId: user._id })));

  console.log('Seeded demo user: demo@dejaquery.dev / demo1234');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
