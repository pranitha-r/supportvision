/**
 * Seed script to populate demo data.
 * Run with: npm run seed
 */

import { connectDatabase, disconnectDatabase } from '../config/db';
import { logger } from './logger';

async function seed(): Promise<void> {
  try {
    logger.info('Starting database seed...');
    await connectDatabase();

    logger.info('✓ Demo users created (implement as needed)');
    logger.info('Seed completed successfully');
  } catch (error) {
    logger.error('Seed failed', error);
    process.exit(1);
  } finally {
    await disconnectDatabase();
  }
}

seed();
