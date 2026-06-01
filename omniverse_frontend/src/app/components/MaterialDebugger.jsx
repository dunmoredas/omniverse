// src/app/components/MaterialDebugger.jsx
"use client";

import { useState } from 'react';
import { Box, Typography, Button, Slider, Switch, FormControlLabel, Paper } from '@mui/material';
import { useThree } from '@react-three/fiber';

const MaterialDebugger = ({ modelRef }) => {
    const [materialSettings, setMaterialSettings] = useState({
        wireframe: false,
        color: '#888888',
        roughness: 0.5,
        metalness: 0.0,
        envMapIntensity: 1.0
    });

    const applyMaterialSettings = () => {
        if (!modelRef.current) return;
        
        modelRef.current.traverse((child) => {
            if (child.isMesh && child.material) {
                // Convert hex color to Three.js Color
                const color = new window.THREE.Color(materialSettings.color);
                
                if (Array.isArray(child.material)) {
                    child.material.forEach(mat => {
                        mat.wireframe = materialSettings.wireframe;
                        mat.color = color;
                        if (mat.roughness !== undefined) mat.roughness = materialSettings.roughness;
                        if (mat.metalness !== undefined) mat.metalness = materialSettings.metalness;
                        if (mat.envMapIntensity !== undefined) mat.envMapIntensity = materialSettings.envMapIntensity;
                        mat.needsUpdate = true;
                    });
                } else {
                    child.material.wireframe = materialSettings.wireframe;
                    child.material.color = color;
                    if (child.material.roughness !== undefined) child.material.roughness = materialSettings.roughness;
                    if (child.material.metalness !== undefined) child.material.metalness = materialSettings.metalness;
                    if (child.material.envMapIntensity !== undefined) child.material.envMapIntensity = materialSettings.envMapIntensity;
                    child.material.needsUpdate = true;
                }
            }
        });
    };

    return (
        <Paper sx={{ p: 2, mt: 2 }}>
            <Typography variant="h6" gutterBottom>
                🎨 Material Debugger
            </Typography>
            
            <FormControlLabel
                control={
                    <Switch
                        checked={materialSettings.wireframe}
                        onChange={(e) => {
                            setMaterialSettings({...materialSettings, wireframe: e.target.checked});
                        }}
                    />
                }
                label="Wireframe"
            />
            
            <Box sx={{ mt: 2 }}>
                <Typography gutterBottom>Roughness: {materialSettings.roughness.toFixed(2)}</Typography>
                <Slider
                    value={materialSettings.roughness}
                    onChange={(e, val) => setMaterialSettings({...materialSettings, roughness: val})}
                    min={0}
                    max={1}
                    step={0.01}
                />
            </Box>
            
            <Box sx={{ mt: 2 }}>
                <Typography gutterBottom>Metalness: {materialSettings.metalness.toFixed(2)}</Typography>
                <Slider
                    value={materialSettings.metalness}
                    onChange={(e, val) => setMaterialSettings({...materialSettings, metalness: val})}
                    min={0}
                    max={1}
                    step={0.01}
                />
            </Box>
            
            <Button
                variant="contained"
                onClick={applyMaterialSettings}
                sx={{ mt: 2 }}
            >
                Apply Material Settings
            </Button>
            
            <Button
                variant="outlined"
                onClick={() => {
                    // Reset to default
                    setMaterialSettings({
                        wireframe: false,
                        color: '#888888',
                        roughness: 0.5,
                        metalness: 0.0,
                        envMapIntensity: 1.0
                    });
                    applyMaterialSettings();
                }}
                sx={{ mt: 1, ml: 1 }}
            >
                Reset
            </Button>
        </Paper>
    );
};

export default MaterialDebugger;