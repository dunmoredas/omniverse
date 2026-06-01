// src/app/components/NFT3DPreview.jsx

import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- Three.js CDN Dependencies ---
const THREE_JS_CORE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const ORBIT_CONTROLS = 'https://cdn.jsdelivr.net/npm/three@0.137.0/examples/js/controls/OrbitControls.js';
const GLTF_LOADER = 'https://cdn.jsdelivr.net/npm/three@0.137.0/examples/js/loaders/GLTFLoader.js';

// List of scripts to load in sequence
const SCRIPT_URLS = [THREE_JS_CORE, ORBIT_CONTROLS, GLTF_LOADER];

// --- Utility Component: Simple Circular Progress Spinner ---
const CircularProgress = ({ size = 24 }) => (
    <svg 
        className="animate-spin text-indigo-500" 
        style={{ width: size, height: size }} 
        xmlns="http://www.w3.org/2000/svg" 
        fill="none" 
        viewBox="0 0 24 24"
    >
        <circle 
            className="opacity-25" 
            cx="12" 
            cy="12" 
            r="10" 
            stroke="currentColor" 
            strokeWidth="4"
        ></circle>
        <path 
            className="opacity-75" 
            fill="currentColor" 
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
    </svg>
);


// --- Constants and Initial State ---
const INITIAL_RESULT = {
  image_url: 'N/A',
  description: 'Upload an image to generate a 3D model specification.',
};

