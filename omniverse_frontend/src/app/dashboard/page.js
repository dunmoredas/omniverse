// src/app/dashboard/page.js

"use client";

import { Box, Grid, Paper, Typography, AppBar, Toolbar, Button, IconButton, Container, Tooltip, Stack, Tabs, Tab, CircularProgress } from "@mui/material";
import { LineChart, BarChart } from "@mui/x-charts";
import { DataGrid } from "@mui/x-data-grid";
import { darken, lighten, styled } from "@mui/material/styles";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { getUserNFTs, getUserTransactions, deleteNFT } from "@/lib/api";
import { Delete as DeleteIcon } from "@mui/icons-material";

// StyledDataGrid (keep your existing styling)
const getBackgroundColor = (color, theme, coefficient) => ({
  backgroundColor: darken(color, coefficient),
  ...theme.applyStyles("light", {
    backgroundColor: lighten(color, coefficient),
  }),
});

const StyledDataGrid = styled(DataGrid)(({ theme }) => ({
  "& .MuiDataGrid-columnHeaders": {
    backgroundColor: "#7d7b7bff !important",
    "& .MuiDataGrid-columnHeaderTitle": {
      color: "black",
      fontWeight: "bold",
    },
    "& .MuiDataGrid-columnHeader": {
      backgroundColor: "#7d7b7bff !important",
    },
  },
  "& .MuiDataGrid-footerContainer": {
    backgroundColor: "#7d7b7bff !important",
    "& .MuiTablePagination-root, .MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows, .MuiSelect-icon, .MuiIconButton-root": {
      color: "black",
    },
  },
  "& .eth-positive": {
    ...getBackgroundColor(theme.palette.success.main, theme, 0.7),
    "&:hover": {
      ...getBackgroundColor(theme.palette.success.main, theme, 0.6),
    },
    "&.Mui-selected": {
      ...getBackgroundColor(theme.palette.success.main, theme, 0.5),
      "&:hover": {
        ...getBackgroundColor(theme.palette.success.main, theme, 0.4),
      },
    },
  },
  "& .eth-pending": {
    backgroundColor: "#E3F2FD",
    "&:hover": {
      backgroundColor: "#BBDEFB",
    },
  },
}));

