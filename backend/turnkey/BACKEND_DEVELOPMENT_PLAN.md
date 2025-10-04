# TipFlow Backend Development Plan
## Stacks Embedded Wallet Challenge - Backend Architecture & Implementation

**Last Updated:** October 4, 2025
**Project:** TipFlow - sBTC Social Tipping Hub
**Target:** $2,000 STX prize + $3,000 STX grant eligibility

---

## Executive Summary

TipFlow is a social tipping platform that enables creators to receive sBTC tips with minimal friction through Turnkey's embedded wallet SDK. This document outlines the complete backend architecture, smart contract design, and implementation roadmap.

### Core Value Proposition
- **Problem:** Creators lose 30-50% to Web2 platform fees; crypto tipping has high wallet friction
- **Solution:** Embedded wallets via Turnkey (email/passkey auth) + sBTC tipping on Stacks testnet
- **Target Flow:** Login → Tip → Settlement in <30 seconds

---

## Technical Architecture Overview

### Tech Stack
- **Blockchain:** Stacks testnet
- **Smart Contracts:** Clarity language
- **Transaction Library:** Stacks.js (@stacks/transactions v7.0.6)
- **Wallet Infrastructure:** Turnkey Embedded Wallet SDK
- **Testing:** Clarinet SDK v3.0.2, Vitest v3.1.3
- **Network:** Stacks testnet with sBTC support

### Key Challenges Identified
1. **Turnkey-Stacks Integration:** Turnkey doesn't explicitly list Stacks in supported networks, but operates at curve level (SECP256k1) which Stacks uses
2. **sBTC Handling:** Must use Stacks.js sBTC package for deposit/transfer operations
3. **Transaction Signing:** Need workaround for Stacks payload serialization with Turnkey
4. **Testnet sBTC:** Must configure testnet properly for sBTC minting and transfers

---

## Phase 1: Smart Contract Architecture

### 1.1 Core Tipping Contract (`tipflow-core.clar`)

**Purpose:** Handle sBTC tips between users with validation and event emission

**Contract Structure:**
```clarity
;; Constants
(define-constant contract-owner tx-sender)
(define-constant ERR_UNAUTHORIZED (err u100))
(define-constant ERR_INSUFFICIENT_BALANCE (err u101))
(define-constant ERR_INVALID_AMOUNT (err u102))
(define-constant ERR_SELF_TIP (err u103))
(define-constant MIN_TIP_AMOUNT u10000) ;; 0.0001 sBTC in satoshis

;; Data vars
(define-data-var total-tips-sent uint u0)
(define-data-var total-tips-received uint u0)

;; Maps
(define-map user-tips-sent principal uint)
(define-map user-tips-received principal uint)
(define-map tip-history
  {tipper: principal, recipient: principal, tx-id: uint}
  {amount: uint, timestamp: uint, message: (string-utf8 280)})

;; Main tipping function
(define-public (tip (amount uint) (recipient principal) (message (optional (string-utf8 280))))
  ;; Implementation details below
)

;; Read-only functions for tip history
(define-read-only (get-user-tips-sent (user principal))
  (default-to u0 (map-get? user-tips-sent user)))

(define-read-only (get-user-tips-received (user principal))
  (default-to u0 (map-get? user-tips-received user)))
```

**Key Functions:**

1. **`tip (amount uint) (recipient principal) (message optional)`**
   - Validates sender != recipient
   - Validates amount >= MIN_TIP_AMOUNT (0.0001 sBTC)
   - Uses `stx-transfer?` or integrates with sBTC token contract
   - Emits event for frontend tracking
   - Updates user statistics

2. **`get-tip-history (tipper principal) (recipient principal) (tx-id uint)`**
   - Returns tip details for transparency

3. **`get-total-tips-for-creator (creator principal)`**
   - Aggregates total tips received

**Security Considerations:**
- Prevent self-tipping
- Validate all inputs
- Prevent reentrancy (Clarity is naturally protected)
- Enforce minimum tip amounts to prevent spam
- Use `asserts!` for all validation

