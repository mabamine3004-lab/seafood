import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Accessor, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, dequantize, meshopt, prune, quantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_INPUT = resolve(__dirname, '../public/models/sea-bream.glb');
const DEFAULT_OUTPUT = resolve(__dirname, '../public/models/sea-bream-rigged.glb');

const SPINE_BONE_COUNT = 12;
const SIGMA_BONES = 1.35;
const SWIM_DURATION_SEC = 1.4;
const SWIM_FPS = 30;

/** Creates a NodeIO instance wired with all glTF extensions and Meshopt codecs. */
async function createNodeIO() {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });
}

function transformPoint(wm, x, y, z) {
  return [
    wm[0] * x + wm[4] * y + wm[8] * z + wm[12],
    wm[1] * x + wm[5] * y + wm[9] * z + wm[13],
    wm[2] * x + wm[6] * y + wm[10] * z + wm[14],
  ];
}

function transformNormal(wm, nx, ny, nz) {
  const x = wm[0] * nx + wm[4] * ny + wm[8] * nz;
  const y = wm[1] * nx + wm[5] * ny + wm[9] * nz;
  const z = wm[2] * nx + wm[6] * ny + wm[10] * nz;
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

/**
 * Loads the source Meshy GLB, dequantizes attributes, bakes node transforms
 * into model-space meters, and resets the mesh node to identity TRS.
 */
async function loadAndDequantizeFish(io, inputPath) {
  const doc = await io.read(inputPath);
  await doc.transform(dequantize());

  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  const meshNode = root.listNodes().find((n) => n.getMesh() !== null);
  if (!scene || !meshNode) {
    throw new Error('Expected a scene and mesh node in source fish GLB.');
  }
  const mesh = meshNode.getMesh();
  const prim = mesh.listPrimitives()[0];
  if (!prim) {
    throw new Error('Expected at least one primitive on source fish mesh.');
  }

  const wm = meshNode.getWorldMatrix();
  const posAttr = prim.getAttribute('POSITION');
  const normAttr = prim.getAttribute('NORMAL');
  if (!posAttr) {
    throw new Error('Source fish mesh is missing POSITION attribute.');
  }

  const p = [0, 0, 0];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < posAttr.getCount(); i++) {
    posAttr.getElement(i, p);
    const baked = transformPoint(wm, p[0], p[1], p[2]);
    posAttr.setElement(i, baked);
    minX = Math.min(minX, baked[0]);
    maxX = Math.max(maxX, baked[0]);
    minY = Math.min(minY, baked[1]);
    maxY = Math.max(maxY, baked[1]);
    minZ = Math.min(minZ, baked[2]);
    maxZ = Math.max(maxZ, baked[2]);
  }

  if (normAttr) {
    const n = [0, 0, 0];
    for (let i = 0; i < normAttr.getCount(); i++) {
      normAttr.getElement(i, n);
      normAttr.setElement(i, transformNormal(wm, n[0], n[1], n[2]));
    }
  }

  meshNode.setTranslation([0, 0, 0]);
  meshNode.setRotation([0, 0, 0, 1]);
  meshNode.setScale([1, 1, 1]);
  meshNode.setName('SeaBreamMesh');

  return {
    doc,
    scene,
    meshNode,
    mesh,
    prim,
    bounds: { minX, maxX, minY, maxY, minZ, maxZ },
  };
}

function classifyVertexRegion(x, y, z) {
  const absX = Math.abs(x);

  // Compact eye regions near snout sides
  if (z >= 0.135 && z <= 0.185 && y >= 0.102 && y <= 0.145 && absX >= 0.024) {
    return 'eye';
  }

  // Forked tail fin
  if (z <= -0.155) {
    return 'tailFin';
  }

  // Dorsal crest fin
  if (z >= -0.115 && z <= 0.075 && y >= 0.158 && absX <= 0.011) {
    return 'dorsalFin';
  }

  // Ventral / anal fins
  if (z >= -0.115 && z <= 0.065 && y <= 0.025 && absX <= 0.011) {
    return 'ventralFin';
  }

  // Pectoral side flares
  if (z >= -0.008 && z <= 0.095 && y >= 0.074 && y <= 0.105 && absX >= 0.041) {
    return x >= 0 ? 'pectoralL' : 'pectoralR';
  }

  return 'body';
}