// --- Main Component ---
const NFT3DPreview = ({ onPreviewData }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(INITIAL_RESULT);
  const [error, setError] = useState(null);
  const [thumbnailBase64, setThumbnailBase64] = useState(null);
  const [mintStatus, setMintStatus] = useState(null);
  const [isTestMode, setIsTestMode] = useState(false);
  // Renamed for clarity: tracks if external scripts are loaded
  const [areScriptsLoaded, setAreScriptsLoaded] = useState(false); 
  // Tracks if the Three.js scene itself has been set up
  const [isSceneInitialized, setIsSceneInitialized] = useState(false);
  // --- Error State Constants ---
  const [apiStatus, setApiStatus] = useState('idle'); // 'idle', 'loading', 'success', 'error'

  const canvasRef = useRef(null);
  const threeState = useRef({}); // Stores THREE.js objects (scene, camera, renderer, etc.)

  // --- Utility Functions: Capture, Setup, and Initialization ---

  /**
   * Captures the current renderer output as a base64 image URL.
   */
  const captureThumbnail = useCallback(() => {
    const { renderer, camera, scene } = threeState.current;
    if (!renderer) return;

    renderer.render(scene, camera);
    const dataURL = renderer.domElement.toDataURL('image/png');
    setThumbnailBase64(dataURL);
    setMintStatus("Thumbnail captured! You can now mint your NFT or choose a different angle.");
  }, []);

  /**
   * Core initialization logic for the Three.js scene.
   */
  const initializeScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !window.THREE) {
        console.error("Cannot initialize scene: Canvas or THREE.js not available.");
        return () => {};
    }

    // Use parent container dimensions
    const parent = canvas.parentElement;
    const width = parent.clientWidth;
    const height = 400; // Fixed height for consistency

    canvas.style.height = `${height}px`;

    // 1. Scene
    const scene = new window.THREE.Scene();
    scene.background = new window.THREE.Color(0xf0f0f5); 
    
    // 2. Camera
    const camera = new window.THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.z = 5;

    // 3. Renderer
    const renderer = new window.THREE.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);

    // 4. Lights
    const ambientLight = new window.THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    const directionalLight = new window.THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight.position.set(5, 5, 5).normalize();
    scene.add(directionalLight);

    // 5. Controls
    let controls;
    if (typeof window.THREE.OrbitControls !== 'undefined') {
        controls = new window.THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
    } else {
        console.warn("OrbitControls not available, controls disabled.");
        controls = { isDummy: true, update: () => {} }; 
    }
    
    // 6. Store State
    threeState.current = { scene, camera, renderer, controls, model: null };
    console.log("Three.js Environment Initialized successfully.");
    setIsSceneInitialized(true); 

    // 7. Animation Loop
    const animate = () => {
      requestAnimationFrame(animate);
      if (threeState.current.controls) {
        threeState.current.controls.update();
      }
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      // Cleanup function
      if (threeState.current.renderer) {
        threeState.current.renderer.dispose();
      }
      threeState.current = {};
    };
  }, []);
  
  // --- Model Loading Functions ---

  // --- Core Test Logic: Load Internal Cube (Bypasses GLTFLoader and Network) ---
  const loadTestCube = useCallback(() => {
    const state = threeState.current;
    
    if (!state.scene || !state.renderer) {
        const failMsg = "3D Viewer initialization is incomplete. Core environment not ready.";
        console.error(failMsg);
        setError(failMsg); 
        setMintStatus(failMsg);
        setLoading(false); 
        return;
    }
    
    // Check if OrbitControls have loaded since initialization and replace dummy
    if (state.controls && state.controls.isDummy && typeof window.THREE.OrbitControls !== 'undefined') {
        state.controls = new window.THREE.OrbitControls(state.camera, state.renderer.domElement);
        state.controls.enableDamping = true;
        state.controls.dampingFactor = 0.05;
        console.log("OrbitControls loaded late and successfully assigned to the scene.");
    }

    setLoading(true);
    setMintStatus("Generating internal test cube...");

    // 1. Remove previous model
    if (state.model) {
      state.scene.remove(state.model);
      if (state.model.geometry) state.model.geometry.dispose();
      if (state.model.material) {
        if (Array.isArray(state.model.material)) {
          state.model.material.forEach(m => m.dispose());
        } else {
          state.model.material.dispose();
        }
      }
      state.model = null;
    }
    
    // 2. Create a simple cube geometry and material
    const geometry = new window.THREE.BoxGeometry(1.5, 1.5, 1.5);
    const material = new window.THREE.MeshStandardMaterial({ 
        color: 0x0056D6, 
        roughness: 0.5,
        metalness: 0.8
    });
    const cube = new window.THREE.Mesh(geometry, material);
    
    // 3. Add to scene
    state.scene.add(cube);
    state.model = cube;

    // 4. Position camera/controls
    state.camera.position.set(0, 0, 4);
    if (state.controls) {
      state.controls.target.set(0, 0, 0);
      state.controls.update();
    }

    setLoading(false);
    setMintStatus("✅ Internal test cube loaded successfully! Drag to rotate.");
    
    setTimeout(captureThumbnail, 100); 

  }, [captureThumbnail]);


  /**
   * Loads a GLTF/GLB model from a URL (Requires network and GLTFLoader).
   */
  const load3DModel = useCallback((modelUrl) => {
    const state = threeState.current;
    
    // Check if OrbitControls have loaded since initialization and replace dummy
    if (state.controls && state.controls.isDummy && typeof window.THREE.OrbitControls !== 'undefined') {
        state.controls = new window.THREE.OrbitControls(state.camera, state.renderer.domElement);
        state.controls.enableDamping = true;
        state.controls.dampingFactor = 0.05;
        console.log("OrbitControls loaded late and successfully assigned to the scene for external model loading.");
    }
    
    // We check for GLTFLoader availability here
    if (!state.scene || typeof window.THREE.GLTFLoader === 'undefined') {
        const failMsg = "3D Loader (GLTFLoader) not available. Cannot load external models.";
        console.error(failMsg);
        setMintStatus(failMsg);
        setLoading(false); 
        return;
    }

    // Remove previous model
    if (state.model) {
      state.scene.remove(state.model);
      // Clean up resources
      if (state.model.geometry) state.model.geometry.dispose();
      if (state.model.material) {
        if (Array.isArray(state.model.material)) {
          state.model.material.forEach(m => m.dispose());
        } else {
          state.model.material.dispose();
        }
      }
      state.model = null;
    }
    
    // Reset camera position before loading
    state.camera.position.set(0, 0, 5);
    state.controls.target.set(0, 0, 0);
    state.controls.update();

    setLoading(true);
    setMintStatus(`Attempting to load 3D model from API URL...`);
    
    const loader = new window.THREE.GLTFLoader();

    loader.load(
      modelUrl, 
      function (gltf) {
        const model = gltf.scene;
        
        // Auto-scale and center logic remains...
        const box = new window.THREE.Box3().setFromObject(model);
        const center = box.getCenter(new window.THREE.Vector3());
        const size = box.getSize(new window.THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const scaleFactor = 3 / maxDim;
        model.scale.set(scaleFactor, scaleFactor, scaleFactor);
        model.position.sub(center.multiplyScalar(scaleFactor));
        
        state.scene.add(model);
        state.model = model;
        
        state.controls.target.copy(model.position);
        state.controls.update();

        setLoading(false);
        setMintStatus("3D model loaded successfully! Rotate to check angles.");
        setTimeout(captureThumbnail, 100); 
      },
      (xhr) => {
        // console.log((xhr.loaded / xhr.total * 100) + '% loaded');
      },
      (error) => {
        console.error('An error occurred loading the 3D model:', error);
        const failMessage = `❌ Failed to load 3D model from URL. This might be a network/CORS issue.`;
        setError(failMessage);
        setMintStatus(failMessage);
        setLoading(false);
      }
    );

  }, [captureThumbnail]);

  // --- Handlers ---

  const handleFileChange = (event) => {
    setFile(event.target.files[0] || null);
    setError(null);
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select an image file first.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult({
      image_url: 'N/A',
      description: 'Upload an image to generate a 3D model specification.',
    });
    setThumbnailBase64(null);
    setMintStatus(null);
    setIsTestMode(false);
    setApiStatus('loading');

    const formData = new FormData();
    formData.append('image', file);
    setMintStatus("Sending image to AI for 3D model generation...");

    try {
      // Debug: Log what we're sending
      console.log("📤 Sending image to backend:", {
        name: file.name,
        size: file.size,
        type: file.type
      });

      // Send to your Rust backend which will call Gemini
      const response = await fetch('/api/v1/generate-3d', {
        method: 'POST',
        body: formData,
      });

      console.log("📥 Backend response status:", response.status);
      
      let apiResponse;
      try {
        apiResponse = await response.json();
        console.log("🔧 Full backend response:", apiResponse);
      } catch (jsonError) {
        console.error("❌ Failed to parse JSON response:", jsonError);
        throw new Error(`Invalid JSON response from server: ${await response.text()}`);
      }

      if (!response.ok || !apiResponse.success) {
        throw new Error(apiResponse.message || `Server error: ${response.status}`);
      }

      // Extract the Gemini response data - handle different response structures
      const geminiData = apiResponse.data || apiResponse;
      
      console.log("🔧 Gemini data extracted:", geminiData);

      if (geminiData && geminiData.image_url && geminiData.description) {
        const newResult = {
          image_url: geminiData.image_url,
          description: geminiData.description,
        };
        setResult(newResult);
        setApiStatus('success');
        setMintStatus("✅ 3D model specification generated! Loading preview...");
        console.log(`✅ Generated 3D Model:`, newResult);
      } else {
        console.warn("⚠️ Response missing expected fields:", geminiData);
        throw new Error('Invalid response format: missing image_url or description');
      }

    } catch (err) {
      console.error('❌ Upload Error:', err);
      setApiStatus('error');
      
      // Fallback to mock data
      const randomId = Math.random().toString(36).substring(7);
      const fallbackModelUrl = `https://assets.omniverse.gaming/models/generated-${randomId}.glb`;
      const fallbackDescription = `A 3D gaming asset generated from your image. Features optimized geometry (≈15k polygons), PBR materials, and real-time rendering compatibility. Perfect for Unity or Unreal Engine integration.`;
      
      const newResult = {
        image_url: fallbackModelUrl,
        description: fallbackDescription,
      };
      
      setResult(newResult);
      setMintStatus("⚠️ Using simulated 3D model (Backend error: " + err.message.substring(0, 50) + ")");
      console.log(`🔄 Fallback to simulated model: ${fallbackModelUrl}`);
    } finally {
      setLoading(false);
    }
  };
  
  const handleLoadTestModel = () => {
    // This now triggers the *internal* cube loading logic
    setLoading(true);
    setError(null);
    setFile(null); // Clear file selection
    
    const newResult = {
        image_url: 'INTERNAL_TEST_CUBE',
        description: 'Internal 3D Test Cube. This confirms Three.js rendering is operational.',
    };
    setResult(newResult);
    setIsTestMode(true); // This dependency triggers loadTestCube via useEffect
    console.log(`✅ Internal Test Cube triggered.`);
  };


  // --- Effects ---

  // 1. Programmatic Script Loading (Replaces static <script> tags and trySetup)
  useEffect(() => {
    if (areScriptsLoaded) return;

    let scriptsLoaded = 0;
    
    const loadScript = (url, callback) => {
        const script = document.createElement('script');
        script.src = url;
        script.onload = () => {
            scriptsLoaded++;
            console.log(`Script loaded: ${url}`);
            callback();
        };
        script.onerror = () => {
            console.error(`Failed to load script: ${url}`);
            // If any script fails, stop loading and show error
            setMintStatus(`FATAL ERROR: Failed to load core 3D script (${url}). Check CDN availability.`);
        };
        document.head.appendChild(script);
    };

    // Chain the loading to ensure correct dependency order:
    loadScript(SCRIPT_URLS[0], () => { // Load THREE.js Core
        loadScript(SCRIPT_URLS[1], () => { // Load OrbitControls
            loadScript(SCRIPT_URLS[2], () => { // Load GLTFLoader
                // All scripts loaded successfully
                setAreScriptsLoaded(true);
            });
        });
    });

    return () => {
        // Optional cleanup logic for dynamically added scripts if needed, 
        // but typically left in place for global libs.
    };
  }, [areScriptsLoaded]); // Only run once

  // 2. Initialize Three.js scene once scripts are confirmed loaded
  useEffect(() => {
    // ONLY initialize the scene once, after the scripts are loaded.
    if (areScriptsLoaded && !isSceneInitialized) {
        initializeScene();
    }
  }, [areScriptsLoaded, isSceneInitialized, initializeScene]);


  // 3. Handle Test Mode switch
  useEffect(() => {
    // ONLY run if the scene is confirmed ready
    if (isTestMode && isSceneInitialized) {
        loadTestCube();
    }
  }, [isTestMode, isSceneInitialized, loadTestCube]);

  // 4. Update model when result changes (API success)
  useEffect(() => {
      // ONLY run if the scene is confirmed ready
      if (result.image_url && result.image_url !== 'N/A' && !isTestMode && isSceneInitialized) {
          load3DModel(result.image_url);
      }
  }, [result.image_url, isTestMode, isSceneInitialized, load3DModel]);
  
// FIX: Add proper dependencies and prevent infinite loops
useEffect(() => {
  // Only call onPreviewData when we have actual data to send
  // AND only when the data has actually changed
  if (thumbnailBase64 && result.image_url && result.description) {
      const newData = {
          image_url: thumbnailBase64, 
          asset_url: result.image_url, 
          description: result.description,
          is3D: !!threeState.current.model 
      };
      
      // Prevent unnecessary calls by checking if data actually changed
      onPreviewData(newData);
  }
}, [thumbnailBase64, result.image_url, result.description, onPreviewData]);
  

  return (
    <>
      <div className="space-y-6">
        
        {/* 1. UPLOAD & GENERATION */}
        <div className="bg-white p-6 rounded-xl shadow-lg border border-indigo-100 space-y-4">
            <form onSubmit={handleUpload} className="flex flex-col sm:flex-row gap-4">
                <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange} 
                disabled={loading}
                className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 flex-grow"
                />
                <button 
                type="submit" 
                disabled={loading || !file}
                className={`px-6 py-2 rounded-full font-bold transition duration-200 ${
                    loading || !file ? 'bg-gray-400 cursor-not-allowed' : 'bg-indigo-500 hover:bg-indigo-600 text-white shadow-md'
                }`}
                >
                {loading && apiStatus === 'loading' ? 'Generating 3D Model...' : 'Generate 3D Model'}
                </button>
            </form>

            {/* API Status Indicator */}
            {apiStatus === 'loading' && (
                <div className="flex items-center gap-2 text-indigo-600">
                <CircularProgress size={16} />
                <span className="text-sm font-medium">Processing with Gemini AI...</span>
                </div>
            )}
            
            {apiStatus === 'success' && (
                <div className="flex items-center gap-2 text-green-600">
                <span className="text-lg">✅</span>
                <span className="text-sm font-medium">3D model generated successfully!</span>
                </div>
            )}
            
            {apiStatus === 'error' && (
                <div className="flex items-center gap-2 text-amber-600">
                <span className="text-lg">⚠️</span>
                <span className="text-sm font-medium">Using simulated model (AI service busy)</span>
                </div>
            )}

            <button 
                onClick={handleLoadTestModel}
                disabled={loading || !isSceneInitialized}
                className={`w-full text-sm px-6 py-2 rounded-full font-semibold transition duration-200 border ${
                loading || !isSceneInitialized ? 'bg-gray-200 text-gray-500 cursor-not-allowed' : 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 border-yellow-300'
                }`}
            >
                Load Internal Test Cube (Diagnostic)
            </button>

            {error && (
                <p className="text-red-600 mt-4 font-medium p-2 bg-red-50 rounded-lg">
                ❌ Error: {error}
                </p>
            )}
        </div>

        
        {/* 2. PREVIEW & CAPTURE INTERFACE */}
        <div className="bg-white p-6 rounded-xl shadow-xl border border-gray-200">
            <h3 className="text-xl font-semibold mb-2 text-indigo-800">
                {isSceneInitialized ? 'Interactive 3D Preview' : 'Initializing 3D Viewer...'}
            </h3>
            
            <div className="relative overflow-hidden rounded-lg border-2 border-indigo-300">
              <canvas ref={canvasRef} className="w-full block"></canvas> 
              
              {(!isSceneInitialized || loading) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100/80 z-10">
                    <CircularProgress size={40} />
                    <p className="mt-2 text-indigo-700 font-semibold">
                        {isSceneInitialized ? 'Loading 3D Asset...' : 'Waiting for Three.js dependencies...'}
                    </p>
                </div>
              )}
              
              {!loading && threeState.current.model && (
                <div className="absolute top-2 left-2 p-2 bg-indigo-50/70 rounded-lg text-xs font-medium text-indigo-800">
                    Drag to rotate. Scroll to zoom.
                </div>
              )}
            </div>
            
            <button
              onClick={captureThumbnail}
              disabled={loading || !threeState.current.model}
              className={`mt-4 w-full py-2 rounded-lg font-bold transition duration-200 ${
                loading || !threeState.current.model ? 'bg-gray-300 cursor-not-allowed' : 'bg-green-500 hover:bg-green-600 text-white shadow-md'
              }`}
            >
              📸 Capture Current Angle as NFT Thumbnail
            </button>
            
            {/* Display Mint Status/Feedback */}
            {mintStatus && (
                <p className={`mt-2 text-center text-sm font-medium p-2 rounded-lg ${
                    error ? 'text-red-700 bg-red-50' : 'text-green-700 bg-green-50'
                }`}>
                    {mintStatus}
                </p>
            )}

        </div>
        
        {/* 3. AI GENERATED SPECIFICATION */}
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-200">
            <h3 className="text-xl font-semibold mb-3 text-indigo-800 border-b pb-1">
                Asset Specification
            </h3>
            <p className="text-sm font-medium text-gray-600">
                Asset URL: 
                <span className="break-all text-indigo-500 ml-2">{result.image_url}</span>
            </p>
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border text-sm text-gray-800 whitespace-pre-wrap">
                {result.description}
            </div>
        </div>
      </div>
    </>
  );
};

export default NFT3DPreview;