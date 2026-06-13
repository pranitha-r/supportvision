import * as mediasoup from 'mediasoup';
import { env } from '../config/env';
import { logger } from '../utils/logger';

/**
 * Manages Mediasoup workers for the SFU.
 * One worker is typically used per CPU core.
 */
class WorkerManager {
  private workers: mediasoup.Worker[] = [];
  private nextWorkerIndex = 0;

  async init(): Promise<void> {
    const numWorkers = env.mediasoup.numWorkers || require('os').cpus().length;
    logger.info(`Initializing ${numWorkers} Mediasoup workers`);

    for (let i = 0; i < numWorkers; i++) {
      try {
        const worker = await mediasoup.createWorker({
          logLevel: 'debug',
          logTags: ['info', 'ice', 'dtls', 'rtp', 'srtp', 'rtcp', 'rbe', 'rtx'],
          rtcMinPort: env.mediasoup.minPort,
          rtcMaxPort: env.mediasoup.maxPort,
        });

        worker.on('died', () => {
          logger.error(`Worker ${i} died, restarting...`);
          this.workers[i] = undefined as any;
        });

        this.workers.push(worker);
        logger.info(`Worker ${i} created successfully`);
      } catch (error) {
        logger.error(`Failed to create worker ${i}`, error);
        throw error;
      }
    }
  }

  getWorker(): mediasoup.Worker {
    const worker = this.workers[this.nextWorkerIndex];
    this.nextWorkerIndex = (this.nextWorkerIndex + 1) % this.workers.length;
    return worker;
  }

  async close(): Promise<void> {
    logger.info('Closing all Mediasoup workers...');
    for (const worker of this.workers) {
      if (worker) await worker.close();
    }
    this.workers = [];
  }
}

export const workerManager = new WorkerManager();
