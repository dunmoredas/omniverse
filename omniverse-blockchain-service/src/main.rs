use actix_web::{web, App, HttpResponse, HttpServer, Responder};
use serde::{Serialize, Deserialize};
use std::process::Command;

#[derive(Debug, Serialize, Deserialize)]
pub struct MintNFTRequest {
    pub to: String,
    pub name: String,
    pub description: String,
    pub image_url: String,
    pub model_url: Option<String>,
    pub royalty_percent: u32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MintNFTResponse {
    pub token_id: u64,
    pub transaction_id: String,
}

async fn mint_nft(req: web::Json<MintNFTRequest>) -> impl Responder {
    println!("🎨 Minting NFT on Soroban...");
    
    // Get contract ID from env
    let contract_id = std::env::var("CONTRACT_ID").expect("CONTRACT_ID not set");
    let wallet_name = std::env::var("WALLET_NAME").unwrap_or("test-wallet".to_string());
    
    // Build command
    let mut cmd = Command::new("soroban");
    cmd.arg("contract")
       .arg("invoke")
       .arg("--id")
       .arg(&contract_id)
       .arg("--source")
       .arg(&wallet_name)
       .arg("--network")
       .arg("testnet")
       .arg("--")
       .arg("mint")
       .arg("--to")
       .arg(&req.to)
       .arg("--name")
       .arg(&req.name)
       .arg("--description")
       .arg(&req.description)
       .arg("--image_url")
       .arg(&req.image_url)
       .arg("--royalty_percent")
       .arg(req.royalty_percent.to_string());
    
    if let Some(model_url) = &req.model_url {
        cmd.arg("--model_url").arg(model_url);
    }
    
    match cmd.output() {
        Ok(output) => {
            if output.status.success() {
                let token_id_str = String::from_utf8_lossy(&output.stdout);
                let token_id = token_id_str.trim().parse::<u64>().unwrap_or(0);
                
                HttpResponse::Ok().json(serde_json::json!({
                    "success": true,
                    "token_id": token_id,
                    "transaction_id": format!("tx_{}_{}", token_id, chrono::Utc::now().timestamp())
                }))
            } else {
                let error = String::from_utf8_lossy(&output.stderr);
                HttpResponse::InternalServerError().json(serde_json::json!({
                    "success": false,
                    "error": error
                }))
            }
        }
        Err(e) => {
            HttpResponse::InternalServerError().json(serde_json::json!({
                "success": false,
                "error": format!("Failed to execute command: {}", e)
            }))
        }
    }
}

async fn health_check() -> impl Responder {
    HttpResponse::Ok().body("Blockchain service is running")
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    dotenvy::dotenv().ok();
    
    println!("🚀 Blockchain service running on http://localhost:8081");
    
    HttpServer::new(|| {
        App::new()
            .wrap(actix_cors::Cors::permissive())
            .route("/health", web::get().to(health_check))
            .route("/api/mint", web::post().to(mint_nft))
    })
    .bind("127.0.0.1:8081")?
    .run()
    .await
}