// src/app/components/NFT3DPreview.jsx

import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- Three.js CDN Dependencies ---
const THREE_JS_CORE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const ORBIT_CONTROLS = 'https://cdn.jsdelivr.net/npm/three@0.137.0/examples/js/controls/OrbitControls.js';

// We only need core and controls for the test cube
const SCRIPT_URLS = [THREE_JS_CORE, ORBIT_CONTROLS]; 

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


const NFTViewer = ({ modelUrl, height = 700 }) => {
    const canvasRef = useRef(null);
    const threeState = useRef({}); 
    const [areScriptsLoaded, setAreScriptsLoaded] = useState(false); 
    const [isSceneInitialized, setIsSceneInitialized] = useState(false);
    const [status, setStatus] = useState("Loading dependencies...");

    // --- Core Scene Initialization ---
    const initializeScene = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !window.THREE) {
            console.error("Cannot initialize scene: Canvas or THREE.js not available.");
            return () => {};
        }

        const width = canvas.parentElement.clientWidth;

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
            controls = { update: () => {} }; 
        }
        
        // 6. Store State
        threeState.current = { scene, camera, renderer, controls, model: null };
        setIsSceneInitialized(true); 
        setStatus("Viewer ready. Loading model...");

        // 7. Animation Loop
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
          threeState.current = {};
        };
    }, [height]);
    
    // --- Model Loading Logic (Using Test Cube for Reliability) ---
    const loadTestCube = useCallback(() => {
        const state = threeState.current;
        
        if (!state.scene || !state.renderer) {
            setStatus("Viewer environment failed to initialize.");
            return;
        }

        // 1. Remove previous model
        if (state.model) {
          state.scene.remove(state.model);
          state.model = null;
        }
        
        // 2. Create and add a simple cube
        const geometry = new window.THREE.BoxGeometry(1.5, 1.5, 1.5);
        const material = new window.THREE.MeshStandardMaterial({ 
            color: 0x0056D6, 
            roughness: 0.5,
            metalness: 0.8
        });
        const cube = new window.THREE.Mesh(geometry, material);
        
        state.scene.add(cube);
        state.model = cube;

        // 3. Position camera/controls
        state.camera.position.set(0, 0, 4);
        state.controls.target.set(0, 0, 0);
        state.controls.update();

        setStatus("Model Preview Loaded (Interactive Test Cube).");
        console.log(`[NFTViewer] Would normally load model from: ${modelUrl}. Displaying test cube instead.`);

    }, [modelUrl]);


    // 1. Programmatic Script Loading
    useEffect(() => {
        if (areScriptsLoaded) return;

        const loadScript = (url, callback) => {
            const script = document.createElement('script');
            script.src = url;
            script.onload = callback;
            script.onerror = () => {
                setStatus(`FATAL ERROR: Failed to load 3D script (${url}).`);
            };
            document.head.appendChild(script);
        };

        // Chain the loading
        loadScript(SCRIPT_URLS[0], () => { 
            loadScript(SCRIPT_URLS[1], () => { 
                setAreScriptsLoaded(true);
            });
        });

    }, [areScriptsLoaded]); 

    // 2. Initialize Three.js scene once scripts are confirmed loaded
    useEffect(() => {
        if (areScriptsLoaded && !isSceneInitialized) {
            initializeScene();
        }
    }, [areScriptsLoaded, isSceneInitialized, initializeScene]);


    // 3. Load Model (or Test Cube) once scene is initialized and we have a modelUrl
    useEffect(() => {
        if (isSceneInitialized && modelUrl) {
            loadTestCube();
        }
    }, [modelUrl, isSceneInitialized, loadTestCube]);

    const showLoading = !isSceneInitialized || !modelUrl;

    return (
        <div className="relative overflow-hidden rounded-lg">
            <canvas ref={canvasRef} className="w-full block"></canvas> 
            
            {(showLoading) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100/80 z-10" style={{ height: `${height}px` }}>
                    <CircularProgress size={40} />
                    <p className="mt-2 text-indigo-700 font-semibold text-sm">
                        {status}
                    </p>
                </div>
            )}
            
            {isSceneInitialized && !showLoading && (
                <div className="absolute top-2 left-2 p-1 px-2 bg-indigo-500 rounded-full text-xs font-semibold text-white">
                    3D View (Interactive)
                </div>
            )}
        </div>
    );
};

export default NFTViewer;