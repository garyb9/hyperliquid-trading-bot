import { HyperliquidClient, Orderbook, Position, TradeSide } from '../core';
import { Config } from '../config';
import { logger } from '../utils';
import { DEFAULT_SYMBOLS } from '../config/consts';
import { StrategyAction, StrategyConfig, StrategySignal } from './types';

export abstract class BaseStrategy {
  protected client: HyperliquidClient;
  protected config: Config;
  protected strategyConfig: StrategyConfig;
  protected isRunning = false;
  protected lastUpdate = 0;

  constructor(client: HyperliquidClient, config: Config, strategyConfig: StrategyConfig) {
    this.client = client;
    this.config = config;
    this.strategyConfig = strategyConfig;
  }

  public abstract getName(): string;
  public abstract getDescription(): string;

  public async initialize(): Promise<void> {
    logger.info(`Initializing strategy: ${this.getName()}`);

    if (!this.strategyConfig.enabled) {
      logger.warn(`Strategy ${this.getName()} is disabled`);
      return;
    }

    await this.onInitialize();
    await this.setupOrderbookListener();
    logger.info(`Strategy ${this.getName()} initialized successfully`);
  }

  public async start(): Promise<void> {
    if (!this.strategyConfig.enabled) {
      logger.warn(`Cannot start disabled strategy: ${this.getName()}`);
      return;
    }

    logger.info(`Starting strategy: ${this.getName()}`);
    this.isRunning = true;
    await this.onStart();
  }

  public async stop(): Promise<void> {
    logger.info(`Stopping strategy: ${this.getName()}`);
    this.isRunning = false;
    await this.onStop();
  }

  public async update(): Promise<void> {
    if (!this.isRunning || !this.strategyConfig.enabled) {
      return;
    }

    try {
      const signals = await this.generateSignals();

      for (const signal of signals) {
        await this.executeSignal(signal);
      }

      this.lastUpdate = Date.now();
    } catch (error) {
      logger.error(`Error updating strategy ${this.getName()}:`, error);
    }
  }

  protected abstract onInitialize(): Promise<void>;
  protected abstract onStart(): Promise<void>;
  protected abstract onStop(): Promise<void>;
  protected abstract generateSignals(): Promise<StrategySignal[]>;

  protected async executeSignal(signal: StrategySignal): Promise<void> {
    if (signal.confidence < 0.5) {
      logger.debug(
        `Skipping low confidence signal: ${signal.reason} (confidence: ${signal.confidence})`
      );
      return;
    }

    logger.info(`Executing signal: ${signal.action} ${signal.symbol} - ${signal.reason}`);

    try {
      switch (signal.action) {
        case StrategyAction.Buy:
          await this.executeBuy(signal);
          break;
        case StrategyAction.Sell:
          await this.executeSell(signal);
          break;
        case StrategyAction.Close:
          await this.executeClose(signal);
          break;
        case StrategyAction.Hold:
          logger.debug(`Holding position for ${signal.symbol}`);
          break;
        default:
          logger.warn(`Unknown signal action: ${signal.action}`);
      }
    } catch (error) {
      logger.error(`Failed to execute signal:`, error);
    }
  }

  private async executeBuy(signal: StrategySignal): Promise<void> {
    const size = signal.size || this.calculatePositionSize(signal.symbol);
    const price = signal.price; // Use market order if no price specified

    const orderId = await this.client.placeOrder({
      symbol: signal.symbol,
      side: TradeSide.Buy,
      size,
      price,
      type: price ? 'limit' : 'market',
    });

    logger.info(`Placed buy order: ${orderId} for ${size} ${signal.symbol}`);
  }

  private async executeSell(signal: StrategySignal): Promise<void> {
    const size = signal.size || this.calculatePositionSize(signal.symbol);
    const price = signal.price; // Use market order if no price specified

    const orderId = await this.client.placeOrder({
      symbol: signal.symbol,
      side: TradeSide.Sell,
      size,
      price,
      type: price ? 'limit' : 'market',
    });

    logger.info(`Placed sell order: ${orderId} for ${size} ${signal.symbol}`);
  }

