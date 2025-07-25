import {
  DEFAULT_IS_TESTNET,
  DEFAULT_MAX_POSITION_SIZE,
  DEFAULT_MAX_LEVERAGE,
  DEFAULT_STOP_LOSS_PERCENTAGE,
  DEFAULT_TAKE_PROFIT_PERCENTAGE,
  DEFAULT_ENABLE_WS,
  DEFAULT_ACTIVE_STRATEGY,
  DEFAULT_LOG_LEVEL,
} from './consts';
import { Chain } from './types';

export interface TradingConfig {
  chain: Chain;
  privateKey: string;
  accountAddress: string;
  maxPositionSize: number;
  maxLeverage: number;
  stopLossPercentage: number;
  takeProfitPercentage: number;
  logLevel: string;
  // logFile?: string;
  activeStrategy: string;
  enableWs: boolean;
  wsUrl?: string;
  restUrl?: string;
}

export class Config implements TradingConfig {
  public readonly chain: Chain;
  public readonly privateKey: string;
  public readonly accountAddress: string;
  public readonly maxPositionSize: number;
  public readonly maxLeverage: number;
  public readonly stopLossPercentage: number;
  public readonly takeProfitPercentage: number;
  public readonly logLevel: string;
  // public readonly logFile?: string;
  public readonly activeStrategy: string;
  public readonly enableWs: boolean;
  public readonly wsUrl?: string;
  public readonly restUrl?: string;

  constructor() {
    this.chain = this.getBooleanEnv('IS_TESTNET', DEFAULT_IS_TESTNET)
      ? Chain.Testnet
      : Chain.Mainnet;
    this.privateKey = this.getRequiredEnv('PRIVATE_KEY');
    this.accountAddress = this.getRequiredEnv('ACCOUNT_ADDRESS');
    this.maxPositionSize = this.getNumberEnv('MAX_POSITION_SIZE', DEFAULT_MAX_POSITION_SIZE);
    this.maxLeverage = this.getNumberEnv('MAX_LEVERAGE', DEFAULT_MAX_LEVERAGE);
    this.stopLossPercentage = this.getNumberEnv(
      'STOP_LOSS_PERCENTAGE',
      DEFAULT_STOP_LOSS_PERCENTAGE
    );
    this.takeProfitPercentage = this.getNumberEnv(
      'TAKE_PROFIT_PERCENTAGE',
      DEFAULT_TAKE_PROFIT_PERCENTAGE
    );
    this.logLevel = this.getStringEnv('LOG_LEVEL', DEFAULT_LOG_LEVEL);
    // this.logFile = this.getOptionalEnv('LOG_FILE');
    this.activeStrategy = this.getStringEnv('ACTIVE_STRATEGY', DEFAULT_ACTIVE_STRATEGY);
    this.enableWs = this.getBooleanEnv('ENABLE_WS', DEFAULT_ENABLE_WS);
    this.wsUrl = this.getOptionalEnv('HYPERLIQUID_WS_URL');
    this.restUrl = this.getOptionalEnv('HYPERLIQUID_REST_URL');

    this.validate();
  }

  private getRequiredEnv(key: string): string {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Required environment variable ${key} is not set`);
    }
    return value;
  }

  private getOptionalEnv(key: string): string | undefined {
    return process.env[key];
  }

  private getStringEnv(key: string, defaultValue: string): string {
    return process.env[key] || defaultValue;
  }

  private getNumberEnv(key: string, defaultValue: number): number {
    const value = process.env[key];
    if (!value) {
      return defaultValue;
    }
    const num = parseFloat(value);
    if (isNaN(num)) {
      throw new Error(`Environment variable ${key} must be a valid number`);
    }
    return num;
  }

  private getBooleanEnv(key: string, defaultValue: boolean): boolean {
    const value = process.env[key];
    if (!value) {
      return defaultValue;
    }
    return value.toLowerCase() === 'true';
  }

  private validate(): void {
    if (!this.privateKey.startsWith('0x') && this.privateKey.length !== 64) {
      throw new Error('PRIVATE_KEY must be a 64-character hex string without 0x prefix');
    }

    if (!this.accountAddress.startsWith('0x') || this.accountAddress.length !== 42) {
      throw new Error('ACCOUNT_ADDRESS must be a valid Ethereum address');
    }

    if (this.maxPositionSize <= 0) {
      throw new Error('MAX_POSITION_SIZE must be greater than 0');
    }

    if (this.maxLeverage <= 0 || this.maxLeverage > 100) {
      throw new Error('MAX_LEVERAGE must be between 1 and 100');
    }

    if (this.stopLossPercentage <= 0 || this.stopLossPercentage >= 1) {
      throw new Error('STOP_LOSS_PERCENTAGE must be between 0 and 1');
    }

    if (this.takeProfitPercentage <= 0 || this.takeProfitPercentage >= 1) {
      throw new Error('TAKE_PROFIT_PERCENTAGE must be between 0 and 1');
    }

    const validLogLevels = ['error', 'warn', 'info', 'debug'];
    if (!validLogLevels.includes(this.logLevel)) {
      throw new Error(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')}`);
    }
  }

  public getHyperliquidUrls(): { wsUrl: string; restUrl: string } {
    if (this.chain === Chain.Testnet) {
      return {
        wsUrl: this.wsUrl || 'wss://api.hyperliquid-testnet.xyz/ws',
        restUrl: this.restUrl || 'https://api.hyperliquid-testnet.xyz',
      };
    } else {
      return {
        wsUrl: this.wsUrl || 'wss://api.hyperliquid.xyz/ws',
        restUrl: this.restUrl || 'https://api.hyperliquid.xyz',
      };
    }
  }
}
