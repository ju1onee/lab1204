import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { mediaRoot } from '../data/assets';

export type FacePoint = { x: number; y: number };
export type FacePose = { eyes: FacePoint; nose: FacePoint; width: number; height: number; angle: number };
export async function createTracker(mode: 'VIDEO' | 'IMAGE'): Promise<FaceLandmarker> {
  const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(mediaRoot + 'vision');
  return FaceLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: mediaRoot + 'vision/face_landmarker.task', delegate: 'CPU' },
    runningMode: mode,
    numFaces: 1,
  });
}

export function facePose(points: NormalizedLandmark[], project: (point: FacePoint) => FacePoint): FacePose {
  const inner = project(points[33]);
  const outer = project(points[263]);
  const left = project(points[234]);
  const right = project(points[454]);
  const top = project(points[10]);
  const chin = project(points[152]);
  return {
    eyes: { x: (inner.x + outer.x) / 2, y: (inner.y + outer.y) / 2 },
    nose: project(points[1]),
    width: Math.hypot(right.x - left.x, right.y - left.y),
    height: Math.hypot(chin.x - top.x, chin.y - top.y),
    angle: Math.atan2(outer.y - inner.y, outer.x - inner.x),
  };
}
