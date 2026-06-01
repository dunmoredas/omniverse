// src/app/components/GLBViewer.jsx - FIXED VERSION
"use client";

import { useEffect, useRef, useState } from 'react';
import { Box, Typography, Button, CircularProgress, Alert } from '@mui/material';

const GLBViewer = ({ modelUrl, onThumbnailCapture }) => {
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewerReady, setViewerReady] = useState(false);
  
  const viewerState = useRef({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    model: null,
    mixer: null,
    animationId: null
  });

  // Load Three.js and dependencies
  const loadThreeJS = () => {
    return new Promise(async (resolve, reject) => {
      try {
        // Check if already loaded
        if (window.THREE && window.THREE.OrbitControls) {
          console.log('Three.js already loaded');
          resolve();
          return;
        }

        // Load Three.js core
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');
        
        // IMPORTANT: For r128, GLTFLoader is included in THREE namespace
        // We need to check if it's available or load from examples
        if (!window.THREE.GLTFLoader) {
          console.log('GLTFLoader not found, loading from examples');
          // Try to load from the examples directory
          await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js');
        }
        
        // Load OrbitControls
        if (!window.THREE.OrbitControls) {
          await loadScript('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js');
        }
        
        console.log('Three.js loaded successfully');
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  };

  const loadScript = (src) => {
    return new Promise((resolve, reject) => {
      // Check if script already exists
      const existingScript = document.querySelector(`script[src="${src}"]`);
      if (existingScript) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      
      script.onload = () => {
        console.log(`Loaded: ${src}`);
        resolve();
      };
      
      script.onerror = () => {
        console.error(`Failed to load: ${src}`);
        reject(new Error(`Failed to load script: ${src}`));
      };
      
      document.head.appendChild(script);
    });
  };

  // Initialize Three.js scene
  const initScene = () => {
    if (!containerRef.current || !window.THREE) {
      console.error('Container or THREE not available');
      return;
    }

    const container = containerRef.current;
    
    // Clear container
    container.innerHTML = '';
    
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    try {
      const { THREE } = window;
      
      // 1. Renderer
      const renderer = new THREE.WebGLRenderer({ 
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(renderer.domElement);
      
      // 2. Scene
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xffffff);
      
      // 3. Camera
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
      camera.position.set(5, 5, 5);
      
      // 4. Controls
      let controls = null;
      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.screenSpacePanning = false;
        controls.minDistance = 1;
        controls.maxDistance = 100;
        controls.maxPolarAngle = Math.PI;
      }
      
      // 5. Lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
      scene.add(ambientLight);
      
      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(5, 10, 7);
      directionalLight.castShadow = true;
      scene.add(directionalLight);
      
      // 6. Grid helper (optional)
      const gridHelper = new THREE.GridHelper(10, 10, 0x000000, 0x000000);
      gridHelper.material.opacity = 0.1;
      gridHelper.material.transparent = true;
      scene.add(gridHelper);
      
      // Store state
      viewerState.current = {
        scene,
        camera,
        renderer,
        controls,
        model: null,
        mixer: null,
        animationId: null
      };
      
      setViewerReady(true);
      setLoading(false);
      
      // Animation loop
      const animate = () => {
        viewerState.current.animationId = requestAnimationFrame(animate);
        
        if (viewerState.current.mixer) {
          viewerState.current.mixer.update(0.016);
        }
        
        if (viewerState.current.controls) {
          viewerState.current.controls.update();
        }
        
        viewerState.current.renderer.render(
          viewerState.current.scene, 
          viewerState.current.camera
        );
      };
      
      animate();
      
    } catch (err) {
      console.error('Failed to initialize scene:', err);
      setError(`Failed to initialize 3D viewer: ${err.message}`);
      setLoading(false);
    }
  };

  // Load GLB model
  const loadModel = async (url) => {
    if (!viewerState.current.scene || !window.THREE) {
      setError('Viewer not initialized');
      return;
    }

    const { THREE } = window;
    
    // Check if GLTFLoader is available
    if (!THREE.GLTFLoader) {
      setError('GLTFLoader not available. Please refresh the page.');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      // Remove previous model
      if (viewerState.current.model) {
        viewerState.current.scene.remove(viewerState.current.model);
        
        // Clean up animations
        if (viewerState.current.mixer) {
          viewerState.current.mixer.stopAllAction();
          viewerState.current.mixer = null;
        }
        
        viewerState.current.model = null;
      }
      
      console.log('Loading model with GLTFLoader:', url);
      
      // Create loader - IMPORTANT: Use the correct constructor
      let loader;
      try {
        // Try different ways to create GLTFLoader
        if (typeof THREE.GLTFLoader === 'function') {
          loader = new THREE.GLTFLoader();
        } else if (THREE.GLTFLoader && THREE.GLTFLoader.prototype) {
          // If it's already an instance
          loader = THREE.GLTFLoader;
        } else {
          throw new Error('GLTFLoader is not a constructor');
        }
      } catch (loaderErr) {
        console.error('Failed to create GLTFLoader:', loaderErr);
        setError('Failed to create 3D model loader');
        setLoading(false);
        return;
      }
      
      loader.load(
        url,
        (gltf) => {
          console.log('Model loaded successfully');
          const model = gltf.scene;
          
          // Center and scale model
          const box = new THREE.Box3().setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const scale = 5 / maxDim;
          
          model.position.sub(center.multiplyScalar(scale));
          model.scale.setScalar(scale);
          
          // Enable shadows and fix materials
          model.traverse((node) => {
            if (node.isMesh) {
              node.castShadow = true;
              node.receiveShadow = true;
              
              // Ensure material has basic properties
              if (node.material) {
                if (!node.material.color) {
                  node.material.color = new THREE.Color(0x888888);
                }
                node.material.needsUpdate = true;
              }
            }
          });
          
          // Add to scene
          viewerState.current.scene.add(model);
          viewerState.current.model = model;
          
          // Handle animations
          if (gltf.animations && gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(model);
            gltf.animations.forEach((clip) => {
              mixer.clipAction(clip).play();
            });
            viewerState.current.mixer = mixer;
          }
          
          // Focus camera
          const sphere = new THREE.Sphere();
          box.getBoundingSphere(sphere);
          
          const camera = viewerState.current.camera;
          const distance = sphere.radius * 2;
          camera.position.copy(sphere.center);
          camera.position.x += distance;
          camera.position.y += distance * 0.5;
          camera.position.z += distance;
          camera.lookAt(sphere.center);
          
          if (viewerState.current.controls) {
            viewerState.current.controls.target.copy(sphere.center);
            viewerState.current.controls.update();
          }
          
          setLoading(false);
        },
        (xhr) => {
          // Progress
          console.log(`Loading: ${Math.round((xhr.loaded / xhr.total) * 100)}%`);
        },
        (err) => {
          console.error('Error loading model:', err);
          setError(`Failed to load model: ${err.message || 'Check console for details'}`);
          setLoading(false);
        }
      );
    } catch (err) {
      console.error('Catch error in loadModel:', err);
      setError(`Error: ${err.message}`);
      setLoading(false);
    }
  };

  // Capture thumbnail
  const captureThumbnail = () => {
    if (!viewerState.current.renderer || !viewerState.current.model) return;
    
    viewerState.current.renderer.render(
      viewerState.current.scene,
      viewerState.current.camera
    );
    
    const dataURL = viewerState.current.renderer.domElement.toDataURL('image/png');
    
    if (onThumbnailCapture) {
      onThumbnailCapture(dataURL);
    }
  };

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      if (!viewerState.current.renderer || !viewerState.current.camera || !containerRef.current) return;
      
      const container = containerRef.current;
      const width = container.clientWidth;
      const height = container.clientHeight;
      
      viewerState.current.camera.aspect = width / height;
      viewerState.current.camera.updateProjectionMatrix();
      viewerState.current.renderer.setSize(width, height);
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Initialize on mount
  useEffect(() => {
    let mounted = true;
    
    const init = async () => {
      try {
        await loadThreeJS();
        if (mounted) {
          initScene();
        }
      } catch (err) {
        console.error('Failed to initialize Three.js:', err);
        if (mounted) {
          setError(`Failed to load 3D libraries: ${err.message}`);
          setLoading(false);
        }
      }
    };
    
    init();
    
    return () => {
      mounted = false;
      
      // Cleanup
      if (viewerState.current.animationId) {
        cancelAnimationFrame(viewerState.current.animationId);
      }
      
      if (viewerState.current.renderer) {
        viewerState.current.renderer.dispose();
      }
      
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, []);

  // Load model when URL changes
  useEffect(() => {
    if (viewerReady && modelUrl) {
      console.log('Loading model URL:', modelUrl);
      loadModel(modelUrl);
    }
  }, [modelUrl, viewerReady]);

  return (
    <Box sx={{ width: '100%' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>
        3D Model Viewer
      </Typography>
      
      <Box
        ref={containerRef}
        sx={{
          width: '100%',
          height: 400,
          border: '1px solid #e0e0e0',
          borderRadius: 1,
          overflow: 'hidden',
          position: 'relative',
          backgroundColor: '#ffffff'
        }}
      >
        {loading && !viewerReady && (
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
              backgroundColor: 'rgba(255, 255, 255, 0.9)'
            }}
          >
            <CircularProgress />
            <Typography sx={{ mt: 2 }}>Initializing 3D viewer...</Typography>
          </Box>
        )}
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}
      
      <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
        <Button
          variant="contained"
          onClick={captureThumbnail}
          disabled={loading || !viewerState.current.model}
          sx={{ flex: 1 }}
        >
          Capture Thumbnail
        </Button>
        
        <Button
          variant="outlined"
          onClick={() => {
            if (viewerState.current.controls) {
              viewerState.current.controls.reset();
            }
          }}
          disabled={loading || !viewerState.current.model}
          sx={{ flex: 1 }}
        >
          Reset View
        </Button>
      </Box>
      
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        • Drag to rotate • Scroll to zoom • Right-click to pan
      </Typography>
      
      {/* Debug info */}
      <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block' }}>
        Viewer: {viewerReady ? 'Ready' : 'Initializing'} | 
        THREE: {window.THREE ? 'Loaded' : 'Loading'} | 
        GLTFLoader: {window.THREE?.GLTFLoader ? 'Available' : 'Not available'}
      </Typography>
    </Box>
  );
};

export default GLBViewer;