import dotenv from 'dotenv';
import { logger, initializeLogger } from './utils';
import { Config } from './config';
import { HyperliquidClient } from './core';
import { StrategyManager } from './strategies';

// Load environment variables
dotenv.config();

async function main(): Promise<void> {
  try {
    console.log('Starting Hyperliquid Trading Bot...');

    // Load configuration
    const config = new Config();

    // Initialize logger with config
    initializeLogger(config);

    logger.info('Starting Hyperliquid Trading Bot...');
    logger.info(`Running in ${config.chain} mode`);

    // Initialize Hyperliquid client
    const client = new HyperliquidClient(config);
    await client.initialize();

    // Initialize strategy manager
    const strategyManager = new StrategyManager(client, config);
    await strategyManager.initialize();

    // Start the bot
    await strategyManager.start();

    logger.info('Trading bot started successfully');

    // Graceful shutdown handling
    process.on('SIGINT', async () => {
      logger.info('Received SIGINT, shutting down gracefully...');
      await strategyManager.stop();
      await client.disconnect();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Received SIGTERM, shutting down gracefully...');
      await strategyManager.stop();
      await client.disconnect();
      process.exit(0);
    });
  } catch (error) {
    logger.error('Failed to start trading bot:', error);
    process.exit(1);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', error => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit immediately, give the application a chance to handle the error gracefully
  logger.error('Stack trace:', reason instanceof Error ? reason.stack : 'No stack trace available');
});

// Start the application
main().catch(error => {
  logger.error('Application startup failed:', error);
  process.exit(1);
});
