# Frontend Developer Handoff Document
## TipFlow - sBTC Social Tipping Hub

**Last Updated:** October 4, 2025
**Backend Contact:** Backend Team
**Project:** Stacks Embedded Wallet Challenge

---

## Overview

This document contains everything the frontend team needs to integrate with the TipFlow backend. The backend handles Turnkey wallet management, Stacks blockchain transactions, and sBTC tipping functionality.

**Your Goal:** Build a React-based UI where users can:
1. Create an embedded wallet (email/passkey login) in <30 seconds
2. View a mock social feed with 5 posts
3. Tip creators in sBTC (0.0001-0.001 sBTC) with one click
4. See tip confirmations with confetti animation + USD value + explorer link

---

## Architecture Overview

```
┌─────────────┐
│   Frontend  │  (Your responsibility)
│   (React)   │  - UI/UX
│             │  - Wallet state management
│             │  - API calls to backend
└──────┬──────┘
       │ REST API
       │
┌──────▼──────┐
│   Backend   │  (Our responsibility)
│   API       │  - Turnkey integration
│             │  - Transaction signing
│             │  - Smart contract calls
└──────┬──────┘
       │
┌──────▼──────────────────────┐
│  Stacks Blockchain (Testnet)│
│  - Smart contract execution │
│  - sBTC transfers           │
└─────────────────────────────┘
```

**What You Don't Need to Worry About:**
- Turnkey SDK integration (backend handles it)
- Stacks.js transaction building (backend handles it)
- Transaction signing (backend handles it)
- Smart contract interaction (backend handles it)

**What You Should Focus On:**
- Beautiful, intuitive UI
- Wallet state management (addresses, balances)
- Calling backend API endpoints
- Displaying transaction status
- Animations and UX polish

---

## API Endpoints

### Base URL
- **Development:** `http://localhost:3000/api` (or your backend port)
- **Production:** `https://tipflow.vercel.app/api` (TBD)

### Authentication
**Note:** For MVP, we're not implementing complex auth. Wallet ID will be stored in frontend state/localStorage after creation.

---

### 1. Create Wallet

**Endpoint:** `POST /api/wallet/create`

**Description:** Creates a new Turnkey embedded wallet for a user.

**Request Body:**
```typescript
{
  email: string;           // User's email address
  authenticator?: 'email' | 'passkey';  // Default: 'email'
}
```

**Response (Success - 201):**
```typescript
{
  success: true;
  data: {
    walletId: string;           // Turnkey wallet ID (store this!)
    stacksAddress: string;      // Stacks address (ST...)
    publicKey: string;          // Public key (hex)
    createdAt: number;          // Timestamp
  }
}
```

**Response (Error - 400/500):**
```typescript
{
  success: false;
  error: {
    code: 'WALLET_CREATION_FAILED' | 'INVALID_EMAIL';
    message: string;
  }
}
```

**Frontend Implementation Example:**
```typescript
async function createWallet(email: string) {
  const response = await fetch('/api/wallet/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, authenticator: 'email' })
  });

  const result = await response.json();

  if (result.success) {
    // Store wallet info
    localStorage.setItem('walletId', result.data.walletId);
    localStorage.setItem('stacksAddress', result.data.stacksAddress);
    return result.data;
  } else {
    throw new Error(result.error.message);
  }
}
```

**UI Considerations:**
- Show loading state during wallet creation (can take 2-5 seconds)
- Display the Stacks address after creation
- Consider QR code for address sharing
- Store walletId securely (localStorage is fine for demo)

---

### 2. Send Tip

**Endpoint:** `POST /api/tip/send`

**Description:** Sends an sBTC tip from one user to a creator.

**Request Body:**
```typescript
{
  walletId: string;           // Sender's Turnkey wallet ID
  senderAddress: string;      // Sender's Stacks address (for validation)
  recipientAddress: string;   // Creator's Stacks address
  amount: number;             // Amount in satoshis (10000 = 0.0001 sBTC)
  message?: string;           // Optional tip message (max 280 chars)
}
```

