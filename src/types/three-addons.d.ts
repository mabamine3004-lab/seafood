import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

declare module 'three/addons/libs/meshopt_decoder.module.js' {
  export const MeshoptDecoder: Parameters<GLTFLoader['setMeshoptDecoder']>[0];
}
