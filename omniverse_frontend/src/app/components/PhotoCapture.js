// src/app/components/PhotoCapture.js

"use client"

import React, { useState } from 'react';

// Define the structure for the successful response data
const initialResult = {
  image_url: '',
  description: '',
};

function PhotoCapture() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(initialResult);
  const [error, setError] = useState(null);

  /**
   * Handles the file selection from the input.
   */
  const handleFileChange = (event) => {
    setFile(event.target.files[0] || null);
    setError(null); // Clear errors on new file selection
  };

  /**
   * Initiates the multipart form data upload to the Next.js API proxy.
   */
  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select an image file first.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(initialResult);

    // 1. Create FormData object
    const formData = new FormData();
    // CRITICAL: The field name 'image' must match what the backend expects
    formData.append('image', file);

    try {
      // 2. Call the NEW Next.js API proxy route
      const response = await fetch('/api/v1/generate-3d', {
        method: 'POST',
        body: formData,
      });

      const apiResponse = await response.json();

      // 3. Handle successful response
      if (apiResponse.success) {
        // CRITICAL FIX: The data is now nested under the 'data' key 
        // if using the clean proxy route (recommended structure from the previous response)
        // OR directly if the proxy is bypassed.
        
        // Assuming the proxy is used (as in the previous answer's conceptual route.js):
        setResult({
          image_url: apiResponse.image_url, 
          description: apiResponse.description,
        });

      } else {
        // 4. Handle API error response
        setError(apiResponse.message || 'AI generation failed due to an unknown error.');
      }

    } catch (err) {
      console.error('Upload Error:', err);
      setError('Network or unexpected error occurred. Check server logs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto', border: '1px solid #ccc', borderRadius: '8px' }}>
      <h2>🔮 Generate 3D Model Description</h2>
      <p>Upload an image to receive a detailed 3D model specification and a simulated URL.</p>
      
      {/* File Upload Form */}
      <form onSubmit={handleUpload}>
        <input 
          type="file" 
          accept="image/*" 
          onChange={handleFileChange} 
          disabled={loading}
          style={{ padding: '10px', marginBottom: '15px', display: 'block' }}
        />
        <button 
          type="submit" 
          disabled={loading || !file}
          style={{ padding: '10px 20px', backgroundColor: '#0070f3', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          {loading ? 'Processing...' : 'Analyze Image & Generate Specs'}
        </button>
      </form>

      {/* Status & Error Display */}
      {error && (
        <p style={{ color: 'red', marginTop: '15px', fontWeight: 'bold' }}>❌ Error: {error}</p>
      )}

      {/* Result Display */}
      {result.description && (
        <div style={{ marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '15px' }}>
          <h3>✅ Generation Complete</h3>
          
          <h4>Simulated 3D Asset URL:</h4>
          <p>
            <a href={result.image_url} target="_blank" rel="noopener noreferrer">
              {result.image_url}
            </a>
          </p>
          
          <h4>3D Model Description:</h4>
          <p style={{ whiteSpace: 'pre-wrap', backgroundColor: '#f9f9f9', padding: '10px', borderRadius: '4px' }}>
            {result.description}
          </p>
        </div>
      )}
    </div>
  );
}

export default PhotoCapture;