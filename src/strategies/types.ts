export enum StrategyAction {
  Buy = 'buy',
  Sell = 'sell',
  Close = 'close',
  Hold = 'hold',
}

export interface StrategyConfig {
  name: string;
  symbols: string[];
  enabled: boolean;
  [key: string]: unknown; // Allow additional strategy-specific config
}

export interface StrategySignal {
  symbol: string;
  action: StrategyAction;
  size?: number;
  price?: number;
  reason: string;
  confidence: number; // 0-1
}
