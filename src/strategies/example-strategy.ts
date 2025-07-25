import { BaseStrategy } from './base-strategy';
import { HyperliquidClient, Orderbook } from '../core';
import { StrategyAction, StrategyConfig, StrategySignal } from './types';
import { Config } from '../config';
import { logger } from '../utils';
import {
  DEFAULT_LOG_LEVEL,
  DEFAULT_MAX_LEVERAGE,
  DEFAULT_MAX_POSITION_SIZE,
  DEFAULT_SYMBOLS,
} from '../config/consts';

export class ExampleStrategy extends BaseStrategy {
  private updateInterval: ReturnType<typeof setInterval> | null = null;
  private lastPrices: Map<string, number> = new Map();

  constructor(client: HyperliquidClient, config: Config) {
    const strategyConfig: StrategyConfig = {
      name: 'example',
      symbols: DEFAULT_SYMBOLS,
      enabled: true,
      // Strategy-specific parameters
      priceChangeThreshold: 0.02, // 2% price change threshold
      updateIntervalMs: 5000, // Update every 5 seconds
      maxPositions: DEFAULT_MAX_POSITION_SIZE,
      maxLeverage: DEFAULT_MAX_LEVERAGE,
      logLevel: DEFAULT_LOG_LEVEL,
    };

    super(client, config, strategyConfig);
  }

  public getName(): string {
    return 'Example Strategy';
  }

  public getDescription(): string {
    return 'A simple example strategy that trades based on price momentum';
  }

  protected async onInitialize(): Promise<void> {
    logger.info('Example strategy initializing...');

    // Initialize price tracking
    for (const symbol of this.strategyConfig.symbols) {
      const orderbook = this.getOrderbook(symbol);
      if (orderbook) {
        const midPrice = this.calculateMidPrice(orderbook);
        this.lastPrices.set(symbol, midPrice);
      }
    }
  }

  protected async onStart(): Promise<void> {
    logger.info('Example strategy starting...');

    const intervalMs = this.getStrategyConfig<number>('updateIntervalMs', 5000);
    this.updateInterval = setInterval(async () => {
      try {
        await this.update();
      } catch (error) {
        logger.error('Error in example strategy update:', error);
        // Don't let the error propagate to avoid unhandled rejections
      }
    }, intervalMs);
  }

  protected async onStop(): Promise<void> {
    logger.info('Example strategy stopping...');

    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  protected async generateSignals(): Promise<StrategySignal[]> {
    const signals: StrategySignal[] = [];
    const threshold = this.getStrategyConfig<number>('priceChangeThreshold', 0.02);

    for (const symbol of this.strategyConfig.symbols) {
      const orderbook = this.getOrderbook(symbol);
      if (!orderbook) {
        continue;
      }

      const currentPrice = this.calculateMidPrice(orderbook);
      const lastPrice = this.lastPrices.get(symbol);

      if (lastPrice === undefined) {
        this.lastPrices.set(symbol, currentPrice);
        continue;
      }

      const priceChange = (currentPrice - lastPrice) / lastPrice;
      const position = this.getPosition(symbol);

      // Generate signals based on price momentum
      if (Math.abs(priceChange) > threshold) {
        if (priceChange > 0) {
          // Price increased significantly - consider buying
          if (!position || position.size <= 0) {
            signals.push({
              symbol,
              action: StrategyAction.Buy,
              reason: `Price increased by ${(priceChange * 100).toFixed(2)}%`,
              confidence: Math.min(Math.abs(priceChange) / threshold, 0.9),
            });
          }
        } else {
          // Price decreased significantly - consider selling
          if (!position || position.size >= 0) {
            signals.push({
              symbol,
              action: StrategyAction.Sell,
              reason: `Price decreased by ${(Math.abs(priceChange) * 100).toFixed(2)}%`,
              confidence: Math.min(Math.abs(priceChange) / threshold, 0.9),
            });
          }
        }
      }

      // Check for position management
      if (position && position.size !== 0) {
        const unrealizedPnlPercent =
          position.unrealizedPnl / (Math.abs(position.size) * position.entryPrice);

        // Take profit
        if (unrealizedPnlPercent > this.config.takeProfitPercentage) {
          signals.push({
            symbol,
            action: StrategyAction.Close,
            reason: `Taking profit at ${(unrealizedPnlPercent * 100).toFixed(2)}% gain`,
            confidence: 0.8,
          });
        }

        // Stop loss
        if (unrealizedPnlPercent < -this.config.stopLossPercentage) {
          signals.push({
            symbol,
            action: StrategyAction.Close,
            reason: `Stop loss at ${(Math.abs(unrealizedPnlPercent) * 100).toFixed(2)}% loss`,
            confidence: 0.9,
          });
        }
      }

      // Update last price
      this.lastPrices.set(symbol, currentPrice);
    }

    return signals;
  }

  private calculateMidPrice(orderbook: Orderbook): number {
    const bestBid = orderbook.bids[0]?.price || 0;
    const bestAsk = orderbook.asks[0]?.price || 0;

    if (bestBid === 0 || bestAsk === 0) {
      return 0;
    }

    return (bestBid + bestAsk) / 2;
  }
}
