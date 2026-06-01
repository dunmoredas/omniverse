// src/app/api/upload-3d-model/route.js - Add this if missing
import { NextResponse } from 'next/server';

export async function POST(request) {
  console.log('🔍 Frontend upload route called');
  
  const RUST_BACKEND_URL = 'http://127.0.0.1:8080/api/upload-3d-model';
  
  try {
    // Forward the request to Rust backend
    const formData = await request.formData();
    console.log('Forwarding to Rust backend:', RUST_BACKEND_URL);
    
    const response = await fetch(RUST_BACKEND_URL, {
      method: 'POST',
      body: formData,
    });
    
    console.log('Rust backend response status:', response.status);
    const result = await response.json();
    console.log('Rust backend response:', result);
    
    return NextResponse.json(result);
    
  } catch (error) {
    console.error('Upload route error:', error);
    return NextResponse.json({
      success: false,
      message: 'Upload failed',
      error: error.message
    }, { status: 500 });
  }
}