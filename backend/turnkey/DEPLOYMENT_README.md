# TipFlow Deployment Guide

## Security Note

**IMPORTANT:** The mnemonic phrase for testnet deployment has been provided. Store it securely in:
1. A password manager (recommended)
2. Encrypted file (not in this repo)
3. Environment variable (server-side only)

**Never commit the mnemonic to git!**

---

## Pre-Deployment Checklist

### 1. Environment Setup

Create a `.env` file (already in .gitignore):

```bash
cp .env.example .env
```

Then fill in:
- Turnkey credentials (from Turnkey dashboard)
- Testnet mnemonic (provided securely)
- Other configuration values

### 2. Install Dependencies

```bash
npm install
```

### 3. Verify Contract

```bash
clarinet check
```

Should output: `✔ 1 contract checked`

### 4. Run Tests (Optional)

```bash
npm test
```

---

## Deploying to Stacks Testnet

### Option 1: Using Clarinet (Recommended)

```bash
# Start Clarinet console
clarinet integrate

# Or use the deploy command when available
clarinet deploy --testnet
```

### Option 2: Manual Deployment with Stacks CLI

```bash
# Install Stacks CLI if not already installed
npm install -g @stacks/cli

# Deploy contract
stx deploy_contract \
  tipflow-core \
  contracts/tipflow-core.clar \
  --testnet \
  --senderKey <derived-from-mnemonic>
```

### Option 3: Using Stacks.js (Programmatic)

Create a deployment script:

```typescript
// scripts/deploy.ts
import { makeContractDeploy, broadcastTransaction } from '@stacks/transactions';
import { StacksTestnet } from '@stacks/network';
import fs from 'fs';

const network = new StacksTestnet();
const contractName = 'tipflow-core';
const contractCode = fs.readFileSync('./contracts/tipflow-core.clar', 'utf8');

// Derive private key from mnemonic (use @stacks/wallet-sdk)
const senderKey = process.env.DEPLOYER_PRIVATE_KEY;

async function deployContract() {
  const txOptions = {
    contractName,
    codeBody: contractCode,
    senderKey,
    network,
    anchorMode: 1, // AnchorMode.Any
  };

  const transaction = await makeContractDeploy(txOptions);
  const broadcastResponse = await broadcastTransaction(transaction, network);

  console.log('Transaction ID:', broadcastResponse.txid);
  console.log('View on explorer:', `https://explorer.stacks.co/txid/${broadcastResponse.txid}?chain=testnet`);
}

deployContract().catch(console.error);
```

---

## Post-Deployment Steps

### 1. Note Contract Address

After deployment, note the contract address (it will be the deployer's address):

```
Contract Address: ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM (example)
Contract Name: tipflow-core
```

### 2. Update Environment Variables

Update `.env` with the deployed contract address:

```bash
TIPFLOW_CONTRACT_ADDRESS=ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM
TIPFLOW_CONTRACT_NAME=tipflow-core
```

### 3. Verify Deployment

Visit Stacks Explorer:
```
https://explorer.stacks.co/address/ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM?chain=testnet
```

You should see the `tipflow-core` contract listed.

### 4. Test Contract Functions

Use Clarinet console or Stacks Explorer to test read-only functions:

```clarity
;; In Clarinet console
(contract-call? .tipflow-core get-platform-stats)

;; Should return: {total-tips: u0, total-volume: u0, average-tip: u0}
```

### 5. Fund Test Wallets

Get testnet STX from the faucet:
- Visit: https://explorer.stacks.co/sandbox/faucet?chain=testnet
- Request STX for testing
- Send to mock creator addresses (listed in BACKEND_NOTES_FOR_FRONTEND.md)

---

## Testing the Deployed Contract

### Test Tip Transaction

```typescript
import { makeContractCall, broadcastTransaction } from '@stacks/transactions';
import { StacksTestnet } from '@stacks/network';

const network = new StacksTestnet();
const contractAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
const contractName = 'tipflow-core';

async function testTip() {
  const txOptions = {
    contractAddress,
    contractName,
    functionName: 'tip',
    functionArgs: [
      uintCV(10000), // 0.0001 sBTC in satoshis
      principalCV('ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG'),
      noneCV() // No message
    ],
    senderKey: process.env.TEST_SENDER_KEY,
    network,
  };

  const transaction = await makeContractCall(txOptions);
  const result = await broadcastTransaction(transaction, network);

  console.log('Tip sent! TX ID:', result.txid);
}

testTip();
```

---

## Monitoring & Debugging

### View Contract Events

Events are logged on-chain. Use Stacks API to fetch:

```bash
curl "https://api.testnet.hiro.so/extended/v1/contract/ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM.tipflow-core/events"
```

### Check Transaction Status

```bash
curl "https://api.testnet.hiro.so/extended/v1/tx/<txid>"
```

### Read Contract State

```bash
# Get platform stats
curl -X POST "https://api.testnet.hiro.so/v2/contracts/call-read/ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM/tipflow-core/get-platform-stats" \
  -H "Content-Type: application/json" \
  -d '{"sender":"ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM","arguments":[]}'
```

---

## Troubleshooting

### Issue: "Insufficient funds"
**Solution:** Fund the deployer address with testnet STX from the faucet.

### Issue: "Contract already exists"
**Solution:** Either:
1. Use a different contract name
2. Deploy from a different address
3. Update the existing contract (if possible)

### Issue: "Transaction stuck/pending"
**Solution:**
- Check Stacks network status
- Increase fee estimate
- Wait (testnet can be slow)

### Issue: "Invalid syntax error"
**Solution:** Run `clarinet check` before deploying

---

## Updating the Contract

**Important:** Clarity contracts are immutable once deployed. To "update":

1. **Option A:** Deploy a new version with a different name
   ```clarity
   tipflow-core-v2
   ```

2. **Option B:** Use a proxy pattern (advanced)
   - Deploy a proxy contract that points to implementation
   - Update proxy to point to new implementation

3. **Option C:** Migrate data to new contract
   - Deploy new contract
   - Migrate historical data (if needed)
   - Update frontend to use new contract

For MVP, we'll use Option A if updates are needed.

---

## Additional Resources

- [Clarinet Deployment Docs](https://docs.hiro.so/clarinet/guides/how-to-deploy-with-clarinet)
- [Stacks.js Contract Deploy](https://docs.hiro.so/reference/stacks.js/contract-deployment)
- [Stacks Explorer](https://explorer.stacks.co/?chain=testnet)
- [Stacks API Reference](https://docs.hiro.so/api)

---

## Deployment Checklist

Before deploying to production:

- [ ] All tests passing (`npm test`)
- [ ] Contract syntax valid (`clarinet check`)
- [ ] Security review completed
- [ ] Error handling tested
- [ ] Gas costs optimized
- [ ] Documentation updated
- [ ] Frontend team notified of contract address
- [ ] Test transactions executed successfully
- [ ] Monitoring set up
- [ ] Rollback plan in place (if needed)

---

**Last Updated:** October 4, 2025
**Status:** Ready for testnet deployment
**Contact:** Backend team for deployment coordination
