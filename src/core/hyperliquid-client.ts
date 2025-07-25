import { CancelOrderRequest, Hyperliquid, OrderRequest } from 'hyperliquid';
import { Chain, Config } from '../config';
import { logger } from '../utils';
import { Orderbook, Position, TradeSide } from './types';

export class HyperliquidClient {
  private config: Config;
  private sdk: Hyperliquid;
  private orderbooks: Map<string, Orderbook> = new Map();
  private positions: Map<string, Position> = new Map();
  // private orderbookCallback?: (orderbook: Orderbook) => void;

  constructor(config: Config) {
    this.config = config;
    this.sdk = new Hyperliquid({
      privateKey: config.privateKey,
      enableWs: config.enableWs,
      testnet: config.chain === Chain.Testnet,
    });
  }

  public async initialize(): Promise<void> {
    logger.info('Initializing Hyperliquid client...');

    try {
      await this.sdk.connect();
      logger.info('Hyperliquid SDK connected successfully');

      await this.loadPositions();
    } catch (error) {
      logger.error('Failed to initialize Hyperliquid client:', error);
      throw error;
    }
  }

  private async loadPositions(): Promise<void> {
    logger.info('Loading current positions...');

    try {
      const clearinghouseState = await this.sdk.info.perpetuals.getClearinghouseState(
        this.config.accountAddress
      );

      if (clearinghouseState.assetPositions) {
        for (const position of clearinghouseState.assetPositions) {
          if (position.position && parseFloat(position.position.szi) !== 0) {
            const pos: Position = {
              symbol: position.position.coin,
              size: parseFloat(position.position.szi),
              entryPrice: parseFloat(position.position.entryPx || '0'),
              markPrice: 0, // Will be updated when we get market data
              unrealizedPnl: parseFloat(position.position.unrealizedPnl || '0'),
              realizedPnl: 0, // Not directly available in the API response
            };

            this.positions.set(position.position.coin, pos);
          }
        }
      }

      logger.info(`Loaded ${this.positions.size} positions`);
    } catch (error) {
      logger.error('Failed to load positions:', error);
    }
  }

  public async placeOrder(order: {
    symbol: string;
    side: TradeSide;
    size: number;
    price?: number;
    type: 'market' | 'limit';
  }): Promise<string> {
    try {
      logger.info('Placing order:', order);

      const orderParams = {
        coin: order.symbol,
        is_buy: order.side === TradeSide.Buy,
        sz: order.size,
        limit_px: order.price || 0,
        reduce_only: false,
        order_type: order.type === 'limit' ? { limit: { tif: 'Gtc' as const } } : { market: {} },
      };

      const response = await this.sdk.exchange.placeOrder(orderParams as OrderRequest);

      if (response.status === 'ok') {
        const orderId = response.response.data?.oid || `order_${Date.now()}`;
        logger.info(`Order placed successfully: ${orderId}`);
        return orderId;
      } else {
        throw new Error(`Order placement failed: ${JSON.stringify(response)}`);
      }
    } catch (error) {
      logger.error('Failed to place order:', error);
      throw error;
    }
  }

  public async cancelOrder(orderId: string): Promise<boolean> {
    try {
      logger.info('Canceling order:', orderId);

      // For now, we'll use a simple approach - in a real implementation,
      // you'd need to track which coin the order belongs to
      const response = await this.sdk.exchange.cancelOrder({
        coin: 'BTC-PERP', // This should be determined from the orderId
        o: parseInt(orderId),
      } as CancelOrderRequest);

      if (response.status === 'ok') {
        logger.info(`Order canceled successfully: ${orderId}`);
        return true;
      } else {
        logger.error(`Order cancellation failed: ${JSON.stringify(response)}`);
        return false;
      }
    } catch (error) {
      logger.error('Failed to cancel order:', error);
      return false;
    }
  }

  public getOrderbook(symbol: string): Orderbook | undefined {
    return this.orderbooks.get(symbol);
  }

  public getPosition(symbol: string): Position | undefined {
    return this.positions.get(symbol);
  }

  public getAllPositions(): Position[] {
    return Array.from(this.positions.values());
  }

