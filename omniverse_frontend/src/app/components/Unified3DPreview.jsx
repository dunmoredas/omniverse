// Unified3DPreview.jsx - Updated with test suite and clean background
"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Box, Typography, Button, CircularProgress, Alert, Menu, MenuItem } from '@mui/material';
import ScienceIcon from '@mui/icons-material/Science';

// Three.js CDN dependencies
const THREE_JS_CORE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const ORBIT_CONTROLS = 'https://cdn.jsdelivr.net/npm/three@0.137.0/examples/js/controls/OrbitControls.js';
const GLTF_LOADER = 'https://cdn.jsdelivr.net/npm/three@0.137.0/examples/js/loaders/GLTFLoader.js';

const Unified3DPreview = ({ 
  modelUrl, 
  onThumbnailCapture,
  initialDescription = '',
  mode = 'upload'
}) => {
  const canvasRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [areScriptsLoaded, setAreScriptsLoaded] = useState(false);
  const [isSceneInitialized, setIsSceneInitialized] = useState(false);
  const [thumbnailCaptured, setThumbnailCaptured] = useState(false);
  const [testMenuAnchor, setTestMenuAnchor] = useState(null);
  
  const threeState = useRef({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    model: null
  });

  // Test models array
  const testModels = [
    {
      name: "Duck",
      url: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Duck/glTF-Binary/Duck.glb",
      description: "Simple test model with textures (Khronos)"
    },
    {
      name: "Avocado",
      url: "https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Avocado.glb",
      description: "Avocado model with PBR materials"
    },
    {
      name: "Box",
      url: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Box/glTF-Binary/Box.glb",
      description: "Simple box with vertex colors"
    },
    {
      name: "Sci-Fi Helmet",
      url: "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SciFiHelmet/glTF-Binary/SciFiHelmet.glb",
      description: "Complex PBR helmet model"
    }
  ];

  // Load Three.js scripts
  useEffect(() => {
    if (areScriptsLoaded) return;

    const loadScript = (url) => {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = url;
        script.onload = () => {
          console.log(`✅ Loaded: ${url}`);
          resolve();
        };
        script.onerror = () => {
          console.error(`❌ Failed to load: ${url}`);
          reject(new Error(`Failed to load ${url}`));
        };
        document.head.appendChild(script);
      });
    };

    const loadAllScripts = async () => {
      try {
        await loadScript(THREE_JS_CORE);
        await loadScript(ORBIT_CONTROLS);
        await loadScript(GLTF_LOADER);
        setAreScriptsLoaded(true);
      } catch (err) {
        console.error('Failed to load 3D dependencies:', err);
        setError('Failed to load 3D viewer dependencies');
      }
    };

    loadAllScripts();
  }, [areScriptsLoaded]);

  // Initialize Three.js scene with CLEAN WHITE background
  const initializeScene = useCallback(() => {
    if (!canvasRef.current || !window.THREE) return;

    const canvas = canvasRef.current;
    const parent = canvas.parentElement;
    const width = parent.clientWidth;
    const height = 400;

    canvas.width = width;
    canvas.height = height;

    // 1. Scene with CLEAN WHITE background
    const scene = new window.THREE.Scene();
    scene.background = new window.THREE.Color(0xffffff); // Pure white
    scene.fog = null; // No fog

    // 2. Camera
    const camera = new window.THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(5, 5, 5);
    camera.lookAt(0, 0, 0);

    // 3. Renderer with clean settings
    const renderer = new window.THREE.WebGLRenderer({ 
      canvas: canvas, 
      antialias: true,
      preserveDrawingBuffer: true,
      alpha: false, // No transparency
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputEncoding = window.THREE.sRGBEncoding;
    renderer.toneMapping = window.THREE.NoToneMapping; // No tone mapping for clean look
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = window.THREE.PCFSoftShadowMap;

    // 4. CLEAN LIGHTING - No environment map, just basic lights
    // Ambient light for overall illumination
    const ambientLight = new window.THREE.AmbientLight(0xffffff, 0.8); // Brighter ambient
    scene.add(ambientLight);

    // Main directional light
    const directionalLight = new window.THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 7);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Fill light
    const fillLight = new window.THREE.DirectionalLight(0xffffff, 0.4);
    fillLight.position.set(-5, 5, -5);
    scene.add(fillLight);

    // 5. Controls
    let controls;
    if (typeof window.THREE.OrbitControls !== 'undefined') {
      controls = new window.THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.rotateSpeed = 0.5;
      controls.minDistance = 1;
      controls.maxDistance = 50;
      controls.maxPolarAngle = Math.PI;
      controls.target.set(0, 0, 0);
      controls.update();
    } else {
      controls = { update: () => {} };
    }

    // 6. Add a subtle grid for reference (optional, you can remove if you want completely clean)
    const gridHelper = new window.THREE.GridHelper(10, 10, 0xcccccc, 0xcccccc);
    gridHelper.material.opacity = 0.1;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    // Store state
    threeState.current = { scene, camera, renderer, controls, model: null };
    setIsSceneInitialized(true);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      if (threeState.current.renderer) {
        threeState.current.renderer.dispose();
      }
      // Clean up
      scene.traverse((object) => {
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(material => material.dispose());
          } else {
            object.material.dispose();
          }
        }
        if (object.geometry) {
          object.geometry.dispose();
        }
      });
    };
  }, []);

  // Load 3D model with material fixes
  const loadModel = useCallback(async (url) => {
    console.log('🔍 [DEBUG] loadModel called with URL:', url);
    
    if (!isSceneInitialized || !window.THREE || !window.THREE.GLTFLoader) {
      console.error('❌ 3D viewer not ready');
      setError('3D viewer not ready');
      return;
    }

    const state = threeState.current;
    setLoading(true);
    setError(null);

    try {
      // Remove previous model
      if (state.model) {
        state.scene.remove(state.model);
        // Clean up
        state.model.traverse((child) => {
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach(material => material.dispose());
            } else {
              child.material.dispose();
            }
          }
          if (child.geometry) {
            child.geometry.dispose();
          }
        });
        state.model = null;
      }

      console.log('🔍 Creating GLTFLoader...');
      const loader = new window.THREE.GLTFLoader();
      
      loader.load(
        url,
        (gltf) => {
          console.log('✅ GLTF loaded successfully');
          
          const model = gltf.scene;
          
          // Fix materials if they're not showing
          model.traverse((child) => {
            if (child.isMesh) {
              // Ensure material exists
              if (!child.material) {
                console.log('⚠️ No material found for:', child.name, '- creating default');
                child.material = new window.THREE.MeshStandardMaterial({
                  color: 0x4CAF50, // Default green
                  roughness: 0.7,
                  metalness: 0.2
                });
              }
              
              // Ensure material has color
              if (child.material.color === undefined) {
                child.material.color = new window.THREE.Color(0x888888);
              }
              
              // Enable shadows
              child.castShadow = true;
              child.receiveShadow = true;
              
              child.material.needsUpdate = true;
            }
          });
          
          // Auto-scale and center
          const box = new window.THREE.Box3().setFromObject(model);
          const center = box.getCenter(new window.THREE.Vector3());
          const size = box.getSize(new window.THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const scaleFactor = 5 / maxDim;
          
          model.scale.setScalar(scaleFactor);
          model.position.sub(center.multiplyScalar(scaleFactor));
          
          // Add to scene
          state.scene.add(model);
          state.model = model;
          
          // Update camera to focus on model
          const sphere = new window.THREE.Sphere();
          box.getBoundingSphere(sphere);
          
          state.camera.position.copy(sphere.center);
          state.camera.position.x += sphere.radius * 1.5;
          state.camera.position.y += sphere.radius * 0.5;
          state.camera.position.z += sphere.radius * 1.5;
          
          if (state.controls.target) {
            state.controls.target.copy(sphere.center);
            state.controls.update();
          }

          setLoading(false);
          console.log('✅ Model fully loaded');
        },
        (xhr) => {
          // Progress tracking
          const percent = (xhr.loaded / xhr.total * 100).toFixed(1);
          console.log(`📊 Loading: ${percent}%`);
        },
        (err) => {
          console.error('❌ GLTFLoader error:', err);
          console.error('❌ Error details:', err.message);
          
          // Try fallback
          loadFallbackModel(err.message);
        }
      );
    } catch (err) {
      console.error('❌ Catch block error:', err);
      setError(`Error: ${err.message || 'Unknown error loading model'}`);
      setLoading(false);
      loadTestCube();
    }
  }, [isSceneInitialized]);

  // Fallback model loader
  const loadFallbackModel = useCallback((errorMessage) => {
    console.log('🔄 Trying fallback loading...');
    
    const state = threeState.current;
    if (!state.scene || !window.THREE) return;
    
    // Create a simple colored cube as fallback
    loadTestCube();
    setError(`Original error: ${errorMessage}. Loaded fallback cube instead.`);
    setLoading(false);
  }, []);

  // Test cube
  const loadTestCube = useCallback(() => {
    const state = threeState.current;
    if (!state.scene || !window.THREE) return;
    
    // Remove previous model
    if (state.model) {
      state.scene.remove(state.model);
      state.model = null;
    }
    
    // Create a simple colored cube
    const geometry = new window.THREE.BoxGeometry(1.5, 1.5, 1.5);
    const material = new window.THREE.MeshStandardMaterial({ 
      color: 0x2196f3, // Blue
      roughness: 0.5,
      metalness: 0.5
    });
    const cube = new window.THREE.Mesh(geometry, material);
    cube.castShadow = true;
    cube.receiveShadow = true;
    
    state.scene.add(cube);
    state.model = cube;
    
    // Position camera
    state.camera.position.set(0, 0, 4);
    if (state.controls.target) {
      state.controls.target.set(0, 0, 0);
      state.controls.update();
    }
    
    console.log('✅ Test cube loaded');
  }, []);

  // Load a test model
  const loadTestModel = useCallback((testModel) => {
    console.log('🧪 Loading test model:', testModel.name);
    setError(null);
    setLoading(true);
    
    // Use setTimeout to ensure state updates before loading
    setTimeout(() => {
      loadModel(testModel.url);
    }, 100);
  }, [loadModel]);

  // Capture thumbnail
  const captureThumbnail = useCallback(() => {
    const state = threeState.current;
    if (!state.renderer || !state.model) return;

    state.renderer.render(state.scene, state.camera);
    const dataURL = state.renderer.domElement.toDataURL('image/png');
    
    if (onThumbnailCapture) {
      onThumbnailCapture(dataURL);
    }
    
    setThumbnailCaptured(true);
    console.log('✅ Thumbnail captured');
  }, [onThumbnailCapture]);

  // Initialize scene when scripts are loaded
  useEffect(() => {
    if (areScriptsLoaded && !isSceneInitialized) {
      initializeScene();
    }
  }, [areScriptsLoaded, isSceneInitialized, initializeScene]);

  // Load model when URL changes and scene is ready
  useEffect(() => {
    if (modelUrl && isSceneInitialized) {
      console.log('🔄 Loading model:', modelUrl);
      loadModel(modelUrl);
    }
  }, [modelUrl, isSceneInitialized, loadModel]);

  // Test menu handlers
  const handleTestMenuOpen = (event) => {
    setTestMenuAnchor(event.currentTarget);
  };

  const handleTestMenuClose = () => {
    setTestMenuAnchor(null);
  };

  const handleTestModelSelect = (testModel) => {
    loadTestModel(testModel);
    handleTestMenuClose();
  };

  return (
    <Box sx={{ width: '100%', height: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6">
          3D Model Preview
        </Typography>
        
        <Button
          variant="outlined"
          size="small"
          startIcon={<ScienceIcon />}
          onClick={handleTestMenuOpen}
        >
          Test Models
        </Button>
        
        <Menu
          anchorEl={testMenuAnchor}
          open={Boolean(testMenuAnchor)}
          onClose={handleTestMenuClose}
        >
          {testModels.map((testModel, index) => (
            <MenuItem
              key={index}
              onClick={() => handleTestModelSelect(testModel)}
            >
              {testModel.name}
            </MenuItem>
          ))}
        </Menu>
      </Box>
      
      <Box sx={{ position: 'relative', width: '100%', height: 400, mb: 2 }}>
        <canvas 
          ref={canvasRef} 
          style={{ 
            width: '100%', 
            height: '100%',
            border: '1px solid #e0e0e0',
            borderRadius: '8px',
            backgroundColor: '#ffffff' // Ensure white background
          }}
        />
        
        {loading && (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              borderRadius: '8px'
            }}
          >
            <CircularProgress />
            <Typography sx={{ mt: 2, color: '#666' }}>
              Loading 3D model...
            </Typography>
          </Box>
        )}
        
        {error && (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              borderRadius: '8px',
              p: 2
            }}
          >
            <Alert 
              severity="error" 
              sx={{ 
                width: '100%',
                '& .MuiAlert-message': {
                  width: '100%'
                }
              }}
            >
              <Typography variant="body2" sx={{ mb: 1 }}>
                {error}
              </Typography>
              <Button
                variant="outlined"
                size="small"
                onClick={loadTestCube}
                sx={{ mt: 1 }}
              >
                Load Test Cube Instead
              </Button>
            </Alert>
          </Box>
        )}
        
        {!loading && threeState.current.model && (
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              backgroundColor: 'rgba(0, 0, 0, 0.7)',
              color: 'white',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: '500'
            }}
          >
            🎮 Drag to rotate • Scroll to zoom
          </Box>
        )}
      </Box>
      
      <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
        <Button
          variant="contained"
          onClick={captureThumbnail}
          disabled={!threeState.current.model || loading}
          sx={{ flex: 1 }}
        >
          📸 Capture Thumbnail
        </Button>
        
        <Button
          variant="outlined"
          onClick={() => {
            if (threeState.current.controls && threeState.current.controls.reset) {
              threeState.current.controls.reset();
            }
          }}
          sx={{ flex: 1 }}
          disabled={!threeState.current.model || loading}
        >
          🔄 Reset View
        </Button>
      </Box>
      
      {thumbnailCaptured && (
        <Alert severity="success" sx={{ mb: 2 }}>
          ✅ Thumbnail captured! Ready for minting.
        </Alert>
      )}
      
      {/* Quick material fix button */}
      {!loading && threeState.current.model && (
        <Button
          variant="outlined"
          color="warning"
          fullWidth
          onClick={() => {
            const state = threeState.current;
            if (!state.model) return;
            
            // Apply colorful materials to test
            let colorIndex = 0;
            const colors = [0xFF6B6B, 0x4ECDC4, 0x45B7D1, 0x96CEB4, 0xFFEAA7];
            
            state.model.traverse((child) => {
              if (child.isMesh && child.material) {
                child.material.color.setHex(colors[colorIndex % colors.length]);
                child.material.needsUpdate = true;
                colorIndex++;
              }
            });
            
            console.log('🎨 Applied colorful materials');
          }}
          sx={{ mt: 1 }}
        >
          Apply Colorful Test Materials
        </Button>
      )}
    </Box>
  );
};

export default Unified3DPreview;