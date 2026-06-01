-- omniverse-backend/migrations/001_init.sql
-- Initial migration script to set up the database schema

PRAGMA foreign_keys = ON;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    wallet_address TEXT UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- NFTs table (NO collection_id)
CREATE TABLE IF NOT EXISTS nfts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    metadata TEXT,
    price_amount REAL NOT NULL,
    price_currency TEXT DEFAULT 'ETH',
    creator_id TEXT REFERENCES users(id),
    owner_id TEXT REFERENCES users(id),
    is_listed BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    nft_id TEXT REFERENCES nfts(id),
    seller_id TEXT REFERENCES users(id),
    buyer_id TEXT REFERENCES users(id),
    price REAL NOT NULL,
    currency TEXT DEFAULT 'ETH',
    transaction_hash TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);