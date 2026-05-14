const { Client, GatewayIntentBits } = require('discord.js');
const https = require('https');

const CONFIG = {
  token: process.env.DISCORD_BOT_TOKEN || '',
  guildId: process.env.DISCORD_GUILD_ID || '',
  checkInterval: 60000,
  nearRpcUrl: 'https://rpc.mainnet.near.org',
};

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

async function nearRpc(method, params) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ jsonrpc: '2.0', id: 'staking-bot', method, params });
    const url = new URL(CONFIG.nearRpcUrl);
    const req = https.request({
      hostname: url.hostname, path: url.pathname, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function getStakingInfo() {
  try {
    const status = await nearRpc('status', []);
    const epochStart = status?.result?.epoch_start_height;
    const blockHeight = status?.result?.sync_info?.latest_block_height;
    const validators = await nearRpc('validators', [null]);
    const validatorList = validators?.result?.current_validators || [];
    
    const totalStaked = validatorList.reduce((sum, v) => sum + BigInt(v.stake || 0), BigInt(0));
    const totalStakedNear = Number(totalStaked) / 1e24;
    
    // Calculate estimated APY (NEAR staking ~10-12% annually)
    const estimatedAPY = 10.5;
    const dailyReward = (totalStakedNear * estimatedAPY / 100) / 365;
    
    return {
      blockHeight,
      epochStart,
      validatorCount: validatorList.length,
      totalStakedNear: totalStakedNear.toFixed(2),
      estimatedAPY: estimatedAPY.toFixed(1),
      dailyReward: dailyReward.toFixed(2),
    };
  } catch (e) {
    console.error('[Staking]', e.message);
    return null;
  }
}

function formatStakingMessage(info) {
  if (!info) return '❌ Error fetching staking data.';
  
  return `🏦 **NEAR Staking Rewards**
  
📊 **Network Stats**
• Block Height: ${info.blockHeight?.toLocaleString()}
• Validators: ${info.validatorCount}
• Total Staked: ${info.totalStakedNear} NEAR

💰 **Rewards**
• Est. APY: ${info.estimatedAPY}%
• Daily Rewards: ~${info.dailyReward} NEAR

📝 Use \`!stake <account>\` to check specific account staking
📝 Use \`!apy\` for current APY estimate`;
}

client.on('ready', () => {
  console.log(`Staking Bot logged in as ${client.user.tag}`);
  client.user.setActivity('NEAR Staking', { type: 'WATCHING' });
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  const text = message.content.trim();
  
  if (text === '!staking' || text === '!rewards') {
    const info = await getStakingInfo();
    await message.reply(formatStakingMessage(info));
  }
  
  if (text === '!apy') {
    const info = await getStakingInfo();
    if (info) {
      await message.reply(`📈 Current estimated staking APY: **${info.estimatedAPY}%**`);
    }
  }
  
  if (text.startsWith('!stake ')) {
    const account = text.split(' ')[1];
    if (!account) {
      await message.reply('Usage: `!stake <account_id>`');
      return;
    }
    try {
      const result = await nearRpc('query', {
        request_type: 'call_function',
        account_id: account,
        method_name: 'get_account_staked_balance',
        args_base64: Buffer.from(JSON.stringify({ account_id: account })).toString('base64'),
        finality: 'final',
      });
      if (result?.result?.result) {
        const balance = JSON.parse(Buffer.from(result.result.result).toString());
        const near = Number(BigInt(balance)) / 1e24;
        await message.reply(`🏦 Account \`${account}\` staked: **${near.toFixed(4)} NEAR**`);
      }
    } catch (e) {
      await message.reply(`❌ Error: ${e.message}`);
    }
  }
  
  if (text === '!help') {
    await message.reply(`**NEAR Staking Bot Commands:**
\`!staking\` — Network staking overview
\`!rewards\` — Same as !staking
\`!apy\` — Current APY estimate
\`!stake <account>\` — Check account staked balance
\`!help\` — This message`);
  }
});

if (CONFIG.token) {
  client.login(CONFIG.token);
} else {
  console.log('Set DISCORD_BOT_TOKEN to start');
}

module.exports = { getStakingInfo, formatStakingMessage };
