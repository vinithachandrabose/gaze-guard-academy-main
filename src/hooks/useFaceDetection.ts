import { useState, useEffect, useRef, useCallback } from 'react';
import { FaceMesh } from '@mediapipe/face_mesh';
import { Camera } from '@mediapipe/camera_utils';
import { drawConnectors } from '@mediapipe/drawing_utils';

export interface FaceDetectionResult {
  isDetected: boolean;
  attentionScore: number;
  gazeStatus: 'focused' | 'distracted' | 'away';
  eyeOpenness: number;
  headPose: {
    yaw: number;
    pitch: number;
    roll: number;
  };
  confidence: number;
}

export const useFaceDetection = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [detectionResult, setDetectionResult] = useState<FaceDetectionResult>({
    isDetected: false,
    attentionScore: 0,
    gazeStatus: 'away',
    eyeOpenness: 0,
    headPose: { yaw: 0, pitch: 0, roll: 0 },
    confidence: 0
  });

  const faceMeshRef = useRef<FaceMesh | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize MediaPipe FaceMesh
  const initializeFaceMesh = useCallback(async () => {
    try {
      const faceMesh = new FaceMesh({
        locateFile: (file) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
        }
      });

      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      faceMesh.onResults((results) => {
        if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
          const landmarks = results.multiFaceLandmarks[0];
          const result = analyzeFaceLandmarks(landmarks);
          setDetectionResult(result);
        } else {
          setDetectionResult(prev => ({ ...prev, isDetected: false, gazeStatus: 'away' }));
        }
      });

      faceMeshRef.current = faceMesh;
      setIsInitialized(true);
    } catch (error) {
      console.error('Error initializing FaceMesh:', error);
    }
  }, []);

  // Analyze face landmarks to determine attention and gaze
  const analyzeFaceLandmarks = (landmarks: any): FaceDetectionResult => {
    // Eye landmarks (MediaPipe face mesh has 468 points)
    const leftEye = landmarks[33]; // Left eye center
    const rightEye = landmarks[263]; // Right eye center
    const leftEyeTop = landmarks[159]; // Left eye top
    const leftEyeBottom = landmarks[145]; // Left eye bottom
    const rightEyeTop = landmarks[386]; // Right eye top
    const rightEyeBottom = landmarks[374]; // Right eye bottom

    // Calculate eye openness
    const leftEyeOpenness = Math.abs(leftEyeTop.y - leftEyeBottom.y);
    const rightEyeOpenness = Math.abs(rightEyeTop.y - rightEyeBottom.y);
    const avgEyeOpenness = (leftEyeOpenness + rightEyeOpenness) / 2;

    // Head pose estimation using nose and eyes
    const nose = landmarks[1];
    const leftEyeOuter = landmarks[33];
    const rightEyeOuter = landmarks[263];
    
    // Calculate head pose (simplified)
    const headYaw = Math.atan2(rightEyeOuter.x - leftEyeOuter.x, rightEyeOuter.y - leftEyeOuter.y);
    const headPitch = Math.atan2(nose.y - (leftEye.y + rightEye.y) / 2, nose.x - (leftEye.x + rightEye.x) / 2);
    const headRoll = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);

    // Calculate attention score based on multiple factors
    let attentionScore = 100;

    // Penalize if eyes are too closed (more lenient)
    if (avgEyeOpenness < 0.015) {
      attentionScore -= 20; // Reduced penalty
    } else if (avgEyeOpenness < 0.025) {
      attentionScore -= 10; // Minor penalty
    }

    // Penalize extreme head poses (more lenient)
    const yawPenalty = Math.abs(headYaw) * 25; // Reduced from 50
    const pitchPenalty = Math.abs(headPitch) * 20; // Reduced from 40
    const rollPenalty = Math.abs(headRoll) * 15; // Reduced from 30
    
    attentionScore -= Math.min(yawPenalty + pitchPenalty + rollPenalty, 25); // Reduced from 40

    // Ensure score is between 0-100
    attentionScore = Math.max(0, Math.min(100, attentionScore));

    // Determine gaze status (more lenient thresholds)
    let gazeStatus: 'focused' | 'distracted' | 'away' = 'focused';
    if (attentionScore < 20) { // Reduced from 30
      gazeStatus = 'away';
    } else if (attentionScore < 50) { // Reduced from 70
      gazeStatus = 'distracted';
    }

    return {
      isDetected: true,
      attentionScore: Math.round(attentionScore),
      gazeStatus,
      eyeOpenness: avgEyeOpenness,
      headPose: {
        yaw: headYaw,
        pitch: headPitch,
        roll: headRoll
      },
      confidence: 0.8
    };
  };

  // Start camera and face detection
  const startDetection = useCallback(async () => {
    if (!faceMeshRef.current || !videoRef.current || !canvasRef.current) return;

    try {
      const camera = new Camera(videoRef.current, {
        onFrame: async () => {
          if (videoRef.current && faceMeshRef.current) {
            await faceMeshRef.current.send({ image: videoRef.current });
          }
        },
        width: 640,
        height: 480
      });

      cameraRef.current = camera;
      await camera.start();
    } catch (error) {
      console.error('Error starting camera:', error);
    }
  }, []);

  // Stop detection
  const stopDetection = useCallback(() => {
    if (cameraRef.current) {
      cameraRef.current.stop();
      cameraRef.current = null;
    }
    setDetectionResult({
      isDetected: false,
      attentionScore: 0,
      gazeStatus: 'away',
      eyeOpenness: 0,
      headPose: { yaw: 0, pitch: 0, roll: 0 },
      confidence: 0
    });
  }, []);

  // Initialize on mount
  useEffect(() => {
    initializeFaceMesh();
    return () => {
      stopDetection();
    };
  }, [initializeFaceMesh, stopDetection]);

  return {
    isInitialized,
    detectionResult,
    startDetection,
    stopDetection,
    videoRef,
    canvasRef
  };
};
