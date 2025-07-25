import { HyperliquidClient } from '../core/hyperliquid-client';
import { Config } from '../config';
import { BaseStrategy } from './base-strategy';
import { ExampleStrategy } from './example-strategy';
import { logger } from '../utils/logger';

export class StrategyManager {
  private client: HyperliquidClient;
  private config: Config;
  private strategies: Map<string, BaseStrategy> = new Map();
  private activeStrategy: BaseStrategy | null = null;

  constructor(client: HyperliquidClient, config: Config) {
    this.client = client;
    this.config = config;
  }

  public async initialize(): Promise<void> {
    logger.info('Initializing strategy manager...');

    // Register available strategies
    this.registerStrategies();

    // Load the active strategy
    await this.loadActiveStrategy();
  }

  private registerStrategies(): void {
    // Register all available strategies here
    this.strategies.set('example', new ExampleStrategy(this.client, this.config));

    // Add more strategies as they are implemented
    // this.strategies.set('mean-reversion', new MeanReversionStrategy(this.client, this.config));
    // this.strategies.set('grid-trading', new GridTradingStrategy(this.client, this.config));

    logger.info(
      `Registered ${this.strategies.size} strategies: ${Array.from(this.strategies.keys()).join(', ')}`
    );
  }

  private async loadActiveStrategy(): Promise<void> {
    const strategyName = this.config.activeStrategy;

    if (!this.strategies.has(strategyName)) {
      const availableStrategies = Array.from(this.strategies.keys()).join(', ');
      throw new Error(
        `Strategy '${strategyName}' not found. Available strategies: ${availableStrategies}`
      );
    }

    this.activeStrategy = this.strategies.get(strategyName)!;
    await this.activeStrategy.initialize();

    logger.info(`Loaded active strategy: ${strategyName}`);
  }

  public async start(): Promise<void> {
    if (!this.activeStrategy) {
      throw new Error('No active strategy loaded');
    }

    try {
      await this.activeStrategy.start();
      logger.info('Strategy manager started');
    } catch (error) {
      logger.error('Failed to start strategy manager:', error);
      throw error;
    }
  }

  public async stop(): Promise<void> {
    if (this.activeStrategy) {
      await this.activeStrategy.stop();
    }

    logger.info('Strategy manager stopped');
  }

  public getActiveStrategy(): BaseStrategy | null {
    return this.activeStrategy;
  }

  public getAvailableStrategies(): string[] {
    return Array.from(this.strategies.keys());
  }

  public async switchStrategy(strategyName: string): Promise<void> {
    if (!this.strategies.has(strategyName)) {
      const availableStrategies = Array.from(this.strategies.keys()).join(', ');
      throw new Error(
        `Strategy '${strategyName}' not found. Available strategies: ${availableStrategies}`
      );
    }

    // Stop current strategy
    if (this.activeStrategy) {
      await this.activeStrategy.stop();
    }

    // Load and start new strategy
    this.activeStrategy = this.strategies.get(strategyName)!;
    await this.activeStrategy.initialize();
    await this.activeStrategy.start();

    logger.info(`Switched to strategy: ${strategyName}`);
  }

  public getStrategyStatus(): {
    activeStrategy: string | null;
    isRunning: boolean;
    lastUpdate: number;
  } {
    if (!this.activeStrategy) {
      return {
        activeStrategy: null,
        isRunning: false,
        lastUpdate: 0,
      };
    }

    return {
      activeStrategy: this.activeStrategy.getName(),
      isRunning: this.activeStrategy.isStrategyRunning(),
      lastUpdate: this.activeStrategy.getLastUpdate(),
    };
  }
}