**Response (Success - 200):**
```typescript
{
  success: true;
  data: {
    txId: string;               // Transaction ID
    status: 'pending';          // Initial status
    explorerUrl: string;        // Link to Stacks explorer
    estimatedConfirmation: number;  // Estimated time in seconds (~600s)
  }
}
```

**Response (Error - 400/500):**
```typescript
{
  success: false;
  error: {
    code: 'INSUFFICIENT_BALANCE' | 'INVALID_RECIPIENT' | 'AMOUNT_TOO_LOW' | 'TRANSACTION_FAILED';
    message: string;
    details?: {
      currentBalance?: number;
      minimumAmount?: number;
    }
  }
}
```

**Frontend Implementation Example:**
```typescript
async function sendTip(recipientAddress: string, amount: number, message?: string) {
  const walletId = localStorage.getItem('walletId');
  const senderAddress = localStorage.getItem('stacksAddress');

  const response = await fetch('/api/tip/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      walletId,
      senderAddress,
      recipientAddress,
      amount,
      message
    })
  });

  const result = await response.json();

  if (result.success) {
    // Show success animation (confetti!)
    // Display explorer link
    return result.data;
  } else {
    // Show error message
    throw new Error(result.error.message);
  }
}
```

**UI Considerations:**
- **Amount Input:**
  - Show sBTC amounts (0.0001 - 0.001)
  - Convert to satoshis for API (multiply by 100,000,000)
  - Show USD equivalent (you may need a price feed API)
- **Message Input:**
  - Optional text area
  - Max 280 characters (like a tweet)
- **Confirmation:**
  - Show "Tip Sent!" message
  - Trigger confetti animation (use `react-confetti`)
  - Display transaction ID
  - Show clickable explorer link
  - Display estimated confirmation time (~10 minutes for Stacks)

---

### 3. Get Balance

**Endpoint:** `GET /api/balance/:address`

**Description:** Retrieves sBTC and STX balance for a Stacks address.

**URL Parameters:**
- `address`: Stacks address (ST...)

**Response (Success - 200):**
```typescript
{
  success: true;
  data: {
    address: string;
    balances: {
      sBTC: number;      // Balance in satoshis
      STX: number;       // Balance in microSTX
    },
    formatted: {
      sBTC: string;      // "0.0005 sBTC"
      STX: string;       // "1.5 STX"
    }
  }
}
```

**Frontend Implementation Example:**
```typescript
async function getBalance(address: string) {
  const response = await fetch(`/api/balance/${address}`);
  const result = await response.json();

  if (result.success) {
    return result.data;
  } else {
    throw new Error('Failed to fetch balance');
  }
}

// Use in component
useEffect(() => {
  const address = localStorage.getItem('stacksAddress');
  if (address) {
    getBalance(address).then(data => {
      setBalance(data.balances.sBTC);
    });
  }
}, []);
```

**UI Considerations:**
- Display balance in header/nav
- Refresh after each tip
- Show loading skeleton while fetching
- Consider polling every 30s for updates

---

### 4. Get Tip History

**Endpoint:** `GET /api/tip/history/:address`

**Description:** Retrieves tip history (sent and received) for an address.

**URL Parameters:**
- `address`: Stacks address (ST...)

**Query Parameters (Optional):**
- `limit`: Number of tips to return (default: 50)
- `offset`: Pagination offset (default: 0)

**Response (Success - 200):**
```typescript
{
  success: true;
  data: {
    address: string;
    sent: Array<{
      txId: string;
      recipient: string;
      amount: number;           // satoshis
      message?: string;
      timestamp: number;        // Unix timestamp
      status: 'confirmed' | 'pending';
      explorerUrl: string;
    }>;
    received: Array<{
      txId: string;
      sender: string;
      amount: number;           // satoshis
      message?: string;
      timestamp: number;
      status: 'confirmed' | 'pending';
      explorerUrl: string;
    }>;
    stats: {
      totalSent: number;        // Total sBTC sent (satoshis)
      totalReceived: number;    // Total sBTC received (satoshis)
      tipsSent: number;         // Count
      tipsReceived: number;     // Count
    }
  }
}
```

