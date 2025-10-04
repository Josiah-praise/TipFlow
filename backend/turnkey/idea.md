Stacks Embedded Wallet Challenge

TipFlow: sBTC Social Tipping Hub - (PRD)
Objective
Goal: Build a minimal viable product (MVP) that integrates Turnkey’s Embedded Wallet SDK (@turnkey/react-wallet-kit) and enables sBTC transactions on Stacks testnet, demonstrating a compelling, user-friendly social tipping use case to deepen Bitcoin utility. Aim for the $2,000 STX prize and $3,000 STX grant eligibility by delivering a robust, creative demo.
Problem: Creators face 30–50% Web2 platform fees (e.g., X, Patreon); crypto tipping is complex due to wallet friction.
Solution: TipFlow is a web app where users create embedded wallets via Turnkey (email/passkey auth) to tip creators in sBTC on a mock social feed, with Clarity contracts ensuring trustless transfers settled on Bitcoin.


Key Features
Minimum Viable Product (MVP)
Embedded Wallet Integration:
Users onboard via Turnkey SDK (email/passkey login) to create an sBTC wallet in <30 seconds.
Turnkey signs transactions using Stacks payload serialization workaround.
Social Tipping Interface:
React-based mock social feed (5 posts) with “Tip sBTC” button.
Users tip 0.0001–0.001 sBTC to creators via Stacks.js.
Clarity Tipping Contract:
Contract: (tip (amount uint) (recipient principal)) transfers sBTC, settled on Bitcoin.
Validates sender signatures and balance via Stacks.js.
Tip Confirmation UX:
Confetti animation on successful tip; displays USD value and explorer link.
Demo Flow:
Publicly accessible Vercel-hosted app; 15-second tipping flow (login → tip → settlement).
Stretch Goals (if time allows)
Tip history dashboard showing sBTC sent/received.
Shareable tip NFTs via Stacks’ SIP-009 standard.

3. Success Criteria
Based on challenge judging criteria:
Execution: Functional sBTC tipping (deposit → transfer) on testnet; Turnkey signs all txns.
UX: Seamless onboarding (email → wallet → tip in <30 sec); intuitive feed UI.
Robustness: Secure Clarity contract (no reentrancy); Turnkey passkeys prevent phishing.
Creativity: SocialFi tipping on embedded wallets is novel, targeting $100B creator market.
Deliverables: Public demo (Vercel), GitHub repo with README, 3-min video showing onboard → tip → settlement.

4. Technical Requirements
Tech Stack
Blockchain: Stacks testnet, Clarity for contracts, Stacks.js for sBTC txns.
Wallet: Turnkey Embedded Wallet SDK (@turnkey/react-wallet-kit) for auth/signing.
Frontend: React (Next.js), hosted on Vercel; Tailwind CSS for styling.
Tools: Cursor for UI/contract coding; Hiro sandbox for testing.
Architecture
Wallet: Turnkey creates sBTC address; signs serialized Stacks txns (workaround for non-native support).
Contract: Clarity function handles sBTC transfer; emits event for frontend confirmation.
Frontend: Mock feed UI; Stacks.js queries contract for tip history; confetti via react-confetti.
API: Stacks API for testnet sBTC minting and txn verification.
Security
Validate Turnkey signatures to prevent unauthorized tips.
Test contract for reentrancy using Hiro sandbox.
Use Turnkey’s session management for batch txns.

5. User Stories
As a fan, I want to tip a creator in sBTC with one click, so I can support them without wallet complexity.
Acceptance: Email login creates wallet; tip button sends 0.0001 sBTC; confetti confirms.
As a creator, I want to receive sBTC tips instantly, so I can earn without Web2 fees.
Acceptance: Tip appears in wallet; explorer link verifies settlement.
