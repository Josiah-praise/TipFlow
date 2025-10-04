# TipFlow - sBTC Social Tipping Hub

Built for the Stacks Embedded Wallet Challenge

## Project Structure

- `/backend` - Backend services and smart contracts
  - `/backend/turnkey` - Clarity smart contracts, Clarinet configuration
- `/frontend` - Frontend React application (Next.js)

## Documentation

See `/backend/turnkey/` for complete backend documentation:
- `BACKEND_DEVELOPMENT_PLAN.md`
- `FRONTEND_HANDOFF.md`
- `DEPLOYMENT_STATUS.md`

## Quick Start

### Backend
```bash
cd backend/turnkey
npm install
npm test                  # Run contract tests
clarinet check            # Validate contract
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Links

- [Deployed Contract](https://explorer.stacks.co/address/STZ5Q1C2GVSMCWS9NWVDEKHNW04THC75SEGDHS74?chain=testnet)
- [Challenge Details](https://stacks.org/embedded-wallet-challenge)
