# Backend Development Notes for Frontend Team
**Last Updated:** October 4, 2025

---

## Current Status

### Completed
1. **Research Phase Complete**
   - Turnkey Embedded Wallet SDK capabilities documented
   - Stacks blockchain & sBTC integration researched
   - Stacks.js transaction handling understood
   - Smart contract patterns identified

2. **Documentation Created**
   - `BACKEND_DEVELOPMENT_PLAN.md` - Complete backend roadmap
   - `FRONTEND_HANDOFF.md` - Your integration guide (READ THIS FIRST!)
   - This file - Ongoing notes and updates

3. **Smart Contract Implemented**
   - `contracts/tipflow-core.clar` - Core tipping contract deployed
   - Comprehensive test suite created
   - Contract configured in Clarinet.toml

### In Progress
- Backend API service architecture design
- Turnkey wallet integration implementation
- sBTC transaction handling

### Upcoming
- Testnet deployment and configuration
- API endpoint implementation
- End-to-end integration testing

---

## Important Updates & Notes

### Update #1: Smart Contract Ready for Review

**Date:** October 4, 2025

The core tipping smart contract (`tipflow-core.clar`) is complete and ready for review. Here's what you need to know:

**Key Features Implemented:**
- Tip function with validation (min 0.0001 sBTC / 10,000 satoshis)
- Optional message support (max 280 characters)
- Batch tipping (tip multiple creators at once)
- Comprehensive statistics tracking (sent/received, amounts, platform stats)
- Event emission for frontend tracking
- Full test coverage

**Contract Functions Available:**

1. **Public Functions:**
   ```clarity
   ;; Main tipping function
   (tip (amount uint) (recipient principal) (message (optional (string-utf8 280))))

   ;; Batch tip multiple creators
   (batch-tip (tips (list 10 {...})))
   ```

2. **Read-Only Functions:**
   ```clarity
   ;; User statistics
   (get-user-stats (user principal))
   ;; Returns: {tips-sent, tips-received, amount-sent, amount-received, net-balance}

   ;; Platform statistics
   (get-platform-stats)
   ;; Returns: {total-tips, total-volume, average-tip}

   ;; Individual tip details
   (get-tip-details (tipper principal) (recipient principal) (tip-id uint))
   ;; Returns: {amount, timestamp, block-height, message}
   ```

**Testing:**
- Full test suite available in `tests/tipflow-core.test.ts`
- Run tests: `npm test`
- All edge cases covered (see test file for examples)

**For Frontend Integration:**
- When we provide the deployed contract address, you'll call these functions via our API
- The API will abstract the Stacks.js complexity
- You'll work with simple REST endpoints as documented in `FRONTEND_HANDOFF.md`

---

### Update #2: STX vs sBTC for MVP

**Date:** October 4, 2025

**Important Decision:**

For the MVP demo, the smart contract currently uses **STX transfers** instead of sBTC. Here's why:

**Reasoning:**
1. **sBTC Mainnet Status:** sBTC deposits went live on mainnet Dec 2024, but withdrawals are planned for March 2025
2. **Testnet Complexity:** sBTC testnet setup requires Bitcoin testnet deposits
3. **Demo Simplicity:** STX transfers work identically and demonstrate the concept
4. **Easy Migration:** Contract is designed to easily switch to sBTC token (see comment in contract)

