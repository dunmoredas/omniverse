// src/app/api/debug-upload/route.js
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    console.log('🔍 [DEBUG] Upload endpoint called');
    
    const formData = await request.formData();
    console.log('📋 FormData entries:');
    
    const entries = [];
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        entries.push({
          key,
          filename: value.name,
          size: value.size,
          type: value.type,
          lastModified: value.lastModified
        });
      } else {
        entries.push({ key, value });
      }
    }
    console.table(entries);
    
    // Try to read the file
    const file = formData.get('model');
    if (file) {
      console.log('📄 File details:', {
        name: file.name,
        size: file.size,
        type: file.type
      });
      
      // Convert to buffer to verify it's not empty
      const bytes = await file.arrayBuffer();
      console.log('📊 File buffer size:', bytes.byteLength, 'bytes');
      
      // Check first few bytes for GLB magic number
      const view = new Uint8Array(bytes.slice(0, 4));
      console.log('🔢 First 4 bytes (hex):', 
        Array.from(view).map(b => b.toString(16).padStart(2, '0')).join(' ')
      );
      
      // GLB magic number: 0x46546C67 (ASCII "glTF")
      const magic = new DataView(bytes).getUint32(0, true);
      console.log('🔮 Magic number (decimal):', magic, '(should be 1179997897 for GLB)');
    }
    
    return NextResponse.json({
      success: true,
      message: 'Debug info collected',
      debug: entries
    });
    
  } catch (error) {
    console.error('❌ Debug endpoint error:', error);
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}