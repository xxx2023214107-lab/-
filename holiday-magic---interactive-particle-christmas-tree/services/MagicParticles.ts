
import * as THREE from 'three';
import { ExperienceMode } from '../types';

export class MagicParticle {
  mesh: THREE.Mesh;
  type: 'BOX' | 'SPHERE' | 'PHOTO' | 'DUST' | 'CANDY';
  originalPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  velocity: THREE.Vector3;
  randomRot: THREE.Euler;
  
  constructor(mesh: THREE.Mesh, type: 'BOX' | 'SPHERE' | 'PHOTO' | 'DUST' | 'CANDY') {
    this.mesh = mesh;
    this.type = type;
    this.originalPos = new THREE.Vector3().copy(mesh.position);
    this.targetPos = new THREE.Vector3().copy(mesh.position);
    this.velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 0.1,
      (Math.random() - 0.5) * 0.1,
      (Math.random() - 0.5) * 0.1
    );
    this.randomRot = new THREE.Euler(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
  }

  update(mode: ExperienceMode, isFocused: boolean, deltaTime: number) {
    const lerpSpeed = isFocused && this.type === 'PHOTO' ? 0.05 : 0.03;
    this.mesh.position.lerp(this.targetPos, lerpSpeed);

    if (mode === ExperienceMode.SCATTER) {
      this.mesh.rotation.x += this.velocity.x;
      this.mesh.rotation.y += this.velocity.y;
    } else if (mode === ExperienceMode.TREE) {
      this.mesh.rotation.y += 0.01;
    }
  }
}

export const createCandyCane = () => {
  const points = [];
  for (let i = 0; i <= 10; i++) {
    const angle = (i / 10) * Math.PI * 0.5;
    if (i < 7) {
      points.push(new THREE.Vector3(0, i * 0.2, 0));
    } else {
      const offset = (i - 7) / 3;
      points.push(new THREE.Vector3(
        -Math.sin(offset * Math.PI * 0.8) * 0.4,
        1.2 + Math.cos(offset * Math.PI * 0.8) * 0.4,
        0
      ));
    }
  }

  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 20, 0.05, 8, false);

  // Procedural texture
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#ff0000';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.lineTo(64, 96);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(96, 64);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 1);

  const material = new THREE.MeshStandardMaterial({ map: texture });
  return new THREE.Mesh(geometry, material);
};

export const createPhotoFrame = (texture: THREE.Texture) => {
  const group = new THREE.Group();
  
  const frameGeo = new THREE.BoxGeometry(2.2, 2.2, 0.1);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.2 });
  const frame = new THREE.Mesh(frameGeo, frameMat);
  group.add(frame);

  const photoGeo = new THREE.PlaneGeometry(2, 2);
  const photoMat = new THREE.MeshBasicMaterial({ map: texture });
  const photo = new THREE.Mesh(photoGeo, photoMat);
  photo.position.z = 0.06;
  group.add(photo);

  return group as unknown as THREE.Mesh;
};

export const createDefaultPhoto = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 20;
    ctx.strokeRect(10, 10, 492, 492);
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 60px Cinzel, serif';
    ctx.textAlign = 'center';
    ctx.fillText('JOYEUX NOEL', 256, 256);
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return createPhotoFrame(texture);
};
