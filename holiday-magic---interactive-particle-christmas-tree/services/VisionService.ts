
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandData } from '../types';

export class VisionService {
  private handLandmarker: HandLandmarker | null = null;
  private video: HTMLVideoElement | null = null;

  async init(videoElement: HTMLVideoElement) {
    this.video = videoElement;
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
    );
    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
        delegate: "GPU"
      },
      runningMode: "VIDEO",
      numHands: 1
    });
  }

  process(): HandData | null {
    if (!this.handLandmarker || !this.video || this.video.readyState < 2) return null;

    const results = this.handLandmarker.detectForVideo(this.video, performance.now());
    if (!results.landmarks || results.landmarks.length === 0) return null;

    const landmarks = results.landmarks[0];
    
    // Hand centers for mapping
    const palmX = landmarks[9].x;
    const palmY = landmarks[9].y;

    // Gesture logic
    const wrist = landmarks[0];
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];

    // Distance helpers
    const dist = (p1: any, p2: any) => Math.hypot(p1.x - p2.x, p1.y - p2.y, p1.z - p2.z);
    
    const pinchDist = dist(thumbTip, indexTip);
    const avgTipDist = (dist(indexTip, wrist) + dist(middleTip, wrist) + dist(ringTip, wrist) + dist(pinkyTip, wrist)) / 4;

    return {
      palmX,
      palmY,
      isPinching: pinchDist < 0.05,
      isFist: avgTipDist < 0.25,
      isOpen: avgTipDist > 0.4
    };
  }
}
