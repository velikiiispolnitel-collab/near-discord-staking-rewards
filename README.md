# NEAR Staking Rewards — Discord Bot

Discord bot for tracking NEAR Protocol staking rewards and validator info in real-time.

## Features
- Real-time staking overview (block height, validators, total staked)
- Estimated APY and daily rewards
- Per-account staking balance lookup

## Setup
1. Create Discord bot at https://discord.com/developers/applications
2. Set `DISCORD_BOT_TOKEN` env var
3. `npm install && npm start`

## Commands
| Command | Description |
|---------|-------------|
| `!staking` | Network staking overview |
| `!rewards` | Same as !staking |
| `!apy` | Current APY estimate |
| `!stake <account>` | Check staked balance |
| `!help` | Show help |

## Testing
```bash
npm test
```
