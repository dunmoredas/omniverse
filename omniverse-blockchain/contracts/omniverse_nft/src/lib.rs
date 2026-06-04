// omniverse-blockchain/contracts/omniverse_nft/src/lib.rs
#![no_std]

use soroban_sdk::{
    contract, contractimpl, contracttype, Address, Env, String, Vec, 
    symbol_short, Symbol
};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct NFTMetadata {
    pub name: String,
    pub description: String,
    pub image_url: String,
    pub model_url: Option<String>,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone)]
pub struct NFT {
    pub token_id: u64,
    pub owner: Address,
    pub name: String,
    pub description: String,
    pub image_url: String,
    pub model_url: Option<String>,
    pub price: Option<i128>,
    pub royalty_percent: u32,
    pub creator: Address,
    pub created_at: u64,
}

#[contracttype]
#[derive(Clone)]
pub struct CollectionInfo {
    pub name: String,
    pub symbol: String,
    pub total_supply: u64,
    pub owner: Address,
}

#[contract]
pub struct OmniverseNFT;

#[contractimpl]
impl OmniverseNFT {
    // Initialize the contract
    pub fn initialize(env: Env, admin: Address, name: String, symbol: String) {
        let mut collection = CollectionInfo {
            name,
            symbol,
            total_supply: 0,
            owner: admin.clone(),
        };
        
        env.storage().instance().set(&Symbol::new(&env, "collection"), &collection);
        env.storage().instance().set(&Symbol::new(&env, "admin"), &admin);
        env.storage().instance().set(&Symbol::new(&env, "next_id"), &1u64);
        
        // Log initialization
        env.events().publish(
            (Symbol::new(&env, "init"), &admin),
            collection.name.clone(),
        );
    }

    // Mint a new NFT
    pub fn mint(
        env: Env,
        to: Address,
        name: String,
        description: String,
        image_url: String,
        model_url: Option<String>,
        royalty_percent: u32,
    ) -> u64 {
        // Verify admin authorization
        let admin: Address = env.storage().instance().get(&Symbol::new(&env, "admin")).unwrap();
        admin.require_auth();
        
        // Get next token ID
        let next_id: u64 = env.storage().instance()
            .get(&Symbol::new(&env, "next_id"))
            .unwrap_or(1);
        
        // Get current timestamp
        let now = env.ledger().timestamp();
        
        // Create NFT
        let nft = NFT {
            token_id: next_id,
            owner: to.clone(),
            name: name.clone(),
            description: description.clone(),
            image_url: image_url.clone(),
            model_url,
            price: None,
            royalty_percent,
            creator: to.clone(),
            created_at: now,
        };
        
        // Store NFT
        env.storage().instance().set(&next_id, &nft);
        
        // Get user's NFTs
        let mut user_nfts: Vec<u64> = env.storage().instance()
            .get(&to.clone())
            .unwrap_or(Vec::new(&env));
        
        user_nfts.push_back(next_id);
        env.storage().instance().set(&to, &user_nfts);
        
        // Update collection info
        let mut collection: CollectionInfo = env.storage()
            .instance()
            .get(&Symbol::new(&env, "collection"))
            .unwrap();
        collection.total_supply += 1;
        env.storage().instance().set(&Symbol::new(&env, "collection"), &collection);
        
        // Increment counter
        env.storage().instance().set(&Symbol::new(&env, "next_id"), &(next_id + 1));
        
        // Emit mint event
        env.events().publish(
            (Symbol::new(&env, "mint"), &to),
            (next_id, name, image_url),
        );
        
        next_id
    }
    
    // List NFT for sale
    pub fn list_for_sale(env: Env, token_id: u64, price: i128) {
        let mut nft: NFT = env.storage().instance().get(&token_id).unwrap();
        
        // Require owner authorization
        nft.owner.require_auth();
        
        // Set price
        nft.price = Some(price);
        env.storage().instance().set(&token_id, &nft);
        
        env.events().publish(
            (Symbol::new(&env, "list"), &nft.owner),
            (token_id, price),
        );
    }
    