**Events to Emit:**
```clarity
(print {
  event: "tip-sent",
  tipper: tx-sender,
  recipient: recipient,
  amount: amount,
  timestamp: block-height,
  message: message
})
```

### 1.2 sBTC Integration Strategy

**Option A: Direct sBTC Token Contract Integration**
- Import official sBTC token trait
- Use `ft-transfer?` for sBTC transfers
- Requires sBTC token contract address on testnet

**Option B: Wrapper Contract**
- Create wrapper around sBTC deposit/withdrawal contracts
- Handle sBTC minting from Bitcoin deposits
- More complex but provides full control

**Recommended Approach:** Option A for MVP
- Simpler implementation
- Leverages existing sBTC infrastructure
- Focus on tipping functionality

### 1.3 Contract Deployment Plan

**Testnet Deployment Steps:**
1. Configure Clarinet.toml with contract settings
2. Write comprehensive unit tests (vitest)
3. Test locally with Clarinet
4. Deploy to Stacks testnet
5. Verify contract on explorer
6. Test tipping flow end-to-end

---

## Phase 2: Wallet Integration & Transaction Management

### 2.1 Turnkey Integration Architecture

**Challenge:** Turnkey doesn't explicitly list Stacks support
**Solution:** Turnkey operates at SECP256k1 curve level (same as Stacks)

**Integration Approach:**
```typescript
// Pseudo-code for Turnkey integration
import { TurnkeyClient } from '@turnkey/sdk-server';
import { makeContractCall, broadcastTransaction } from '@stacks/transactions';

class TurnkeyStacksWallet {
  async createWallet(email: string) {
    // Use Turnkey to create sub-organization (wallet)
    // Generate SECP256k1 key pair
    // Derive Stacks address from public key
  }

  async signStacksTransaction(txPayload: StacksTransaction) {
    // Serialize Stacks transaction
    // Get signature from Turnkey using SECP256k1
    // Attach signature to transaction
    // Return signed transaction
  }
}
```

**Key Implementation Details:**

1. **Wallet Creation Flow:**
   - User enters email/passkey
   - Turnkey creates sub-organization
   - Generate SECP256k1 private key in TEE
   - Derive Stacks address (version byte + hash160 of public key)
   - Store wallet metadata

2. **Transaction Signing Workflow:**
   ```typescript
   // Step 1: Build transaction with Stacks.js
   const txOptions = {
     contractAddress: TIPFLOW_CONTRACT_ADDRESS,
     contractName: 'tipflow-core',
     functionName: 'tip',
     functionArgs: [
       uintCV(tipAmount),
       principalCV(recipientAddress),
       someCV(stringUtf8CV(message))
     ],
     network: TESTNET_NETWORK,
     anchorMode: AnchorMode.Any,
     publicKey: turnkeyPublicKey, // From Turnkey
     fee: estimatedFee
   };

   const transaction = await makeContractCall(txOptions);

   // Step 2: Serialize transaction for signing
   const serializedTx = transaction.serialize();

   // Step 3: Sign with Turnkey
   const signature = await turnkeyClient.signRawPayload({
     signWith: walletAddress,
     payload: serializedTx.toString('hex'),
     encoding: 'hex.secp256k1'
   });

   // Step 4: Attach signature and broadcast
   transaction.auth.spendingCondition.signature = signature;
   const broadcastResponse = await broadcastTransaction(transaction, network);
   ```

3. **Session Management:**
   - Use Turnkey's session tokens for batch transactions
   - Implement rate limiting
   - Cache wallet addresses

### 2.2 sBTC Transaction Handling

**Required Components:**

1. **Testnet sBTC Acquisition:**
   - Use Stacks testnet faucet for STX
   - Use sBTC testnet bridge for minting test sBTC
   - Alternative: Direct contract interaction for testing

2. **Balance Checking:**
   ```typescript
   import { SbtcApiClientTestnet } from '@stacks/stacks.js';

   const sbtcClient = new SbtcApiClientTestnet();
   const balance = await sbtcClient.getBalance(userStacksAddress);
   ```

