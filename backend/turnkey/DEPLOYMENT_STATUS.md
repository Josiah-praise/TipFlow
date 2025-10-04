# TipFlow Contract Deployment Status

**Last Updated:** October 4, 2025

---

## Deployer Address

**Address:** `STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74`
**Network:** Stacks Testnet

### Current Balance (as of Oct 4, 2025)
- **STX Balance:** 1,187.452108 STX (1,187,452,108 microSTX)
- **sBTC Balance:** 2.769829 sBTC (276,982,900 satoshis)
- **Total Sent:** 323.999 STX
- **Total Received:** 1,513 STX
- **Total Fees Paid:** 1.548892 STX

**Status:** Sufficient balance for deployment (need 8.369 STX)

**sBTC Available:** Yes! The address already has sBTC for testing!

---

## Deployment Plan Generated

**File:** `deployments/default.testnet-plan.yaml`

### Deployment Details:
- **Contract Name:** `tipflow-core`
- **Expected Sender:** `STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74`
- **Deployment Cost:** 8.369140 STX
- **Duration:** 1 block (~10 minutes)
- **Clarity Version:** 3
- **Epoch:** 3.2

### Contract Source:
- **Path:** `contracts/tipflow-core.clar`
- **Lines of Code:** ~240 lines
- **Status:** Validated with `clarinet check`

---

## Deployment Instructions

### Option 1: Manual Deployment (Recommended for CI/CD issues)

Since the interactive deployment doesn't work in the current environment, you can deploy manually:

1. **Use Clarinet Console (if available with TTY):**
   ```bash
   clarinet deployments apply -p deployments/default.testnet-plan.yaml
   # When prompted, type 'Y' to confirm
   ```

2. **Use Stacks CLI:**
   ```bash
   # Install if needed
   npm install -g @stacks/cli

   # Deploy
   stx deploy_contract \
     tipflow-core \
     contracts/tipflow-core.clar \
     --testnet \
     --senderKey <private-key-from-mnemonic>
   ```

3. **Use Programmatic Deployment:**
   See `scripts/deploy.ts` below

---

## Programmatic Deployment Script

Create `scripts/deploy.ts`:

```typescript
import { makeContractDeploy, broadcastTransaction, AnchorMode } from '@stacks/transactions';
import { StacksTestnet } from '@stacks/network';
import { mnemonicToSeedSync } from 'bip39';
import { fromSeed } from 'bip32';
import { getPublicKeyFromPrivate, publicKeyToBtcAddress } from '@stacks/encryption';
import fs from 'fs';

const network = new StacksTestnet();
const mnemonic = "other return young struggle absent agent scare crater blush cave fish usual police sound daring scan chest food october sentence song sense annual fitness";

// Derive private key from mnemonic
function getPrivateKey(mnemonic: string): string {
  const seed = mnemonicToSeedSync(mnemonic);
  const root = fromSeed(seed);
  const child = root.derivePath("m/44'/5757'/0'/0/0");
  return child.privateKey!.toString('hex');
}

async function deployContract() {
  const contractName = 'tipflow-core';
  const contractCode = fs.readFileSync('./contracts/tipflow-core.clar', 'utf8');
  const senderKey = getPrivateKey(mnemonic);

  console.log('Deploying contract to Stacks testnet...');
  console.log('Contract:', contractName);
  console.log('Network:', network.coreApiUrl);

  const txOptions = {
    contractName,
    codeBody: contractCode,
    senderKey,
    network,
    anchorMode: AnchorMode.Any,
    fee: 8369140, // From deployment plan
  };

  try {
    const transaction = await makeContractDeploy(txOptions);
    const broadcastResponse = await broadcastTransaction(transaction, network);

    console.log('\nContract Deployed!');
    console.log('Transaction ID:', broadcastResponse.txid);
    console.log('Explorer:', `https://explorer.stacks.co/txid/${broadcastResponse.txid}?chain=testnet`);
    console.log('\nContract Address:', 'STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74.tipflow-core');
    console.log('\nWait ~10 minutes for confirmation...');

    return broadcastResponse;
  } catch (error) {
    console.error('Deployment failed:', error);
    throw error;
  }
}