**Frontend Implementation Example:**
```typescript
async function getTipHistory(address: string) {
  const response = await fetch(`/api/tip/history/${address}?limit=20`);
  const result = await response.json();

  if (result.success) {
    return result.data;
  }
  throw new Error('Failed to fetch history');
}
```

**UI Considerations:**
- Stretch goal feature (nice-to-have)
- Display in a dashboard/profile section
- Show sent vs received tabs
- Format timestamps nicely (e.g., "2 hours ago")
- Link to explorer for each transaction

---

### 5. Get Transaction Status

**Endpoint:** `GET /api/tip/status/:txId`

**Description:** Check the status of a specific transaction.

**URL Parameters:**
- `txId`: Transaction ID (0x...)

**Response (Success - 200):**
```typescript
{
  success: true;
  data: {
    txId: string;
    status: 'pending' | 'confirmed' | 'failed';
    confirmations: number;
    blockHeight?: number;
    timestamp?: number;
    explorerUrl: string;
  }
}
```

**Frontend Implementation Example:**
```typescript
// Poll for transaction status
async function waitForConfirmation(txId: string) {
  const pollInterval = 10000; // 10 seconds

  const checkStatus = async () => {
    const response = await fetch(`/api/tip/status/${txId}`);
    const result = await response.json();

    if (result.data.status === 'confirmed') {
      return result.data; // Done!
    } else if (result.data.status === 'failed') {
      throw new Error('Transaction failed');
    } else {
      // Still pending, check again
      await new Promise(resolve => setTimeout(resolve, pollInterval));
      return checkStatus();
    }
  };

  return checkStatus();
}
```

**UI Considerations:**
- Show pending state with spinner
- Update UI when confirmed
- Don't poll too aggressively (10-15s interval is fine)
- Stacks blocks are ~10 minutes, so set expectations

---

## Data Types & Interfaces

### TypeScript Definitions

```typescript
// Wallet Types
interface Wallet {
  walletId: string;
  stacksAddress: string;
  publicKey: string;
  createdAt: number;
}

// Tip Types
interface Tip {
  txId: string;
  sender: string;
  recipient: string;
  amount: number;           // satoshis
  amountFormatted: string;  // "0.0001 sBTC"
  message?: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
  explorerUrl: string;
}

// Balance Types
interface Balance {
  sBTC: number;   // satoshis
  STX: number;    // microSTX
}

// API Response Wrapper
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}
```

### Conversion Utilities

```typescript
// Convert satoshis to sBTC
function satsToBTC(sats: number): string {
  return (sats / 100_000_000).toFixed(8);
}

// Convert sBTC to satoshis
function btcToSats(btc: number): number {
  return Math.floor(btc * 100_000_000);
}

// Format sBTC for display
function formatSBTC(sats: number): string {
  const btc = satsToBTC(sats);
  return `${parseFloat(btc).toFixed(4)} sBTC`;
}

// Format timestamp
function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  const now = Date.now();
  const diff = now - date.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}
```

---

## UI/UX Requirements

### 1. Onboarding Flow (Wallet Creation)

**Screens:**
1. **Landing Page:**
   - Hero section explaining TipFlow
   - "Get Started" button

2. **Email Entry:**
   - Input field for email
   - "Create Wallet" button
   - Loading state during creation (2-5s)

3. **Success:**
   - Show Stacks address
   - "Copy Address" button
   - "Continue to Feed" button

**Design Notes:**
- Keep it minimal and fast
- Goal: <30 seconds from landing to wallet created
- Show progress indicators

### 2. Social Feed (Main Screen)

**Layout:**
```
┌────────────────────────────────┐
│  [TipFlow Logo]    [Balance]   │  ← Header
├────────────────────────────────┤
│                                │
│  ┌──────────────────────────┐ │
│  │ Post #1                  │ │
│  │ Creator: @creator1       │ │
│  │ Content: "Check out..."  │ │
│  │                          │ │
│  │ [Tip sBTC] [$0.50] [Send]│ │
│  └──────────────────────────┘ │
│                                │
│  ┌──────────────────────────┐ │
│  │ Post #2                  │ │
│  │ ...                      │ │
│  └──────────────────────────┘ │
│                                │
└────────────────────────────────┘
```

