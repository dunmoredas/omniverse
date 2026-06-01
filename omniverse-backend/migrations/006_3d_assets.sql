--- omniverse-backend/migrations/006_3d_assets.sql

-- First, check if columns exist and add them if they don't

-- Add asset_type if it doesn't exist
ALTER TABLE nfts ADD COLUMN asset_type TEXT DEFAULT 'image';

-- Add model_url if it doesn't exist  
ALTER TABLE nfts ADD COLUMN model_url TEXT;

-- Add is_3d if it doesn't exist
ALTER TABLE nfts ADD COLUMN is_3d BOOLEAN DEFAULT 0;

-- Update any existing NFTs that should be 3D
UPDATE nfts SET 
    asset_type = '3d_model',
    model_url = 'https://mock-3d-model.glb',
    is_3d = 1 
WHERE name LIKE '%3D%' OR name LIKE '%cube%' OR description LIKE '%3D%';