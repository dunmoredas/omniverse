// src/app/lib/stellar.js
export class StellarService {
    constructor() {
        this.server = null;
        this.account = null;
    }
    
    async connectWallet() {
        if (window.stellar) {
            try {
                const response = await window.stellar.getPublicKey();
                return response;
            } catch (err) {
                console.error('Failed to connect wallet:', err);
                return null;
            }
        } else {
            window.open('https://chromewebstore.google.com/detail/freighter/kcachcedcnnladifmaefnleolhnpdgkg', '_blank');
            return null;
        }
    }
    
    async mintNFT(tokenId, metadata) {
        // Call your backend which will call the Soroban contract
        const response = await fetch('/api/mint-nft', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                token_id: tokenId,
                metadata: metadata
            })
        });
        
        return await response.json();
    }
}