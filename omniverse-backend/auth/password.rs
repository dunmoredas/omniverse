// omniverse-backend/auth/password.rs

use bcrypt::{hash, verify, DEFAULT_COST};
use std::fmt;

#[derive(Debug)]
pub enum PasswordError {
    HashError(String),
    VerifyError(String),
}

impl fmt::Display for PasswordError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            PasswordError::HashError(msg) => write!(f, "Hash error: {}", msg),
            PasswordError::VerifyError(msg) => write!(f, "Verify error: {}", msg),
        }
    }
}

pub struct PasswordUtils;

impl PasswordUtils {
    pub fn hash_password(password: &str) -> Result<String, PasswordError> {
        hash(password, DEFAULT_COST)
            .map_err(|e| PasswordError::HashError(e.to_string()))
    }

    pub fn verify_password(password: &str, hash: &str) -> Result<bool, PasswordError> {
        verify(password, hash)
            .map_err(|e| PasswordError::VerifyError(e.to_string()))
    }
}