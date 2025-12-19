
import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import ThreeScene from './components/ThreeScene';
import { VisionService } from './services/VisionService';
import { ExperienceMode, State } from './types';

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<State>({
    mode: ExperienceMode.TREE,
    hand: { isOpen: false, isFist: false, isPinching: false, palmX: 0.5, palmY: 0.5 },
    uiHidden: false,
    focusIndex: null
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const visionService = useRef<VisionService>(new VisionService());

  useEffect(() => {
    const initVision = async () => {
      if (videoRef.current) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 160, height: 120 } });
          videoRef.current.srcObject = stream;
          await visionService.current.init(videoRef.current);
          setLoading(false);
        } catch (err) {
          console.error("Camera failed", err);
          setLoading(false);
        }
      }
    };

    initVision();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h') {
        setState(prev => ({ ...prev, uiHidden: !prev.uiHidden }));
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    // CV Processing interval
    const interval = setInterval(() => {
      const handData = visionService.current.process();
      if (handData) {
        setState(prev => {
          let nextMode = prev.mode;
          let nextFocusIdx = prev.focusIndex;

          if (handData.isFist) nextMode = ExperienceMode.TREE;
          else if (handData.isOpen) nextMode = ExperienceMode.SCATTER;
          else if (handData.isPinching) {
              if (prev.mode !== ExperienceMode.FOCUS) {
                nextMode = ExperienceMode.FOCUS;
                nextFocusIdx = 0; // Default or random
              }
          }

          return { ...prev, hand: handData, mode: nextMode, focusIndex: nextFocusIdx };
        });
      }
    }, 50);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearInterval(interval);
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev: any) => {
        new THREE.TextureLoader().load(ev.target.result, (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          if ((window as any).addPhotoToScene) {
            (window as any).addPhotoToScene(t);
            // Auto switch to scatter to see new memories
            setState(prev => ({ ...prev, mode: ExperienceMode.SCATTER }));
          }
        });
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      {/* Three.js Background */}
      {!loading && <ThreeScene state={state} onPhotoAdded={() => {}} />}

      {/* UI Overlay */}
      <div className={`transition-all duration-700 pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-12 ${state.uiHidden ? 'opacity-0' : 'opacity-100'}`}>
        <h1 className="cinzel text-5xl md:text-7xl font-bold bg-gradient-to-b from-white to-[#d4af37] bg-clip-text text-transparent glow-text tracking-widest text-center mt-4">
          Merry Christmas
        </h1>

        <div className="upload-wrapper flex flex-col items-center gap-4 pointer-events-auto">
          <label className="cursor-pointer group">
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            <div className="px-8 py-3 rounded-full border border-[#d4af37] bg-white/5 backdrop-blur-md text-[#d4af37] cinzel text-xl tracking-widest hover:bg-[#d4af37] hover:text-black transition-all duration-300">
              ADD MEMORIES
            </div>
          </label>
          <p className="text-[#fceea7]/60 text-sm tracking-widest uppercase cinzel">
            Press 'H' to Hide Controls
          </p>
        </div>
      </div>

      {/* MediaPipe Debug/Video (Invisible as per spec) */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="fixed bottom-4 right-4 w-40 h-30 opacity-0 pointer-events-none rounded-lg border border-[#d4af37]"
      />

      {/* Loader */}
      {loading && (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center gap-6">
          <div className="w-10 h-10 border-t border-[#d4af37] rounded-full animate-spin" />
          <p className="cinzel text-[#d4af37] tracking-[0.3em] text-sm animate-pulse">
            LOADING HOLIDAY MAGIC
          </p>
        </div>
      )}

      {/* Mode Indicator */}
      <div className={`fixed bottom-8 left-8 cinzel text-[#d4af37] text-xs tracking-widest uppercase transition-opacity duration-500 ${state.uiHidden ? 'opacity-0' : 'opacity-100'}`}>
        Gesture Detected: <span className="text-[#fceea7] font-bold">{state.mode}</span>
        <div className="mt-2 text-[10px] opacity-60 normal-case">
          Fist: Tree | Open: Scatter | Pinch: Focus
        </div>
      </div>
    </div>
  );
};

export default App;