/**
 * Partitions triangles into SeaBreamBody, SeaBreamFins, and SeaBreamEyes
 * primitives on the single Mesh while sharing vertex attributes and WebP textures.
 */
function partitionFishMaterials(doc, mesh, prim) {
  const posAttr = prim.getAttribute('POSITION');
  const normAttr = prim.getAttribute('NORMAL');
  const uvAttr = prim.getAttribute('TEXCOORD_0');
  const idxAttr = prim.getIndices();
  const baseMat = prim.getMaterial();
  if (!idxAttr || !baseMat) {
    throw new Error('Source primitive must be indexed and have a material.');
  }

  const vertexRegions = new Array(posAttr.getCount());
  const p = [0, 0, 0];
  for (let i = 0; i < posAttr.getCount(); i++) {
    posAttr.getElement(i, p);
    vertexRegions[i] = classifyVertexRegion(p[0], p[1], p[2]);
  }

  const rawIndices = idxAttr.getArray();
  const bodyIndices = [];
  const finIndices = [];
  const eyeIndices = [];

  for (let t = 0; t < rawIndices.length; t += 3) {
    const a = rawIndices[t];
    const b = rawIndices[t + 1];
    const c = rawIndices[t + 2];
    const rA = vertexRegions[a];
    const rB = vertexRegions[b];
    const rC = vertexRegions[c];

    const eyeCount = (rA === 'eye' ? 1 : 0) + (rB === 'eye' ? 1 : 0) + (rC === 'eye' ? 1 : 0);
    const finCount =
      (rA !== 'body' && rA !== 'eye' ? 1 : 0) +
      (rB !== 'body' && rB !== 'eye' ? 1 : 0) +
      (rC !== 'body' && rC !== 'eye' ? 1 : 0);

    if (eyeCount >= 2) {
      eyeIndices.push(a, b, c);
    } else if (finCount >= 2) {
      finIndices.push(a, b, c);
    } else {
      bodyIndices.push(a, b, c);
    }
  }

  baseMat.setName('SeaBreamBody');
  const finMat = baseMat.clone().setName('SeaBreamFins');
  const eyeMat = baseMat.clone().setName('SeaBreamEyes');
  finMat.setRoughnessFactor(0.22);
  eyeMat.setRoughnessFactor(0.15);

  const buffer = doc.getRoot().listBuffers()[0];
  const makePrim = (indicesArr, material, name) => {
    const newPrim = doc.createPrimitive();
    newPrim.setAttribute('POSITION', posAttr);
    if (normAttr) newPrim.setAttribute('NORMAL', normAttr);
    if (uvAttr) newPrim.setAttribute('TEXCOORD_0', uvAttr);
    const acc = doc
      .createAccessor(name, buffer)
      .setType(Accessor.Type.SCALAR)
      .setArray(new Uint16Array(indicesArr));
    newPrim.setIndices(acc);
    newPrim.setMaterial(material);
    return newPrim;
  };

  mesh.removePrimitive(prim);
  idxAttr.dispose();
  prim.dispose();

  const primitives = [makePrim(bodyIndices, baseMat, 'BodyIndices')];
  if (finIndices.length > 0) {
    primitives.push(makePrim(finIndices, finMat, 'FinIndices'));
  }
  if (eyeIndices.length > 0) {
    primitives.push(makePrim(eyeIndices, eyeMat, 'EyeIndices'));
  }
  for (const created of primitives) {
    mesh.addPrimitive(created);
  }

  return {
    vertexRegions,
    primitives,
    counts: {
      bodyTriangles: bodyIndices.length / 3,
      finTriangles: finIndices.length / 3,
      eyeTriangles: eyeIndices.length / 3,
    },
  };
}

function computeSpineCenterY(posAttr, z) {
  const p = [0, 0, 0];
  let sumY = 0;
  let count = 0;
  for (let i = 0; i < posAttr.getCount(); i++) {
    posAttr.getElement(i, p);
    if (Math.abs(p[2] - z) <= 0.025) {
      sumY += p[1];
      count++;
    }
  }
  return count > 0 ? sumY / count : 0.095;
}

/**
 * Builds FishRoot -> Spine_00..Spine_11 (head to tail fork) plus optional
 * pectoral and dorsal fin flutter bones when cleanly isolated.
 */
