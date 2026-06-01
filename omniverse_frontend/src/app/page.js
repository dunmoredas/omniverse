// src/app/page.js

"use client";

import { Box, Card, CardActionArea, CardMedia, CardContent, Typography, Grid} from "@mui/material";
import { useRouter } from "next/navigation";
import Slider from "react-slick";
import FilterButton from "./components/FilterButton";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import "./globals.css";
import { useEffect, useState } from "react";
import { getNFTs, healthCheck } from "../lib/api";

export default function Home() {
  const router = useRouter();
  const [nfts, setNfts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendStatus, setBackendStatus] = useState('checking');
  
  // Add cache busting parameter to force image reload
  const cacheBuster = `?v=${Date.now()}`;

  // Fetch NFTs from Rust backend
  useEffect(() => {
    async function loadNFTs() {
      // Check backend connection
      const health = await healthCheck();
      
      setBackendStatus(health.success ? 'connected' : 'disconnected');
      
      if (health.success) {
        // Load NFTs from Rust backend
        const nftData = await getNFTs();
        setNfts(nftData);
      } else {
        // Fallback to mock data if backend is down
        setNfts(getMockData());
      }
      setLoading(false);
    }
    
    loadNFTs();
  }, []);

  // Mock data fallback (your original data)
  const getMockData = () => {
    return [
      { id: "1", name: "Gungnir", price: "1.2 ETH", img: `/MockNfts/nft1.png${cacheBuster}` },
      { id: "2", name: "Green Energy", price: "0.5 ETH", img: `/MockNfts/nft2.png${cacheBuster}` },
      { id: "3", name: "Crakow!", price: "2.0 ETH", img: `/MockNfts/nft3.png${cacheBuster}` },
      { id: "4", name: "Asiimov", price: "3.1 ETH", img: `/MockNfts/nft4.png${cacheBuster}` },
      { id: "5", name: "Chromatic abberation", price: "0.8 ETH", img: `/MockNfts/nft5.png${cacheBuster}` },
      { id: "6", name: "StatTrak", price: "0.8 ETH", img: `/MockNfts/nft6.png${cacheBuster}` },
      { id: "7", name: "Dragon Lore", price: "1.5 ETH", img: `/MockNfts/nft7.png${cacheBuster}` },
      { id: "8", name: "Karambit", price: "2.2 ETH", img: `/MockNfts/nft8.png${cacheBuster}` },
      { id: "9", name: "Aerial", price: "0.9 ETH", img: `/MockNfts/nft9.png${cacheBuster}` },
      { id: "10", name: "Neon Rider", price: "3.0 ETH", img: `/MockNfts/nft10.png${cacheBuster}` },
    ];
  };

  // Split NFTs for carousel and grid (first 5 for carousel, rest for grid)
  const carouselItems = nfts.slice(0, 5);
  const gridItems = nfts.slice(5);

  const settings = {
    infinite: true,
    slidesToShow: 3,
    slidesToScroll: 1,
    centerMode: true,
    centerPadding: "150px",
    focusOnSelect: true,
    speed: 350,
    responsive: [
      { breakpoint: 960, settings: { slidesToShow: 2 } },
      { breakpoint: 600, settings: { slidesToShow: 1 } },
    ],
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>
          Loading NFTs...
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Backend status: {backendStatus}
        </Typography>
      </Box>
    );
  }

  return (
    <>
      <FilterButton />
      
      {/* Backend Status Indicator */}
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography 
          variant="body2" 
          sx={{ 
            display: 'inline-block',
            px: 2,
            py: 1,
            borderRadius: 1,
            backgroundColor: backendStatus === 'connected' ? 'success.light' : 'warning.light',
            color: backendStatus === 'connected' ? 'success.dark' : 'warning.dark',
          }}
        >
          {backendStatus === 'connected' ? '✅ Connected to Rust Backend' : '❌ Using Mock Data (Backend Offline)'}
        </Typography>
      </Box>
      
      <Box sx={{ p: 3 }}>
        <Typography variant="h5" gutterBottom>
          Popular this week
        </Typography>

      <Slider {...settings}>
        {carouselItems.map((item, index) => (
          <Box key={item.id} sx={{ px: 1 }}>
            <Card
              sx={{
                backgroundColor: "#ccc5b1ff",
                transition: "transform 0.3s",
                "&:hover": { transform: "scale(1.05)" },
              }}
            >
              <CardActionArea onClick={() => router.push(`/product/${item.id}`)}>
                <CardMedia
                  component="img"
                  height="75"
                  image={item.image_url || item.img} // Support both field names
                  alt={item.name}
                  sx={{
                    objectFit: "contain",
                    objectPosition: "center",
                    maxWidth: "100%",
                    maxHeight: "230px"
                  }}
                />
                <CardContent>
                  <Typography variant="subtitle1" sx={{ fontWeight: 70 }}>
                    {item.name}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {item.price}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Box>
        ))}
      </Slider>
      <Box sx={{ mt: 5 }}>
        <Typography variant="h5" gutterBottom>
          More NFTs
        </Typography>
        <Grid container spacing={2}>
          {gridItems.map((item, index) => (
            <Grid item xs={6} sm={4} md={3} lg={2} key={item.id}>
              <Card
                sx={{
                  px: 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  backgroundColor: "#ccc5b1ff",
                  "&:hover": { transform: "scale(1.03)", transition: "transform 0.3s" },
                }}
              >
                <CardActionArea 
                  sx={{ height: "100%" }}
                  onClick={() => router.push(`/product/${item.id}`)}
                >
                  <CardMedia
                    component="img"
                    image={item.image_url || item.img} // Support both field names
                    alt={item.name}
                    sx={{ 
                      width: "100%", 
                      height: 140, 
                      objectFit: "contain",
                      objectPosition: "center",
                      maxWidth: "100%",
                      maxHeight: "230px"
                    }}
                  />
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 70 }}>
                      {item.name}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {item.price}
                    </Typography>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
    </>
  );
}