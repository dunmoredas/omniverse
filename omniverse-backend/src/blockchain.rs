// omniverse-backend/src/blockchain.rs
use serde::{Serialize, Deserialize};
use reqwest::Client;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MintNFTRequest {
    pub to: String,
    pub name: String,
    pub description: String,
    pub image_url: String,
    pub model_url: Option<String>,
    pub royalty_percent: u32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MintNFTResponse {
    pub token_id: u64,
    pub transaction_id: String,
}

pub struct SorobanClient {
    http_client: Client,
    blockchain_service_url: String,
}

impl SorobanClient {
    pub fn new() -> Self {
        SorobanClient {
            http_client: Client::new(),
            blockchain_service_url: std::env::var("BLOCKCHAIN_SERVICE_URL")
                .unwrap_or("http://localhost:8081".to_string()),
        }
    }
    
    pub async fn mint_nft(&self, request: MintNFTRequest) -> Result<MintNFTResponse, String> {
        println!("🎨 Calling blockchain service to mint NFT...");
        
        let response = self.http_client
            .post(&format!("{}/api/mint", self.blockchain_service_url))
            .json(&request)
            .send()
            .await
            .map_err(|e| format!("Failed to call blockchain service: {}", e))?;
        
        if !response.status().is_success() {
            let error = response.text().await.unwrap_or_default();
            return Err(format!("Blockchain service error: {}", error));
        }
        
        let result: serde_json::Value = response.json().await
            .map_err(|e| format!("Failed to parse response: {}", e))?;
        
        Ok(MintNFTResponse {
            token_id: result["token_id"].as_u64().unwrap_or(0),
            transaction_id: result["transaction_id"].as_str().unwrap_or("").to_string(),
        })
    }
}

impl Default for SorobanClient {
    fn default() -> Self {
        Self::new()
    }
}