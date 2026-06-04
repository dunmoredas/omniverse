// src/app/components/TestMint.jsx
"use client";

import { useState } from 'react';
import { Button, Box, Typography, Alert, TextField } from '@mui/material';

export default function TestMint() {
  const [minting, setMinting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [contractId, setContractId] = useState('');
  const [walletAddress, setWalletAddress] = useState('');

  const mintNFT = async () => {
    setMinting(true);
    setError(null);
    
    try {
      // Call your backend which will call the Soroban contract
      const response = await fetch('http://localhost:8080/api/mint-test-nft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: walletAddress,
          name: "Test NFT from Web",
          description: "Minted directly from the Omniverse frontend",
          image_url: "https://placekitten.com/500/500",
          model_url: null,
          royalty_percent: 500,
          contract_id: contractId
        })
      });
      
      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setMinting(false);
    }
  };
  
  return (
    <Box sx={{ p: 3, maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        🎨 Test NFT Minting
      </Typography>
      
      <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
        Your wallet address: GA43JCJDB2OYCO55YJOYAS5BAM63Q67V2DBZ45YQPXARMR7OFTHD7CIP
        <br />
        Balance: 10,000 XLM (testnet)
      </Typography>
      
      <TextField
        fullWidth
        label="Contract ID"
        value={contractId}
        onChange={(e) => setContractId(e.target.value)}
        placeholder="CDLZFC3SYJYDZT7K67VZ75KJZ6GSJ7ZJY6ZQ7ZZK7CUG7ZJ7KJZ6"
        sx={{ mb: 2 }}
      />
      
      <TextField
        fullWidth
        label="Recipient Wallet Address"
        value={walletAddress}
        onChange={(e) => setWalletAddress(e.target.value)}
        placeholder="GA43JCJDB2OYCO55YJOYAS5BAM63Q67V2DBZ45YQPXARMR7OFTHD7CIP"
        sx={{ mb: 2 }}
      />
      
      <Button
        variant="contained"
        onClick={mintNFT}
        disabled={minting || !contractId || !walletAddress}
        fullWidth
        sx={{ mb: 2 }}
      >
        {minting ? 'Minting...' : 'Mint Test NFT'}
      </Button>
      
      {result && (
        <Alert severity="success">
          ✅ NFT Minted Successfully!
          <br />
          Token ID: {result.token_id}
          <br />
          Transaction: {result.transaction_id}
        </Alert>
      )}
      
      {error && (
        <Alert severity="error">
          ❌ Error: {error}
        </Alert>
      )}
    </Box>
  );
}