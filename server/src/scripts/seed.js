import { connectDB, disconnectDB } from './config/db.js';
import { seedDatabaseIfEmpty } from './services/seedService.js';

async function run() {
  await connectDB();
  const result = await seedDatabaseIfEmpty(true);
  console.log('Seed completed:', result);
  await disconnectDB();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
