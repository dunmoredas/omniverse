// src/app/components/BackendStatus.js
"use client";
import { useState, useEffect } from 'react';
import { Alert, Box, CircularProgress } from '@mui/material';
import { healthCheck } from '@/lib/api';

export default function BackendStatus() {
  const [status, setStatus] = useState(null); // Start with null, not 'checking'
  const [message, setMessage] = useState('');

  useEffect(() => {
    checkBackendStatus();
    
    // Check every 30 seconds
    const interval = setInterval(checkBackendStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkBackendStatus = async () => {
    const result = await healthCheck();
    setStatus(result.success ? 'connected' : 'disconnected');
    setMessage(result.message);
  };

  // Don't render anything until we have status from client-side check
  if (status === null) {
    return null; // Or return a placeholder with same dimensions
  }

  if (status === 'checking') {
    return (
      <Alert severity="info" sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={16} />
          Checking backend connection...
        </Box>
      </Alert>
    );
  }

  return (
    <Alert 
      severity={status === 'connected' ? 'success' : 'error'} 
      sx={{ mb: 2 }}
    >
      Backend: {status === 'connected' ? 'Connected' : 'Disconnected'} - {message}
    </Alert>
  );
}