import winston from 'winston';
import { Config } from '../config';

// Create logger instance
const createLogger = (config: Config): winston.Logger => {
  const transports: winston.transport[] = [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} [${level}]: ${message}`;
        })
      ),
    }),
  ];

  // // Add file transport if log file is specified
  // if (config.logFile) {
  //   transports.push(
  //     new winston.transports.File({
  //       filename: config.logFile,
  //       format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  //     })
  //   );
  // }

  return winston.createLogger({
    level: config.logLevel,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    ),
    defaultMeta: { service: 'hyperliquid-bot' },
    transports,
  });
};

// Default logger instance (will be initialized when config is available)
let loggerInstance: winston.Logger | null = null;

export const logger: winston.Logger = {
  error: (...args: unknown[]) => {
    if (loggerInstance) {
      (loggerInstance.error as (...args: unknown[]) => void)(...args);
    } else {
      console.error(...args);
    }
  },
  warn: (...args: unknown[]) => {
    if (loggerInstance) {
      (loggerInstance.warn as (...args: unknown[]) => void)(...args);
    } else {
      console.warn(...args);
    }
  },
  info: (...args: unknown[]) => {
    if (loggerInstance) {
      (loggerInstance.info as (...args: unknown[]) => void)(...args);
    } else {
      console.info(...args);
    }
  },
  debug: (...args: unknown[]) => {
    if (loggerInstance) {
      (loggerInstance.debug as (...args: unknown[]) => void)(...args);
    } else {
      console.debug(...args);
    }
  },
} as winston.Logger;

export const initializeLogger = (config: Config): void => {
  loggerInstance = createLogger(config);

  // Replace the logger methods with the actual winston logger
  Object.assign(logger, loggerInstance);
};