**Mock Data Structure:**
```typescript
interface Post {
  id: string;
  creator: {
    name: string;
    username: string;
    stacksAddress: string;  // This is what you send tips to
    avatar?: string;
  };
  content: string;
  timestamp: number;
  likes?: number;  // Optional, just for show
}

// 5 Mock Posts
const mockPosts: Post[] = [
  {
    id: '1',
    creator: {
      name: 'Alice Developer',
      username: '@alice',
      stacksAddress: 'ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG',
      avatar: '/avatars/alice.png'
    },
    content: 'Just shipped a new feature! Check it out',
    timestamp: Date.now() - 3600000,
    likes: 42
  },
  // ... 4 more posts
];
```

**Tip Button Component:**
- Quick tip buttons: $0.50, $1.00, $2.00 (or 0.0001, 0.0002, 0.0005 sBTC)
- Custom amount input
- Optional message field
- "Send Tip" button
- Loading state during transaction

### 3. Tip Confirmation Screen

**On successful tip:**
- Trigger confetti animation (`react-confetti` library)
- Show modal/toast with:
  - ✅ "Tip Sent!"
  - Amount sent
  - USD equivalent
  - Transaction ID
  - Link to Stacks Explorer
  - Estimated confirmation time
- Auto-dismiss after 5s or manual close

**Example Modal:**
```
┌────────────────────────────┐
│    Tip Sent!              │
│                            │
│  You tipped @alice         │
│  0.0001 sBTC (~$5.00)      │
│                            │
│  TxID: 0x1234...           │
│  [View on Explorer]        │
│                            │
│  Confirming in ~10 min...  │
│                            │
│  [Close]                   │
└────────────────────────────┘
```

### 4. Balance Display

**Header Component:**
- Display current sBTC balance
- Refresh button
- Link to tip history (stretch goal)

**Example:**
```
[TipFlow] ────────────── [0.0050 sBTC] [↻]
```

---

## MVP vs Stretch Goals

### MVP (Required for Demo)
- Wallet creation (email auth)
- Mock social feed (5 posts)
- Tip sBTC functionality
- Confetti animation on tip
- Explorer link display
- Balance display

### Stretch Goals (Nice-to-Have)
- Tip history dashboard
- Shareable tip NFTs
- Passkey authentication
- Real-time balance updates (WebSocket)
- Creator profiles
- USD price conversion (CoinGecko API)

---

## Recommended Libraries

### Core
- **React** (Next.js recommended for Vercel deployment)
- **TypeScript** (strongly recommended)
- **Tailwind CSS** (for styling, matches Turnkey aesthetic)

### UI Components
- **react-confetti** - For celebration animation
- **react-hot-toast** - For notifications
- **framer-motion** - For smooth animations
- **react-icons** - For icons

### Utilities
- **axios** or **fetch** - API calls
- **date-fns** - Date formatting
- **react-query** or **swr** - Data fetching & caching (optional but recommended)

### Example Package.json
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "next": "^14.0.0",
    "react-confetti": "^6.1.0",
    "react-hot-toast": "^2.4.1",
    "framer-motion": "^10.16.0",
    "react-icons": "^4.11.0",
    "date-fns": "^2.30.0",
    "axios": "^1.6.0"
  }
}
```

---

## Testing Your Integration

### 1. Get Test sBTC

**Option A: Backend provides test addresses**
- We'll pre-fund some creator addresses with testnet sBTC
- Use these for the mock feed

**Option B: Use Stacks Testnet Faucet**
- Visit: https://explorer.stacks.co/sandbox/faucet?chain=testnet
- Request STX for your test wallet
- (sBTC faucet TBD - we'll provide instructions)

### 2. Test Wallet Creation

```bash
curl -X POST http://localhost:3000/api/wallet/create \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com"}'
```

Expected response:
```json
{
  "success": true,
  "data": {
    "walletId": "tk_123abc...",
    "stacksAddress": "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
    "publicKey": "02ab...",
    "createdAt": 1696435200
  }
}
```

### 3. Test Tipping

```bash
curl -X POST http://localhost:3000/api/tip/send \
  -H "Content-Type: application/json" \
  -d '{
    "walletId": "tk_123abc...",
    "senderAddress": "ST1PQHQKV0...",
    "recipientAddress": "ST2CY5V39N...",
    "amount": 10000,
    "message": "Great post!"
  }'
