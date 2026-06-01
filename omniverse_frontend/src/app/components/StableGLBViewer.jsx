// src/app/components/StableGLBViewer.jsx
"use client";

import { useEffect, useRef, useState } from 'react';
import { Box, Typography, Button, CircularProgress, Alert } from '@mui/material';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

const StableGLBViewer = ({ modelUrl, onThumbnailCapture }) => {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleCaptureThumbnail = () => {
    if (rendererRef.current) {
      try {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        const dataURL = rendererRef.current.domElement.toDataURL('image/png');
        onThumbnailCapture(dataURL);
      } catch (err) {
        console.error('Error capturing thumbnail:', err);
        setError(`Failed to capture thumbnail: ${err.message || err}`);
      }
    }
  };
  
  useEffect(() => {
    let mounted = true;
    let animationId = null;

    if (rendererRef.current && containerRef.current && rendererRef.current.domElement) {
      containerRef.current.removeChild(rendererRef.current.domElement);
      rendererRef.current.dispose();
      rendererRef.current = null;
    }
    
    const initViewer = async () => {
      try {
        if (!mounted) return;
        
        const container = containerRef.current;
        
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        rendererRef.current = renderer;
        renderer.outputEncoding = THREE.SRGBColorSpace;
        renderer.setSize(width, height);
        renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(renderer.domElement);
        
        // Scene
        const scene = new THREE.Scene();
        sceneRef.current = scene;
        scene.background = new THREE.Color(0xffffff);
        
        // Camera
        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        cameraRef.current = camera;
        camera.position.set(5, 5, 5);
        
        // Controls
        const controls = new OrbitControls(cameraRef.current, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        
        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
        scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 10, 7);
        scene.add(directionalLight);
        
        // Animation loop
        const animate = () => {
          if (!mounted) return;
          animationId = requestAnimationFrame(animate);
          controls.update();
          renderer.render(sceneRef.current, cameraRef.current);
        };
        animate();
        
        // Load model if URL provided
        if (modelUrl) {
          const loader = new GLTFLoader();
          loader.load(
            modelUrl,
            (gltf) => {
              if (!mounted) return;
              
              const model = gltf.scene;
              
              // Scale and center
              const box = new THREE.Box3().setFromObject(model);
              const center = box.getCenter(new THREE.Vector3());
              const size = box.getSize(new THREE.Vector3());
              const maxDim = Math.max(size.x, size.y, size.z);
              const scale = 5 / maxDim;
              
              model.position.sub(center.multiplyScalar(scale));
              model.scale.setScalar(scale);
              
              scene.add(model);
              setLoading(false);
            },
            undefined,
            (err) => {
              if (!mounted) return;
              console.error('Load error:', err);
              console.log(err);
              setError(`Failed to load model: ${err.message || err}`);
              setLoading(false);
            }
          );
        } else {
          setLoading(false);
        }
        
        // Handle resize
        const handleResize = () => {
          if (!mounted) return;
          const newWidth = container.clientWidth;
          const newHeight = container.clientHeight;
          camera.aspect = newWidth / newHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(newWidth, newHeight);
        };
        
        window.addEventListener('resize', handleResize);
        
        // Cleanup
        return () => {
          window.removeEventListener('resize', handleResize);
        };
        
      } catch (err) {
        if (mounted) {
          console.error('Viewer error:', err);
          setError(`Failed to initialize viewer: ${err.message || err}`);
          setLoading(false);
        }
      }
    };
    
    initViewer();
    
    return () => {
      mounted = false;
      if (animationId) cancelAnimationFrame(animationId);
      if (containerRef.current && rendererRef.current && rendererRef.current.domElement) {
        containerRef.current.removeChild(rendererRef.current.domElement);
        rendererRef.current.dispose();
        rendererRef.current = null;
      }
    };
  }, [modelUrl]);
  
  return (
    <Box sx={{ width: '100%' }}>
      <Box
        ref={containerRef}
        sx={{
          width: '100%',
          height: 400,
          border: '1px solid #e0e0e0',
          borderRadius: 1,
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {loading && (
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
              backgroundColor: 'rgba(255, 255, 255, 0.9)'
            }}
          >
            <CircularProgress />
          </Box>
        )}
      </Box>
      
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {onThumbnailCapture && !loading && !error && (
        <Button
          variant="contained"
          sx={{ mt: 2 }}
          onClick={handleCaptureThumbnail}
        >
          Capture Thumbnail
        </Button>
      )}
    </Box>
  );
};

export default StableGLBViewer;