    // Buy NFT
    pub fn buy(env: Env, token_id: u64, buyer: Address) -> i128 {
        let mut nft: NFT = env.storage().instance().get(&token_id).unwrap();
        
        // Verify NFT is for sale
        let price = match nft.price {
            Some(p) => p,
            None => panic!("NFT not for sale"),
        };
        
        // Verify buyer authorization
        buyer.require_auth();
        
        // Calculate royalties (basis points, 500 = 5%)
        let royalty_amount = (price * nft.royalty_percent as i128) / 10000;
        let seller_amount = price - royalty_amount;
        
        // For demo purposes, we'll just log the amounts
        // In a real contract, you'd use env.stellar() with proper token transfers
        
        // Update NFT ownership
        let old_owner = nft.owner.clone();
        nft.owner = buyer.clone();
        nft.price = None;
        env.storage().instance().set(&token_id, &nft);
        
        // Update user NFT collections
        // Remove from seller
        let mut seller_nfts: Vec<u64> = env.storage()
            .instance()
            .get(&old_owner)
            .unwrap_or(Vec::new(&env));
        
        let mut new_vec = Vec::new(&env);
        for i in 0..seller_nfts.len() {
            if seller_nfts.get(i).unwrap() != token_id {
                new_vec.push_back(seller_nfts.get(i).unwrap());
            }
        }
        env.storage().instance().set(&old_owner, &new_vec);
        
        // Add to buyer
        let mut buyer_nfts: Vec<u64> = env.storage()
            .instance()
            .get(&buyer)
            .unwrap_or(Vec::new(&env));
        buyer_nfts.push_back(token_id);
        env.storage().instance().set(&buyer, &buyer_nfts);
        
        // Emit sale event
        env.events().publish(
            (Symbol::new(&env, "sale"), &old_owner, &buyer),
            (token_id, price, royalty_amount, seller_amount),
        );
        
        price
    }
    
    // Transfer NFT
    pub fn transfer(env: Env, from: Address, to: Address, token_id: u64) {
        let mut nft: NFT = env.storage().instance().get(&token_id).unwrap();
        
        // Verify ownership
        if nft.owner != from {
            panic!("Not the owner");
        }
        from.require_auth();
        
        // Update user NFT collections
        // Remove from sender
        let mut from_nfts: Vec<u64> = env.storage()
            .instance()
            .get(&from)
            .unwrap_or(Vec::new(&env));
        
        let mut new_from_vec = Vec::new(&env);
        for i in 0..from_nfts.len() {
            if from_nfts.get(i).unwrap() != token_id {
                new_from_vec.push_back(from_nfts.get(i).unwrap());
            }
        }
        env.storage().instance().set(&from, &new_from_vec);
        
        // Add to receiver
        let mut to_nfts: Vec<u64> = env.storage()
            .instance()
            .get(&to)
            .unwrap_or(Vec::new(&env));
        to_nfts.push_back(token_id);
        env.storage().instance().set(&to, &to_nfts);
        
        // Update NFT owner
        nft.owner = to.clone();
        env.storage().instance().set(&token_id, &nft);
        
        env.events().publish(
            (Symbol::new(&env, "transfer"), &from, &to),
            token_id,
        );
    }
    
    // Get NFT details
    pub fn get_nft(env: Env, token_id: u64) -> NFT {
        env.storage().instance().get(&token_id).unwrap()
    }
    
    // Get all NFTs owned by a user
    pub fn get_user_nfts(env: Env, user: Address) -> Vec<u64> {
        env.storage().instance()
            .get(&user)
            .unwrap_or(Vec::new(&env))
    }
    
    // Get collection info
    pub fn get_collection_info(env: Env) -> CollectionInfo {
        env.storage().instance()
            .get(&Symbol::new(&env, "collection"))
            .unwrap()
    }
    
