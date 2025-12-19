
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MagicParticle, createCandyCane, createDefaultPhoto, createPhotoFrame } from '../services/MagicParticles';
import { ExperienceMode, State } from '../types';

interface ThreeSceneProps {
  state: State;
  onPhotoAdded: (mesh: THREE.Mesh) => void;
}

const ThreeScene: React.FC<ThreeSceneProps> = ({ state, onPhotoAdded }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const particlesRef = useRef<MagicParticle[]>([]);
  const mainGroupRef = useRef<THREE.Group>(new THREE.Group());
  const composerRef = useRef<EffectComposer | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 2.2;
    containerRef.current.appendChild(renderer.domElement);

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x000000);

    // Environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(renderer), 0.04).texture;

    // Camera
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 2, 50);

    // Post-processing
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.45, 0.4, 0.7
    );
    composer.addPass(bloomPass);
    composerRef.current = composer;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);

    const pointLight = new THREE.PointLight(0xffaa00, 2);
    pointLight.position.set(0, 2, 0);
    scene.add(pointLight);

    const spot1 = new THREE.SpotLight(0xd4af37, 1200);
    spot1.position.set(30, 40, 40);
    spot1.angle = 0.5;
    scene.add(spot1);

    const spot2 = new THREE.SpotLight(0x00aaff, 600);
    spot2.position.set(-30, 20, -30);
    spot2.angle = 0.5;
    scene.add(spot2);

    // Main Group
    scene.add(mainGroupRef.current);

    // Initial Particles
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.1 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x0a3d0a, metalness: 0.5, roughness: 0.5 });
    const redPhysMat = new THREE.MeshPhysicalMaterial({ color: 0xcc0000, clearcoat: 1.0, clearcoatRoughness: 0.1 });

    const boxGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const sphereGeo = new THREE.SphereGeometry(0.2, 16, 16);

    const particles: MagicParticle[] = [];

    // Body Particles (1500)
    for (let i = 0; i < 1500; i++) {
      const mat = Math.random() > 0.5 ? goldMat : (Math.random() > 0.3 ? greenMat : redPhysMat);
      const geo = Math.random() > 0.7 ? boxGeo : sphereGeo;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40);
      mainGroupRef.current.add(mesh);
      particles.push(new MagicParticle(mesh, Math.random() > 0.5 ? 'BOX' : 'SPHERE'));
    }

    // Dust Particles (2500)
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xfceea7, transparent: true, opacity: 0.4 });
    const dustGeo = new THREE.SphereGeometry(0.05, 4, 4);
    for (let i = 0; i < 2500; i++) {
      const mesh = new THREE.Mesh(dustGeo, dustMat);
      mesh.position.set((Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100, (Math.random() - 0.5) * 100);
      scene.add(mesh);
      particles.push(new MagicParticle(mesh, 'DUST'));
    }

    // Candy Canes (few)
    for (let i = 0; i < 30; i++) {
      const cane = createCandyCane();
      cane.position.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20);
      mainGroupRef.current.add(cane);
      particles.push(new MagicParticle(cane as any, 'CANDY'));
    }

    // Default Photo
    const photo = createDefaultPhoto();
    mainGroupRef.current.add(photo as any);
    particles.push(new MagicParticle(photo as any, 'PHOTO'));

    particlesRef.current = particles;

    // Resize Handler
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      composer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop
    const clock = new THREE.Clock();
    const animate = () => {
      const delta = clock.getDelta();
      requestAnimationFrame(animate);

      const { mode, hand, focusIndex } = state;

      // Map Hand to Rotation
      mainGroupRef.current.rotation.y = THREE.MathUtils.lerp(mainGroupRef.current.rotation.y, (hand.palmX - 0.5) * 2, 0.05);
      mainGroupRef.current.rotation.x = THREE.MathUtils.lerp(mainGroupRef.current.rotation.x, (hand.palmY - 0.5) * 1, 0.05);

      // Update Target Positions based on Mode
      particlesRef.current.forEach((p, idx) => {
        if (mode === ExperienceMode.TREE) {
          if (p.type !== 'DUST') {
            const t = idx / 1500;
            if (t <= 1) {
              const radius = 8 * (1 - t);
              const angle = t * 50 * Math.PI;
              p.targetPos.set(radius * Math.cos(angle), t * 15 - 5, radius * Math.sin(angle));
            }
          } else {
            // Dust orbits tree
            const time = clock.getElapsedTime();
            const angle = idx * 0.1 + time * 0.2;
            p.targetPos.set(Math.cos(angle) * 15, Math.sin(idx) * 20, Math.sin(angle) * 15);
          }
        } else if (mode === ExperienceMode.SCATTER) {
          if (p.type !== 'DUST') {
            const radius = 8 + Math.random() * 12;
            if (p.targetPos.length() < 1) { // Only set once or when entering scatter
                const phi = Math.random() * Math.PI * 2;
                const theta = Math.acos(2 * Math.random() - 1);
                p.targetPos.set(
                    radius * Math.sin(theta) * Math.cos(phi),
                    radius * Math.sin(theta) * Math.sin(phi),
                    radius * Math.cos(theta)
                );
            }
          }
        } else if (mode === ExperienceMode.FOCUS) {
          const photos = particlesRef.current.filter(item => item.type === 'PHOTO');
          const targetPhoto = photos[focusIndex ?? 0];
          
          if (p === targetPhoto) {
            p.targetPos.set(0, 2, 35);
            p.mesh.scale.lerp(new THREE.Vector3(4.5, 4.5, 4.5), 0.05);
            // Counter-rotate to face camera
            p.mesh.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(
                -mainGroupRef.current.rotation.x,
                -mainGroupRef.current.rotation.y,
                0
            )), 0.1);
          } else {
            // Push others back
            p.targetPos.set(p.originalPos.x * 2, p.originalPos.y * 2, p.originalPos.z - 20);
            p.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.05);
          }
        }

        if (mode !== ExperienceMode.FOCUS) {
            p.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.05);
        }

        p.update(mode, mode === ExperienceMode.FOCUS, delta);
      });

      composer.render();
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, [state.mode, state.focusIndex]); // Re-init on certain state changes is okay, but we mostly handle inside animate

  // Handle outside photo additions
  (window as any).addPhotoToScene = (texture: THREE.Texture) => {
    const photo = createPhotoFrame(texture);
    mainGroupRef.current.add(photo as any);
    const p = new MagicParticle(photo as any, 'PHOTO');
    particlesRef.current.push(p);
  };

  return <div ref={containerRef} className="fixed inset-0" />;
};

export default ThreeScene;