3. **Tip Transaction Construction:**
   ```typescript
   async function sendTip(
     senderWallet: TurnkeyWallet,
     recipient: string,
     amount: number, // in satoshis
     message: string
   ) {
     // Validate inputs
     if (amount < 10000) throw new Error('Minimum tip is 0.0001 sBTC');

     // Build contract call
     const tx = await makeContractCall({
       contractAddress: CONTRACT_ADDRESS,
       contractName: 'tipflow-core',
       functionName: 'tip',
       functionArgs: [
         uintCV(amount),
         principalCV(recipient),
         someCV(stringUtf8CV(message))
       ],
       senderKey: await senderWallet.getPrivateKey(), // via Turnkey
       network: TESTNET_NETWORK
     });

     // Broadcast
     const result = await broadcastTransaction(tx, TESTNET_NETWORK);
     return result.txid;
   }
   ```

### 2.3 Backend API Service Architecture

**Required Endpoints:**

```typescript
// API Structure (if using Next.js API routes)

// POST /api/wallet/create
// - Creates Turnkey embedded wallet
// - Returns Stacks address
interface CreateWalletRequest {
  email: string;
  authenticator?: 'email' | 'passkey';
}

// POST /api/tip/send
// - Initiates tip transaction
// - Signs with Turnkey
// - Broadcasts to Stacks network
interface SendTipRequest {
  senderAddress: string;
  recipientAddress: string;
  amount: number; // satoshis
  message?: string;
  walletId: string; // Turnkey wallet ID
}

// GET /api/tip/history/:address
// - Fetches tip history from contract
// - Returns formatted data
interface TipHistoryResponse {
  sent: Tip[];
  received: Tip[];
  totalSent: number;
  totalReceived: number;
}

// GET /api/balance/:address
// - Checks sBTC balance
interface BalanceResponse {
  sBTC: number;
  STX: number;
}

// GET /api/tip/status/:txid
// - Checks transaction status
interface TipStatusResponse {
  status: 'pending' | 'confirmed' | 'failed';
  confirmations: number;
  explorerUrl: string;
}
```

**Backend Service Structure:**
```
/backend
  /services
    - turnkeyService.ts    # Wallet creation & signing
    - stacksService.ts     # Stacks.js transaction handling
    - sbtcService.ts       # sBTC specific operations
    - contractService.ts   # Smart contract interactions
  /utils
    - validation.ts        # Input validation
    - constants.ts         # Network configs, addresses
    - errors.ts           # Error handling
  /types
    - wallet.ts
    - transaction.ts
    - api.ts
```

---

## Phase 3: Testing & Security

### 3.1 Smart Contract Testing (Clarinet)

**Test Cases:**
```typescript
// tests/tipflow-core.test.ts
import { Clarinet, Tx, Chain, Account } from '@hirosystems/clarinet-sdk';

describe('TipFlow Core Contract', () => {
  it('should allow valid tips between users', () => {
    // Test successful tip
  });

  it('should reject tips below minimum amount', () => {
    // Test minimum amount validation
  });

  it('should prevent self-tipping', () => {
    // Test self-tip rejection
  });

  it('should update tip statistics correctly', () => {
    // Test data integrity
  });

  it('should emit correct events on tip', () => {
    // Test event emission
  });

  it('should handle insufficient balance gracefully', () => {
    // Test balance check
  });
});
```

### 3.2 Integration Testing

**Turnkey-Stacks Integration Tests:**
- Wallet creation flow
- Address derivation accuracy
- Transaction signing
- Signature verification
- Error handling

**sBTC Flow Tests:**
- Balance queries
- Tip transactions
- Confirmation tracking
- Explorer link generation

### 3.3 Security Checklist

**Smart Contract Security:**
- Input validation on all public functions
- Access control where needed
- No reentrancy vulnerabilities (Clarity protected)
- Minimum amount enforcement
- Event logging for transparency
- Error handling for all edge cases

**Wallet Security:**
- Turnkey TEE for key storage
- Passkey authentication enabled
- Session management
- Rate limiting on API endpoints
- Input sanitization
- HTTPS only

**Transaction Security:**
- Signature validation
- Replay attack prevention
- Balance checks before broadcast
- Fee estimation
- Transaction timeout handling

