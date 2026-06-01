// omniverse-backend/src/database.rs

use sqlx::sqlite::SqlitePoolOptions;
use sqlx::{Pool, Sqlite};
use std::env;
use std::fs;
use std::path::Path;

pub type DbPool = Pool<Sqlite>;

pub async fn create_pool() -> Result<DbPool, sqlx::Error> {
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set in .env file");

    println!("🔗 Database URL: {}", database_url);
    
    // Extract the file path from the URL
    let db_path = database_url.replace("sqlite://", "").replace("sqlite:", "");
    let db_path = if db_path.starts_with("./") {
        format!("{}/{}", env::current_dir().unwrap().to_str().unwrap(), &db_path[2..])
    } else {
        db_path
    };
    
    println!("📁 Database file: {}", db_path);
    
    // Create directory if it doesn't exist
    if let Some(parent) = Path::new(&db_path).parent() {
        fs::create_dir_all(parent).unwrap();
    }
    
    // Create the database file if it doesn't exist
    if !Path::new(&db_path).exists() {
        println!("📄 Creating new database file...");
        fs::File::create(&db_path).unwrap();
    }
    
    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect(&format!("sqlite:{}", db_path))
        .await?;

    // Run migrations - this should print migration status
    println!("🔄 Running migrations...");
    match sqlx::migrate!("./migrations")
        .run(&pool)
        .await {
            Ok(_) => println!("✅ Migrations applied successfully!"),
            Err(e) => println!("⚠️  Migration error: {}", e),
        }

    println!("✅ Database ready!");
    Ok(pool)
}