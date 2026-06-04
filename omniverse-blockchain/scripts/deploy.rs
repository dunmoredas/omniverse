// omniverse-blockchain/scripts/deploy.rs
use soroban_sdk::{Address, Env, String};

#[tokio::main]
async fn main() {
    println!("🚀 Deploying Omniverse NFT Contract to Stellar Testnet...");
    
    // Load environment variables
    dotenv::dotenv().ok();
    
    // Configuration
    let admin_secret = std::env::var("ADMIN_SECRET_KEY").expect("ADMIN_SECRET_KEY not set");
    let contract_name = "omniverse_nft_contract";
    
    // Deploy contract
    let contract_id = deploy_contract(contract_name, &admin_secret).await;
    
    // Initialize contract
    initialize_contract(&contract_id, &admin_secret).await;
    
    println!("✅ Contract deployed at: {}", contract_id);
    println!("📝 Save this address in your .env file: CONTRACT_ADDRESS={}", contract_id);
}

async fn deploy_contract(contract_name: &str, secret_key: &str) -> String {
    // Build the contract
    let status = std::process::Command::new("cargo")
        .arg("build")
        .arg("--release")
        .arg("--target")
        .arg("wasm32-unknown-unknown")
        .status()
        .expect("Failed to build contract");
    
    assert!(status.success(), "Contract build failed");
    
    // Deploy using soroban CLI
    let output = std::process::Command::new("soroban")
        .arg("contract")
        .arg("deploy")
        .arg("--wasm")
        .arg(format!("target/wasm32-unknown-unknown/release/{}.wasm", contract_name))
        .arg("--source")
        .arg(secret_key)
        .arg("--network")
        .arg("testnet")
        .output()
        .expect("Failed to deploy contract");
    
    String::from_utf8(output.stdout).unwrap().trim().to_string()
}

async fn initialize_contract(contract_id: &str, secret_key: &str) {
    let output = std::process::Command::new("soroban")
        .arg("contract")
        .arg("invoke")
        .arg("--id")
        .arg(contract_id)
        .arg("--source")
        .arg(secret_key)
        .arg("--network")
        .arg("testnet")
        .arg("--")
        .arg("initialize")
        .arg("--admin")
        .arg(secret_key)
        .arg("--name")
        .arg("Omniverse NFT Collection")
        .arg("--symbol")
        .arg("OMNI")
        .arg("--base_uri")
        .arg("https://api.omniverse.com/metadata/")
        .output()
        .expect("Failed to initialize contract");
    
    println!("Initialize output: {}", String::from_utf8_lossy(&output.stdout));
}