export default function DashboardPage() {
  const router = useRouter();
  const [tabValue, setTabValue] = useState(0);
  const [userNFTs, setUserNFTs] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingNFTs, setDeletingNFTs] = useState({});
  const [stats, setStats] = useState({
    totalMinted: 0,
    totalSold: 0,
    totalRevenue: 0
  });

  // Replace with actual user ID from authentication
  const userId = "user-1";

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setLoading(true);
      console.log('🔧 Loading dashboard data for user:', userId);
      
      const nfts = await getUserNFTs(userId);
      console.log('🔧 Loaded user NFTs:', nfts);
      setUserNFTs(nfts);
      
      const userTransactions = await getUserTransactions(userId);
      setTransactions(userTransactions);
      
      calculateStats(nfts, userTransactions);
      
    } catch (error) {
      console.error('🔧 Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (nfts, transactions) => {
    const totalMinted = nfts.length;
    const soldNFTs = nfts.filter(nft => nft.status === 'Sold' || !nft.is_listed);
    const totalSold = soldNFTs.length;
    
    const totalRevenue = soldNFTs.reduce((sum, nft) => {
      const price = parseFloat(nft.price_amount) || parseFloat(nft.price?.replace(' ETH', '')) || 0;
      return sum + price;
    }, 0);

    setStats({
      totalMinted,
      totalSold,
      totalRevenue
    });
  };

  // Generate trend data based on actual stats
  const generateTrendData = (currentValue, dataPoints = 30) => {
    const baseValue = Math.max(1, currentValue * 0.3); // Start from 30% of current value
    const step = (currentValue - baseValue) / (dataPoints - 1);
    
    return Array.from({ length: dataPoints }, (_, i) => 
      Math.round(baseValue + (step * i))
    );
  };

  // DELETE FUNCTION
  const handleDeleteNFT = async (nftId) => {
    if (!window.confirm('Are you sure you want to delete this NFT? This action cannot be undone.')) {
      return;
    }

    setDeletingNFTs(prev => ({ ...prev, [nftId]: true }));

    try {
      console.log('🔧 Deleting NFT:', nftId);
      await deleteNFT(nftId, userId);
      
      // Refresh the data after deletion
      await loadUserData();
      
      alert('NFT deleted successfully!');
    } catch (error) {
      console.error('🔧 Error deleting NFT:', error);
      alert(`Failed to delete NFT: ${error.message}`);
    } finally {
      setDeletingNFTs(prev => ({ ...prev, [nftId]: false }));
    }
  };

  const handleMintClick = () => {
    router.push('/sell');
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  // Transaction columns
  const transactionColumns = [
    { field: "created_at", headerName: "Date", width: 150 },
    { field: "type", headerName: "Type", width: 130 },
    { field: "price", headerName: "Amount", width: 130 },
    { field: "status", headerName: "Status", width: 130 },
  ];

  // NFT columns WITH DELETE BUTTON
  const mintedNFTsColumns = [
    { 
      field: "name", 
      headerName: "NFT Name", 
      width: 200 
    },
    { 
      field: "created_at", 
      headerName: "Created", 
      width: 130 
    },
    { 
      field: "price", 
      headerName: "Price", 
      width: 100 
    },
    { 
      field: "status", 
      headerName: "Status", 
      width: 100 
    },
    { 
      field: "owner", 
      headerName: "Owner", 
      width: 150 
    },
    {
      field: "actions",
      headerName: "Actions",
      width: 120,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <IconButton
          color="error"
          onClick={() => handleDeleteNFT(params.row.id)}
          disabled={deletingNFTs[params.row.id]}
          size="small"
          title="Delete NFT"
        >
          {deletingNFTs[params.row.id] ? (
            <CircularProgress size={20} />
          ) : (
            <DeleteIcon />
          )}
        </IconButton>
      ),
    },
  ];

  // Transform data for DataGrid
  const transformedNFTs = userNFTs.map((nft, index) => ({
    id: nft.id || `nft-${index}`,
    name: nft.name || 'Unnamed NFT',
    created_at: nft.created_at?.split('T')[0] || 'Unknown',
    price: nft.price || `${nft.price_amount || 0} ${nft.price_currency || 'ETH'}`,
    owner: nft.owner || 'Unknown',
    status: nft.is_listed === false ? "Sold" : "Listed"
  }));

  const transformedTransactions = transactions.map(transaction => ({
    id: transaction.id,
    created_at: transaction.created_at?.split('T')[0] || 'Unknown',
    type: transaction.nft_id ? 'Purchase' : 'Mint',
    price: `${transaction.price} ${transaction.currency}`,
    status: transaction.status
  }));

  // Generate chart data based on actual stats
  const chartData = {
    totalMinted: {
      title: "Total Minted", 
      value: stats.totalMinted.toString(), 
      color: "#4caf50", 
      trendData: generateTrendData(stats.totalMinted),
      trend: "+12.5%"
    },
    totalSold: { 
      title: "Total Sold", 
      value: stats.totalSold.toString(), 
      color: "#4caf50", 
      trendData: generateTrendData(stats.totalSold),
      trend: "+8.3%"
    },
    totalRevenue: { 
      title: "Revenue (ETH)", 
      value: stats.totalRevenue.toFixed(1), 
      color: "#4caf50", 
      trendData: generateTrendData(stats.totalRevenue * 10).map(val => val / 10), // Scale for ETH values
      trend: "+15.7%"
    },
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <Typography>Loading dashboard data...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh" }}>
      <AppBar position="static" color="transparent" sx={{ border: "1px solid rgba(255,255,255,0.1)" }}>
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Typography variant="h6">Your Dashboard</Typography>
          <Button 
            variant="contained" 
            onClick={handleMintClick}
            sx={{ 
              backgroundColor: 'black',
              '&:hover': { backgroundColor: '#333' }
            }}
          >
            Mint New NFT
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl">
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={tabValue} onChange={handleTabChange}>
            <Tab label="Monthly Statistics" />
            <Tab label="My Minted NFTs" />
          </Tabs>
        </Box>

        {tabValue === 0 && (
          <Stack direction="row" spacing={3} sx={{ justifyContent: "space-evenly", alignItems: "center", flexWrap: "wrap", rowGap: 3 }}>
            {/* Stats Papers with Line Charts */}
            {Object.entries(chartData).map(([key, item], idx) => (
              <Paper
                key={idx}
                sx={{ 
                  backgroundColor: "rgba(255,255,255,0.12)", 
                  p: 4, 
                  width: 420, 
                  height: 300,
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                  {item.title}
                </Typography>
                <Typography variant="h4" sx={{ color: item.color, fontWeight: 600 }}>
                  {item.value}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Last 30 days
                </Typography>
                
                {/* Trend indicator */}
                <Typography variant="body2" sx={{ color: item.color, fontWeight: "bold", mt: 1 }}>
                  {item.trend}
                </Typography>

                {/* Line Chart */}
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'flex-end', mt: 2 }}>
                  <LineChart
                    width={350}
                    height={150}
                    series={[
                      {
                        data: item.trendData,
                        color: item.color,
                        curve: "linear",
                        showMark: false,
                        area: true,
                      },
                    ]}
                    xAxis={[{ 
                      scaleType: "point", 
                      data: Array.from({length: 30}, (_, i) => i + 1),
                      hideTooltip: true,
                    }]}
                    yAxis={[{ hideTooltip: true }]}
                    grid={{ horizontal: true, vertical: false }}
                    margin={{ left: 10, right: 10, top: 10, bottom: 10 }}
                    disableAxisListener
                    sx={{
                      '& .MuiAreaElement-root': {
                        fill: `${item.color}20`,
                      },
                      '& .MuiChartsAxis-bottom .MuiChartsAxis-tickLabel': {
                        display: 'none',
                      },
                      '& .MuiChartsAxis-left .MuiChartsAxis-tickLabel': {
                        display: 'none',
                      },
                      '& .MuiChartsGrid-root': {
                        stroke: 'rgba(0,0,0,0.1)',
                      }
                    }}
                  />
                </Box>
              </Paper>
            ))}

            {/* Additional Charts */}
            {/* Minting Activity Chart */}
            <Paper
              sx={{
                p: 3,
                backgroundColor: "rgba(255,255,255,0.12)",
                width: 600,
                height: 300
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                Minting Activity (Last 30 Days)
              </Typography>
              <LineChart
                height={200}
                series={[
                  {
                    data: generateTrendData(stats.totalMinted, 7),
                    color: "#ff9800",
                    label: "Daily Mints",
                    curve: "linear",
                  },
                ]}
                xAxis={[{ 
                  scaleType: "point", 
                  data: ["Week 1", "Week 2", "Week 3", "Week 4", "Current"],
                  tickLabelStyle: {
                    fontSize: 12,
                  },
                }]}
                grid={{ vertical: true, horizontal: true }}
              />
            </Paper>

            {/* Sales Volume Chart */}
            <Paper
              sx={{
                p: 3,
                backgroundColor: "rgba(255,255,255,0.12)",
                width: 600,
                height: 300
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                Sales Volume (ETH)
              </Typography>
              <BarChart
                height={200}
                xAxis={[{ 
                  data: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"], 
                  scaleType: "band" 
                }]}
                series={[
                  {
                    data: generateTrendData(stats.totalRevenue, 6).map(val => val / 10),
                    color: "#2196f3",
                  },
                ]}
                grid={{ vertical: true, horizontal: true }}
              />
            </Paper>

            {/* Transactions Table */}
            <Paper
              sx={{
                p: 3,
                backgroundColor: "rgba(255,255,255,0.12)",
                maxWidth: 580,
                width: '100%'
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                Recent Transactions
              </Typography>
              <Box sx={{ height: 300, width: "100%" }}>
                <StyledDataGrid
                  rows={transformedTransactions}
                  columns={transactionColumns}
                  pageSize={5}
                  getRowClassName={(params) => {
                    if (params.row.type === 'Purchase') {
                      return "eth-positive";
                    }
                    return "";
                  }}
                />
              </Box>
            </Paper>
          </Stack>
        )}

        {tabValue === 1 && (
          <Stack spacing={3}>
            {/* NFT Statistics */}
            <Stack direction="row" spacing={3} sx={{ justifyContent: "center", flexWrap: "wrap", gap: 3 }}>
              <Paper sx={{ p: 3, backgroundColor: "rgba(255,255,255,0.12)", minWidth: 200 }}>
                <Typography variant="h6" sx={{ fontWeight: "bold" }}>Total Minted</Typography>
                <Typography variant="h4" sx={{ color: "#4caf50", fontWeight: 600 }}>{stats.totalMinted}</Typography>
                <Typography variant="body2" color="text.secondary">NFTs Created</Typography>
              </Paper>
              
              <Paper sx={{ p: 3, backgroundColor: "rgba(255,255,255,0.12)", minWidth: 200 }}>
                <Typography variant="h6" sx={{ fontWeight: "bold" }}>Total Sold</Typography>
                <Typography variant="h4" sx={{ color: "#4caf50", fontWeight: 600 }}>{stats.totalSold}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {stats.totalMinted > 0 ? `${Math.round((stats.totalSold / stats.totalMinted) * 100)}% Success Rate` : 'No NFTs'}
                </Typography>
              </Paper>
              
              <Paper sx={{ p: 3, backgroundColor: "rgba(255,255,255,0.12)", minWidth: 200 }}>
                <Typography variant="h6" sx={{ fontWeight: "bold" }}>Total Revenue</Typography>
                <Typography variant="h4" sx={{ color: "#4caf50", fontWeight: 600 }}>{stats.totalRevenue.toFixed(2)} ETH</Typography>
                <Typography variant="body2" color="text.secondary">From Sales</Typography>
              </Paper>
            </Stack>

            {/* NFT Table WITH DELETE BUTTONS */}
            <Paper sx={{ p: 3, backgroundColor: "rgba(255,255,255,0.12)" }}>
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                My NFT Collection ({userNFTs.length} items)
              </Typography>
              <Box sx={{ height: 400, width: "100%" }}>
                <StyledDataGrid
                  rows={transformedNFTs}
                  columns={mintedNFTsColumns}
                  pageSize={5}
                  loading={loading}
                  getRowClassName={(params) => {
                    if (!params.row) return "";
                    return params.row.status === "Sold" ? "eth-positive" : "eth-pending";
                  }}
                />
              </Box>
            </Paper>
          </Stack>
        )}
      </Container>
    </Box>
  );
}