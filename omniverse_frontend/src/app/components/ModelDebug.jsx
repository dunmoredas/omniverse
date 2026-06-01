// Create a new file: src/app/components/ModelDebug.jsx
"use client";

import { useState } from 'react';
import { Button, Box, Typography, Alert } from '@mui/material';

const ModelDebug = ({ modelUrl }) => {
  const [debugInfo, setDebugInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  const testModelUrl = async () => {
    if (!modelUrl) return;
    
    setLoading(true);
    setDebugInfo(null);
    
    try {
      console.log('🧪 Testing model URL:', modelUrl);
      
      // Test 1: Simple fetch
      const response = await fetch(modelUrl, { method: 'HEAD' });
      console.log('📤 Fetch response:', {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });
      
      // Test 2: Try to load as blob
      const blobResponse = await fetch(modelUrl);
      const blob = await blobResponse.blob();
      console.log('📦 Blob info:', {
        size: blob.size,
        type: blob.type,
        isGLB: blob.type === 'model/gltf-binary' || modelUrl.endsWith('.glb')
      });
      
      setDebugInfo({
        url: modelUrl,
        accessible: response.ok,
        status: response.status,
        contentType: response.headers.get('content-type'),
        blobSize: blob.size,
        blobType: blob.type
      });
      
    } catch (error) {
      console.error('❌ Debug test failed:', error);
      setDebugInfo({
        url: modelUrl,
        error: error.message,
        accessible: false
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ mt: 3, p: 2, border: '1px solid #ccc', borderRadius: 1 }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        🐛 Model URL Debugger
      </Typography>
      
      <Typography variant="body2" sx={{ mb: 2, wordBreak: 'break-all' }}>
        URL: {modelUrl || 'No URL provided'}
      </Typography>
      
      <Button
        variant="outlined"
        onClick={testModelUrl}
        disabled={!modelUrl || loading}
        sx={{ mb: 2 }}
      >
        {loading ? 'Testing...' : 'Test Model URL'}
      </Button>
      
      {debugInfo && (
        <Box sx={{ mt: 2 }}>
          {debugInfo.accessible ? (
            <Alert severity="success" sx={{ mb: 2 }}>
              ✅ URL is accessible!<br />
              Status: {debugInfo.status}<br />
              Content-Type: {debugInfo.contentType}<br />
              Size: {debugInfo.blobSize} bytes
            </Alert>
          ) : (
            <Alert severity="error" sx={{ mb: 2 }}>
              ❌ URL is NOT accessible<br />
              Error: {debugInfo.error || `Status: ${debugInfo.status}`}
            </Alert>
          )}
          
          <Typography variant="body2" sx={{ mt: 2 }}>
            <strong>Debug Steps:</strong><br />
            1. Open this URL in a new tab: <a href={modelUrl} target="_blank" rel="noopener noreferrer">{modelUrl}</a><br />
            2. If it downloads, the file is accessible<br />
            3. If you get a 404, check if the file exists on the Rust backend
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default ModelDebug;