```

### 4. Mock Data for Development

While backend is being built, you can use this mock API:

```typescript
// utils/mockApi.ts
export const mockApi = {
  createWallet: async (email: string) => {
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate delay
    return {
      success: true,
      data: {
        walletId: 'mock_wallet_' + Date.now(),
        stacksAddress: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM',
        publicKey: '02ab1234...',
        createdAt: Date.now()
      }
    };
  },

  sendTip: async (data: any) => {
    await new Promise(resolve => setTimeout(resolve, 1500));
    return {
      success: true,
      data: {
        txId: '0x' + Math.random().toString(16).substr(2, 32),
        status: 'pending',
        explorerUrl: 'https://explorer.stacks.co/txid/0x123...',
        estimatedConfirmation: 600
      }
    };
  },

  getBalance: async (address: string) => {
    return {
      success: true,
      data: {
        address,
        balances: { sBTC: 50000, STX: 1000000 },
        formatted: { sBTC: '0.0005 sBTC', STX: '1.0 STX' }
      }
    };
  }
};
```

---

## Error Handling

### Common Errors to Handle

```typescript
// Error codes from backend
enum ErrorCode {
  // Wallet errors
  WALLET_CREATION_FAILED = 'WALLET_CREATION_FAILED',
  INVALID_EMAIL = 'INVALID_EMAIL',

  // Transaction errors
  INSUFFICIENT_BALANCE = 'INSUFFICIENT_BALANCE',
  INVALID_RECIPIENT = 'INVALID_RECIPIENT',
  AMOUNT_TOO_LOW = 'AMOUNT_TOO_LOW',
  TRANSACTION_FAILED = 'TRANSACTION_FAILED',

  // Network errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT'
}

// User-friendly error messages
const errorMessages: Record<ErrorCode, string> = {
  WALLET_CREATION_FAILED: 'Failed to create wallet. Please try again.',
  INVALID_EMAIL: 'Please enter a valid email address.',
  INSUFFICIENT_BALANCE: 'Insufficient sBTC balance. Please add funds.',
  INVALID_RECIPIENT: 'Invalid recipient address.',
  AMOUNT_TOO_LOW: 'Minimum tip amount is 0.0001 sBTC.',
  TRANSACTION_FAILED: 'Transaction failed. Please try again.',
  NETWORK_ERROR: 'Network error. Please check your connection.',
  TIMEOUT: 'Request timed out. Please try again.'
};

// Error handling utility
function handleApiError(error: any): string {
  if (error.error?.code && errorMessages[error.error.code]) {
    return errorMessages[error.error.code];
  }
  return error.error?.message || 'An unexpected error occurred.';
}
```

### Display Errors to Users

```typescript
// Example with react-hot-toast
import toast from 'react-hot-toast';