---

## Phase 4: Deployment & DevOps

### 4.1 Testnet Configuration

**Clarinet.toml Setup:**
```toml
[project]
name = "tipflow"
description = "sBTC Social Tipping Hub"
authors = ["TipFlow Team"]
telemetry = false

[contracts.tipflow-core]
path = "contracts/tipflow-core.clar"
epoch = "latest"

[repl.analysis]
passes = ["check_checker"]
check_checker = {
  trusted_sender = false,
  trusted_caller = false,
  callee_filter = false
}
```

**Network Configuration:**
```typescript
// utils/constants.ts
import { StacksTestnet } from '@stacks/network';

export const TESTNET_NETWORK = new StacksTestnet();
export const STACKS_API_URL = 'https://api.testnet.hiro.so';
export const CONTRACT_ADDRESS = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'; // Update after deployment
export const CONTRACT_NAME = 'tipflow-core';

// Turnkey config
export const TURNKEY_API_BASE_URL = 'https://api.turnkey.com';
export const TURNKEY_ORGANIZATION_ID = process.env.TURNKEY_ORG_ID;
export const TURNKEY_API_PUBLIC_KEY = process.env.TURNKEY_API_PUBLIC_KEY;
export const TURNKEY_API_PRIVATE_KEY = process.env.TURNKEY_API_PRIVATE_KEY;
```

### 4.2 Environment Variables

```bash
# .env.local
TURNKEY_ORG_ID=your-org-id
TURNKEY_API_PUBLIC_KEY=your-public-key
TURNKEY_API_PRIVATE_KEY=your-private-key

STACKS_NETWORK=testnet
STACKS_API_URL=https://api.testnet.hiro.so

TIPFLOW_CONTRACT_ADDRESS=ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM
TIPFLOW_CONTRACT_NAME=tipflow-core

# Optional: for demo/testing
DEMO_WALLET_SEED=your-test-seed
```

### 4.3 Deployment Checklist

**Pre-Deployment:**
- [ ] All tests passing (unit + integration)
- [ ] Security audit on smart contract
- [ ] Turnkey organization configured
- [ ] Testnet STX acquired for deployments
- [ ] Environment variables configured
- [ ] API rate limits tested

**Smart Contract Deployment:**
```bash
# Deploy contract to testnet
clarinet integrate

# Verify deployment
stx contract-verify <contract-address> <contract-name>
```

**Backend Deployment:**
- [ ] Deploy API to Vercel/chosen platform
- [ ] Configure CORS properly
- [ ] Set up monitoring (Sentry, etc.)
- [ ] Configure rate limiting
- [ ] Test all endpoints on testnet

**Post-Deployment:**
- [ ] Verify contract on Stacks Explorer
- [ ] Test full user flow (onboard → tip → confirm)
- [ ] Monitor transaction success rates
- [ ] Set up error logging
- [ ] Document API endpoints

---

## Phase 5: Monitoring & Maintenance

### 5.1 Monitoring Strategy

**Metrics to Track:**
- Wallet creation success rate
- Transaction success/failure rates
- Average confirmation time
- API response times
- Error rates by endpoint
- User engagement metrics

**Tools:**
- Stacks Explorer for transaction monitoring
- Turnkey dashboard for wallet metrics
- Application monitoring (Vercel Analytics, Sentry)
- Custom logging for business metrics

### 5.2 Error Handling & Logging

**Error Categories:**
```typescript
enum ErrorType {
  WALLET_CREATION_FAILED = 'WALLET_CREATION_FAILED',
  INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE',
  INVALID_RECIPIENT = 'INVALID_RECIPIENT',
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',
  SIGNATURE_FAILED = 'SIGNATURE_FAILED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  CONTRACT_ERROR = 'CONTRACT_ERROR'
}

// Logging structure
interface LogEntry {
  timestamp: number;
  level: 'info' | 'warn' | 'error';
  category: ErrorType | 'SUCCESS';
  message: string;
  context: Record<string, any>;
  userId?: string;
  txId?: string;
}
```

---

## Implementation Timeline