function buildSpineRig(doc, scene, meshNode, posAttr, vertexRegions) {
  const fishRoot = doc.createNode('FishRoot');
  scene.addChild(fishRoot);

  const zStart = 0.205;
  const zEnd = -0.215;
  const spineJoints = [];
  const worldPositions = [];

  for (let k = 0; k < SPINE_BONE_COUNT; k++) {
    const t = k / (SPINE_BONE_COUNT - 1);
    const z = zStart + (zEnd - zStart) * t;
    const y = computeSpineCenterY(posAttr, z);
    const jointName = `Spine_${String(k).padStart(2, '0')}`;
    const node = doc.createNode(jointName);

    if (k === 0) {
      node.setTranslation([0, y, z]);
      fishRoot.addChild(node);
    } else {
      const prev = worldPositions[k - 1];
      node.setTranslation([0, y - prev[1], z - prev[2]]);
      spineJoints[k - 1].addChild(node);
    }

    spineJoints.push(node);
    worldPositions.push([0, y, z]);
  }

  // Evaluate fin isolation coherence for optional flutter bones
  const pecLCount = vertexRegions.filter((r) => r === 'pectoralL').length;
  const pecRCount = vertexRegions.filter((r) => r === 'pectoralR').length;
  const dorsalCount = vertexRegions.filter((r) => r === 'dorsalFin').length;

  const joints = [...spineJoints];
  const finIndices = { pectoralL: -1, pectoralR: -1, dorsalFin: -1 };

  if (pecLCount >= 12 && pecRCount >= 12) {
    const parentPos = worldPositions[3];
    const pecLWorld = [0.042, 0.088, 0.065];
    const pecLNode = doc
      .createNode('Fin_Pectoral_L')
      .setTranslation([
        pecLWorld[0] - parentPos[0],
        pecLWorld[1] - parentPos[1],
        pecLWorld[2] - parentPos[2],
      ]);
    spineJoints[3].addChild(pecLNode);
    finIndices.pectoralL = joints.length;
    joints.push(pecLNode);
    worldPositions.push(pecLWorld);

    const pecRWorld = [-0.042, 0.088, 0.065];
    const pecRNode = doc
      .createNode('Fin_Pectoral_R')
      .setTranslation([
        pecRWorld[0] - parentPos[0],
        pecRWorld[1] - parentPos[1],
        pecRWorld[2] - parentPos[2],
      ]);
    spineJoints[3].addChild(pecRNode);
    finIndices.pectoralR = joints.length;
    joints.push(pecRNode);
    worldPositions.push(pecRWorld);
  }

  if (dorsalCount >= 12) {
    const parentPos = worldPositions[5];
    const dorsalWorld = [0, 0.165, -0.02];
    const dorsalNode = doc
      .createNode('Fin_Dorsal')
      .setTranslation([
        dorsalWorld[0] - parentPos[0],
        dorsalWorld[1] - parentPos[1],
        dorsalWorld[2] - parentPos[2],
      ]);
    spineJoints[5].addChild(dorsalNode);
    finIndices.dorsalFin = joints.length;
    joints.push(dorsalNode);
    worldPositions.push(dorsalWorld);
  }

  const skin = doc.createSkin('SeaBreamSkin');
  for (const joint of joints) {
    skin.addJoint(joint);
  }
  skin.setSkeleton(fishRoot);

  // Column-major 4x4 inverseBindMatrices for pure-translation joints
  const ibmArray = new Float32Array(joints.length * 16);
  for (let j = 0; j < joints.length; j++) {
    const offset = j * 16;
    const [wx, wy, wz] = worldPositions[j];
    ibmArray[offset + 0] = 1;
    ibmArray[offset + 5] = 1;
    ibmArray[offset + 10] = 1;
    ibmArray[offset + 15] = 1;
    ibmArray[offset + 12] = -wx;
    ibmArray[offset + 13] = -wy;
    ibmArray[offset + 14] = -wz;
  }

  const buffer = doc.getRoot().listBuffers()[0];
  const ibmAccessor = doc
    .createAccessor('InverseBindMatrices', buffer)
    .setType(Accessor.Type.MAT4)
    .setArray(ibmArray);
  skin.setInverseBindMatrices(ibmAccessor);
  meshNode.setSkin(skin);

  return {
    fishRoot,
    spineJoints,
    joints,
    worldPositions,
    finIndices,
    zStart,
    zEnd,
  };
}

