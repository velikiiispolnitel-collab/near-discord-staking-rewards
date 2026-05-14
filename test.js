const fs = require('fs');
const path = require('path');

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  ✅ ' + msg); }
  else { failed++; console.log('  ❌ ' + msg); }
}

console.log('=== NEAR Staking Rewards Bot Tests ===\n');

// Module loading
console.log('Module loading:');
let bot;
try { bot = require('./bot.js'); } catch(e) { bot = null; }
assert(bot !== null, 'Module loads without error');
assert(typeof bot.getStakingInfo === 'function', 'getStakingInfo exported');
assert(typeof bot.formatStakingMessage === 'function', 'formatStakingMessage exported');

// File structure
console.log('\nFile structure:');
assert(fs.existsSync('bot.js'), 'bot.js exists');
assert(fs.existsSync('package.json'), 'package.json exists');
assert(fs.existsSync('README.md'), 'README.md exists');

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert(pkg.name === 'near-discord-staking-rewards', 'Package name correct');
assert(pkg.version === '1.0.0', 'Version correct');

// formatStakingMessage tests
console.log('\nformatStakingMessage:');
const msg1 = bot.formatStakingMessage(null);
assert(msg1.includes('Error'), 'Handles null info');

const fakeInfo = {
  blockHeight: 198287131,
  epochStart: 100,
  validatorCount: 100,
  totalStakedNear: '1000000.00',
  estimatedAPY: '10.5',
  dailyReward: '287.67'
};
const msg2 = bot.formatStakingMessage(fakeInfo);
assert(msg2.includes('Block Height'), 'Includes block height label');
assert(msg2.includes('100'), 'Includes validator count');
assert(msg2.includes('10.5'), 'Includes APY');

console.log('\n=== Results: ' + passed + ' passed, ' + failed + ' failed ===');
process.exit(failed > 0 ? 1 : 0);
