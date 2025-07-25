// Default configuration constants
export const DEFAULT_IS_TESTNET = true;
export const DEFAULT_MAX_POSITION_SIZE = 1000;
export const DEFAULT_MAX_LEVERAGE = 10;
export const DEFAULT_STOP_LOSS_PERCENTAGE = 0.05;
export const DEFAULT_TAKE_PROFIT_PERCENTAGE = 0.1;
export const DEFAULT_LOG_LEVEL = 'info';
export const DEFAULT_ACTIVE_STRATEGY = 'example';
export const DEFAULT_ENABLE_WS = true;

// Trading constants
export const DEFAULT_SYMBOLS = ['BTC-PERP', 'ETH-PERP'];
export const MIN_ORDER_SIZE = 0.001;
export const MAX_ORDER_SIZE = 1000;

// Hyperliquid API endpoints
export const HYPERLIQUID_TESTNET_WS = 'wss://api.hyperliquid-testnet.xyz/ws';
export const HYPERLIQUID_TESTNET_REST = 'https://api.hyperliquid-testnet.xyz';
export const HYPERLIQUID_MAINNET_WS = 'wss://api.hyperliquid.xyz/ws';
export const HYPERLIQUID_MAINNET_REST = 'https://api.hyperliquid.xyz';
