import mongoose from 'mongoose';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 4000);
const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dejaquery';

async function start() {
  await mongoose.connect(MONGO_URI);
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`DejaQuery server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
