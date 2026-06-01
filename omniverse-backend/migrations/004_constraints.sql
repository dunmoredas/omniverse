-- omniverse-backend/migrations/004_constraints.sql
-- Migration script to add constraints and indexes for performance

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_nfts_owner_id ON nfts(owner_id);
CREATE INDEX IF NOT EXISTS idx_nfts_creator_id ON nfts(creator_id);
CREATE INDEX IF NOT EXISTS idx_nfts_listed ON nfts(is_listed);
CREATE INDEX IF NOT EXISTS idx_transactions_nft_id ON transactions(nft_id);
CREATE INDEX IF NOT EXISTS idx_transactions_buyer_id ON transactions(buyer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_seller_id ON transactions(seller_id);

-- Add check constraints
-- Note: SQLite doesn't support CHECK constraints well, but we can add validation in Rust