-- omniverse-backend/migrations/007_recreate_nfts.sql
-- Migration script to recreate the NFTs table with 3D asset support

-- Create a temporary table with the new schema
CREATE TABLE nfts_temp (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT NOT NULL,
    price_amount REAL NOT NULL,
    price_currency TEXT DEFAULT 'ETH',
    creator_id TEXT REFERENCES users(id),
    owner_id TEXT REFERENCES users(id),
    is_listed BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    -- New 3D fields
    asset_type TEXT DEFAULT 'image',
    model_url TEXT,
    is_3d BOOLEAN DEFAULT 0
);

-- Copy data from old table
INSERT INTO nfts_temp 
SELECT 
    id, name, description, image_url, price_amount, price_currency, 
    creator_id, owner_id, is_listed, created_at, updated_at,
    'image' as asset_type, NULL as model_url, 0 as is_3d
FROM nfts;

-- Drop old table
DROP TABLE nfts;

-- Rename temp table to nfts
ALTER TABLE nfts_temp RENAME TO nfts;

-- Recreate indexes
CREATE INDEX IF NOT EXISTS idx_nfts_owner_id ON nfts(owner_id);
CREATE INDEX IF NOT EXISTS idx_nfts_creator_id ON nfts(creator_id);
CREATE INDEX IF NOT EXISTS idx_nfts_listed ON nfts(is_listed);
CREATE INDEX IF NOT EXISTS idx_nfts_3d_assets ON nfts(is_3d, asset_type);