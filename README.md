# Hyperliquid Trading Bot

A modular TypeScript trading bot for the Hyperliquid exchange with support for pluggable strategies, WebSocket connections, and automated trading.

## Features

- 🔌 **Pluggable Strategies**: Easy to implement and switch between different trading strategies
- 🌐 **WebSocket & REST API**: Real-time market data and order management
- 🔐 **Secure Authentication**: Private key-based signing for order placement
- 📊 **Technical Indicators**: Built-in support for common indicators (SMA, EMA, RSI, MACD, etc.)
- 🛡️ **Risk Management**: Configurable stop-loss and take-profit mechanisms
- 🐳 **Docker Support**: Containerized deployment with Docker and Docker Compose
- 📝 **Comprehensive Logging**: Winston-based logging with configurable levels
- ⚙️ **Environment Configuration**: Flexible configuration via environment variables

## Project Structure

```bash
src/
├── core/                    # Core trading functionality
│   └── hyperliquid-client.ts # WebSocket + REST client
├── strategies/              # Trading strategies
│   ├── base-strategy.ts     # Base strategy interface
│   ├── example-strategy.ts  # Example momentum strategy
│   └── strategy-manager.ts  # Strategy management
├── utils/                   # Utilities
│   ├── config.ts           # Configuration loader
│   ├── logger.ts           # Logging utility
│   └── indicators.ts       # Technical indicators
└── main.ts                 # Application entry point
```

## Prerequisites

- Node.js 18+
- Yarn package manager
- Docker & Docker Compose (optional)

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd hyperliquid-trading-bot
yarn install
```

### 2. Configuration

Copy the example environment file and configure your settings:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Set to 'true' for testnet, 'false' for mainnet
IS_TESTNET=true

# Your Ethereum private key (without 0x prefix)
PRIVATE_KEY=your_private_key_here_without_0x_prefix

# Your Ethereum account address
ACCOUNT_ADDRESS=0xYourAccountAddressHere

# Trading configuration
MAX_POSITION_SIZE=1000
MAX_LEVERAGE=10
STOP_LOSS_PERCENTAGE=0.05
TAKE_PROFIT_PERCENTAGE=0.10

# Active strategy
ACTIVE_STRATEGY=example
```

### 3. Build and Run

```bash
# Build the project
yarn build

# Run in development mode
yarn dev

# Run in production mode
yarn start
```

## Docker Deployment

### Using Docker Compose (Recommended)

```bash
# Build and run with Docker Compose
yarn docker:run

# Stop the container
yarn docker:stop
```

### Manual Docker Build

```bash
# Build the Docker image
yarn docker:build

# Run the container
docker run --env-file .env hyperliquid-bot
```

## Development

### Available Scripts

- `yarn build` - Build the TypeScript project
- `yarn start` - Run the built application
- `yarn dev` - Run in development mode with ts-node
- `yarn watch` - Watch mode for development
- `yarn lint` - Run ESLint
- `yarn lint:fix` - Fix ESLint issues
- `yarn format` - Format code with Prettier

### Adding New Strategies

1. Create a new strategy file in `src/strategies/`
2. Extend the `BaseStrategy` class
3. Implement the required abstract methods
4. Register the strategy in `StrategyManager`

Example:

```typescript
import { BaseStrategy, StrategyConfig, StrategySignal } from './base-strategy';

export class MyStrategy extends BaseStrategy {
  public getName(): string {
    return 'My Custom Strategy';
  }

  public getDescription(): string {
    return 'A custom trading strategy';
  }

  protected async onInitialize(): Promise<void> {
    // Initialize your strategy
  }

  protected async onStart(): Promise<void> {
    // Start your strategy
  }

  protected async onStop(): Promise<void> {
    // Stop your strategy
  }

  protected async generateSignals(): Promise<StrategySignal[]> {
    // Generate trading signals
    return [];
  }
}
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `IS_TESTNET` | Use testnet or mainnet | `true` |
| `PRIVATE_KEY` | Ethereum private key (no 0x) | Required |
| `ACCOUNT_ADDRESS` | Ethereum account address | Required |
| `MAX_POSITION_SIZE` | Maximum position size in USD | `1000` |
| `MAX_LEVERAGE` | Maximum leverage | `10` |
| `STOP_LOSS_PERCENTAGE` | Stop loss percentage | `0.05` |
| `TAKE_PROFIT_PERCENTAGE` | Take profit percentage | `0.10` |
| `LOG_LEVEL` | Logging level | `info` |
| `ACTIVE_STRATEGY` | Active strategy name | `example` |

### Strategy Configuration

Each strategy can have its own configuration parameters. These are defined in the strategy constructor and can be accessed via environment variables.

## API Endpoints

The bot uses the official [Hyperliquid SDK](https://github.com/nomeida/hyperliquid) which automatically handles:

- **Testnet**: `wss://api.hyperliquid-testnet.xyz/ws` and `https://api.hyperliquid-testnet.xyz`
- **Mainnet**: `wss://api.hyperliquid.xyz/ws` and `https://api.hyperliquid.xyz`

The SDK provides:

- WebSocket connections for real-time data
- REST API for order placement and account management
- Automatic authentication and signing
- Built-in error handling and reconnection logic

## Security

⚠️ **Important Security Notes**:

- Never commit your `.env` file to version control
- Keep your private key secure and never share it
- Start with testnet to test your strategies
- Use appropriate position sizing and risk management
- Monitor the bot's performance regularly

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Disclaimer

This software is for educational and research purposes. Trading cryptocurrencies involves substantial risk of loss. Use at your own risk and never invest more than you can afford to lose.
