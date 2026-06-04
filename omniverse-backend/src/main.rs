// omniverse-backend/src/main.rs

mod database;
mod blockchain;

use actix_web::{web, App, HttpServer, HttpResponse, Responder};
use actix_cors::Cors;
use actix_multipart::Multipart;
use actix_files::Files;
use futures_util::stream::StreamExt;
use reqwest::header::{HeaderMap, CONTENT_TYPE};
use serde::{Deserialize, Serialize};
use sqlx::{FromRow, Row}; // Add Row to the existing import
use uuid::Uuid;
use base64;
use base64::Engine as _;
use std::env;
use std::fs;
use std::path::Path;
use std::io::Write;
use crate::blockchain::{SorobanClient, MintNFTRequest};

// Helper function to safely format owner address
fn format_owner_address(owner_id: &str) -> String {
    if owner_id.starts_with("0x") {
        // It's already a wallet address, return as is
        owner_id.to_string()
    } else if owner_id.len() >= 6 {
        // For user IDs like "user-1", create a mock wallet address
        format!("0x{}...", &owner_id[..6])
    } else {
        // For very short IDs, just use the whole thing
        format!("0x{}", owner_id)
    }
}

// Simple API Response
#[derive(Serialize)]
struct ApiResponse {
    success: bool,
    data: serde_json::Value,
    message: String,
}

impl ApiResponse {
    fn success(data: serde_json::Value, message: &str) -> Self {
        Self { success: true, data, message: message.to_string() }
    }
    fn error(message: &str) -> Self {
        Self { success: false, data: serde_json::Value::Null, message: message.to_string() }
    }
}

// Database NFT model - UPDATED: Removed collection_id
#[derive(Serialize, FromRow)]
struct DbNft {
    id: String,
    name: String,
    description: Option<String>,
    image_url: String,
    price_amount: f64,
    price_currency: String,
    creator_id: String,
    owner_id: String,
    is_listed: bool,
    // Add these new fields for 3D support
    asset_type: Option<String>,
    model_url: Option<String>,
    is_3d: bool,
}

// Health check
async fn health_check() -> HttpResponse {
    HttpResponse::Ok().body("✅ Omniverse Backend Healthy")
}

// Get all NFTs FROM DATABASE
async fn get_nfts(pool: web::Data<database::DbPool>) -> HttpResponse {
    println!("🔧 DEBUG: get_nfts handler called with pool");
    
    match sqlx::query_as::<_, DbNft>(
        "SELECT id, name, description, image_url, price_amount, price_currency, creator_id, owner_id, is_listed, asset_type, model_url, is_3d FROM nfts WHERE is_listed = 1"
    )
    .fetch_all(pool.get_ref())
    .await {
        Ok(nfts) => {
            println!("✅ Found {} NFTs in database", nfts.len());
            let nfts_json: Vec<serde_json::Value> = nfts.iter().map(|nft| {
                serde_json::json!({
                    "id": nft.id,
                    "name": nft.name,
                    "description": nft.description.clone().unwrap_or_default(),
                    "image_url": nft.image_url,
                    "price": format!("{} {}", nft.price_amount, nft.price_currency),
                    "price_amount": nft.price_amount,
                    "price_currency": nft.price_currency,
                    "owner": format_owner_address(&nft.owner_id), // FIXED
                    "creator": nft.creator_id,
                    "asset_type": nft.asset_type,
                    "model_url": nft.model_url,
                    "is_3d": nft.is_3d,
                })
            }).collect();
            
            HttpResponse::Ok().json(ApiResponse::success(
                serde_json::Value::Array(nfts_json),
                "NFTs retrieved from database"
            ))
        }
        Err(e) => {
            println!("❌ Database error: {}", e);
            println!("🔄 Falling back to mock data");
            get_mock_nfts().await
        }
    }
}

// Mock data fallback
async fn get_mock_nfts() -> HttpResponse {
    let nfts = vec![
        serde_json::json!({
            "id": "1",
            "name": "Gungnir",
            "description": "A legendary spear from Norse mythology.",
            "image_url": "/MockNfts/nft1.png",
            "owner": "0x1234567890abcdef",
            "price": "1.2 ETH",
            "creator": "OdinCrafts"
        }),
        serde_json::json!({
            "id": "2", 
            "name": "Green Energy",
            "description": "Sustainable energy visualization in digital art form.",
            "image_url": "/MockNfts/nft2.png",
            "owner": "0xabcdef1234567890",
            "price": "0.5 ETH", 
            "creator": "EcoArtist"
        }),
    ];

    HttpResponse::Ok().json(ApiResponse::success(
        serde_json::Value::Array(nfts),
        "NFTs retrieved from mock data"
    ))
}

