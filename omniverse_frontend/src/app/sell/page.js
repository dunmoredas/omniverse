// src/app/sell/page.js - FIXED VERSION
"use client";
import { Box, Typography, TextField, Button, Card, Grid, MenuItem, Select, FormControl, InputLabel, InputAdornment, OutlinedInput, CircularProgress, Alert, Tabs, Tab } from "@mui/material";
import { useState, useEffect, useCallback, useRef } from "react"; 
import BasicImageUpload from "../components/BasicImageUpload";
import ModelUpload from "../components/ModelUpload";
import StableGLBViewer from "../components/StableGLBViewer.jsx";
import NFT3DPreview from "../components/NFT3DPreview";
import { createNFT, getNFTs } from "@/lib/api"; 
import styles from './page.module.css';
import "../globals.css";

export default function SellPage() {
    const [nftData, setNftData] = useState({
        name: '',
        description: '',
        price: '',
        category: 'Skins',
        image: null
    });
    
    const [imagePreview, setImagePreview] = useState(null);
    const [previewData, setPreviewData] = useState({
        image_url: null,
        asset_url: null,
        description: '',
        is3D: false
    });
    
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [backendStatus, setBackendStatus] = useState('checking'); 
    const [mode, setMode] = useState('upload'); // Start with upload to avoid issues
    const [modelUrl, setModelUrl] = useState(null);
    const [thumbnail, setThumbnail] = useState(null);
    
    // Use refs to track previous values and prevent infinite loops
    const prevPreviewDataRef = useRef(null);
    const prevModelUrlRef = useRef(null);

    const categories = ['Skins', 'Mods', '3D Objects'];

    useEffect(() => {
        async function checkBackend() {
            try {
                const nfts = await getNFTs();
                setBackendStatus('connected');
            } catch (error) {
                setBackendStatus('disconnected');
            }
        }
        checkBackend();
    }, []);

    const handleInputChange = useCallback((field, value) => {
        setNftData(prev => ({ ...prev, [field]: value }));
        
        if (field === 'category') {
            setImagePreview(null);
            setPreviewData({ image_url: null, asset_url: null, description: '', is3D: false });
            setModelUrl(null);
            setThumbnail(null);
        }
    }, []);

    const handleFileSelect = useCallback((file) => {
        setNftData(prev => ({ ...prev, image: file }));
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => setImagePreview(e.target.result);
            reader.readAsDataURL(file);
        } else {
            setImagePreview(null);
        }
    }, []);

    // FIX: Use useCallback to prevent recreation on every render
    const handleModelUploaded = useCallback((uploadedModelUrl) => {
        console.log('🔍 Model uploaded URL:', uploadedModelUrl);
        
        // Convert relative URL to absolute URL
        let absoluteUrl = uploadedModelUrl;
        if (uploadedModelUrl && uploadedModelUrl.startsWith('/')) {
            // If it's a relative URL, prepend the backend URL
            absoluteUrl = `http://localhost:8080${uploadedModelUrl}`;
            console.log('🔧 Converted to absolute URL:', absoluteUrl);
        }
        
        // Only update if the URL actually changed
        if (prevModelUrlRef.current !== absoluteUrl) {
            setModelUrl(absoluteUrl);
            prevModelUrlRef.current = absoluteUrl;
            
            setPreviewData(prev => ({
                ...prev,
                asset_url: absoluteUrl,
                is3D: true
            }));
        }
    }, []);

    const handleThumbnailCapture = useCallback((thumbnailDataURL) => {
        console.log('Thumbnail captured');
        setThumbnail(thumbnailDataURL);
        setPreviewData(prev => ({
            ...prev,
            image_url: thumbnailDataURL
        }));
    }, []);

    // FIX: Add check to prevent infinite updates
    const handleAIPreviewData = useCallback((data) => {
        console.log('AI preview data received:', {
            hasAssetUrl: !!data.asset_url,
            hasImageUrl: !!data.image_url,
            descriptionLength: data.description?.length || 0
        });
        
        // Only update if data actually changed
        if (JSON.stringify(data) !== JSON.stringify(prevPreviewDataRef.current)) {
            setPreviewData(data);
            prevPreviewDataRef.current = data;
            
            if (data.asset_url && data.asset_url !== modelUrl) {
                setModelUrl(data.asset_url);
            }
        }
    }, [modelUrl]);

    const is3DCategory = nftData.category === '3D Objects';
    const isSkinsModsCategory = nftData.category === 'Skins' || nftData.category === 'Mods';

    const handleSubmit = async () => {
        setIsLoading(true);
        setMessage({ type: '', text: '' });
        
        try {
            let nftPayload = {};

            if (is3DCategory) {
                // Check if we have a 3D model
                if (!modelUrl && !previewData.asset_url) {
                    throw new Error("Please upload or generate a 3D model first.");
                }
                
                // Check if thumbnail is captured
                const finalThumbnail = thumbnail || previewData.image_url;
                if (!finalThumbnail && mode === 'upload') {
                    throw new Error("Please capture a thumbnail for your 3D model.");
                }
                
                nftPayload = {
                    name: nftData.name,
                    description: previewData.description || nftData.description || `3D Model: ${nftData.name}`,
                    image_url: finalThumbnail || '/default-3d-thumbnail.png',
                    asset_type: "3d_model",
                    model_url: modelUrl || previewData.asset_url,
                    is_3d: true,
                    price_amount: parseFloat(nftData.price) || 0.1,
                    price_currency: "ETH",
                    creator_id: "user-1" 
                };
            } else {
                if (!imagePreview) {
                    throw new Error("Please upload an image first.");
                }
                
                nftPayload = {
                    name: nftData.name,
                    description: nftData.description,
                    image_url: imagePreview,
                    asset_type: "image",
                    is_3d: false,
                    price_amount: parseFloat(nftData.price) || 0.1,
                    price_currency: "ETH",
                    creator_id: "user-1" 
                };
            }

            console.log('Sending NFT data:', { ...nftPayload, image_url: nftPayload.image_url?.substring(0, 50) + '...' });
            const result = await createNFT(nftPayload);
            
            setMessage({ 
                type: 'success', 
                text: 'NFT successfully minted and listed!' 
            });
            
            // Reset form
            setNftData({
                name: '', description: '', price: '', category: nftData.category, image: null
            });
            setImagePreview(null);
            setPreviewData({ image_url: null, asset_url: null, description: '', is3D: false });
            setModelUrl(null);
            setThumbnail(null);
            prevPreviewDataRef.current = null;
            prevModelUrlRef.current = null;
            
        } catch (error) {
            console.error('Create NFT error:', error);
            setMessage({ 
                type: 'error', 
                text: `Failed to mint NFT: ${error.message}` 
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Box className={styles.pageContainer}>
            <Typography variant="h4" className={styles.title}>
                Mint & List NFT
            </Typography>
            
            <Typography variant="body1" className={styles.subtitle}>
                Upload your digital artwork, add details, and mint it as an NFT on the blockchain. <br />
                Once minted, it will be listed for sale in the marketplace.
            </Typography>
            
            {backendStatus !== 'connected' && (
                <Alert severity="warning" className={styles.centeredAlert}>
                    Backend: {backendStatus === 'connected' ? 'Connected' : 'Disconnected - Using Mock Data'}
                </Alert>
            )}
            
            {message.text && (
                <Alert severity={message.type} className={styles.centeredAlert}>
                    {message.text}
                </Alert>
            )}
            
            <Grid container justifyContent="center">
                <Grid item xs={12} sx={{ maxWidth: '95vw', width: '100%' }}>
                    <Card className={styles.sectionCard}>
                        <Typography variant="h6" className={styles.formTitle}>
                            NFT Details
                        </Typography>
                        
                        <Grid container spacing={4} sx={{ mt: 1 }}>
                            <Grid item xs={12} md={6}>
                                <FormControl fullWidth variant="outlined" sx={{ mb: 3 }}>
                                    <InputLabel>Category</InputLabel>
                                    <Select
                                        value={nftData.category}
                                        onChange={(e) => handleInputChange('category', e.target.value)}
                                        label="Category"
                                        sx={{ backgroundColor: 'white' }}
                                    >
                                        {categories.map((category) => (
                                            <MenuItem key={category} value={category}>
                                                {category}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                
                                {is3DCategory && (
                                    <Box sx={{ mb: 3 }}>
                                        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                                            3D Model Source:
                                        </Typography>
                                        <Tabs 
                                            value={mode} 
                                            onChange={(e, newValue) => {
                                                console.log('Switching mode to:', newValue);
                                                setMode(newValue);
                                                // Reset preview data when switching modes
                                                setPreviewData({ image_url: null, asset_url: null, description: '', is3D: false });
                                                setModelUrl(null);
                                                setThumbnail(null);
                                            }}
                                            sx={{ mb: 2 }}
                                        >
                                            <Tab label="Generate with AI" value="generate" />
                                            <Tab label="Upload My Own" value="upload" />
                                        </Tabs>
                                    </Box>
                                )}
                                
                                <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
                                    {is3DCategory 
                                        ? (mode === 'generate' ? 'Generate 3D Model from Image' : 'Upload 3D Model') 
                                        : 'Upload Image'}
                                </Typography>
                                
                                <Box sx={{ minHeight: '300px', mb: 3 }}>
                                    {is3DCategory ? (
                                        mode === 'generate' ? (
                                            // Wrap NFT3DPreview to prevent prop drilling issues
                                            <Box sx={{ border: '1px solid #e0e0e0', borderRadius: 2, p: 2 }}>
                                                <NFT3DPreview 
                                                    onPreviewData={handleAIPreviewData}
                                                    // Add key to force remount when switching modes
                                                    key="ai-preview"
                                                />
                                            </Box>
                                        ) : (
                                            <ModelUpload 
                                                onModelUploaded={handleModelUploaded}
                                                onPreviewData={setPreviewData}
                                                key="model-upload"
                                            />
                                        )
                                    ) : (
                                        <BasicImageUpload 
                                            onFileSelect={handleFileSelect}
                                            imagePreview={imagePreview}
                                        />
                                    )}
                                </Box>
                                
                                {/* Show 3D preview only when we have a model URL */}
                                {is3DCategory && (modelUrl || previewData.asset_url) && (
                                    <>
                                        <Box sx={{ mt: 3 }}>
                                        <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
                                            3D Model Preview
                                        </Typography>
                                        <StableGLBViewer
                                            modelUrl={modelUrl || previewData.asset_url}
                                            onThumbnailCapture={handleThumbnailCapture}
                                        />
                                    </Box>
        
                                    {/* Add debug component */}
                                </>
                            )}
                            </Grid>
                            
                            <Grid item xs={12} md={6}>
                                <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
                                    NFT Information:
                                </Typography>
                                
                                <div className={styles.formContainer}>
                                    <TextField
                                        label="NFT Name"
                                        className={styles.textField}
                                        value={nftData.name}
                                        onChange={(e) => handleInputChange('name', e.target.value)}
                                        fullWidth
                                        sx={{ mb: 2 }}
                                    />
                                    
                                    <TextField
                                        label="Description"
                                        multiline
                                        rows={4}
                                        className={styles.textFieldMultiline}
                                        value={previewData.description || nftData.description}
                                        onChange={(e) => handleInputChange('description', e.target.value)}
                                        fullWidth
                                        sx={{ mb: 2 }}
                                        placeholder={is3DCategory ? "Description will be generated or use your own..." : "Enter a detailed description"}
                                    />
                                    
                                    <FormControl fullWidth variant="outlined" sx={{ mb: 2 }}>
                                        <InputLabel htmlFor="outlined-adornment-price">Price</InputLabel>
                                        <OutlinedInput
                                            id="outlined-adornment-price"
                                            type="number"
                                            value={nftData.price}
                                            onChange={(e) => handleInputChange('price', e.target.value)}
                                            endAdornment={<InputAdornment position="end">ETH</InputAdornment>}
                                            label="Price"
                                        />
                                    </FormControl>

                                    {/* Display uploaded model info */}
                                    {is3DCategory && (modelUrl || previewData.asset_url) && (
                                        <Box sx={{ mb: 2, p: 2, border: '1px solid #ccc', borderRadius: 1 }}>
                                            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                                                3D Model Info
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                                                Model: {(modelUrl || previewData.asset_url).substring(0, 80)}...
                                            </Typography>
                                            {(thumbnail || previewData.image_url) && (
                                                <Box sx={{ mt: 2 }}>
                                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                                        Thumbnail Preview:
                                                    </Typography>
                                                    <img 
                                                        src={thumbnail || previewData.image_url} 
                                                        alt="3D Thumbnail" 
                                                        style={{ 
                                                            maxWidth: '100%', 
                                                            maxHeight: '150px',
                                                            borderRadius: '4px'
                                                        }} 
                                                    />
                                                </Box>
                                            )}
                                        </Box>
                                    )}
                                </div>
                            </Grid>
                        </Grid>
                        
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                            <Button
                                className={styles.submitButton}
                                onClick={handleSubmit}
                                disabled={
                                    isLoading ||
                                    !nftData.name || 
                                    !nftData.price || 
                                    !nftData.category ||
                                    (is3DCategory && (
                                        mode === 'upload' 
                                            ? (!modelUrl && !previewData.asset_url)
                                            : (!previewData.asset_url)
                                    )) ||
                                    (isSkinsModsCategory && !imagePreview)
                                }
                                size="large"
                            >
                                {isLoading ? (
                                    <Box className={styles.loadingContainer}>
                                        <CircularProgress size={20} />
                                        Minting...
                                    </Box>
                                ) : (
                                    'Mint NFT'
                                )}
                            </Button>
                        </Box>
                    </Card>
                </Grid>
            </Grid>
        </Box>
    );
}