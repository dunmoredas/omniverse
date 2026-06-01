// src/app/components/SimpleImageUpload.js

"use client"

import React, { useState, useRef } from 'react';
import { Box, Typography, Button, IconButton } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';

const SimpleImageUpload = ({ onFileSelect, imagePreview }) => {
    const fileInputRef = useRef(null);
    const [dragOver, setDragOver] = useState(false);

    const handleFileChange = (event) => {
        const file = event.target.files[0];
        if (file && file.type.startsWith('image/')) {
            onFileSelect(file);
        }
    };

    const handleDrop = (event) => {
        event.preventDefault();
        setDragOver(false);
        
        const file = event.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            onFileSelect(file);
        }
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = () => {
        setDragOver(false);
    };

    const handleRemoveImage = () => {
        onFileSelect(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <Box sx={{ width: '100%', height: '100%' }}>
            {!imagePreview ? (
                <Box
                    sx={{
                        border: dragOver ? '3px dashed #1976d2' : '2px dashed #ccc',
                        borderRadius: 2,
                        padding: 4,
                        textAlign: 'center',
                        backgroundColor: dragOver ? 'rgba(25, 118, 210, 0.08)' : 'transparent',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        '&:hover': {
                            borderColor: '#1976d2',
                            backgroundColor: 'rgba(25, 118, 210, 0.04)'
                        }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                >
                    <CloudUploadIcon sx={{ fontSize: 60, color: '#ccc', mb: 2 }} />
                    <Typography variant="h6" sx={{ mb: 1, color: 'text.primary' }}>
                        Upload Image
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
                        Click to browse or drag and drop
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        Supports JPG, PNG, GIF, WEBP
                    </Typography>
                    
                    <Button
                        variant="contained"
                        component="span"
                        sx={{ mt: 2 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                        }}
                    >
                        Browse Files
                    </Button>
                    
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                    />
                </Box>
            ) : (
                <Box
                    sx={{
                        border: '1px solid #e0e0e0',
                        borderRadius: 2,
                        padding: 2,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative'
                    }}
                >
                    <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
                        <img
                            src={imagePreview}
                            alt="Preview"
                            style={{
                                maxWidth: '100%',
                                maxHeight: '100%',
                                objectFit: 'contain',
                                borderRadius: '8px'
                            }}
                        />
                        <IconButton
                            onClick={handleRemoveImage}
                            sx={{
                                position: 'absolute',
                                top: 8,
                                right: 8,
                                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                                '&:hover': {
                                    backgroundColor: 'rgba(255, 255, 255, 1)'
                                }
                            }}
                        >
                            <DeleteIcon />
                        </IconButton>
                    </Box>
                    <Button
                        variant="outlined"
                        onClick={() => fileInputRef.current?.click()}
                        sx={{ mt: 2 }}
                    >
                        Change Image
                    </Button>
                    
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                    />
                </Box>
            )}
        </Box>
    );
};

export default SimpleImageUpload;