  public async disconnect(): Promise<void> {
    logger.info('Disconnecting from Hyperliquid...');

    try {
      this.sdk.disconnect();
      logger.info('Disconnected from Hyperliquid');
    } catch (error) {
      logger.error('Error disconnecting:', error);
    }
  }

  // Helper method to get current market price
  public async getMarketPrice(symbol: string): Promise<number | null> {
    try {
      const orderbook = this.getOrderbook(symbol);
      if (orderbook && orderbook.bids.length > 0 && orderbook.asks.length > 0) {
        const bestBid = orderbook.bids[0]?.price || 0;
        const bestAsk = orderbook.asks[0]?.price || 0;
        return (bestBid + bestAsk) / 2;
      }
      return null;
    } catch (error) {
      logger.error(`Failed to get market price for ${symbol}:`, error);
      return null;
    }
  }

  // Method to refresh positions
  public async refreshPositions(): Promise<void> {
    await this.loadPositions();
  }

  // // Subscribe to orderbook updates
  // public async subscribeToOrderbook(symbol: string): Promise<void> {
  //   try {
  //     logger.info(`Subscribing to orderbook for ${symbol}`);
  //     return;

  //     /*
  //     // Check if WebSocket is available and connected
  //     if (!this.sdk.subscriptions || !this.sdk.subscriptions.subscribeToL2Book) {
  //       logger.warn(
  //         `WebSocket subscriptions not available for ${symbol}, skipping orderbook subscription`
  //       );
  //       return;
  //     }

  //     // Add a timeout to detect if the subscription fails
  //     const subscriptionPromise = new Promise<void>((resolve, reject) => {
  //       try {
  //         // Use the SDK's subscription method for L2 orderbook
  //         this.sdk.subscriptions.subscribeToL2Book(symbol, data => {
  //           try {
  //             this.handleOrderbookUpdate(symbol, data as SdkOrderbookData);
  //           } catch (error) {
  //             logger.error(`Error in orderbook update callback for ${symbol}:`, error);
  //           }
  //         });
  //         resolve();
  //       } catch (error) {
  //         reject(error);
  //       }
  //     });

  //     // Wait for subscription with timeout
  //     await Promise.race([
  //       subscriptionPromise,
  //       new Promise<void>((_, reject) =>
  //         setTimeout(() => reject(new Error('Subscription timeout')), 5000)
  //       ),
  //     ]);

  //     logger.info(`Successfully subscribed to orderbook for ${symbol}`);
  //     */
  //   } catch (error) {
  //     logger.error(`Failed to subscribe to orderbook for ${symbol}:`, error);
  //     // Don't throw the error, just log it and continue
  //     // This prevents the application from crashing due to WebSocket issues
  //   }
  // }

  // Set up orderbook update handler
  // public onOrderbookUpdate(_callback: (orderbook: Orderbook) => void): void {
  //   logger.info('Setting up orderbook update handler');
  //   // this.orderbookCallback = callback;
  // }

  // private handleOrderbookUpdate(symbol: string, data: SdkOrderbookData): void {
  //   try {
  //     // Convert SDK orderbook format to our internal format
  //     const orderbook: Orderbook = {
  //       symbol,
  //       bids:
  //         data.bids?.map((level: SdkOrderbookLevel) => ({
  //           price: typeof level.px === 'string' ? parseFloat(level.px) : level.px,
  //           size: typeof level.sz === 'string' ? parseFloat(level.sz) : level.sz,
  //         })) || [],
  //       asks:
  //         data.asks?.map((level: SdkOrderbookLevel) => ({
  //           price: typeof level.px === 'string' ? parseFloat(level.px) : level.px,
  //           size: typeof level.sz === 'string' ? parseFloat(level.sz) : level.sz,
  //         })) || [],
  //       timestamp: Date.now(),
  //     };

  //     // Store the orderbook
  //     this.orderbooks.set(symbol, orderbook);

  //     // Call the callback if set
  //     if (this.orderbookCallback) {
  //       this.orderbookCallback(orderbook);
  //     }

  //     // Print orderbook details
  //     this.printOrderbookDetails(orderbook);
  //   } catch (error) {
  //     logger.error(`Error handling orderbook update for ${symbol}:`, error);
  //   }
  // }

  // private printOrderbookDetails(orderbook: Orderbook): void {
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
  // }
}