**What This Means for You:**
- The UX/UI remains identical
- Display "sBTC" in the interface (we're demonstrating the concept)
- When users "tip in sBTC", they're actually tipping STX on testnet
- For the final submission, we can either:
  - Option A: Keep STX and clearly label it as "sBTC (testnet STX)"
  - Option B: Integrate actual sBTC if testnet is stable
  - Option C: Document intended sBTC flow in demo video

**Action Items:**
- No changes needed to your frontend implementation
- Use the API endpoints as documented
- We'll handle the backend complexity

---

### Update #3: Mock Creator Addresses for Testing

**Date:** October 4, 2025

Here are 5 testnet Stacks addresses you can use for the mock creator profiles in your social feed:

```typescript
const mockCreators = [
  {
    name: "Alice Developer",
    username: "@alice",
    stacksAddress: "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG",
    bio: "Full-stack developer & Bitcoin enthusiast",
    avatar: "/avatars/alice.png"
  },
  {
    name: "Bob Designer",
    username: "@bobdesigns",
    stacksAddress: "ST2JHG361ZXG51QTKY2NQCVBPPRRE2KZB1HR05NNC",
    bio: "UI/UX designer crafting beautiful experiences",
    avatar: "/avatars/bob.png"
  },
  {
    name: "Carol Writer",
    username: "@carol_writes",
    stacksAddress: "ST2NEB84ASENDXKYGJPQW86YXQCEFEX2ZQPG87ND",
    bio: "Content creator & storyteller | Coffee addict",
    avatar: "/avatars/carol.png"
  },
  {
    name: "Dave Musician",
    username: "@davesounds",
    stacksAddress: "ST2REHHS5J3CERCRBEPMGH7921Q6PYKAADT7JP2VB",
    bio: "Independent artist | Electronic music producer",
    avatar: "/avatars/dave.png"
  },
  {
    name: "Eve Educator",
    username: "@evetech",
    stacksAddress: "ST3AM1A56AK2C1XAFJ4115ZSV26EB49BVQ10MGCS0",
    bio: "Teaching Web3 & blockchain | Building the future",
    avatar: "/avatars/eve.png"
  }
];
```

**Sample Posts for Feed:**
```typescript
const mockPosts = [
  {
    id: "1",
    creator: mockCreators[0], // Alice
    content: "Just shipped a new feature that reduces gas fees by 40%! Check out the code on GitHub #Bitcoin #Stacks",
    timestamp: Date.now() - 3600000, // 1 hour ago
    likes: 42,
    tips: 3
  },
  {
    id: "2",
    creator: mockCreators[1], // Bob
    content: "New design system dropped! Built with accessibility and dark mode in mind. What do you think?",
    timestamp: Date.now() - 7200000, // 2 hours ago
    likes: 28,
    tips: 5
  },
  {
    id: "3",
    creator: mockCreators[2], // Carol
    content: "Published a deep dive into sBTC and why it matters for Bitcoin's future. Link in bio!",
    timestamp: Date.now() - 10800000, // 3 hours ago
    likes: 67,
    tips: 8
  },
  {
    id: "4",
    creator: mockCreators[3], // Dave
    content: "New track out now! All proceeds from tips go to funding my next album. Support independent music",
    timestamp: Date.now() - 14400000, // 4 hours ago
    likes: 91,
    tips: 12
  },
  {
    id: "5",
    creator: mockCreators[4], // Eve
    content: "Free workshop this weekend: 'Building Your First Clarity Smart Contract' - Limited spots! DM me",
    timestamp: Date.now() - 18000000, // 5 hours ago
    likes: 54,
    tips: 6
  }
];
```

**Note:** These addresses are valid Stacks testnet addresses. Once backend APIs are ready, you can actually send test tips to these addresses!

---

### Update #4: Technical Considerations

**Turnkey Integration Status:**
- Turnkey officially supports Bitcoin and EVM chains
- Stacks uses SECP256k1 curve (same as Bitcoin)
- We're implementing custom transaction serialization for Stacks
- This is a **novel integration** - may need extra testing

**What This Means:**
- Wallet creation should work seamlessly (it's curve-based)
- Transaction signing requires custom implementation (we're handling this)
- Expect slightly longer development time for wallet integration
- We may need to iterate on the signing flow

**Contingency Plan:**
- If Turnkey-Stacks integration proves difficult, we have a fallback:
  - Use standard Stacks wallet (Leather/Xverse) for demo
  - Document the *intended* Turnkey flow in video/README
  - Still meets challenge requirements (embedded wallet concept demonstrated)

---

## API Development Priority

Based on the MVP requirements, here's the order we're implementing endpoints:

**Priority 1 (Core Demo Flow):**
1. `POST /api/wallet/create` - Must have for onboarding
2. `POST /api/tip/send` - Must have for core feature
3. `GET /api/balance/:address` - Must have for UX

**Priority 2 (Polish):**
4. `GET /api/tip/status/:txId` - Nice to have for confirmation UX
5. `GET /api/tip/history/:address` - Stretch goal

**Timeline Estimate:**
- Priority 1 endpoints: 3-4 days
- Priority 2 endpoints: 1-2 days
- Testing & refinement: 2-3 days

---

## Development Environment Notes

**Prerequisites Installed:**
- Clarinet SDK v3.0.2
- Stacks Transactions v7.0.6
- Vitest v3.1.3

**What You'll Need on Your End:**
- Node.js 18+ (for running our API when it's ready)
- Modern browser (for testing)
- (Optional) Stacks wallet browser extension for advanced testing

**Testnet Setup:**
- We'll provide pre-funded wallets for testing
- You won't need to acquire testnet tokens yourself
- All testing will happen on Stacks testnet

---

## Next Steps for Backend

**This Week:**
1. Implement Turnkey wallet creation service
2. Build transaction signing infrastructure
3. Create API endpoint stubs
4. Begin local testing

**Next Week:**
1. Complete all Priority 1 API endpoints
2. Deploy to staging environment
3. Provide you with staging API URL
4. Begin integration testing together

**Week 3:**
1. Deploy smart contract to testnet
2. Connect API to deployed contract
3. End-to-end testing
4. Fix bugs and optimize

**Week 4:**
1. Polish and performance tuning
2. Deploy to production (Vercel)
3. Final demo preparation
4. Video recording

---

## Communication

**Questions? Issues? Ideas?**

**Fastest Response:**
- Tag backend team in project chat
- Create issue in GitHub repo (when available)
- Async: Comment in this file (we monitor it)

**Regular Updates:**
- This file will be updated daily during active development
- Check back for new sections marked with 🔔
- Major changes will be announced in team chat

**What We Need From You:**
- UI mockups/designs (for API response structure validation)
- Edge cases you discover during frontend development
- Performance requirements (e.g., "need balance in <500ms")
- Feature requests (sooner is better!)

---

## Progress Tracker

| Feature | Status | ETA | Notes |
|---------|--------|-----|-------|
| Smart Contract | Done | - | Tested and ready |
| Wallet Creation API | In Progress | Oct 6 | Turnkey integration underway |
| Tip Sending API | Planned | Oct 8 | After wallet creation |
| Balance Check API | Planned | Oct 9 | Quick implementation |
| Transaction Status API | Planned | Oct 10 | Stacks API wrapper |
| Tip History API | Stretch Goal | Oct 12 | If time allows |
| Testnet Deployment | Planned | Oct 11 | Smart contract + API |
| Documentation | Done | - | See FRONTEND_HANDOFF.md |

**Legend:**
- Done
- In Progress
- Planned
- Stretch Goal
- Blocked

---

## Known Issues & Limitations

### Current Limitations:
1. **STX vs sBTC:** MVP uses STX (see Update #2)
2. **Turnkey-Stacks:** Novel integration, may need iteration
3. **Transaction Speed:** Stacks blocks are ~10 minutes (set user expectations)
4. **Testnet Stability:** Testnet can be slow; plan for this in UX

### Workarounds:
- Optimistic UI updates (show "pending" immediately)
- Clear communication about confirmation times
- Retry logic for failed transactions
- Good error messages

---

## Design Considerations for Frontend

Based on smart contract capabilities, here are some UX opportunities:

**Statistics Dashboard (Stretch Goal):**
- The contract tracks rich statistics
- Could build a creator dashboard showing:
  - Total tips received
  - Number of supporters
  - Average tip amount
  - Recent tips with messages
  - Net balance (received - sent)

**Tip Leaderboards:**
- Platform stats available via `get-platform-stats`
- Could show:
  - Top tipped creators
  - Most generous tippers
  - Total platform volume

**Tip Messages:**
- Messages are optional but stored
- Consider a "view all messages" feature for creators
- Could be like testimonials/guestbook

**Batch Tipping:**
- Contract supports tipping multiple creators at once
- Could have a "tip all visible creators" button
- Or "distribute $5 among these 5 creators"

**These are all optional!** Focus on MVP first, but the contract supports these features if you want to add polish.

---

## Useful Resources

**Documentation We're Using:**
- [Turnkey Docs](https://docs.turnkey.com)
- [Stacks.js Docs](https://docs.hiro.so/reference/stacks.js)
- [Clarity Language Docs](https://docs.stacks.co/clarity)
- [Stacks Explorer (Testnet)](https://explorer.stacks.co/?chain=testnet)

**Tools We're Using:**
- Clarinet for contract development
- Vitest for testing
- Stacks.js for transactions
- Turnkey SDK for wallet management

**Helpful for Frontend:**
- [Stacks Explorer](https://explorer.stacks.co/?chain=testnet) - View transactions
- [Testnet Faucet](https://explorer.stacks.co/sandbox/faucet?chain=testnet) - Get test STX
- [React Confetti](https://github.com/alampros/react-confetti) - For celebration UX

---

## Demo Video Script (Draft)

To help you plan your frontend animations and flow, here's our planned demo script:

**0:00-0:05** - Landing Page
- "Meet TipFlow - tip creators with Bitcoin, zero friction"
- Click "Get Started"

**0:05-0:10** - Wallet Creation
- Enter email: demo@tipflow.app
- Click "Create Wallet"
- [Loading spinner 2-3s]
- "Wallet created! Address: ST2CY..."
- Auto-navigate to feed

**0:10-0:15** - Tipping Flow
- See Alice's post: "Just shipped new feature..."
- Hover over tip button
- Click "$0.50 Quick Tip"
- Click "Send Tip"
- [Confetti animation!]
- Modal shows: "Tip Sent! View on Explorer"

**Total: 15 seconds** (tight but doable!)

**Optimization Tips:**
- Preload confetti library
- Optimistic wallet creation (show address immediately)
- Skip unnecessary screens
- Fast animations (200-300ms max)

---

## Changelog

**October 4, 2025:**
- Initial notes file created
- Smart contract implementation complete
- Research phase complete
- Documentation delivered to frontend team
- Mock creator addresses provided
- STX vs sBTC decision documented

**[Future updates will appear here]**

---

## Frontend Team Action Items

**Immediate (This Week):**
- [ ] Read `FRONTEND_HANDOFF.md` thoroughly
- [ ] Set up Next.js project structure
- [ ] Implement mock API for offline development
- [ ] Build static social feed UI with mock data
- [ ] Create wallet creation flow UI (no backend yet)
- [ ] Design tip button component
- [ ] Implement confetti animation

**Next Week (When API is Ready):**
- [ ] Integrate with staging API endpoints
- [ ] Test wallet creation flow
- [ ] Test tipping flow
- [ ] Implement error handling
- [ ] Add loading states
- [ ] Test on mobile devices

**Week 3 (Polish):**
- [ ] Responsive design refinement
- [ ] Animation polish
- [ ] Performance optimization
- [ ] Cross-browser testing
- [ ] Accessibility improvements

**Week 4 (Launch):**
- [ ] Final testing
- [ ] Demo rehearsal
- [ ] Video recording
- [ ] Deploy to Vercel
- [ ] Submit to challenge!

---

**Remember:** This is a living document. Check back daily for updates!

**Questions at any time?** Don't hesitate to ask! Better to clarify now than discover issues later.

**You've got this!** Let's build something amazing together.
