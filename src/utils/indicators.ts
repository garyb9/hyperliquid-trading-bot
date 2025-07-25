/**
 * Technical indicators utility module
 * Provides common indicators that trading strategies can use
 */

export interface PriceData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export class Indicators {
  /**
   * Calculate Simple Moving Average (SMA)
   */
  public static sma(prices: number[], period: number): number[] {
    if (prices.length < period) {
      return [];
    }

    const sma: number[] = [];

    for (let i = period - 1; i < prices.length; i++) {
      const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(sum / period);
    }

    return sma;
  }

  /**
   * Calculate Exponential Moving Average (EMA)
   */
  public static ema(prices: number[], period: number): number[] {
    if (prices.length === 0) {
      return [];
    }

    const ema: number[] = [];
    const multiplier = 2 / (period + 1);

    // First EMA is SMA of first 'period' prices, or just prices[0] if not enough data
    let currentEma: number;
    if (prices.length >= period) {
      const sma = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
      currentEma = sma;
    } else {
      currentEma = prices[0] ?? 0;
    }
    ema.push(currentEma);

    for (let i = 1; i < prices.length; i++) {
      const price = prices[i] ?? 0;
      currentEma = price * multiplier + currentEma * (1 - multiplier);
      ema.push(currentEma);
    }

    return ema;
  }

  /**
   * Calculate Relative Strength Index (RSI)
   */
  public static rsi(prices: number[], period: number = 14): number[] {
    if (prices.length < period + 1) {
      return [];
    }

    const rsi: number[] = [];
    const gains: number[] = [];
    const losses: number[] = [];

    // Calculate price changes
    for (let i = 1; i < prices.length; i++) {
      const change = (prices[i] ?? 0) - (prices[i - 1] ?? 0);
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }

    // Calculate initial average gain and loss
    let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
    let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;

    // Calculate first RSI
    let rs = avgGain / avgLoss;
    let rsiValue = 100 - 100 / (1 + rs);
    rsi.push(rsiValue);

    // Calculate subsequent RSI values
    for (let i = period; i < gains.length; i++) {
      avgGain = (avgGain * (period - 1) + (gains[i] ?? 0)) / period;
      avgLoss = (avgLoss * (period - 1) + (losses[i] ?? 0)) / period;

      rs = avgGain / avgLoss;
      rsiValue = 100 - 100 / (1 + rs);
      rsi.push(rsiValue);
    }

    return rsi;
  }

  /**
   * Calculate Bollinger Bands
   */
  public static bollingerBands(
    prices: number[],
    period: number = 20,
    stdDev: number = 2
  ): {
    upper: number[];
    middle: number[];
    lower: number[];
  } {
    const sma = this.sma(prices, period);
    const upper: number[] = [];
    const middle: number[] = [];
    const lower: number[] = [];

    for (let i = 0; i < sma.length; i++) {
      const startIndex = i;
      const endIndex = startIndex + period;
      const slice = prices.slice(startIndex, endIndex);

      const mean = sma[i];
      const variance =
        slice.reduce((sum, price) => sum + Math.pow(price - (mean ?? 0), 2), 0) / period;
      const standardDeviation = Math.sqrt(variance);

      middle.push(mean ?? 0);
      upper.push((mean ?? 0) + standardDeviation * stdDev);
      lower.push((mean ?? 0) - standardDeviation * stdDev);
    }

    return { upper, middle, lower };
  }

  /**
   * Calculate MACD (Moving Average Convergence Divergence)
   */
  public static macd(
    prices: number[],
    fastPeriod: number = 12,
    slowPeriod: number = 26,
    signalPeriod: number = 9
  ): {
    macd: number[];
    signal: number[];
    histogram: number[];
  } {
    const fastEma = this.ema(prices, fastPeriod);
    const slowEma = this.ema(prices, slowPeriod);

    if (fastEma.length === 0 || slowEma.length === 0) {
      return { macd: [], signal: [], histogram: [] };
    }

    // Calculate MACD line
    const macd: number[] = [];
    const minLength = Math.min(fastEma.length, slowEma.length);

    for (let i = 0; i < minLength; i++) {
      macd.push((fastEma[i] ?? 0) - (slowEma[i] ?? 0));
    }

    // Calculate signal line
    const signal = this.ema(macd, signalPeriod);

    // Calculate histogram
    const histogram: number[] = [];
    const signalLength = signal.length;

    for (let i = 0; i < signalLength; i++) {
      const macdIndex = macd.length - signalLength + i;
      histogram.push((macd[macdIndex] ?? 0) - (signal[i] ?? 0));
    }

    return { macd, signal, histogram };
  }

  /**
   * Calculate Average True Range (ATR)
   */
  public static atr(
    highs: number[],
    lows: number[],
    closes: number[],
    period: number = 14
  ): number[] {
    if (
      highs.length !== lows.length ||
      highs.length !== closes.length ||
      highs.length < period + 1
    ) {
      return [];
    }

    const trueRanges: number[] = [];

    // Calculate True Range for each period
    for (let i = 1; i < highs.length; i++) {
      const highLow = (highs[i] ?? 0) - (lows[i] ?? 0);
      const highClose = Math.abs((highs[i] ?? 0) - (closes[i - 1] ?? 0));
      const lowClose = Math.abs((lows[i] ?? 0) - (closes[i - 1] ?? 0));

      trueRanges.push(Math.max(highLow, highClose, lowClose));
    }

    // Calculate ATR using EMA
    return this.ema(trueRanges, period);
  }

  /**
   * Calculate Stochastic Oscillator
   */
  public static stochastic(
    highs: number[],
    lows: number[],
    closes: number[],
    kPeriod: number = 14,
    dPeriod: number = 3
  ): {
    k: number[];
    d: number[];
  } {
    if (highs.length !== lows.length || highs.length !== closes.length || highs.length < kPeriod) {
      return { k: [], d: [] };
    }

    const k: number[] = [];

    // Calculate %K
    for (let i = kPeriod - 1; i < closes.length; i++) {
      const highestHigh = Math.max(...highs.slice(i - kPeriod + 1, i + 1));
      const lowestLow = Math.min(...lows.slice(i - kPeriod + 1, i + 1));

      const kValue = (((closes[i] ?? 0) - lowestLow) / (highestHigh - lowestLow)) * 100;
      k.push(kValue);
    }

    // Calculate %D (SMA of %K)
    const d = this.sma(k, dPeriod);

    return { k, d };
  }
}