/**
 * Computes smooth Gaussian 4-bone spine weights (head nearly rigid, tail looser)
 * and writes normalized JOINTS_0 / WEIGHTS_0 onto every mesh primitive.
 */
function assignSkinWeights(doc, primitives, rigInfo, vertexRegions) {
  const posAttr = primitives[0].getAttribute('POSITION');
  const vertCount = posAttr.getCount();
  const jointsData = new Uint8Array(vertCount * 4);
  const weightsData = new Float32Array(vertCount * 4);
  const { zStart, zEnd, finIndices } = rigInfo;

  const p = [0, 0, 0];
  for (let v = 0; v < vertCount; v++) {
    posAttr.getElement(v, p);
    const z = p[2];
    const s = Math.min(1, Math.max(0, (zStart - z) / (zStart - zEnd)));
    const boneCoord = s * (SPINE_BONE_COUNT - 1);

    // Head bones stay tightly anchored; tail bones spread slightly looser
    const sigma = SIGMA_BONES * (0.72 + 0.52 * s);
    const candidates = [];
    for (let k = 0; k < SPINE_BONE_COUNT; k++) {
      const dist = k - boneCoord;
      const w = Math.exp(-0.5 * (dist * dist) / (sigma * sigma));
      candidates.push({ joint: k, weight: w });
    }

    candidates.sort((a, b) => b.weight - a.weight);
    const top4 = candidates.slice(0, 4);

    // Rigidify very tip of snout onto Spine_00
    if (s < 0.06) {
      top4[0] = { joint: 0, weight: 0.92 };
      top4[1] = { joint: 1, weight: 0.08 };
      top4[2] = { joint: 2, weight: 0 };
      top4[3] = { joint: 3, weight: 0 };
    }

    const region = vertexRegions[v];
    const finJoint =
      region === 'pectoralL'
        ? finIndices.pectoralL
        : region === 'pectoralR'
          ? finIndices.pectoralR
          : region === 'dorsalFin'
            ? finIndices.dorsalFin
            : -1;

    if (finJoint >= 0) {
      // Smooth 70% fin flutter bone + 30% spine blend
      const spineSum = top4[0].weight + top4[1].weight + top4[2].weight || 1;
      const j0 = finJoint;
      const w0 = 0.7;
      const j1 = top4[0].joint;
      const w1 = (top4[0].weight / spineSum) * 0.3;
      const j2 = top4[1].joint;
      const w2 = (top4[1].weight / spineSum) * 0.3;
      const j3 = top4[2].joint;
      const w3 = (top4[2].weight / spineSum) * 0.3;
      top4[0] = { joint: j0, weight: w0 };
      top4[1] = { joint: j1, weight: w1 };
      top4[2] = { joint: j2, weight: w2 };
      top4[3] = { joint: j3, weight: w3 };
    }

    let sum = 0;
    for (let i = 0; i < 4; i++) {
      sum += top4[i].weight;
    }
    const invSum = sum > 0 ? 1 / sum : 1;

    for (let i = 0; i < 4; i++) {
      jointsData[v * 4 + i] = top4[i].joint;
      weightsData[v * 4 + i] = top4[i].weight * invSum;
    }
  }

  const buffer = doc.getRoot().listBuffers()[0];
  const jointsAttr = doc
    .createAccessor('SkinJoints', buffer)
    .setType(Accessor.Type.VEC4)
    .setArray(jointsData);
  const weightsAttr = doc
    .createAccessor('SkinWeights', buffer)
    .setType(Accessor.Type.VEC4)
    .setArray(weightsData);

  for (const prim of primitives) {
    prim.setAttribute('JOINTS_0', jointsAttr);
    prim.setAttribute('WEIGHTS_0', weightsAttr);
  }
}

function eulerAxisQuat(axis, angleRad) {
  const half = angleRad * 0.5;
  const s = Math.sin(half);
  const c = Math.cos(half);
  if (axis === 'x') return [s, 0, 0, c];
  if (axis === 'y') return [0, s, 0, c];
  return [0, 0, s, c];
}

/**
 * Bakes a seamless looping 1.4 s Swim AnimationClip (43 keyframes at 30 fps)
 * with a travelling sinusoidal wave along the 12-bone spine and subtle fin flutter.
 */
