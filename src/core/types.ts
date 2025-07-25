export enum TradeSide {
  Buy = 'buy',
  Sell = 'sell',
}

export interface OrderbookLevel {
  price: number;
  size: number;
}

export interface Orderbook {
  symbol: string;
  bids: OrderbookLevel[];
  asks: OrderbookLevel[];
  timestamp: number;
}

export interface Trade {
  symbol: string;
  price: number;
  size: number;
  side: TradeSide;
  timestamp: number;
}

export interface Position {
  symbol: string;
  size: number;
  entryPrice: number;
  markPrice: number;
  unrealizedPnl: number;
  realizedPnl: number;
}

// Define the expected type for the SDK's orderbook level
export interface SdkOrderbookLevel {
  px: string | number;
  sz: string | number;
}

// Define the expected type for the SDK's orderbook data
export interface SdkOrderbookData {
  bids?: SdkOrderbookLevel[];
  asks?: SdkOrderbookLevel[];
}