async function sendTipWithErrorHandling() {
  try {
    const result = await sendTip(recipient, amount);
    toast.success('Tip sent! 🎉');
    return result;
  } catch (error) {
    const errorMessage = handleApiError(error);
    toast.error(errorMessage);
    throw error;
  }
}
```

---

## Responsive Design Notes

### Breakpoints (Tailwind)
- **Mobile:** < 640px
- **Tablet:** 640px - 1024px
- **Desktop:** > 1024px

### Key Considerations
- Feed should be single column on mobile
- Tip buttons should be thumb-friendly (min 44px height)
- Balance should be visible but not obtrusive on mobile
- Confetti should work well on all screen sizes

---

## Important Links

### Stacks Explorer (Testnet)
- **URL:** https://explorer.stacks.co/?chain=testnet
- **Use:** View transactions, verify addresses, check balances

### Testnet Faucet
- **URL:** https://explorer.stacks.co/sandbox/faucet?chain=testnet
- **Use:** Get test STX

### Backend Repository
- **URL:** (Will be provided)
- **Docs:** Check `/docs` folder for additional info

---

## Communication Protocol

### When to Contact Backend Team

**Immediate Contact Needed:**
- API endpoint not responding
- Unexpected error codes
- Data format mismatches
- Missing functionality

**Questions Welcome:**
- Clarification on business logic
- Edge case handling
- Performance concerns
- Additional endpoints needed

### How to Report Issues

```markdown
**Issue Template:**
- Endpoint: /api/tip/send
- Request: { walletId: "...", amount: 10000 }
- Expected: Transaction ID
- Actual: 500 Internal Server Error
- Error: { code: "UNKNOWN", message: "..." }
```

---

## Frontend Checklist

### Pre-Development
- [ ] Review this document thoroughly
- [ ] Set up development environment
- [ ] Install recommended libraries
- [ ] Create mock data for posts
- [ ] Set up mock API for offline development

### During Development
- [ ] Implement wallet creation flow
- [ ] Build social feed UI
- [ ] Implement tip functionality
- [ ] Add confetti animation
- [ ] Display transaction status
- [ ] Handle all error states
- [ ] Test with mock API
- [ ] Responsive design testing

### Integration
- [ ] Connect to backend API (staging)
- [ ] Test all endpoints
- [ ] Verify error handling
- [ ] End-to-end flow testing
- [ ] Performance testing

### Pre-Launch
- [ ] Cross-browser testing
- [ ] Mobile testing
- [ ] Accessibility check (basic)
- [ ] Loading states polished
- [ ] Error messages user-friendly
- [ ] Demo flow rehearsed (under 15s)

---

## Demo Flow (15 seconds target)

**Step-by-step for demo video:**

1. **0-5s:** Landing page - Enter email - Click "Create Wallet"
2. **5-8s:** Wallet created - See address - Navigate to feed
3. **8-12s:** See post - Click "Tip" - Select $0.50 - Click "Send"
4. **12-15s:** Confetti animation - Transaction confirmed - Explorer link shown

**Practice this flow!** The 15-second target is tight but achievable with good UX.

---

## Pro Tips

### Performance
- Lazy load the feed if you add more posts
- Cache balance queries (30s TTL)
- Debounce amount inputs
- Use optimistic UI updates for tips

### UX Polish
- Add haptic feedback on mobile (if supported)
- Smooth transitions between states
- Show skeleton loaders, not blank screens
- Make explorer links open in new tab
- Copy address with one click

### Accessibility
- Proper alt text for images
- Keyboard navigation support
- ARIA labels for buttons
- High contrast mode support
- Focus states visible

---

## Updates & Changelog

### October 4, 2025 - Initial Handoff
- Complete API documentation provided
- All endpoints defined
- Mock data structure shared
- Error handling guide included

### Future Updates
Backend team will notify you of:
- New endpoints
- Breaking changes (with migration guide)
- Performance improvements
- Bug fixes

---

## Additional Resources

### Design Inspiration
- [Turnkey Design System](https://www.turnkey.com) - For wallet UX
- [Farcaster](https://www.farcaster.xyz) - For social feed ideas
- [Lens Protocol](https://www.lens.xyz) - For tipping UX

### Technical References
- [Next.js Docs](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [React Confetti](https://github.com/alampros/react-confetti)

---

## Success Criteria

Your frontend is ready when:
- User can create wallet in <30 seconds
- Feed displays 5 mock posts
- Tip button works for all posts
- Confetti triggers on successful tip
- Transaction ID + explorer link shown
- Balance updates after tip
- All error states handled gracefully
- Works on mobile and desktop
- Demo flow takes <15 seconds

---

**Questions?** Contact the backend team immediately. We're here to help!

**Good luck, and let's build something amazing together!**
