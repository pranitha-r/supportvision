/**
 * Seeds demo users (admin, agent, customer) for local development / demos.
 * Run with: `npm run seed`
 */
import { connectDatabase, disconnectDatabase } from '../config/db';
import { User } from '../models/User';
import { UserRole } from '../types';
import { logger } from './logger';

const demoUsers = [
  { name: 'Admin User', email: 'admin@supportvision.dev', password: 'Password123', role: UserRole.Admin },
  { name: 'Agent Smith', email: 'agent@supportvision.dev', password: 'Password123', role: UserRole.Agent },
  { name: 'Casey Customer', email: 'customer@supportvision.dev', password: 'Password123', role: UserRole.Customer },
];

async function seed(): Promise<void> {
  await connectDatabase();
  for (const u of demoUsers) {
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      logger.info(`User already exists: ${u.email}`);
      continue;
    }
    await User.create(u);
    logger.info(`Created ${u.role}: ${u.email} (password: ${u.password})`);
  }
  await disconnectDatabase();
  logger.info('Seed complete');
}

seed().catch((err) => {
  logger.error('Seed failed', err);
  process.exit(1);
});
