# 🎮 Omniverse - Web3 NFT Marketplace for Gaming Assets

A full-stack NFT marketplace platform for gaming assets, featuring AI-powered 3D model generation, interactive 3D previews, and blockchain integration with Stellar Soroban.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Usage Guide](#usage-guide)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [API Endpoints](#api-endpoints)
- [Troubleshooting](#troubleshooting)
- [Environment Variables](#environment-variables)
- [Deployment](#deployment)
- [License](#license)

## 🌟 Overview

Omniverse is a complete NFT marketplace solution that allows users to:

- Mint and list NFTs (both 2D images and 3D models)
- Generate 3D models from 2D images using AI (Gemini API)
- View interactive 3D previews of NFT assets
- Connect Web3 wallets and mint real NFTs on Stellar Soroban testnet
- Manage NFT collections and track sales

## 🏗️ Architecture

```
omniverse/
├── omniverse_frontend/        # Next.js 14 frontend (TypeScript)
├── omniverse-backend/          # Rust backend (Actix-Web + SQLite)
└── omniverse-blockchain/       # Stellar Soroban smart contracts (Rust)
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 14, React, Material-UI, Three.js |
| **Backend** | Rust, Actix-Web, SQLite, SQLx |
| **Blockchain** | Stellar Soroban, Rust smart contracts |
| **AI Integration** | Google Gemini API for 3D generation |
| **3D Rendering** | Three.js, GLTF/GLB loader |

## ✨ Features

### Core Marketplace Features

- ✅ **NFT Minting** - Create NFTs with images or 3D models
- ✅ **AI 3D Generation** - Generate 3D models from 2D images
- ✅ **Interactive 3D Preview** - Rotate, zoom, and inspect 3D models
- ✅ **NFT Dashboard** - Track your NFT portfolio and sales
- ✅ **Transaction System** - Buy NFTs with ETH (simulated)
- ✅ **Wallet Integration** - MetaMask support (blockchain-ready)

### Blockchain Features (Stellar Soroban)

- ✅ **Smart Contract** - Complete NFT contract with marketplace logic
- ✅ **Minting** - Mint NFTs directly to your wallet
- ✅ **Royalties** - Automatic creator royalties (configurable %)
- ✅ **Buy/Sell** - Marketplace functionality on-chain
- ✅ **Testnet Ready** - Free testnet XLM for development

## 📋 Prerequisites

### Required Software

```bash
# Node.js 18+ and npm
node --version  # v18.x or higher

# Rust and Cargo
rustc --version  # 1.70+
cargo --version

# Soroban CLI (for blockchain)
soroban --version  # 21.7.1+

# SQLite3 (for database)
sqlite3 --version
```

### API Keys Needed

- **Google Gemini API Key** - Get from [Google AI Studio](https://makersuite.google.com/app/apikey)
- **Stellar Account** - Create testnet account (free)

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/omniverse.git
cd omniverse
```

### 2. Backend Setup (Rust)

```bash
cd omniverse-backend

# Copy environment configuration
cp .env.example .env

# Edit .env with your settings
# DATABASE_URL=sqlite://./omniverse.db
# GEMINI_API_KEY=your_api_key_here

# Run database migrations
sqlx migrate run

# Start the backend server
cargo run

# Server runs at: http://localhost:8080
```

### 3. Frontend Setup (Next.js)

```bash
cd omniverse_frontend

# Install dependencies
npm install

# Copy environment variables
cp .env.local.example .env.local

# Start development server
npm run dev

# Frontend runs at: http://localhost:3000
```

### 4. Blockchain Setup (Optional - for Web3 features)

```bash
# Install Soroban CLI
cargo install soroban-cli --force

# Generate test wallet
soroban keys generate --network testnet my-wallet

# Fund the wallet with free testnet XLM
curl "https://friendbot.stellar.org/?addr=$(soroban keys address my-wallet)"

# Deploy NFT contract
cd omniverse-blockchain/contracts/omniverse_nft
cargo build --release --target wasm32-unknown-unknown

soroban contract deploy \
    --wasm target/wasm32-unknown-unknown/release/omniverse_nft_contract.wasm \
    --source my-wallet \
    --network testnet

# Initialize contract
soroban contract invoke \
    --id YOUR_CONTRACT_ID \
    --source my-wallet \
    --network testnet \
    -- \
    initialize \
    --admin $(soroban keys address my-wallet) \
    --name "Omniverse NFT Collection" \
    --symbol "OMNI"
```

## 📖 Usage Guide

### Creating Your First NFT

1. **Start the application**
   - Backend: `cargo run` (port 8080)
   - Frontend: `npm run dev` (port 3000)

2. **Open the marketplace**
   - Navigate to `http://localhost:3000`

3. **Mint an NFT**
   - Click "Mint" icon in header
   - Select category (Skins, Mods, or 3D Objects)
   - For 3D Objects:
     - Choose "Generate with AI" or "Upload My Own"
     - Upload image or GLB file
     - Wait for AI generation (if applicable)
     - Capture thumbnail from 3D preview
   - Fill in name, description, price
   - Click "Mint NFT"

### Interacting with the Blockchain

1. **Install MetaMask**
   - Add [MetaMask extension](https://metamask.io/)
   - Import your test wallet using private key from Soroban

2. **Configure Network**
   - Add Stellar testnet RPC: `https://soroban-testnet.stellar.org`
   - Chain ID: Stellar Testnet

3. **Mint Real NFTs**
   - Connect wallet in the app
   - Go to Mint page
   - Create NFT as usual
   - Confirm transaction in MetaMask

### Testing 3D Viewer

```bash
# Test the 3D viewer with sample models
open http://localhost:3000/test-viewer

# Or use the simple test page
open http://localhost:3000/test-simple
```

## 🧪 Testing

### Backend Tests

```bash
cd omniverse-backend
cargo test
```

### Frontend Tests

```bash
cd omniverse_frontend
npm test
```

### Blockchain Contract Tests

```bash
cd omniverse-blockchain/contracts/omniverse_nft
cargo test
```

## 📁 Project Structure Details

### Frontend Structure

```
omniverse_frontend/src/
├── app/
│   ├── components/          # React components
│   │   ├── GLBViewer.jsx   # 3D model viewer
│   │   ├── ModelUpload.jsx  # 3D file upload
│   │   └── StableGLBViewer.jsx  # Stable Three.js viewer
│   ├── api/                 # API routes
│   │   └── v1/
│   │       └── generate-3d/ # AI generation endpoint
│   ├── sell/                # NFT minting page
│   ├── dashboard/           # User dashboard
│   ├── product/[id]/        # NFT detail page
│   └── test-viewer/         # 3D viewer test page
├── lib/
│   └── api.js              # API client
└── public/                  # Static assets
```

### Backend Structure

```
omniverse-backend/
├── src/
│   ├── main.rs             # Actix-Web server
│   ├── database.rs          # SQLite connection
│   └── blockchain.rs        # Soroban client
├── migrations/              # SQL migrations
│   ├── 001_init.sql
│   ├── 002_sample_data.sql
│   └── 006_3d_assets.sql
├── uploads/                 # Uploaded files
│   └── 3d_models/          # GLB/GLTF files
└── omniverse.db             # SQLite database
```

## 🎯 API Endpoints

### Backend Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/nfts` | Get all NFTs |
| GET | `/api/nfts/{id}` | Get single NFT |
| POST | `/api/nfts` | Create NFT |
| GET | `/api/users/{id}/nfts` | Get user NFTs |
| POST | `/api/v1/generate-3d` | AI 3D generation |
| POST | `/api/upload-3d-model` | Upload GLB/GLTF |
| POST | `/api/mint-test-nft` | Mint on blockchain |

## 🐛 Troubleshooting

### Common Issues & Solutions

**Issue:** "Failed to load 3D model"

```bash
# Check if file exists and is accessible
curl http://localhost:8080/uploads/3d_models/your-file.glb
```

**Issue:** "MODULE_NOT_FOUND" in frontend

```bash
rm -rf node_modules package-lock.json
npm install
```

**Issue:** Database migration errors

```bash
rm omniverse.db
sqlx migrate run
```

**Issue:** CORS errors

```bash
# Backend already has CORS configured
# Verify in main.rs: Cors::default().allow_any_origin()
```

**Issue:** Blockchain transaction fails

```bash
# Check wallet balance
stellar keys balance my-wallet --network testnet

# Re-fund wallet if needed
curl "https://friendbot.stellar.org/?addr=$(stellar keys address my-wallet)"
```

## 🔐 Environment Variables

### Backend (.env)

```bash
DATABASE_URL=sqlite://./omniverse.db
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=your_jwt_secret
PORT=8080

# Blockchain (optional)
CONTRACT_ID=your_contract_id
WALLET_NAME=test-wallet
BLOCKCHAIN_SERVICE_URL=http://localhost:8081
```

### Frontend (.env.local)

```bash
NEXT_PUBLIC_BACKEND_URL=http://localhost:8080
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key
```

## 🚀 Deployment

### Deploy Backend (Production)

```bash
# Build release binary
cargo build --release

# Run with production settings
./target/release/omniverse-backend
```

### Deploy Frontend (Vercel)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Deploy Smart Contract (Mainnet)

```bash
# Switch to mainnet configuration
soroban contract deploy \
    --wasm target/wasm32-unknown-unknown/release/omniverse_nft_contract.wasm \
    --source production-wallet \
    --network mainnet
```

## 📝 License

MIT License - See LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open Pull Request

## 📧 Support

- **Issues**: GitHub Issues
- **Discord**: [Join our Discord](https://discord.gg/omniverse)
- **Documentation**: [docs.omniverse.io](https://docs.omniverse.io)

## 🙏 Acknowledgments

- Three.js community for 3D rendering
- Stellar Soroban for Rust-based smart contracts
- Google Gemini API for AI generation
- Material-UI for component library

---

**Built with ❤️ for the Web3 gaming community**
```