-- omniverse-backend/migrations/002_sample_data.sql
-- Sample data insertion script for testing and development

-- Insert sample users
INSERT OR IGNORE INTO users (id, username, email, password_hash, wallet_address) VALUES
('user-1', 'OdinCrafts', 'odin@example.com', 'hashed_password', '0x1234567890abcdef'),
('user-2', 'EcoArtist', 'eco@example.com', 'hashed_password', '0xabcdef1234567890'),
('user-3', 'DigitalCreator', 'creator@example.com', 'hashed_password', '0x9876543210fedcba');
-- Note: All passwords are "password123" for testing

-- Insert sample NFTs
INSERT OR IGNORE INTO nfts (id, name, description, image_url, price_amount, price_currency, creator_id, owner_id) VALUES
('nft-1', 'Gungnir', 'A legendary spear from Norse mythology', '/MockNfts/nft1.png', 1.2, 'ETH', 'user-1', 'user-1'),
('nft-2', 'Green Energy', 'Sustainable energy visualization', '/MockNfts/nft2.png', 0.5, 'ETH', 'user-2', 'user-2'),
('nft-3', 'Digital Dream', 'Abstract digital artwork', '/MockNfts/nft3.png', 0.8, 'ETH', 'user-3', 'user-3'),
('nft-4', 'Cyber City', 'Futuristic cityscape', '/MockNfts/nft4.png', 1.5, 'ETH', 'user-3', 'user-3');