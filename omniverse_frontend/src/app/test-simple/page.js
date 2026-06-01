// src/app/test-simple/page.js
"use client";

import { useState } from 'react';
import { Box, Typography, Button } from '@mui/material';
import StableGLBViewer from '../components/StableGLBViewer.jsx';

export default function TestSimplePage() {
  const [currentUrl, setCurrentUrl] = useState('');
  
  const testModels = [
    { name: 'Astronaut', url: 'https://modelviewer.dev/shared-assets/models/Astronaut.glb' },
    { name: 'Robot Expressive', url: 'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb' },
  ];
  
  return (
    <Box sx={{ p: 4 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Simple 3D Viewer Test
      </Typography>
      
      <Box sx={{ mb: 3 }}>
        {testModels.map((model, index) => (
          <Button
            key={index}
            variant="outlined"
            onClick={() => setCurrentUrl(model.url)}
            sx={{ mr: 2 }}
          >
            Load {model.name}
          </Button>
        ))}
      </Box>
      
      <StableGLBViewer modelUrl={currentUrl} />
      
      {currentUrl && (
        <Typography variant="body2" sx={{ mt: 2, wordBreak: 'break-all' }}>
          Current: {currentUrl}
        </Typography>
      )}
    </Box>
  );
}