    // Burn NFT (destroy)
    pub fn burn(env: Env, token_id: u64) {
        let nft: NFT = env.storage().instance().get(&token_id).unwrap();
        nft.owner.require_auth();
        
        // Remove from user's collection
        let mut user_nfts: Vec<u64> = env.storage()
            .instance()
            .get(&nft.owner)
            .unwrap_or(Vec::new(&env));
        
        let mut new_vec = Vec::new(&env);
        for i in 0..user_nfts.len() {
            if user_nfts.get(i).unwrap() != token_id {
                new_vec.push_back(user_nfts.get(i).unwrap());
            }
        }
        env.storage().instance().set(&nft.owner, &new_vec);
        
        // Remove NFT from storage
        env.storage().instance().remove(&token_id);
        
        // Update total supply
        let mut collection: CollectionInfo = env.storage()
            .instance()
            .get(&Symbol::new(&env, "collection"))
            .unwrap();
        collection.total_supply -= 1;
        env.storage().instance().set(&Symbol::new(&env, "collection"), &collection);
        
        env.events().publish(
            (Symbol::new(&env, "burn"), &nft.owner),
            token_id,
        );
    }
    
    // Get total supply
    pub fn total_supply(env: Env) -> u64 {
        let collection: CollectionInfo = env.storage()
            .instance()
            .get(&Symbol::new(&env, "collection"))
            .unwrap();
        collection.total_supply
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{Env, Address, String};

    #[test]
    fn test_mint_nft() {
        let env = Env::default();
        let admin = Address::generate(&env);
        
        // Initialize contract
        OmniverseNFT::initialize(
            env.clone(), 
            admin.clone(),
            String::from_str(&env, "Omniverse"),
            String::from_str(&env, "OMNI"),
        );
        
        // Mint NFT
        let to = Address::generate(&env);
        let token_id = OmniverseNFT::mint(
            env.clone(),
            to.clone(),
            String::from_str(&env, "Gungnir"),
            String::from_str(&env, "Legendary spear from Norse mythology"),
            String::from_str(&env, "https://storage.omniverse.com/nfts/gungnir.png"),
            Some(String::from_str(&env, "https://storage.omniverse.com/models/gungnir.glb")),
            500, // 5% royalty
        );
        
        // Verify NFT exists
        let nft = OmniverseNFT::get_nft(env, token_id);
        assert_eq!(nft.token_id, token_id);
        assert_eq!(nft.owner, to);
        assert_eq!(nft.royalty_percent, 500);
        assert_eq!(nft.name, String::from_str(&env, "Gungnir"));
        
        println!("✅ NFT minted successfully! Token ID: {}", token_id);
    }
    
    #[test]
    fn test_list_and_buy_nft() {
        let env = Env::default();
        let admin = Address::generate(&env);
        
        // Initialize
        OmniverseNFT::initialize(
            env.clone(), 
            admin.clone(),
            String::from_str(&env, "Omniverse"),
            String::from_str(&env, "OMNI"),
        );
        
        // Mint NFT
        let owner = Address::generate(&env);
        let token_id = OmniverseNFT::mint(
            env.clone(),
            owner.clone(),
            String::from_str(&env, "Test NFT"),
            String::from_str(&env, "Test Description"),
            String::from_str(&env, "https://example.com/image.png"),
            None,
            500,
        );
        
        // List for sale
        OmniverseNFT::list_for_sale(env.clone(), token_id, 100_000_000);
        
        // Buy NFT
        let buyer = Address::generate(&env);
        OmniverseNFT::buy(env.clone(), token_id, buyer.clone());
        
        // Verify ownership changed
        let nft = OmniverseNFT::get_nft(env, token_id);
        assert_eq!(nft.owner, buyer);
        assert_eq!(nft.price, None);
        
        println!("✅ NFT listed and sold successfully!");
    }
}