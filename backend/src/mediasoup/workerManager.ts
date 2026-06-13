import * as mediasoup from 'mediasoup';
import { types as mediasoupTypes } from 'mediasoup';
import os from 'os';
import { env } from '../config/env';
import { workerSettings } from './config';
import { logger } from '../utils/logger';

/**
 * Manages a pool of mediasoup workers. Workers are CPU-bound, so we create one
 * per core (configurable) and hand out routers round-robin to balance load.
 */
class WorkerManager {
  private workers: mediasoupTypes.Worker[] = [];
  private nextWorkerIndex = 0;
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    const desired = env.mediasoup.numWorkers > 0 ? env.mediasoup.numWorkers : os.cpus().length;
    const count = Math.max(1, desired);

    for (let i = 0; i < count; i++) {
      const worker = await mediasoup.createWorker(workerSettings);
      worker.on('died', () => {
        logger.error(`mediasoup worker ${worker.pid} died, exiting in 2s`);
        setTimeout(() => process.exit(1), 2000);
      });
      this.workers.push(worker);
    }
    this.initialized = true;
    logger.info(`mediasoup initialized with ${this.workers.length} worker(s)`);
  }

  /** Round-robin worker selection. */
  getWorker(): mediasoupTypes.Worker {
    if (this.workers.length === 0) throw new Error('WorkerManager not initialised');
    const worker = this.workers[this.nextWorkerIndex];
    this.nextWorkerIndex = (this.nextWorkerIndex + 1) % this.workers.length;
    return worker;
  }

  async close(): Promise<void> {
    for (const worker of this.workers) worker.close();
    this.workers = [];
    this.initialized = false;
  }
}

export const workerManager = new WorkerManager();