  private async executeClose(signal: StrategySignal): Promise<void> {
    const position = this.client.getPosition(signal.symbol);

    if (!position || position.size === 0) {
      logger.debug(`No position to close for ${signal.symbol}`);
      return;
    }

    const side = position.size > 0 ? TradeSide.Sell : TradeSide.Buy;
    const size = Math.abs(position.size);

    const orderId = await this.client.placeOrder({
      symbol: signal.symbol,
      side,
      size,
      type: 'market',
    });

    logger.info(`Placed close order: ${orderId} for ${size} ${signal.symbol}`);
  }

  private calculatePositionSize(symbol: string): number {
    const orderbook = this.client.getOrderbook(symbol);
    if (!orderbook) {
      return this.config.maxPositionSize;
    }

    // Simple position sizing based on orderbook depth
    const bidPrice = orderbook.bids[0]?.price || 0;
    const askPrice = orderbook.asks[0]?.price || 0;
    const midPrice = (bidPrice + askPrice) / 2;
    const size = this.config.maxPositionSize / midPrice;

    return Math.min(size, this.config.maxPositionSize);
  }

  protected getOrderbook(symbol: string): Orderbook | undefined {
    return this.client.getOrderbook(symbol);
  }

  protected getPosition(symbol: string): Position | undefined {
    return this.client.getPosition(symbol);
  }

  protected getAllPositions(): Position[] {
    return this.client.getAllPositions();
  }

  protected getStrategyConfig<T>(key: string, defaultValue: T): T {
    return (this.strategyConfig[key] as T) ?? defaultValue;
  }

  public isStrategyRunning(): boolean {
    return this.isRunning && this.strategyConfig.enabled;
  }

  public getLastUpdate(): number {
    return this.lastUpdate;
  }

  private async setupOrderbookListener(): Promise<void> {
    // Subscribe to orderbook updates for all symbols in the strategy
    const symbols =
      this.strategyConfig.symbols.length > 0 ? this.strategyConfig.symbols : DEFAULT_SYMBOLS;

    logger.info(`Setting up orderbook listener for symbols: ${symbols.join(', ')}`);

    // Set up orderbook update handler
    // this.client.onOrderbookUpdate((orderbook: Orderbook) => {
    //   this.handleOrderbookUpdate(orderbook);
    // });

    // Subscribe to orderbook feeds
    for (const symbol of symbols) {
      try {
        // await this.client.subscribeToOrderbook(symbol);
        // logger.info(`Subscribed to orderbook for ${symbol}`);
      } catch (error) {
        logger.error(`Failed to subscribe to orderbook for ${symbol}:`, error);
      }
    }
  }

  // private handleOrderbookUpdate(orderbook: Orderbook): void {
  //   // Print orderbook details
  //   const timestamp = new Date(orderbook.timestamp).toISOString();
  //   const bestBid = orderbook.bids[0]?.price || 0;
  //   const bestAsk = orderbook.asks[0]?.price || 0;
  //   const spread = bestAsk - bestBid;
  //   const spreadPercent = bestBid > 0 ? (spread / bestBid) * 100 : 0;

  //   logger.info(`Orderbook Update - ${orderbook.symbol} at ${timestamp}:`);
  //   logger.info(`  Best Bid: ${bestBid.toFixed(2)} (${orderbook.bids[0]?.size || 0})`);
  //   logger.info(`  Best Ask: ${bestAsk.toFixed(2)} (${orderbook.asks[0]?.size || 0})`);
  //   logger.info(`  Spread: ${spread.toFixed(2)} (${spreadPercent.toFixed(3)}%)`);
  //   logger.info(`  Bid Depth: ${orderbook.bids.length} levels`);
  //   logger.info(`  Ask Depth: ${orderbook.asks.length} levels`);

  //   // Call the strategy-specific orderbook handler
  //   this.onOrderbookUpdate(orderbook);
  // }

  // Override this method in strategies to handle orderbook updates
  // eslint-disable-next-line no-unused-vars
  protected onOrderbookUpdate(_orderbook: Orderbook): void {
    // Default implementation - can be overridden by strategies
  }
}
