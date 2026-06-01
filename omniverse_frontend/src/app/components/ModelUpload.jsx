// src/app/components/ModelUpload.jsx

"use client";

import React, { useState, useRef } from 'react';
import { Box, Typography, Button, CircularProgress, Alert, Chip } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import ThreeDRotationIcon from '@mui/icons-material/ThreeDRotation';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const ModelUpload = ({ onModelUploaded, onPreviewData }) => {
    const [uploading, setUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState(null);
    const [uploadedModel, setUploadedModel] = useState(null);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);
    const [dragOver, setDragOver] = useState(false);

    const handleFileChange = async (event) => {
        const file = event.target.files[0];
        if (file) {
            await uploadModel(file);
        }
    };

    const handleDrop = async (event) => {
        event.preventDefault();
        setDragOver(false);
        
        const file = event.dataTransfer.files[0];
        if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf'))) {
            await uploadModel(file);
        } else {
            setError("Please upload only GLB or GLTF files");
        }
    };

    const handleDragOver = (event) => {
        event.preventDefault();
        setDragOver(true);
    };

    const handleDragLeave = () => {
        setDragOver(false);
    };

    const uploadModel = async (file) => {
        
        console.log('🔍 [DEBUG] Starting uploadModel function');
        console.log('📁 File details:', {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: file.lastModified
        });

        setUploading(true);
        setError(null);
        setUploadStatus(null);

        // Validate file type
        console.log('🔍 File extension check:', file.name.toLowerCase());
        if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
            const errorMsg = "Only GLB and GLTF files are supported";
            console.error('❌ File validation error:', errorMsg);
            setError(errorMsg);
            setUploading(false);
        return;
        }

        // Validate file size
        console.log('📊 File size:', file.size, 'bytes');
        if (file.size > 50 * 1024 * 1024) {
            const errorMsg = "File size must be less than 50MB";
            console.error('❌ File size error:', errorMsg);
            setError(errorMsg);
            setUploading(false);
            return;
        }

        const formData = new FormData();
        formData.append('model', file);
        console.log('🔍 FormData created, entry count:', formData.entries().length);
    
        try {
            console.log('🌐 Making API request to /api/upload-3d-model');
            const response = await fetch('/api/upload-3d-model', {
                method: 'POST',
                body: formData,
            });
            
            console.log('📥 Response received:', {
                status: response.status,
                statusText: response.statusText,
                ok: response.ok,
                headers: Object.fromEntries(response.headers.entries())
            });

            const result = await response.json();
            console.log('📦 Response JSON:', result);
            
            if (!result.success) {
                throw new Error(result.message || 'Upload failed');
            }

            const modelData = result.data;
            setUploadedModel(modelData);
            setUploadStatus('success');

            // Notify parent component
            if (onModelUploaded) {
                    onModelUploaded(modelData.url);
            }

            // Generate preview data
            if (onPreviewData) {
                onPreviewData({
                    image_url: null, // Will be captured from 3D viewer
                    asset_url: modelData.url,
                    description: `Uploaded 3D model: ${modelData.original_filename}. File size: ${(modelData.size / 1024 / 1024).toFixed(2)} MB`,
                    is3D: true
                });
            }

        } catch (err) {
            console.error('❌ Upload error details:', {
                name: err.name,
                message: err.message,
                stack: err.stack
            });
            setError(err.message || 'Failed to upload 3D model');
            setUploadStatus('error');
        } finally {
                setUploading(false);
        }
    };

    const removeModel = () => {
        setUploadedModel(null);
        setUploadStatus(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <Box sx={{ width: '100%', height: '100%' }}>
            {!uploadedModel ? (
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
                    <ThreeDRotationIcon sx={{ fontSize: 60, color: '#666', mb: 2 }} />
                    <Typography variant="h6" sx={{ mb: 1, color: 'text.primary' }}>
                        Upload 3D Model
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                        Click to browse or drag and drop your 3D model
                    </Typography>
                    
                    <Box sx={{ display: 'flex', gap: 1, mb: 3 }}>
                        <Chip label=".GLB" size="small" color="primary" variant="outlined" />
                        <Chip label=".GLTF" size="small" color="primary" variant="outlined" />
                    </Box>
                    
                    <Typography variant="caption" sx={{ color: 'text.secondary', mb: 3 }}>
                        Max file size: 50MB
                    </Typography>
                    
                    <Button
                        variant="contained"
                        component="span"
                        startIcon={<CloudUploadIcon />}
                        sx={{ mt: 2 }}
                        onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                        }}
                        disabled={uploading}
                    >
                        {uploading ? 'Uploading...' : 'Browse 3D Files'}
                    </Button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".glb,.gltf"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                    />
                </Box>
            ) : (
                <Box
                    sx={{
                        border: '1px solid #e0e0e0',
                        borderRadius: 2,
                        padding: 3,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#f8f9fa'
                    }}
                >
                    <CheckCircleIcon sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
                    <Typography variant="h6" sx={{ mb: 1, color: 'success.main' }}>
                        3D Model Uploaded!
                    </Typography>
                    
                    <Box sx={{ textAlign: 'center', mb: 3 }}>
                        <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                            {uploadedModel.original_filename}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Size: {(uploadedModel.size / 1024 / 1024).toFixed(2)} MB
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            Ready for preview and minting
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                        <Button
                            variant="outlined"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            Upload Different Model
                        </Button>
                        <Button
                            variant="contained"
                            color="error"
                            onClick={removeModel}
                        >
                            Remove
                        </Button>
                    </Box>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".glb,.gltf"
                        onChange={handleFileChange}
                        style={{ display: 'none' }}
                    />
                </Box>
            )}

            {/* Upload Status */}
            {uploading && (
                <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CircularProgress size={20} sx={{ mr: 1 }} />
                    <Typography variant="body2" color="text.secondary">
                        Uploading 3D model...
                    </Typography>
                </Box>
            )}

            {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                    {error}
                </Alert>
            )}

            {uploadStatus === 'success' && (
                <Alert severity="success" sx={{ mt: 2 }}>
                    3D model uploaded successfully! You can now preview it below.
                </Alert>
            )}
        </Box>
    );
};

export default ModelUpload;