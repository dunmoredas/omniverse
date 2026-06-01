// src/lib/api.js

const API_BASE_URL = 'http://localhost:8080';

// Enhanced health check with timeout
export async function healthCheck() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(`${API_BASE_URL}/health`, {
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (response.ok) {
      return { success: true, message: await response.text() };
    }
    return { success: false, message: 'Backend not responding properly' };
  } catch (error) {
    if (error.name === 'AbortError') {
      return { success: false, message: 'Backend timeout - server may be down' };
    }
    return { success: false, message: 'Cannot connect to backend' };
  }
}

// Get all NFTs
export async function getNFTs() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/nfts`);
    if (!response.ok) throw new Error('Failed to fetch NFTs');
    
    const result = await response.json();
    if (result.success) {
      return result.data;
    }
    throw new Error(result.message);
  } catch (error) {
    console.error('Error fetching NFTs:', error);
    return [];
  }
}

// Get single NFT by ID
export async function getNFT(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/nfts/${id}`);
    if (!response.ok) throw new Error('Failed to fetch NFT');
    
    const result = await response.json();
    if (result.success) {
      return result.data;
    }
    throw new Error(result.message);
  } catch (error) {
    console.error('Error fetching NFT:', error);
    return null;
  }
}

// Enhanced NFT creation with better error handling
export async function createNFT(nftData) {
  try {
    console.log('🔧 Sending create NFT request:', nftData);
    
    const response = await fetch(`${API_BASE_URL}/api/nfts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(nftData),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    const result = await response.json();
    
    if (result.success) {
      console.log('🔧 NFT created successfully:', result.data);
      return result.data;
    }
    throw new Error(result.message || 'Unknown error creating NFT');
  } catch (error) {
    console.error('🔧 Error creating NFT:', error);
    throw new Error(`Failed to create NFT: ${error.message}`);
  }
}

// Get user's NFTs from backend
export async function getUserNFTs(userId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/users/${userId}/nfts`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const result = await response.json();
    
    if (result.success) {
      console.log('🔧 User NFTs loaded from backend:', result.data.length);
      return result.data;
    }
    throw new Error(result.message);
  } catch (error) {
    console.error('🔧 Error fetching user NFTs:', error);
    // Return empty array instead of mock data for dashboard
    return [];
  }
}

// Get user transactions from backend
export async function getUserTransactions(userId) {
  try {
    // You'll need to create this endpoint in your backend
    const response = await fetch(`${API_BASE_URL}/api/users/${userId}/transactions`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10000)
    });
    
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    const result = await response.json();
    return result.success ? result.data : [];
  } catch (error) {
    console.error('🔧 Error fetching user transactions:', error);
    return [];
  }
}

// Delete NFT
export async function deleteNFT(nftId, userId) {
  try {
    console.log('🔧 Sending delete NFT request:', { nftId, userId });
    
    const response = await fetch(`${API_BASE_URL}/api/nfts/delete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        nft_id: nftId,
        user_id: userId
      }),
      signal: AbortSignal.timeout(10000)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const result = await response.json();
    
    if (result.success) {
      console.log('🔧 NFT deleted successfully:', result.data);
      return result.data;
    }
    throw new Error(result.message);
  } catch (error) {
    console.error('🔧 Error deleting NFT:', error);
    throw new Error(`Failed to delete NFT: ${error.message}`);
  }
}