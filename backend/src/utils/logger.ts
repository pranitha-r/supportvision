/**
 * Centralized logging utility.
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

class Logger {
  private formatTimestamp(): string {
    return new Date().toISOString();
  }

  private format(level: LogLevel, message: string, data?: unknown): string {
    const timestamp = this.formatTimestamp();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    if (data) {
      return `${prefix} ${message} ${JSON.stringify(data)}`;
    }
    return `${prefix} ${message}`;
  }

  info(message: string, data?: unknown): void {
    console.log(this.format('info', message, data));
  }

  warn(message: string, data?: unknown): void {
    console.warn(this.format('warn', message, data));
  }

  error(message: string, error?: unknown): void {
    if (error instanceof Error) {
      console.error(this.format('error', message, { message: error.message, stack: error.stack }));
    } else {
      console.error(this.format('error', message, error));
    }
  }

  debug(message: string, data?: unknown): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(this.format('debug', message, data));
    }
  }
}

export const logger = new Logger();
