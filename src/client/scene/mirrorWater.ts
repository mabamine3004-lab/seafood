import {
  BackSide,
  Color,
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoColorSpace,
  PlaneGeometry,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
} from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export interface MirrorWaterOptions {
  isMobile: boolean;
  seaSurfaceColor: string;
  seaRefractionColor: string;
  seaCausticColor: string;
  reflectivity: number;
  flowSpeed: number;
  causticStrength: number;
}

export interface MirrorWaterController {
  readonly group: Group;
  readonly reflector: Reflector;
  readonly ceilingMesh: Mesh;
  readonly normalMap0: DataTexture;
  readonly normalMap1: DataTexture;
  update(
    elapsed: number,
    waterOpacity: number,
    underwaterCeilingOpacity: number,
    waterY: number,
    waterZ?: number,
  ): void;
  dispose(): void;
}

/**
 * Generates a seamless tileable tangent-space wave normal map in memory
 * (zero network requests, NoColorSpace).
 */
export function createProceduralWaveNormalMap(size = 128, phaseOffset = 0): DataTexture {
  const data = new Uint8Array(size * size * 4);
  const twoPi = Math.PI * 2;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;

      // Sum of tileable integer harmonics for smooth Atlantic swell ripples
      const dx =
        Math.cos(twoPi * (u * 2 + v * 1) + phaseOffset) * 0.18 +
        Math.cos(twoPi * (u * 5 - v * 3) + phaseOffset * 1.3) * 0.1 +
        Math.cos(twoPi * (u * 8 + v * 7) - phaseOffset * 0.7) * 0.05;
      const dy =
        Math.sin(twoPi * (u * 1 + v * 3) + phaseOffset * 0.9) * 0.18 +
        Math.sin(twoPi * (u * 4 + v * 5) - phaseOffset * 1.1) * 0.1 +
        Math.sin(twoPi * (u * 7 - v * 6) + phaseOffset * 1.5) * 0.05;

      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      data[idx + 0] = Math.round(((nx * invLen) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny * invLen) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz * invLen) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const MIRROR_WATER_VERTEX = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec2 vPlaneUv;
varying vec3 vWorldPos;

#include <common>
#include <logdepthbuf_pars_vertex>

void main() {
  vUv = textureMatrix * vec4(position, 1.0);
  vPlaneUv = uv;
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
  #include <logdepthbuf_vertex>
}
`;

const MIRROR_WATER_FRAGMENT = /* glsl */ `
uniform vec3 color;
uniform sampler2D tDiffuse;
uniform sampler2D tNormalMap0;
uniform sampler2D tNormalMap1;
uniform vec3 uRefractionColor;
uniform vec2 uFlowDirection;
uniform float uTime;
uniform float uFlowSpeed;
uniform float uReflectivity;
uniform float uOpacity;

varying vec4 vUv;
varying vec2 vPlaneUv;
varying vec3 vWorldPos;

#include <logdepthbuf_pars_fragment>

void main() {
  #include <logdepthbuf_fragment>

  vec2 uv0 = vPlaneUv * 4.5 + uFlowDirection * (uTime * uFlowSpeed);
  vec2 uv1 = vPlaneUv * 7.0 - vec2(uFlowDirection.y, -uFlowDirection.x) * (uTime * uFlowSpeed * 0.72);

  vec3 n0 = texture2D(tNormalMap0, uv0).xyz * 2.0 - 1.0;
  vec3 n1 = texture2D(tNormalMap1, uv1).xyz * 2.0 - 1.0;
  vec3 rippleNormal = normalize(vec3(n0.xy + n1.xy, 1.8));

  vec4 projUv = vUv;
  projUv.xy += rippleNormal.xy * 0.085 * max(projUv.w, 0.001);
  vec4 reflected = texture2DProj(tDiffuse, projUv);

  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 worldNormal = normalize(vec3(rippleNormal.x * 0.35, 1.0, rippleNormal.y * 0.35));
  float fresnel = pow(1.0 - clamp(dot(viewDir, worldNormal), 0.0, 1.0), 3.0);

  vec3 waterBase = mix(color, uRefractionColor, clamp(fresnel * 0.75, 0.0, 1.0));
  float reflMix = clamp(uReflectivity * (0.45 + 0.55 * fresnel), 0.0, 0.92);
  vec3 finalColor = mix(waterBase, reflected.rgb, reflMix);

  float edgeX = smoothstep(0.0, 0.22, vPlaneUv.x) * (1.0 - smoothstep(0.78, 1.0, vPlaneUv.x));
  float edgeY = smoothstep(0.0, 0.24, vPlaneUv.y) * (1.0 - smoothstep(0.55, 1.0, vPlaneUv.y));
  float alpha = edgeX * edgeY * uOpacity;

  gl_FragColor = vec4(finalColor, alpha);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const UNDERWATER_CEILING_VERTEX = /* glsl */ `
varying vec2 vPlaneUv;

void main() {
  vPlaneUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const UNDERWATER_CEILING_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform float uCausticStrength;
uniform vec3 uCausticColor;
varying vec2 vPlaneUv;

void main() {
  vec2 p = vPlaneUv * 9.0;
  float waveA = sin(p.x * 1.4 + uTime * 1.1 + cos(p.y * 1.2 - uTime * 0.8));
  float waveB = cos(p.y * 1.7 - uTime * 0.9 + sin(p.x * 1.5 + uTime * 0.7));
  float caustic = smoothstep(0.35, 0.98, (waveA * 0.5 + waveB * 0.5) * 0.5 + 0.5);
  float edgeX = smoothstep(0.0, 0.25, vPlaneUv.x) * (1.0 - smoothstep(0.75, 1.0, vPlaneUv.x));
  float edgeY = smoothstep(0.0, 0.28, vPlaneUv.y) * (1.0 - smoothstep(0.72, 1.0, vPlaneUv.y));
  float alpha = edgeX * edgeY * (0.14 + uCausticStrength * 1.2 * caustic) * uOpacity;
  gl_FragColor = vec4(uCausticColor * (0.45 + 0.75 * caustic), alpha);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * Builds the planar Reflector + Water2-style flowing hero mirror water
 * and subtle downward-facing dive surface ceiling, replacing ocean-surface.glb.
 */
export function createMirrorWater(options: MirrorWaterOptions): MirrorWaterController {
  const group = new Group();
  const normalMap0 = createProceduralWaveNormalMap(128, 0.0);
  const normalMap1 = createProceduralWaveNormalMap(128, 1.7);

  const waterGeometry = new PlaneGeometry(14, 10);
  const texDim = options.isMobile ? 256 : 512;

  const waterShader = {
    name: 'SaltTideMirrorWaterShader',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      tNormalMap0: { value: null },
      tNormalMap1: { value: null },
      uRefractionColor: { value: new Color(options.seaRefractionColor) },
      uFlowDirection: { value: new Vector2(0.7, 0.35).normalize() },
      uTime: { value: 0 },
      uFlowSpeed: { value: options.flowSpeed },
      uReflectivity: { value: options.reflectivity },
      uOpacity: { value: 1 },
    },
    vertexShader: MIRROR_WATER_VERTEX,
    fragmentShader: MIRROR_WATER_FRAGMENT,
  };

  const reflector = new Reflector(waterGeometry, {
    color: options.seaSurfaceColor,
    textureWidth: texDim,
    textureHeight: texDim,
    clipBias: 0.003,
    multisample: 0,
    shader: waterShader,
  });
  reflector.rotation.x = -Math.PI / 2;

  const reflectorMat = reflector.material as ShaderMaterial;
  reflectorMat.transparent = true;
  reflectorMat.depthWrite = false;
  // Bind procedural normal textures after UniformsUtils.clone to avoid duplicate texture refs
  reflectorMat.uniforms.tNormalMap0.value = normalMap0;
  reflectorMat.uniforms.tNormalMap1.value = normalMap1;

  // Downward-facing underwater surface ceiling seen from below during the dive
  const ceilingGeometry = new PlaneGeometry(14, 10);
  const ceilingMaterial = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uCausticStrength: { value: options.causticStrength },
      uCausticColor: { value: new Color(options.seaCausticColor) },
    },
    vertexShader: UNDERWATER_CEILING_VERTEX,
    fragmentShader: UNDERWATER_CEILING_FRAGMENT,
    side: BackSide,
    transparent: true,
    depthWrite: false,
  });
  const ceilingMesh = new Mesh(ceilingGeometry, ceilingMaterial);
  ceilingMesh.rotation.x = -Math.PI / 2;
  ceilingMesh.position.y = -0.02;
  ceilingMesh.visible = false;

  group.add(reflector, ceilingMesh);

  let disposed = false;

  return {
    group,
    reflector,
    ceilingMesh,
    normalMap0,
    normalMap1,
    update(elapsed, waterOpacity, underwaterCeilingOpacity, waterY, waterZ = 0) {
      if (disposed) {
        return;
      }
      group.position.y = waterY;
      group.position.z = waterZ;
      const showReflector = waterOpacity > 0.005;
      const showCeiling = underwaterCeilingOpacity > 0.005;

      reflector.visible = showReflector;
      ceilingMesh.visible = showCeiling;
      group.visible = showReflector || showCeiling;

      reflectorMat.uniforms.uTime.value = elapsed;
      reflectorMat.uniforms.uOpacity.value = waterOpacity;
      ceilingMaterial.uniforms.uTime.value = elapsed;
      ceilingMaterial.uniforms.uOpacity.value = underwaterCeilingOpacity;
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      reflector.dispose();
      waterGeometry.dispose();
      normalMap0.dispose();
      normalMap1.dispose();
      ceilingGeometry.dispose();
      ceilingMaterial.dispose();
    },
  };
}
