// src/app/product/[id]/page.js - Update the 3D detection logic
"use client";

import { Box, Typography, Card, CardMedia, Divider, Button, Grid, Chip, Avatar } from "@mui/material";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getNFT } from "@/lib/api"; 
import StableGLBViewer from "@/app/components/StableGLBViewer";

export default function ProductPage() {
    const router = useRouter();
    const params = useParams();
    const [nft, setNft] = useState(null);
    const [loading, setLoading] = useState(true);
    const [thumbnail, setThumbnail] = useState(null);

    useEffect(() => {
        async function loadNFT() {
            const currentId = params.id;
            console.log(`🔄 Loading NFT with ID: ${currentId}`);

            if (currentId) {
                try {
                    // Try backend first
                    const nftData = await getNFT(currentId);
                    if (nftData && nftData.id) {
                        console.log("✅ Loaded from backend:", nftData);
                        setNft(nftData);
                        
                        // Log 3D model info for debugging
                        if (nftData.is_3d || nftData.model_url) {
                            console.log("🎮 3D Model Found:", {
                                is_3d: nftData.is_3d,
                                model_url: nftData.model_url,
                                asset_type: nftData.asset_type
                            });
                        }
                    } else {
                        console.log("❌ NFT not found in backend");
                        setNft(null);
                    }
                } catch (error) {
                    console.error("Error loading NFT:", error);
                    setNft(null);
                }
            }
            setLoading(false);
        }
        
        loadNFT();
    }, [params.id]);

    // Function to capture thumbnail from 3D viewer
    const handleThumbnailCapture = (dataURL) => {
        setThumbnail(dataURL);
        console.log("Thumbnail captured from 3D viewer");
    };

    if (loading) {
        return (
            <Box sx={{ p: 5, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
                <Typography variant="h4">Loading NFT...</Typography>
            </Box>
        );
    }

    if (!nft || !nft.id) {
        return (
            <Box sx={{ p: 5, textAlign: 'center' }}>
                <Typography variant="h4" gutterBottom>NFT not found</Typography>
                <Typography variant="body1" sx={{ mb: 3 }}>
                    The NFT you're looking for doesn't exist or has been removed.
                </Typography>
                <Button 
                    onClick={() => router.push("/")} 
                    variant="contained"
                    sx={{ mt: 2 }}
                >
                    Back to Marketplace
                </Button>
            </Box>
        );
    }

    // Enhanced 3D detection - check multiple fields
    const hasModelUrl = nft.model_url && 
                       nft.model_url !== 'INTERNAL_TEST_CUBE' && 
                       nft.model_url !== '' &&
                       !nft.model_url.includes('test-cube');
    
    const is3DAssetType = nft.asset_type === '3d_model';
    const is3DFlag = nft.is_3d === true;
    const is3DAsset = hasModelUrl || is3DAssetType || is3DFlag;

    console.log(`🎯 NFT 3D Analysis:`, {
        id: nft.id,
        name: nft.name,
        hasModelUrl: hasModelUrl,
        modelUrl: nft.model_url,
        assetType: nft.asset_type,
        is3DFlag: nft.is_3d,
        is3DAsset: is3DAsset
    });

    // Format model URL if needed (add backend base URL for relative paths)
    const getModelUrl = () => {
        if (!nft.model_url) return null;
        
        let url = nft.model_url;
        // If it's a relative URL starting with /uploads, prepend backend URL
        if (url.startsWith('/uploads')) {
            url = `http://localhost:8080${url}`;
        }
        return url;
    };

    const modelUrl = getModelUrl();

    return (
        <Box sx={{ p: 5}}>
            <Button 
                onClick={() => router.push("/")} 
                sx={{ mb: 3 }}
                variant="outlined"
            >
                ← Back to Marketplace
            </Button>

            <Grid container spacing={4}>
                {/* Media Section */}
                <Grid item xs={12} md={6}>
                    <Typography variant="h5" sx={{ mb: 2, color: is3DAsset ? 'primary.main' : 'text.primary' }}>
                        {is3DAsset ? '🎮 Interactive 3D Preview' : '🖼️ Image Preview'}
                        {is3DAsset && modelUrl && ` (3D Model Ready)`}
                    </Typography>
                    
                    <Card elevation={3} sx={{ borderRadius: 2, overflow: 'hidden', border: is3DAsset ? 2 : 0, borderColor: 'primary.main' }}>
                        {is3DAsset && modelUrl ? (
                            <Box sx={{ 
                                height: 500, 
                                position: 'relative',
                                backgroundColor: '#f5f5f5'
                            }}>
                                <StableGLBViewer 
                                    modelUrl={modelUrl}
                                    onThumbnailCapture={handleThumbnailCapture}
                                />
                                <Box sx={{ 
                                    position: 'absolute', 
                                    top: 10, 
                                    left: 10, 
                                    backgroundColor: 'rgba(0,0,0,0.7)', 
                                    color: 'white', 
                                    p: 1, 
                                    borderRadius: 1,
                                    fontSize: '12px',
                                    zIndex: 10
                                }}>
                                    🎮 3D Interactive Model
                                </Box>
                            </Box>
                        ) : (
                            <Box>
                                <CardMedia
                                    component="img"
                                    image={nft.image_url || '/placeholder.png'}
                                    alt={nft.name}
                                    sx={{ 
                                        width: "100%", 
                                        height: 500, 
                                        objectFit: "contain",
                                        backgroundColor: "#f5f5f5",
                                    }}
                                />
                                <Box sx={{ 
                                    position: 'absolute', 
                                    top: 10, 
                                    left: 10, 
                                    backgroundColor: 'rgba(0,0,0,0.7)', 
                                    color: 'white', 
                                    p: 1, 
                                    borderRadius: 1,
                                    fontSize: '12px'
                                }}>
                                    🖼️ 2D Image
                                </Box>
                            </Box>
                        )}
                    </Card>
                </Grid>

                {/* Details Section */}
                <Grid item xs={12} md={6}>
                    <Box sx={{ pr: { md: 5 } }}>
                        <Typography variant="h3" gutterBottom>
                            {nft.name}
                        </Typography>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                            {is3DAsset ? (
                                <Chip 
                                    label="🎮 3D Interactive Asset" 
                                    color="primary" 
                                    sx={{ fontWeight: 'bold', fontSize: '0.9rem' }}
                                />
                            ) : (
                                <Chip 
                                    label="🖼️ 2D Image Asset" 
                                    variant="outlined" 
                                />
                            )}
                            <Chip 
                                label={nft.collection || "Uncategorized"} 
                                variant="outlined"
                            />
                            {nft.is_3d && (
                                <Chip 
                                    label="3D Model" 
                                    color="success" 
                                    size="small"
                                />
                            )}
                        </Box>

                        <Typography variant="h4" color="primary.main" gutterBottom>
                            {nft.price || `${nft.price_amount || 0} ${nft.price_currency || 'ETH'}`}
                        </Typography>

                        <Divider sx={{my: 3}} />

                        <Typography variant="body1" sx={{ lineHeight: 1.6, mb: 2, whiteSpace: 'pre-wrap' }}>
                            {nft.description || "No description provided."}
                        </Typography>

                        {is3DAsset && modelUrl && (
                            <Box sx={{ mt: 2, p: 2, backgroundColor: '#e3f2fd', borderRadius: 1 }}>
                                <Typography variant="body2" color="primary.dark">
                                    <strong>✓ 3D Model Ready</strong><br />
                                    This NFT includes an interactive 3D model. Drag to rotate, scroll to zoom.
                                </Typography>
                                {nft.model_url && (
                                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block', wordBreak: 'break-all' }}>
                                        Model: {nft.model_url}
                                    </Typography>
                                )}
                            </Box>
                        )}

                        <Divider sx={{my: 3}} />

                        <Box sx={{ mb: 3 }}>
                            <Typography variant="h6" gutterBottom>
                                Creator
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                                <Avatar 
                                    sx={{ 
                                        mr: 2, 
                                        bgcolor: 'primary.main',
                                        width: 40,
                                        height: 40
                                    }}
                                >
                                    {nft.creator ? nft.creator[0].toUpperCase() : '?'}
                                </Avatar>
                                <Box>
                                    <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                                        {nft.creator || 'Unknown Creator'}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Verified Creator
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>

                        <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
                            <Button 
                                variant="contained" 
                                size="large"
                                onClick={() => router.push(`/transaction?productId=${params.id}`)}
                                sx={{ 
                                    flex: 1,
                                    py: 1.5,
                                    backgroundColor: 'black',
                                    '&:hover': { backgroundColor: '#333' }
                                }}
                            >
                                Buy Now
                            </Button>
                            <Button 
                                variant="outlined" 
                                size="large"
                                sx={{ flex: 1, py: 1.5 }}
                            >
                                Make Offer
                            </Button>
                        </Box>
                    </Box>
                </Grid>
            </Grid>
        </Box>
    );
}