function bakeSwimClip(doc, rigInfo, durationSec = SWIM_DURATION_SEC, fps = SWIM_FPS) {
  const frameCount = Math.round(durationSec * fps); // 42 intervals -> 43 keyframes
  const times = new Float32Array(frameCount + 1);
  for (let i = 0; i <= frameCount; i++) {
    times[i] = (i / frameCount) * durationSec;
  }

  const buffer = doc.getRoot().listBuffers()[0];
  const timeAccessor = doc
    .createAccessor('SwimTimes', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(times);

  const animation = doc.createAnimation('Swim');

  const addRotationTrack = (node, name, sampleFn) => {
    const quats = new Float32Array((frameCount + 1) * 4);
    for (let i = 0; i < frameCount; i++) {
      const phaseProgress = i / frameCount; // [0, 1)
      const q = sampleFn(phaseProgress);
      quats[i * 4 + 0] = q[0];
      quats[i * 4 + 1] = q[1];
      quats[i * 4 + 2] = q[2];
      quats[i * 4 + 3] = q[3];
    }
    // Exact frame 0 match at t = durationSec for seamless LoopRepeat
    quats[frameCount * 4 + 0] = quats[0];
    quats[frameCount * 4 + 1] = quats[1];
    quats[frameCount * 4 + 2] = quats[2];
    quats[frameCount * 4 + 3] = quats[3];

    const outAccessor = doc
      .createAccessor(name, buffer)
      .setType(Accessor.Type.VEC4)
      .setArray(quats);
    const sampler = doc
      .createAnimationSampler()
      .setInput(timeAccessor)
      .setOutput(outAccessor)
      .setInterpolation('LINEAR');
    const channel = doc
      .createAnimationChannel()
      .setTargetNode(node)
      .setTargetPath('rotation')
      .setSampler(sampler);
    animation.addSampler(sampler);
    animation.addChannel(channel);
  };

  for (let k = 0; k < rigInfo.spineJoints.length; k++) {
    const tNorm = k / (rigInfo.spineJoints.length - 1);
    const amp = 0.012 + (0.18 - 0.012) * Math.pow(tNorm, 1.65);
    addRotationTrack(rigInfo.spineJoints[k], `Spine_${String(k).padStart(2, '0')}_Rot`, (u) => {
      const phi = Math.PI * 2 * u - k * 0.42;
      return eulerAxisQuat('y', Math.sin(phi) * amp);
    });
  }

  const { finIndices, joints } = rigInfo;
  if (finIndices.pectoralL >= 0) {
    addRotationTrack(joints[finIndices.pectoralL], 'Fin_Pectoral_L_Rot', (u) => {
      const angle = Math.sin(Math.PI * 2 * u + 0.8) * 0.087; // ~5 deg
      return eulerAxisQuat('z', angle);
    });
  }
  if (finIndices.pectoralR >= 0) {
    addRotationTrack(joints[finIndices.pectoralR], 'Fin_Pectoral_R_Rot', (u) => {
      const angle = -Math.sin(Math.PI * 2 * u + 0.8) * 0.087; // ~5 deg mirrored
      return eulerAxisQuat('z', angle);
    });
  }
  if (finIndices.dorsalFin >= 0) {
    addRotationTrack(joints[finIndices.dorsalFin], 'Fin_Dorsal_Rot', (u) => {
      const angle = Math.sin(Math.PI * 2 * u - 1.1) * 0.061; // ~3.5 deg
      return eulerAxisQuat('z', angle);
    });
  }

  return { animation, keyframeCount: frameCount + 1, durationSec };
}

/** Verifies skinning attribute bounds, weight sums, inverseBindMatrices, and Swim clip. */
async function verifyRiggedGlb(io, outputPath) {
  const doc = await io.read(outputPath);
  await doc.transform(dequantize());
  const root = doc.getRoot();
  const skins = root.listSkins();
  if (skins.length !== 1) {
    throw new Error(`Expected 1 skin, found ${skins.length}`);
  }
  const skin = skins[0];
  const joints = skin.listJoints();
  if (joints.length < 10 || joints.length > 16) {
    throw new Error(`Unexpected joint count: ${joints.length}`);
  }

  const ibm = skin.getInverseBindMatrices();
  const ibmArr = ibm?.getArray();
  if (!ibmArr || ibmArr.length !== joints.length * 16) {
    throw new Error(`Expected ${joints.length * 16} inverseBindMatrix floats, got ${ibmArr?.length}`);
  }
  for (let i = 0; i < ibmArr.length; i++) {
    if (!Number.isFinite(ibmArr[i])) {
      throw new Error(`Non-finite value in inverseBindMatrices at index ${i}`);
    }
  }

  const meshes = root.listMeshes();
  let totalTriangles = 0;
  for (const prim of meshes[0].listPrimitives()) {
    const jAttr = prim.getAttribute('JOINTS_0');
    const wAttr = prim.getAttribute('WEIGHTS_0');
    const idx = prim.getIndices();
    if (!jAttr || !wAttr || !idx) {
      throw new Error('Primitive missing JOINTS_0, WEIGHTS_0, or indices');
    }
    totalTriangles += idx.getCount() / 3;
    const jEl = [0, 0, 0, 0];
    const wEl = [0, 0, 0, 0];
    for (let v = 0; v < jAttr.getCount(); v++) {
      jAttr.getElement(v, jEl);
      wAttr.getElement(v, wEl);
      let wSum = 0;
      for (let k = 0; k < 4; k++) {
        if (jEl[k] < 0 || jEl[k] >= joints.length) {
          throw new Error(`Out-of-range joint index ${jEl[k]} at vertex ${v}`);
        }
        wSum += wEl[k];
      }
      if (Math.abs(wSum - 1) > 1e-2) {
        throw new Error(`Unnormalized weights sum=${wSum} at vertex ${v}`);
      }
    }
  }

  const anims = root.listAnimations();
  if (anims.length !== 1 || anims[0].getName() !== 'Swim') {
    throw new Error(`Expected single Swim animation, got ${anims.map((a) => a.getName()).join(',')}`);
  }
  const channels = anims[0].listChannels();
  if (channels.length !== joints.length) {
    throw new Error(`Expected ${joints.length} animation channels, got ${channels.length}`);
  }

  let clipDuration = 0;
  for (const ch of channels) {
    const sampler = ch.getSampler();
    const input = sampler?.getInput();
    const output = sampler?.getOutput();
    if (!input || !output || input.getCount() < 2) {
      throw new Error(`Invalid sampler on channel ${ch.getName()}`);
    }
    const times = input.getArray();
    clipDuration = Math.max(clipDuration, times[times.length - 1]);
    const q0 = [0, 0, 0, 0];
    const qN = [0, 0, 0, 0];
    output.getElement(0, q0);
    output.getElement(output.getCount() - 1, qN);
    for (let c = 0; c < 4; c++) {
      if (Math.abs(q0[c] - qN[c]) > 1e-3) {
        throw new Error(`Loop mismatch on ${ch.getName()} component ${c}: ${q0[c]} vs ${qN[c]}`);
      }
    }
  }

  return {
    jointCount: joints.length,
    totalTriangles,
    primitives: meshes[0].listPrimitives().length,
    clipName: anims[0].getName(),
    clipDuration: Number(clipDuration.toFixed(3)),
    channels: channels.length,
  };
}

async function main() {
  const verifyOnly = process.argv.includes('--verify');
  const io = await createNodeIO();

  if (!verifyOnly) {
    const { doc, scene, meshNode, mesh, prim, bounds } = await loadAndDequantizeFish(
      io,
      DEFAULT_INPUT,
    );
    const { vertexRegions, primitives, counts } = partitionFishMaterials(doc, mesh, prim);
    const rigInfo = buildSpineRig(
      doc,
      scene,
      meshNode,
      primitives[0].getAttribute('POSITION'),
      vertexRegions,
    );
    assignSkinWeights(doc, primitives, rigInfo, vertexRegions);
    const clipStats = bakeSwimClip(doc, rigInfo);

    await doc.transform(
      prune(),
      dedup(),
      quantize({ normalizeWeights: true }),
      meshopt({ encoder: MeshoptEncoder, level: 'high' }),
    );
    await io.write(DEFAULT_OUTPUT, doc);

    console.log('Rigged fish written:', DEFAULT_OUTPUT);
    console.log('Bounds (m):', bounds);
    console.log('Material triangle split:', counts);
    console.log('Joints created:', rigInfo.joints.length, 'Fin indices:', rigInfo.finIndices);
    console.log('Baked clip:', clipStats.animation.getName(), clipStats.durationSec, 's', clipStats.keyframeCount, 'keys');
  }

  const stats = await verifyRiggedGlb(io, DEFAULT_OUTPUT);
  console.log('Verification passed:', stats);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