### Week 1: Foundation
- **Day 1-2:** Smart contract development (`tipflow-core.clar`)
- **Day 3:** Contract testing with Clarinet
- **Day 4:** Deploy to testnet
- **Day 5:** Verify and test contract interaction

### Week 2: Integration
- **Day 6-7:** Turnkey wallet integration research & setup
- **Day 8-9:** Implement transaction signing with Turnkey
- **Day 10:** sBTC integration and testing

### Week 3: Backend Services
- **Day 11-12:** Build API endpoints
- **Day 13:** Integration testing
- **Day 14:** Security review and hardening

### Week 4: Polish & Deploy
- **Day 15-16:** End-to-end testing
- **Day 17:** Documentation
- **Day 18:** Final deployment
- **Day 19:** Demo preparation
- **Day 20:** Buffer for fixes

---

## Success Criteria

### Functional Requirements
- Users can create embedded wallets via email/passkey in <30s
- Users can send tips (0.0001-0.001 sBTC) with one click
- Transactions confirm on Stacks testnet
- Tip history is queryable
- Explorer links are generated for verification

### Technical Requirements
- Turnkey signs all transactions
- Smart contract handles sBTC transfers
- No security vulnerabilities in contract
- API endpoints are performant (<500ms p95)
- Error handling is comprehensive

### Demo Requirements
- Public Vercel deployment
- 15-second demo flow (login - tip - settlement)
- GitHub repo with README
- 3-minute video demo
- Working on testnet with real sBTC

---

## Risk Mitigation

### Risk 1: Turnkey-Stacks Compatibility
**Mitigation:**
- Early proof-of-concept for signature generation
- Fallback: Use standard Stacks wallet if Turnkey incompatible
- Contact Turnkey support for guidance

### Risk 2: sBTC Testnet Availability
**Mitigation:**
- Test early with testnet faucets
- Fallback: Use STX instead of sBTC for demo
- Document the intended sBTC flow

### Risk 3: Transaction Confirmation Times
**Mitigation:**
- Set proper expectations (Stacks blocks ~10 min)
- Implement optimistic UI updates
- Show pending states clearly

### Risk 4: Smart Contract Bugs
**Mitigation:**
- Comprehensive testing with Clarinet
- Code review
- Start with simple implementation
- Use established patterns

---

## Resources & References

### Documentation
- [Stacks.js Documentation](https://docs.hiro.so/reference/stacks.js)
- [Clarity Documentation](https://docs.stacks.co/clarity)
- [Turnkey Documentation](https://docs.turnkey.com)
- [sBTC Documentation](https://docs.stacks.co/concepts/sbtc)
- [Clarinet SDK](https://docs.hiro.so/clarinet)

### Code Examples
- [Stacks Fungible Token Tutorial](https://docs.stacks.co/guides-and-tutorials/tokens/creating-a-fungible-token)
- [sBTC Deposit Contract](https://docs.stacks.co/concepts/sbtc/clarity-contracts/sbtc-deposit)
- [Turnkey Examples](https://docs.turnkey.com/getting-started/examples)

### Tools
- [Stacks Explorer (Testnet)](https://explorer.stacks.co/?chain=testnet)
- [Hiro Sandbox](https://sandbox.hiro.so)
- [Testnet Faucet](https://explorer.stacks.co/sandbox/faucet?chain=testnet)

---

## Next Steps

1. **Immediate Actions:**
   - Set up Turnkey organization and get API keys
   - Acquire testnet STX for deployment
   - Start smart contract development
   - Create project structure

2. **Frontend Communication:**
   - Refer to `FRONTEND_HANDOFF.md` for API contracts
   - Coordinate on wallet state management
   - Align on error handling patterns
   - Share testnet addresses for integration testing

3. **Questions to Resolve:**
   - Confirm Turnkey SECP256k1 signing works with Stacks
   - Verify sBTC testnet availability
   - Decide on database needs for tip history (optional)
   - Finalize mock social feed data structure

---

**Document Status:** Living document - will be updated as implementation progresses
**Owner:** Backend Team
**Last Review:** October 4, 2025