// Get single NFT
async fn get_nft(path: web::Path<String>, pool: web::Data<database::DbPool>) -> HttpResponse {
    let nft_id = path.into_inner();
    println!("🔧 DEBUG: get_nft handler called for {}", nft_id);
    
    match sqlx::query_as::<_, DbNft>("SELECT id, name, description, image_url, price_amount, price_currency, creator_id, owner_id, is_listed, asset_type, model_url, is_3d FROM nfts WHERE id = ?")
    .bind(&nft_id)
    .fetch_optional(pool.get_ref())
        .await {
            Ok(Some(nft)) => {
                println!("✅ Found NFT {} in database, model_url: {:?}", nft_id, nft.model_url);
                let nft_json = serde_json::json!({
                    "id": nft.id,
                    "name": nft.name,
                    "description": nft.description.unwrap_or_default(),
                    "image_url": nft.image_url,
                    "price": format!("{} {}", nft.price_amount, nft.price_currency),
                    "price_amount": nft.price_amount,
                    "price_currency": nft.price_currency,
                    "owner": format_owner_address(&nft.owner_id),
                    "creator": nft.creator_id,
                    "asset_type": nft.asset_type,
                    "model_url": nft.model_url,
                    "is_3d": nft.is_3d,
                });
                
                HttpResponse::Ok().json(ApiResponse::success(nft_json, "NFT retrieved from database"))
            }
            Ok(None) => {
                println!("❌ NFT {} not found in database", nft_id);
                HttpResponse::NotFound().json(ApiResponse::error("NFT not found"))
            }
            Err(e) => {
                println!("❌ Database error: {}", e);
                // Fallback to mock data
                let mock_nft = serde_json::json!({
                    "id": nft_id,
                    "name": "Example NFT",
                    "description": "Digital artwork description",
                    "image_url": "/MockNfts/nft1.png",
                    "owner": "0xowneraddress", 
                    "price": "1.0 ETH",
                    "creator": "Test Creator"
                });
                HttpResponse::Ok().json(ApiResponse::success(mock_nft, "NFT retrieved from mock data"))
            }
        }
}

// Create NFT request struct
#[derive(Deserialize, Debug)]
struct CreateNftRequest {
    name: String,
    description: Option<String>,
    image_url: String,
    price_amount: f64,
    price_currency: Option<String>,
    creator_id: String,
    asset_type: Option<String>,
    #[serde(default)]
    model_url: Option<String>,
    #[serde(default)]
    is_3d: bool,
}