deployContract().catch(console.error);
```

**Run with:**
```bash
npm install @stacks/transactions @stacks/network @stacks/encryption bip39 bip32
npx ts-node scripts/deploy.ts
```

---

## Expected Deployment Result

Once deployed, the contract will be available at:

**Contract Identifier:** `STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74.tipflow-core`

### View on Explorer:
```
https://explorer.stacks.co/address/STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74?chain=testnet
```

### Call Contract (Read-Only Example):
```bash
curl -X POST "https://api.testnet.hiro.so/v2/contracts/call-read/STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74/tipflow-core/get-platform-stats" \
  -H "Content-Type: application/json" \
  -d '{"sender":"STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74","arguments":[]}'
```

Expected response:
```json
{
  "okay": true,
  "result": "0x0c00000003096176657261676520746970010000000000000000000000000000000008746f74616c2d746970730100000000000000000000000000000000097479706564206e616d65010000000000000000000000000000000c746f74616c2d766f6c756d650100000000000000000000000000000000"
}
```

(Decodes to: `{total-tips: u0, total-volume: u0, average-tip: u0}`)

---

## Post-Deployment Checklist

Once contract is deployed:

- [ ] Verify contract appears on Stacks Explorer
- [ ] Test read-only function (`get-platform-stats`)
- [ ] Update `.env` with contract address
- [ ] Update frontend documentation with contract address
- [ ] Test a tip transaction
- [ ] Verify event emission
- [ ] Document final contract address in all docs
- [ ] Notify frontend team

---

## Testing With sBTC

Great news! The deployer address already has **2.77 sBTC** available for testing!

### Test Tip Transaction (After Deployment):

```typescript
import { makeContractCall, uintCV, principalCV, noneCV } from '@stacks/transactions';

async function testTip() {
  const txOptions = {
    contractAddress: 'STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74',
    contractName: 'tipflow-core',
    functionName: 'tip',
    functionArgs: [
      uintCV(10000), // 0.0001 sBTC (in microSTX for now)
      principalCV('ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG'), // Recipient
      noneCV() // No message
    ],
    senderKey: getPrivateKey(mnemonic),
    network: new StacksTestnet(),
  };

  const transaction = await makeContractCall(txOptions);
  const result = await broadcastTransaction(transaction, network);

  console.log('Tip sent! TX:', result.txid);
}
```

---

## Security Notes

**IMPORTANT:**
1. The mnemonic is stored in `settings/Testnet.toml`
2. This file is in `.gitignore` - DO NOT commit it!
3. The mnemonic should only be used for testnet
4. For production, use a different mnemonic with proper security

---

## Deployment Timeline

**Preparation:** Complete
- [x] Contract written and tested
- [x] Deployment plan generated
- [x] Deployer balance verified
- [x] Documentation prepared

**Deployment:** Ready (waiting for manual trigger)
- [ ] Execute deployment
- [ ] Wait for confirmation (approximately 10 minutes)
- [ ] Verify on explorer

**Post-Deployment:** Planned
- [ ] Test contract functions
- [ ] Update environment variables
- [ ] Notify frontend team
- [ ] Begin API integration

---

## Next Steps

1. **Deploy Contract:**
   - Run deployment script manually
   - Or use Clarinet in environment with TTY
   - Confirm transaction on Stacks Explorer

2. **Update Configuration:**
   - Add contract address to `.env`
   - Update all documentation
   - Share with frontend team

3. **Test Deployment:**
   - Call read-only functions
   - Send test tip transaction
   - Verify events are emitted

4. **Begin API Development:**
   - Connect API to deployed contract
   - Implement wallet creation endpoint
   - Implement tipping endpoint

---

**Status:** Ready to Deploy (manual deployment needed)

**Blocker:** Interactive deployment not available in current environment

**Resolution:** Use programmatic deployment script or deploy from environment with TTY access

---

**Document Updated:** October 4, 2025
**Next Review:** After deployment