// Create NFT - SIMPLIFIED: No collections
async fn create_nft(
    nft_data: web::Json<CreateNftRequest>,
    pool: web::Data<database::DbPool>,
) -> HttpResponse {
    println!("🔧 DEBUG: create_nft handler called");
    
    let nft_id = Uuid::new_v4().to_string();
    
    // Create references to avoid moving values
    let description = nft_data.description.as_deref().unwrap_or("No description");
    let price_currency = nft_data.price_currency.as_deref().unwrap_or("ETH");
    let user_id = &nft_data.creator_id;
    
    // Handle optional 3D fields with references
    let asset_type = nft_data.asset_type.as_deref().unwrap_or("image");
    let model_url = nft_data.model_url.as_deref().unwrap_or("");
    let is_3d = nft_data.is_3d;
    
    println!("🔧 DEBUG: NFT data - asset_type: {}, model_url: {}, is_3d: {}", asset_type, model_url, is_3d);
    
    // 1. Ensure user exists
    println!("🔧 DEBUG: Ensuring user {} exists...", user_id);
    
    match sqlx::query(
        "INSERT OR IGNORE INTO users (id, username, email, password_hash, wallet_address) 
         VALUES (?, ?, ?, ?, ?)"
    )
    .bind(user_id)
    .bind("test-user")
    .bind("test@example.com")
    .bind("hashed_password")
    .bind("0x1234567890abcdef")
    .execute(pool.get_ref())
    .await {
        Ok(result) => println!("✅ User operation - rows affected: {}", result.rows_affected()),
        Err(e) => {
            println!("❌ Failed to ensure user exists: {}", e);
            return HttpResponse::InternalServerError().json(ApiResponse::error(&format!("Failed to create user: {}", e)));
        }
    }
    
    // 2. Insert NFT with all fields (including 3D)
    println!("🔧 DEBUG: Inserting NFT with 3D data...");
    let insert_result = sqlx::query(
        "INSERT INTO nfts (id, name, description, image_url, price_amount, price_currency, creator_id, owner_id, is_listed, asset_type, model_url, is_3d) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .bind(&nft_id)
    .bind(&nft_data.name)
    .bind(description)
    .bind(&nft_data.image_url)
    .bind(nft_data.price_amount)
    .bind(price_currency)
    .bind(user_id)
    .bind(user_id)
    .bind(true)
    .bind(asset_type)
    .bind(model_url)
    .bind(is_3d)
    .execute(pool.get_ref())
    .await;
    
    match insert_result {
        Ok(result) => {
            println!("✅ INSERT successful! Rows affected: {}", result.rows_affected());
            
            let response_data = serde_json::json!({
                "id": nft_id,
                "name": nft_data.name,
                "description": description,
                "image_url": nft_data.image_url,
                "price": format!("{} {}", nft_data.price_amount, price_currency),
                "price_amount": nft_data.price_amount,
                "price_currency": price_currency,
                "owner": "0x1234567890abcdef",
                "creator": user_id,
                "asset_type": asset_type,
                "model_url": model_url,
                "is_3d": is_3d
            });
            
            return HttpResponse::Created().json(ApiResponse::success(response_data, "NFT created successfully"));
        }
        Err(e) => {
            println!("❌ INSERT failed with error: {}", e);
            return HttpResponse::InternalServerError().json(ApiResponse::error(&format!("Failed to create NFT: {}", e)));
        }
    }
}

async fn mint_test_nft(
    req: web::Json<MintNFTRequest>,
) -> HttpResponse {
    println!("🎨 Minting test NFT from frontend...");
    
    let client = SorobanClient::new();
    
    match client.mint_nft(MintNFTRequest {
        to: req.to.clone(),
        name: req.name.clone(),
        description: req.description.clone(),
        image_url: req.image_url.clone(),
        model_url: req.model_url.clone(),
        royalty_percent: req.royalty_percent,
    }).await {
        Ok(result) => {
            HttpResponse::Ok().json(ApiResponse::success(
                serde_json::json!({
                    "token_id": result.token_id,
                    "transaction_id": result.transaction_id,
                    "message": "NFT minted on Stellar Soroban testnet!"
                }),
                "NFT minted successfully"
            ))
        }
        Err(e) => {
            HttpResponse::InternalServerError().json(ApiResponse::error(&e))
        }
    }
}

// Get user's NFTs
async fn get_user_nfts(
    path: web::Path<String>,
    pool: web::Data<database::DbPool>,
) -> HttpResponse {
    let user_id = path.into_inner();
    println!("🔧 DEBUG: get_user_nfts handler called for user {}", user_id);
    
    match sqlx::query_as::<_, DbNft>("SELECT id, name, description, image_url, price_amount, price_currency, creator_id, owner_id, is_listed, asset_type, model_url, is_3d FROM nfts WHERE owner_id = ?")
        .bind(&user_id)
        .fetch_all(pool.get_ref())
        .await {
            Ok(nfts) => {
                let nfts_json: Vec<serde_json::Value> = nfts.iter().map(|nft| {
                    serde_json::json!({
                        "id": nft.id,
                        "name": nft.name,
                        "description": nft.description.clone().unwrap_or_default(),
                        "image_url": nft.image_url,
                        "price": format!("{} {}", nft.price_amount, nft.price_currency),
                        "price_amount": nft.price_amount,
                        "price_currency": nft.price_currency,
                        "owner": format_owner_address(&nft.owner_id), // FIXED
                        "creator": nft.creator_id,
                    })
                }).collect();
                
                HttpResponse::Ok().json(ApiResponse::success(
                    serde_json::Value::Array(nfts_json),
                    "User NFTs retrieved successfully"
                ))
            }
            Err(e) => {
                println!("Database error: {}", e);
                // Return empty array if no NFTs found
                HttpResponse::Ok().json(ApiResponse::success(
                    serde_json::Value::Array(vec![]),
                    "No NFTs found for user"
                ))
            }
        }
}

// Purchase NFT request struct
#[derive(Deserialize)]
struct PurchaseRequest {
    nft_id: String,
    buyer_id: String,
}

// Purchase NFT
async fn purchase_nft(
    purchase_data: web::Json<PurchaseRequest>,
    pool: web::Data<database::DbPool>,
) -> HttpResponse {
    println!("🔧 DEBUG: purchase_nft handler called");
    
    match sqlx::query(
        "UPDATE nfts SET owner_id = ?, is_listed = 0 WHERE id = ?"
    )
    .bind(&purchase_data.buyer_id)
    .bind(&purchase_data.nft_id)
    .execute(pool.get_ref())
    .await {
        Ok(result) => {
            if result.rows_affected() > 0 {
                // Create transaction record
                let _ = sqlx::query(
                    "INSERT INTO transactions (id, nft_id, buyer_id, seller_id, price, currency, status) 
                     VALUES (?, ?, ?, ?, ?, ?, ?)"
                )
                .bind(Uuid::new_v4().to_string())
                .bind(&purchase_data.nft_id)
                .bind(&purchase_data.buyer_id)
                .bind("previous-owner")
                .bind(1.0)
                .bind("ETH")
                .bind("completed")
                .execute(pool.get_ref())
                .await;
                
                HttpResponse::Ok().json(ApiResponse::success(
                    serde_json::json!({
                        "nft_id": purchase_data.nft_id,
                        "buyer_id": purchase_data.buyer_id,
                        "status": "purchased"
                    }),
                    "NFT purchased successfully"
                ))
            } else {
                HttpResponse::BadRequest().json(ApiResponse::error("NFT not found or not available for purchase"))
            }
        }
        Err(e) => {
            println!("Database error: {}", e);
            HttpResponse::InternalServerError().json(ApiResponse::error("Failed to process purchase"))
        }
    }
}

#[derive(Serialize, FromRow)]
struct DbTransaction {
    id: String,
    nft_id: String,
    buyer_id: String,
    seller_id: String,
    price: f64,
    currency: String,
    status: String,
    created_at: String,
}

// Delete NFT request struct
#[derive(Deserialize)]
struct DeleteNftRequest {
    nft_id: String,
    user_id: String, // For authorization
}

// Add the OwnershipCheck struct (if using the simpler approach)
#[derive(FromRow)]
struct OwnershipCheck {
    owner_id: String,
}

// Delete NFT endpoint
async fn delete_nft(
    delete_data: web::Json<DeleteNftRequest>,
    pool: web::Data<database::DbPool>,
) -> HttpResponse {
    println!("🔧 DEBUG: delete_nft handler called for NFT {}", delete_data.nft_id);
    
    // Verify ownership and existence
    match sqlx::query_as::<_, OwnershipCheck>("SELECT owner_id FROM nfts WHERE id = ?")
        .bind(&delete_data.nft_id)
        .fetch_optional(pool.get_ref())
        .await {
            Ok(Some(ownership)) => {
                if ownership.owner_id != delete_data.user_id {
                    return HttpResponse::Forbidden().json(ApiResponse::error("You can only delete your own NFTs"));
                }
            }
            Ok(None) => {
                return HttpResponse::NotFound().json(ApiResponse::error("NFT not found"));
            }
            Err(e) => {
                println!("❌ Database error: {}", e);
                return HttpResponse::InternalServerError().json(ApiResponse::error("Failed to verify NFT ownership"));
            }
        }
    
    // Delete the NFT
    match sqlx::query("DELETE FROM nfts WHERE id = ?")
        .bind(&delete_data.nft_id)
        .execute(pool.get_ref())
        .await {
            Ok(result) => {
                if result.rows_affected() > 0 {
                    println!("✅ NFT {} deleted successfully", delete_data.nft_id);
                    
                    // Clean up related transactions
                    let _ = sqlx::query("DELETE FROM transactions WHERE nft_id = ?")
                        .bind(&delete_data.nft_id)
                        .execute(pool.get_ref())
                        .await;
                    
                    HttpResponse::Ok().json(ApiResponse::success(
                        serde_json::json!({
                            "nft_id": delete_data.nft_id,
                            "deleted": true
                        }),
                        "NFT deleted successfully"
                    ))
                } else {
                    HttpResponse::NotFound().json(ApiResponse::error("NFT not found"))
                }
            }
            Err(e) => {
                println!("❌ Delete failed with error: {}", e);
                HttpResponse::InternalServerError().json(ApiResponse::error(&format!("Failed to delete NFT: {}", e)))
            }
        }
}

// Get user transactions
async fn get_user_transactions(
    path: web::Path<String>,
    pool: web::Data<database::DbPool>,
) -> HttpResponse {
    let user_id = path.into_inner();
    println!("🔧 DEBUG: get_user_transactions handler called for user {}", user_id);
    
    match sqlx::query_as::<_, DbTransaction>(
        "SELECT id, nft_id, buyer_id, seller_id, price, currency, status, created_at 
         FROM transactions 
         WHERE buyer_id = ? OR seller_id = ?
         ORDER BY created_at DESC"
    )
    .bind(&user_id)
    .bind(&user_id)
    .fetch_all(pool.get_ref())
    .await {
        Ok(transactions) => {
            let transactions_json: Vec<serde_json::Value> = transactions.iter().map(|tx| {
                serde_json::json!({
                    "id": tx.id,
                    "nft_id": tx.nft_id,
                    "buyer_id": tx.buyer_id,
                    "seller_id": tx.seller_id,
                    "price": tx.price,
                    "currency": tx.currency,
                    "status": tx.status,
                    "created_at": tx.created_at,
                })
            }).collect();
            
            HttpResponse::Ok().json(ApiResponse::success(
                serde_json::Value::Array(transactions_json),
                "User transactions retrieved successfully"
            ))
        }
        Err(e) => {
            println!("Database error: {}", e);
            HttpResponse::Ok().json(ApiResponse::success(
                serde_json::Value::Array(vec![]),
                "No transactions found for user"
            ))
        }
    }
}

// --- Gemini API Request/Response Structures ---

// Struct for the final structured data output from Gemini
// 📌 NEW: Renamed from ApiResponse to avoid conflict
#[derive(Serialize)] 
struct GeminiResponseData {
    image_url: String,
    description: String,
}

// Structures used for making the request and parsing the raw response from the API
#[derive(Serialize, Deserialize)] 
struct InlineData {
    mime_type: String,
    data: String, // Base64 encoded image data
}

#[derive(Serialize, Deserialize)] 
struct Part {
    text: Option<String>,
    inline_data: Option<InlineData>,
}

#[derive(Serialize, Deserialize)] 
struct Content {
    parts: Vec<Part>,
}

#[derive(Serialize)]
struct GenerateContentRequest {
    contents: Vec<Content>,
}

// Types used in the raw response from Gemini
#[derive(Deserialize)]
struct Candidate {
    content: Content, 
}

#[derive(Deserialize)]
struct GeminiRawResponse { // Renamed from GeminiResponse to be clearer
    candidates: Vec<Candidate>,
}


// --- Main Gemini Handler ---

async fn generate_3d_handler(mut payload: Multipart) -> impl Responder {
    let gemini_api_key = match env::var("GEMINI_API_KEY") {
        Ok(key) => key,
        Err(_) => return HttpResponse::InternalServerError().json(
            ApiResponse::error("Gemini API key not configured on the server.")
        ),
    };

    let mut image_base64 = None;
    let mut mime_type = String::new();
    let engine = base64::engine::general_purpose::STANDARD;
    
    // 1. Extract the image file
    while let Some(item) = payload.next().await {
        if let Ok(mut field) = item {
            if field.name() == "image" {
                mime_type = field.content_type().map_or("image/jpeg".to_string(), |m| m.to_string());
                let mut buffer = Vec::new();
                while let Some(chunk) = field.next().await {
                    if let Ok(data) = chunk {
                        buffer.extend_from_slice(&data);
                    }
                }
                image_base64 = Some(engine.encode(buffer));
                break;
            }
        } else {
            return HttpResponse::BadRequest().json(ApiResponse::error("Error reading form data."));
        }
    }

    let base64_data = match image_base64 {
        Some(data) => data,
        None => return HttpResponse::BadRequest().json(
            ApiResponse::error("No image file provided in the request.")
        ),
    };
    
    // 2. Construct the Gemini API request
    let prompt_text = "Analyze this image and generate a detailed 3D model specification for a gaming asset. \
    Provide a realistic 3D model URL and description that includes:\
    1. Model type (character, weapon, vehicle, environment, etc.)\
    2. Polygon count estimate\
    3. Texture details and material properties\
    4. Suggested game engine compatibility\
    5. Optimization level for real-time rendering\
    \
    Format your response exactly as:\
    **3D_URL**: https://assets.omniverse.gaming/models/[unique-id].glb\
    **DESCRIPTION**: [Your detailed description here]\
    \
    Make the 3D_URL look like a real gaming asset URL. The description should be 2-3 paragraphs.";

    let request_body = GenerateContentRequest {
        contents: vec![
            Content {
                parts: vec![
                    Part {
                        text: None,
                        inline_data: Some(InlineData {
                            mime_type: mime_type,
                            data: base64_data,
                        }),
                    },
                    Part {
                        text: Some(prompt_text.to_string()),
                        inline_data: None,
                    }
                ],
            }
        ],
    };

    // 3. Call the Gemini API
    let client = reqwest::Client::new();
    let mut headers = HeaderMap::new();
    headers.insert(CONTENT_TYPE, "application/json".parse().unwrap());

    let gemini_url = format!(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={}",
        gemini_api_key
    );

    let gemini_res = match client
        .post(&gemini_url)
        .headers(headers)
        .json(&request_body)
        .send()
        .await
    {
        Ok(res) => res,
        Err(e) => {
            eprintln!("Gemini API call failed: {}", e);
            return HttpResponse::InternalServerError().json(
                ApiResponse::error("Failed to connect to Gemini API.")
            );
        }
    };
    
    if !gemini_res.status().is_success() {
        let error_text = gemini_res.text().await.unwrap_or_default();
        eprintln!("Gemini API returned error: {}", error_text);
        return HttpResponse::InternalServerError().json(
            ApiResponse::error(&format!("Gemini API processing error: {}", error_text))
        );
    }
    
    // 4. Parse the Gemini response
    let parsed_res: GeminiRawResponse = match gemini_res.json().await {
        Ok(data) => data,
        Err(e) => {
            eprintln!("Failed to parse Gemini response: {}", e);
            return HttpResponse::InternalServerError().json(
                ApiResponse::error("Failed to parse Gemini response.")
            );
        }
    };

    let full_text = parsed_res.candidates.get(0)
        .and_then(|c| c.content.parts.get(0))
        .map_or("".to_string(), |p| p.text.clone().unwrap_or_default());


    // 5. Extract the structured data (3D URL and description)
    let url_start = full_text.find("**3D_URL**:");
    let desc_start = full_text.find("**DESCRIPTION**:");

    let (url, description) = if let (Some(u_start), Some(d_start)) = (url_start, desc_start) {
        let url_raw = &full_text[u_start + "**3D_URL**".len()..d_start];
        let desc_raw = &full_text[d_start + "**DESCRIPTION**".len()..];
        (
            url_raw.trim().trim_start_matches(':').trim().to_string(),
            desc_raw.trim().trim_start_matches(':').trim().to_string(),
        )
    } else {
        // Fallback if parsing fails or structure is not followed
        ("https://fallback.com/preview.png".to_string(), full_text)
    };


    // 6. Return the structured response using the marketplace's ApiResponse wrapper
    let gemini_data = GeminiResponseData {
        image_url: url,
        description: description,
    };
    
    HttpResponse::Ok().json(ApiResponse::success(
        serde_json::to_value(gemini_data).unwrap(),
        "AI model generation complete."
    ))
}

// Upload 3D model file
async fn upload_3d_model(mut payload: Multipart) -> impl Responder {
    let upload_dir = "uploads/3d_models";
    
    // Create upload directory if it doesn't exist
    if !Path::new(upload_dir).exists() {
        fs::create_dir_all(upload_dir).unwrap_or_else(|_| {
            println!("❌ Failed to create upload directory");
        });
    }

    let mut filename = None;
    let mut file_data = Vec::new();

    // Extract the GLB file
    while let Some(item) = payload.next().await {
        if let Ok(mut field) = item {
            if field.name() == "model" {
                filename = field.content_disposition().get_filename()
                    .map(|f| f.to_string());
                
                while let Some(chunk) = field.next().await {
                    if let Ok(data) = chunk {
                        file_data.extend_from_slice(&data);
                    }
                }
                break;
            }
        }
    }

    let filename = match filename {
        Some(f) => f,
        None => return HttpResponse::BadRequest().json(ApiResponse::error("No file provided")),
    };

    // Validate file extension
    if !filename.to_lowercase().ends_with(".glb") && !filename.to_lowercase().ends_with(".gltf") {
        return HttpResponse::BadRequest().json(ApiResponse::error("Only GLB/GLTF files are allowed"));
    }

    // Generate unique filename
    let unique_id = Uuid::new_v4().to_string();
    let sanitized_name = filename.replace(|c: char| !c.is_alphanumeric() && c != '.' && c != '-', "_");
    let new_filename = format!("{}_{}", unique_id, sanitized_name);
    let filepath = format!("{}/{}", upload_dir, new_filename);

    // Save the file
    match fs::File::create(&filepath) {
        Ok(mut file) => {
            if let Err(e) = file.write_all(&file_data) {
                println!("❌ Failed to write file: {}", e);
                return HttpResponse::InternalServerError().json(ApiResponse::error("Failed to save file"));
            }
            
            // Create URL for the uploaded file
            let file_url = format!("/uploads/3d_models/{}", new_filename);
            
            HttpResponse::Ok().json(ApiResponse::success(
                serde_json::json!({
                    "filename": new_filename,
                    "original_filename": filename,
                    "url": file_url,
                    "size": file_data.len()
                }),
                "3D model uploaded successfully"
            ))
        }
        Err(e) => {
            println!("❌ Failed to create file: {}", e);
            HttpResponse::InternalServerError().json(ApiResponse::error("Failed to save file"))
        }
    }
}


// Temporary: Check current database schema
async fn check_schema(pool: web::Data<database::DbPool>) -> HttpResponse {
    // Check if nfts table exists and its columns
    match sqlx::query("SELECT sql FROM sqlite_master WHERE type='table' AND name='nfts'")
        .fetch_one(pool.get_ref())
        .await {
            Ok(row) => {
                let schema: String = row.get(0);
                HttpResponse::Ok().body(format!("Current nfts table schema:\n{}", schema))
            }
            Err(e) => HttpResponse::Ok().body(format!("Error: {}", e))
        }
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    dotenvy::dotenv().ok();
    
    println!("🚀 Starting Omniverse Backend with Database...");
    
    // Create database pool
    let pool = database::create_pool().await
        .expect("❌ Failed to create database pool");
    
    println!("✅ Database connected successfully!");
    println!("🌐 Server: http://localhost:8080");
    println!("📡 Endpoints:");
    println!("   • GET  /health");
    println!("   • GET  /api/nfts"); 
    println!("   • GET  /api/nfts/{{id}}");
    println!("   • POST /api/nfts");
    println!("   • GET  /api/users/{{id}}/nfts");
    println!("   • POST /api/nfts/purchase");
    println!("   • POST /api/v1/generate-3d (New Gemini Endpoint)");
    
    HttpServer::new(move || {
        let cors = Cors::default()
            .allow_any_origin()
            .allow_any_method()
            .allow_any_header()
            .supports_credentials()
            .max_age(3600);
        
        App::new()
            .service(Files::new("/uploads", "uploads")) // Serve uploaded files
            .route("/api/v1/generate-3d", web::post().to(generate_3d_handler))
            .route("/api/upload-3d-model", web::post().to(upload_3d_model))
            .app_data(web::Data::new(pool.clone()))
            .wrap(cors)
            .route("/health", web::get().to(health_check))
            .route("/api/nfts", web::get().to(get_nfts))
            .route("/api/nfts/{id}", web::get().to(get_nft))
            .route("/api/nfts", web::post().to(create_nft))
            .route("/api/users/{id}/nfts", web::get().to(get_user_nfts))
            .route("/api/nfts/purchase", web::post().to(purchase_nft))
            .route("/api/users/{id}/transactions", web::get().to(get_user_transactions))
            .route("/api/nfts/delete", web::post().to(delete_nft))
            .route("/api/upload-3d-model", web::post().to(upload_3d_model))
            .route("/debug/schema", web::get().to(check_schema))
            .route("/api/mint-test-nft", web::post().to(mint_test_nft))
    })
    .bind("127.0.0.1:8080")?
    .run()
    .await
}