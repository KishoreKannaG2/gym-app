import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createStatueTextures } from '../utils/statueTextures';

type GazeMode = 'crimson' | 'blue';

function makeSpike(
  radius: number,
  height: number,
  material: THREE.Material,
  flattenZ = 0.42
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(radius, height, 4);
  geo.rotateY(Math.PI / 4);
  geo.scale(1, 1, flattenZ);
  geo.translate(0, height / 2, 0);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createSculptedFaceGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.46, 56, 56);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);

    // Base gaunt head proportions
    let x = v.x * 0.84;
    let y = v.y * 1.18;
    let z = v.z * 0.92;

    if (z > 0) {
      // Narrow lower jaw and chin for the skeletal gaunt look
      if (y < 0) {
        const t = Math.min(1, -y / 0.54);
        x *= 1 - t * 0.31;
        z *= 1 - t * 0.08;
        // Chin protrusion slightly forward
        const chin = Math.exp(-Math.pow((y + 0.46) / 0.14, 2)) * Math.exp(-Math.pow(x / 0.18, 2));
        z += chin * 0.08;
      }

      // Flatten forehead plane
      if (y > 0.18) {
        z -= Math.min(0.06, (y - 0.18) * 0.18);
      }

      // Pronounced high cheekbones
      const cheekL = Math.exp(-Math.pow((x + 0.21) / 0.13, 2) - Math.pow((y - 0.01) / 0.09, 2));
      const cheekR = Math.exp(-Math.pow((x - 0.21) / 0.13, 2) - Math.pow((y - 0.01) / 0.09, 2));
      z += (cheekL + cheekR) * 0.075;

      // Gaunt sunken lower cheeks
      const hollowL = Math.exp(-Math.pow((x + 0.22) / 0.12, 2) - Math.pow((y + 0.16) / 0.11, 2));
      const hollowR = Math.exp(-Math.pow((x - 0.22) / 0.12, 2) - Math.pow((y + 0.16) / 0.11, 2));
      z -= (hollowL + hollowR) * 0.06;

      // Deep physical recessed eye sockets (tilted slightly upward inward)
      const eyeYL = 0.12 + (x + 0.145) * 0.16;
      const eyeYR = 0.12 - (x - 0.145) * 0.16;
      const sockL = Math.exp(-Math.pow((x + 0.145) / 0.098, 2) - Math.pow((y - eyeYL) / 0.062, 2));
      const sockR = Math.exp(-Math.pow((x - 0.145) / 0.098, 2) - Math.pow((y - eyeYR) / 0.062, 2));
      z -= Math.max(sockL, sockR) * 0.175;

      // Signature upturned gaunt brow ridges above sockets
      const browL = Math.exp(-Math.pow((x + 0.13) / 0.13, 2) - Math.pow((y - 0.23 - (x + 0.13) * 0.22) / 0.048, 2));
      const browR = Math.exp(-Math.pow((x - 0.13) / 0.13, 2) - Math.pow((y - 0.23 + (x - 0.13) * 0.22) / 0.048, 2));
      z += (browL + browR) * 0.072;

      // Deep recessed wide grinning mouth trench
      const smileCurve = -0.175 + Math.pow(x / 0.28, 2) * 0.115;
      const inSmileX = Math.exp(-Math.pow(x / 0.265, 4));
      const mouthTrench = inSmileX * Math.exp(-Math.pow((y - smileCurve) / 0.088, 2));
      z -= mouthTrench * 0.155;

      // Slight stretched cheek crease ridges framing the grin
      const upperLip = inSmileX * Math.exp(-Math.pow((y - (smileCurve + 0.092)) / 0.028, 2));
      const lowerLip = inSmileX * Math.exp(-Math.pow((y - (smileCurve - 0.095)) / 0.032, 2));
      z += (upperLip + lowerLip) * 0.048;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

function createDrapedLapGeometry(): THREE.BufferGeometry {
  // Draped cloth sweeping from waist/hips over both knees and straight down to the pedestal
  const segX = 48;
  const segY = 38;
  const geo = new THREE.PlaneGeometry(1.78, 1.85, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / 0.89; // -1 .. 1 across width
    const v = 1 - (pos.getY(i) + 0.925) / 1.85; // 0 (hips) .. 1 (bottom hem)

    let y: number;
    let z: number;
    let widthScale = 1.0;

    if (v < 0.44) {
      // Lap section sweeping forward to knees
      const t = v / 0.44;
      y = 0.88 - t * 0.14;
      z = 0.02 + Math.pow(t, 0.92) * 0.96;
      widthScale = 0.82 + t * 0.18;
    } else {
      // Hanging drapery plunging from knees to pedestal
      const t = (v - 0.44) / 0.56;
      y = 0.74 - t * 1.18;
      // Gentle forward curve over kneecaps then straight down
      z = 0.98 + Math.sin(t * Math.PI) * 0.09 - t * 0.04;
      widthScale = 1.0 + t * 0.09;
    }

    // Two distinct knee mounds under the cloth
    const kneeFactor = Math.exp(-Math.pow((v - 0.43) / 0.13, 2));
    const kneeL = Math.exp(-Math.pow((u + 0.52) / 0.34, 2));
    const kneeR = Math.exp(-Math.pow((u - 0.52) / 0.34, 2));
    const kneeBump = kneeFactor * (kneeL + kneeR) * 0.16;

    // Deep vertical cloth valley between the legs & side pleat folds
    const centerValley = -Math.exp(-Math.pow(u / 0.24, 2)) * (0.14 * Math.sin(v * Math.PI * 0.88));
    const pleats =
      Math.cos(u * Math.PI * 5.0) * 0.042 * Math.pow(Math.max(0, v - 0.18), 0.75) +
      Math.sin(u * Math.PI * 2.5 + 0.6) * 0.032 * v;

    // Wrap edges back neatly toward the throne seat
    const sideWrap = Math.pow(Math.abs(u), 3.4) * 0.52;
    const x = u * 0.78 * widthScale;

    pos.setXYZ(i, x, y + kneeBump * 0.25, z + kneeBump + centerValley + pleats - sideWrap);
  }

  geo.computeVertexNormals();
  return geo;
}

function createVeilSide(side: -1 | 1, material: THREE.Material): THREE.Mesh {
  const segU = 18;
  const segV = 28;
  const geo = new THREE.PlaneGeometry(0.56, 1.48, segU, segV);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + 0.28) / 0.56; // 0 (front face edge) .. 1 (back behind crown)
    const v = 1 - (pos.getY(i) + 0.74) / 1.48; // 0 (crown edge) .. 1 (draped onto shoulder)

    const angle = (0.34 + u * 1.15) * side;
    const radiusX = 0.41 + v * 0.22 + Math.pow(v, 2) * 0.08;
    const radiusZ = 0.44 + v * 0.14;

    const fold = Math.sin(u * Math.PI * 3.0) * 0.032 * (0.3 + v * 0.9);
    const x = Math.sin(angle) * (radiusX + fold) + side * (v * 0.05);
    const z = Math.cos(angle) * (radiusZ + fold) - 0.04;
    const y = 0.54 - v * 1.38;

    // Flare slightly outward right at the shoulders
    const shoulderFlare = Math.pow(Math.max(0, v - 0.65) / 0.35, 1.6) * 0.16;
    pos.setXYZ(i, x + side * shoulderFlare, y, z + shoulderFlare * 0.35);
  }

  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createArmAndHand(
  side: -1 | 1,
  robeMat: THREE.Material,
  stoneMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // Flowing sleeve curve from broad shoulder down to armrest front
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.76, 1.88, -0.08),
    new THREE.Vector3(side * 0.98, 1.44, 0.06),
    new THREE.Vector3(side * 1.01, 1.12, 0.46),
    new THREE.Vector3(side * 0.98, 1.04, 0.86),
  ]);
  const sleeveGeo = new THREE.TubeGeometry(curve, 22, 0.21, 14, false);
  // Subtle drapery flatten/taper near cuff
  const spos = sleeveGeo.attributes.position;
  const sv = new THREE.Vector3();
  for (let i = 0; i < spos.count; i++) {
    sv.fromBufferAttribute(spos, i);
    const fold = Math.sin(sv.z * 16 + sv.y * 12) * 0.015;
    spos.setXYZ(i, sv.x + fold * side, sv.y + fold * 0.6, sv.z);
  }
  sleeveGeo.computeVertexNormals();
  const sleeve = new THREE.Mesh(sleeveGeo, robeMat);
  sleeve.castShadow = true;
  sleeve.receiveShadow = true;
  group.add(sleeve);

  // Sculpted sleeve cuff lip
  const cuffGeo = new THREE.TorusGeometry(0.185, 0.042, 10, 18);
  const cuff = new THREE.Mesh(cuffGeo, robeMat);
  cuff.position.set(side * 0.98, 1.04, 0.86);
  cuff.rotation.x = 0.08;
  cuff.castShadow = true;
  group.add(cuff);

  // Articulated stone hand resting on the armrest front cap
  const hand = new THREE.Group();
  hand.position.set(side * 0.98, 1.01, 1.03);
  hand.rotation.set(0.18, -side * 0.08, 0);

  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.26), stoneMat);
  palm.castShadow = true;
  palm.receiveShadow = true;
  hand.add(palm);

  // 4 curled fingers gripping the front bevel of the armrest
  const fingerOffsets = [-0.084, -0.028, 0.028, 0.084];
  const fingerLengths = [0.15, 0.175, 0.165, 0.135];
  fingerOffsets.forEach((fx, idx) => {
    const fGroup = new THREE.Group();
    fGroup.position.set(fx, 0.01, 0.12);
    fGroup.rotation.x = 0.72;
    const seg1 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.024, fingerLengths[idx] * 0.52, 6, 8),
      stoneMat
    );
    seg1.rotation.x = Math.PI / 2;
    seg1.position.z = fingerLengths[idx] * 0.34;
    seg1.castShadow = true;
    fGroup.add(seg1);

    const seg2 = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.021, fingerLengths[idx] * 0.44, 6, 8),
      stoneMat
    );
    seg2.rotation.x = Math.PI / 2 + 0.58;
    seg2.position.set(0, -0.045, fingerLengths[idx] * 0.68);
    seg2.castShadow = true;
    fGroup.add(seg2);

    hand.add(fGroup);
  });

  // Thumb angled inward along the armrest
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.12, 6, 8), stoneMat);
  thumb.position.set(-side * 0.135, -0.015, 0.04);
  thumb.rotation.set(Math.PI / 2 + 0.25, 0, -side * 0.6);
  thumb.castShadow = true;
  hand.add(thumb);

  group.add(hand);
  return group;
}

export const StatueOfGod3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [gazeMode, setGazeMode] = useState<GazeMode>('crimson');
  const gazeModeRef = useRef<GazeMode>('crimson');

  useEffect(() => {
    gazeModeRef.current = gazeMode;
  }, [gazeMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Scene & camera setup tuned for an imposing low-angle seated figurine
    const scene = new THREE.Scene();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 60);
    camera.position.set(0, 2.05, 9.8);
    camera.lookAt(0, 1.82, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const textures = createStatueTextures();

    // Physically based weathered granite materials
    const robeMat = new THREE.MeshStandardMaterial({
      color: 0xaab7c4,
      map: textures.graniteMap,
      bumpMap: textures.graniteBump,
      bumpScale: 0.045,
      roughnessMap: textures.graniteRough,
      roughness: 0.86,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xb4c2d0,
      map: textures.graniteMap,
      bumpMap: textures.graniteBump,
      bumpScale: 0.04,
      roughnessMap: textures.graniteRough,
      roughness: 0.78,
      metalness: 0.12,
    });

    const throneMat = new THREE.MeshStandardMaterial({
      color: 0x8694a4,
      map: textures.throneMap,
      bumpMap: textures.throneBump,
      bumpScale: 0.055,
      roughness: 0.9,
      metalness: 0.06,
    });

    const faceMat = new THREE.MeshStandardMaterial({
      color: 0xc2cfdc,
      map: textures.faceMap,
      bumpMap: textures.graniteBump,
      bumpScale: 0.032,
      roughness: 0.74,
      metalness: 0.1,
    });

    const teethMat = new THREE.MeshStandardMaterial({
      color: 0xd5dee8,
      map: textures.graniteMap,
      roughness: 0.56,
      metalness: 0.12,
    });

    const voidMat = new THREE.MeshBasicMaterial({ color: 0x020407, side: THREE.DoubleSide });

    // Cinematic cold blue dungeon lighting + dynamic glowing eye bounce light
    const hemi = new THREE.HemisphereLight(0x7aa2d4, 0x161b26, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xc2dcff, 2.3);
    keyLight.position.set(2.8, 6.2, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -3;
    keyLight.shadow.camera.right = 3;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x52a8ff, 1.9);
    rimLight.position.set(-4.2, 4.4, -3.5);
    scene.add(rimLight);

    const fillRight = new THREE.DirectionalLight(0x7e8cff, 0.85);
    fillRight.position.set(4.5, 2.4, -1.8);
    scene.add(fillRight);

    const underFill = new THREE.DirectionalLight(0x3f75b5, 0.65);
    underFill.position.set(0, -1.5, 5.0);
    scene.add(underFill);

    const eyeLight = new THREE.PointLight(0xff2438, 2.1, 2.6, 2.0);
    eyeLight.position.set(0, 2.68, 0.78);
    scene.add(eyeLight);

    // Root turntable group (spins when dragged like a real 3D figurine!)
    const figurine = new THREE.Group();
    figurine.position.y = -0.15;
    scene.add(figurine);

    // --- 1. MONOLITHIC CARVED STONE THRONE ---
    const throneGroup = new THREE.Group();
    figurine.add(throneGroup);

    // Stepped stone pedestal dais
    const baseLower = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.24, 2.45), throneMat);
    baseLower.position.set(0, -0.34, 0.2);
    baseLower.receiveShadow = true;
    baseLower.castShadow = true;
    throneGroup.add(baseLower);

    const baseUpper = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.16, 2.24), stoneMat);
    baseUpper.position.set(0, -0.14, 0.16);
    baseUpper.receiveShadow = true;
    baseUpper.castShadow = true;
    throneGroup.add(baseUpper);

    // Seat block
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.86, 1.48), throneMat);
    seat.position.set(0, 0.37, 0.05);
    seat.castShadow = true;
    seat.receiveShadow = true;
    throneGroup.add(seat);

    // Tall monolithic carved backrest slab
    const backSlab = new THREE.Mesh(new THREE.BoxGeometry(2.14, 3.25, 0.36), throneMat);
    backSlab.position.set(0, 1.56, -0.62);
    backSlab.castShadow = true;
    backSlab.receiveShadow = true;
    throneGroup.add(backSlab);

    // Backrest top cornice & side pilasters
    const backCap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.48), stoneMat);
    backCap.position.set(0, 3.22, -0.62);
    backCap.castShadow = true;
    backCap.receiveShadow = true;
    throneGroup.add(backCap);

    [-1, 1].forEach((side) => {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.28, 0.44), stoneMat);
      pilaster.position.set(side * 1.02, 1.56, -0.58);
      pilaster.castShadow = true;
      pilaster.receiveShadow = true;
      throneGroup.add(pilaster);

      // Thick architectural armrests
      const armBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.04, 1.62), throneMat);
      armBase.position.set(side * 0.99, 0.44, 0.14);
      armBase.castShadow = true;
      armBase.receiveShadow = true;
      throneGroup.add(armBase);

      const armCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 1.72), stoneMat);
      armCap.position.set(side * 0.99, 0.97, 0.18);
      armCap.castShadow = true;
      armCap.receiveShadow = true;
      throneGroup.add(armCap);
    });

    // Huge carved circular throne halo backing behind head
    const throneHaloOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.135, 12, 42),
      stoneMat
    );
    throneHaloOuter.position.set(0, 2.52, -0.42);
    throneHaloOuter.scale.set(1, 1, 0.6);
    throneHaloOuter.castShadow = true;
    throneHaloOuter.receiveShadow = true;
    throneGroup.add(throneHaloOuter);

    const throneHaloInner = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.12, 0.12, 36),
      throneMat
    );
    throneHaloInner.rotation.x = Math.PI / 2;
    throneHaloInner.position.set(0, 2.52, -0.47);
    throneHaloInner.receiveShadow = true;
    throneGroup.add(throneHaloInner);

    // --- 2. SEATED BODY, DRAPED ROBES & HANDS ---
    const bodyGroup = new THREE.Group();
    figurine.add(bodyGroup);

    // Broad sculpted torso
    const torsoGeo = new THREE.CylinderGeometry(0.68, 0.56, 1.24, 24);
    torsoGeo.scale(1.12, 1, 0.68);
    const torso = new THREE.Mesh(torsoGeo, robeMat);
    torso.position.set(0, 1.48, -0.1);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyGroup.add(torso);

    // Iconic angular geometric carved chest collar / mantle facing +Z cleanly
    const collarGeo = new THREE.CylinderGeometry(
      0.42,
      0.86,
      0.56,
      20,
      1,
      true,
      -Math.PI * 0.62,
      Math.PI * 1.24
    );
    collarGeo.scale(1.14, 1, 0.74);
    const collar = new THREE.Mesh(collarGeo, stoneMat);
    collar.position.set(0, 1.88, -0.02);
    collar.castShadow = true;
    collar.receiveShadow = true;
    bodyGroup.add(collar);

    const shoulderMantle = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
      robeMat
    );
    shoulderMantle.scale.set(1.18, 0.52, 0.72);
    shoulderMantle.position.set(0, 1.82, -0.12);
    shoulderMantle.castShadow = true;
    shoulderMantle.receiveShadow = true;
    bodyGroup.add(shoulderMantle);

    // Stone neck rising cleanly inside the collar
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.48, 16), stoneMat);
    neck.position.set(0, 2.24, -0.04);
    neck.castShadow = true;
    neck.receiveShadow = true;
    bodyGroup.add(neck);

    // Flowing waist sash fold
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.085, 10, 24), robeMat);
    sash.rotation.x = Math.PI / 2 - 0.1;
    sash.scale.set(1.12, 0.72, 1);
    sash.position.set(0, 0.96, 0.01);
    sash.castShadow = true;
    bodyGroup.add(sash);

    // Draped sculpted lap cloth over knees down to pedestal
    const lapCloth = new THREE.Mesh(createDrapedLapGeometry(), robeMat);
    lapCloth.castShadow = true;
    lapCloth.receiveShadow = true;
    bodyGroup.add(lapCloth);

    // Subtle stone feet peeking out underneath hem
    [-1, 1].forEach((side) => {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.46), stoneMat);
      foot.position.set(side * 0.36, -0.01, 0.88);
      foot.rotation.y = side * 0.12;
      foot.castShadow = true;
      foot.receiveShadow = true;
      bodyGroup.add(foot);
    });

    // Both draped arms & curled 5-fingered stone hands on armrests
    bodyGroup.add(createArmAndHand(-1, robeMat, stoneMat));
    bodyGroup.add(createArmAndHand(1, robeMat, stoneMat));

    // --- 3. ARTICULATED HEAD, FACE, TEETH, CROWN & FLOATING HALO ---
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.6, 0.02);
    figurine.add(headGroup);

    // Sculpted gaunt face with recessed eye sockets & wide grin trench
    const face = new THREE.Mesh(createSculptedFaceGeometry(), faceMat);
    face.castShadow = true;
    face.receiveShadow = true;
    headGroup.add(face);

    // Carved angular granite nose
    const noseShape = new THREE.ConeGeometry(0.082, 0.24, 4);
    noseShape.rotateY(Math.PI / 4);
    noseShape.scale(0.85, 1, 1.05);
    const nose = new THREE.Mesh(noseShape, faceMat);
    nose.position.set(0, 0.02, 0.415);
    nose.rotation.x = 0.24;
    nose.castShadow = true;
    headGroup.add(nose);

    // Pitch-black recessed void backing behind eye sockets and mouth cavity
    const eyeVoidL = new THREE.Mesh(new THREE.SphereGeometry(0.086, 14, 14), voidMat);
    eyeVoidL.scale.set(1.24, 0.74, 0.48);
    eyeVoidL.position.set(-0.145, 0.125, 0.27);
    headGroup.add(eyeVoidL);

    const eyeVoidR = eyeVoidL.clone();
    eyeVoidR.position.x = 0.145;
    headGroup.add(eyeVoidR);

    const mouthVoidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, -0.09, 0.25),
      new THREE.Vector3(-0.13, -0.175, 0.305),
      new THREE.Vector3(0, -0.195, 0.32),
      new THREE.Vector3(0.13, -0.175, 0.305),
      new THREE.Vector3(0.24, -0.09, 0.25),
    ]);
    const mouthVoid = new THREE.Mesh(new THREE.TubeGeometry(mouthVoidCurve, 22, 0.068, 10, false), voidMat);
    mouthVoid.scale.set(1, 1.15, 0.55);
    headGroup.add(mouthVoid);

    // Sculpted upper & lower grinning rows of individual 3D stone teeth (proud of the dark cavity)
    const upperTeethCount = 14;
    for (let i = 0; i < upperTeethCount; i++) {
      const t = i / (upperTeethCount - 1);
      const x = (t - 0.5) * 0.44;
      const smileY = -0.175 + Math.pow(x / 0.27, 2) * 0.115;
      const z = 0.402 - Math.pow(x / 0.25, 2) * 0.095;
      const h = 0.066 - Math.abs(t - 0.5) * 0.022;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.027, h, 0.032), teethMat);
      tooth.position.set(x, smileY + 0.034, z);
      tooth.rotation.y = Math.atan2(x, 0.42);
      tooth.rotation.z = -x * 0.72;
      headGroup.add(tooth);
    }
    const lowerTeethCount = 12;
    for (let i = 0; i < lowerTeethCount; i++) {
      const t = i / (lowerTeethCount - 1);
      const x = (t - 0.5) * 0.39;
      const smileY = -0.18 + Math.pow(x / 0.26, 2) * 0.105;
      const z = 0.39 - Math.pow(x / 0.25, 2) * 0.09;
      const h = 0.058 - Math.abs(t - 0.5) * 0.02;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.026, h, 0.03), teethMat);
      tooth.position.set(x, smileY - 0.032, z);
      tooth.rotation.y = Math.atan2(x, 0.42);
      tooth.rotation.z = -x * 0.65;
      headGroup.add(tooth);
    }

    // Real 3D rotating eyeballs with glowing iris maps nestled inside the dark sockets
    const eyeMat = new THREE.MeshBasicMaterial({
      map: textures.crimsonIris,
    });
    const pupilDotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const createEyeAssembly = (x: number) => {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(x, 0.125, 0.335);

      // Glowing iris disc on front of eyeball sphere
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 16), eyeMat);
      ball.rotation.y = -Math.PI / 2; // Orient UV center facing +Z
      eyeGroup.add(ball);

      // Bright pinpoint core slightly proud of the sphere surface
      const pinpoint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), pupilDotMat);
      pinpoint.position.z = 0.039;
      eyeGroup.add(pinpoint);

      headGroup.add(eyeGroup);
      return eyeGroup;
    };

    const leftEye = createEyeAssembly(-0.145);
    const rightEye = createEyeAssembly(0.145);

    // Draped heavy stone hooded veil framing both sides of the head
    headGroup.add(createVeilSide(-1, robeMat));
    headGroup.add(createVeilSide(1, robeMat));

    // Crown base cylinder + signature sharp diamond brow emblem
    const crownBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.405, 0.44, 24, 1, true),
      stoneMat
    );
    crownBand.position.set(0, 0.56, -0.02);
    crownBand.castShadow = true;
    crownBand.receiveShadow = true;
    headGroup.add(crownBand);

    const crownFill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.39, 0.42, 20),
      throneMat
    );
    crownFill.position.set(0, 0.55, -0.02);
    headGroup.add(crownFill);

    const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.415, 0.045, 8, 28), stoneMat);
    browBand.rotation.x = Math.PI / 2;
    browBand.scale.set(0.95, 1.02, 1);
    browBand.position.set(0, 0.37, 0.01);
    browBand.castShadow = true;
    headGroup.add(browBand);

    const diamond = makeSpike(0.14, 0.25, stoneMat, 0.52);
    diamond.position.set(0, 0.34, 0.42);
    diamond.rotation.x = 0.06;
    headGroup.add(diamond);
    const diamondBottom = makeSpike(0.14, 0.16, stoneMat, 0.52);
    diamondBottom.position.set(0, 0.34, 0.42);
    diamondBottom.rotation.z = Math.PI;
    diamondBottom.rotation.x = -0.06;
    headGroup.add(diamondBottom);

    // Towering multi-spiked gothic crown
    const crownSpikes = [
      { angle: 0, h: 1.05, r: 0.19, tilt: -0.05 },
      { angle: -0.48, h: 0.78, r: 0.145, tilt: -0.14 },
      { angle: 0.48, h: 0.78, r: 0.145, tilt: -0.14 },
      { angle: -1.04, h: 0.58, r: 0.125, tilt: -0.22 },
      { angle: 1.04, h: 0.58, r: 0.125, tilt: -0.22 },
      { angle: -1.75, h: 0.46, r: 0.11, tilt: -0.24 },
      { angle: 1.75, h: 0.46, r: 0.11, tilt: -0.24 },
      { angle: Math.PI, h: 0.52, r: 0.12, tilt: -0.2 },
    ];
    crownSpikes.forEach(({ angle, h, r, tilt }) => {
      const sp = makeSpike(r, h, stoneMat, 0.42);
      sp.position.set(Math.sin(angle) * 0.42, 0.73, Math.cos(angle) * 0.42 - 0.02);
      sp.rotation.y = angle;
      sp.rotation.x = tilt;
      headGroup.add(sp);
    });

    // Floating tilted spiked halo ring orbiting the crown
    const haloRingGroup = new THREE.Group();
    haloRingGroup.position.set(0, 0.78, 0.02);
    haloRingGroup.rotation.x = 0.24;
    headGroup.add(haloRingGroup);

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 10, 40), stoneMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.castShadow = true;
    haloRing.receiveShadow = true;
    haloRingGroup.add(haloRing);

    const haloSpikeCount = 8;
    for (let i = 0; i < haloSpikeCount; i++) {
      const a = (i / haloSpikeCount) * Math.PI * 2;
      const len = i % 2 === 0 ? 0.38 : 0.22;
      const sp = makeSpike(0.068, len, stoneMat, 0.48);
      sp.position.set(Math.sin(a) * 0.94, 0, Math.cos(a) * 0.94);
      sp.rotation.z = -Math.sin(a) * (Math.PI / 2);
      sp.rotation.x = Math.cos(a) * (Math.PI / 2);
      haloRingGroup.add(sp);
    }

    // --- INTERACTION STATE (eye gaze + drag-to-orbit figurine) ---
    const pointer = { nx: 0, ny: 0, lastMove: 0, active: false };
    const currentGaze = { nx: 0, ny: 0 };

    const orbit = {
      isDragging: false,
      moved: false,
      startX: 0,
      startY: 0,
      targetYaw: 0.08, // Slight heroic 3/4 default angle
      targetPitch: -0.02,
      currentYaw: 0.08,
      currentPitch: -0.02,
    };

    const handleGlobalPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.38;
      pointer.nx = Math.tanh((e.clientX - cx) / 300);
      pointer.ny = Math.tanh((e.clientY - cy) / 260);
      pointer.lastMove = performance.now();
      pointer.active = true;

      if (orbit.isDragging) {
        const dx = e.clientX - orbit.startX;
        const dy = e.clientY - orbit.startY;
        if (Math.hypot(dx, dy) > 4) orbit.moved = true;
        orbit.targetYaw += dx * 0.012;
        orbit.targetPitch = Math.max(-0.38, Math.min(0.45, orbit.targetPitch + dy * 0.008));
        orbit.startX = e.clientX;
        orbit.startY = e.clientY;
      }
    };

    const handleMouseLeave = () => {
      pointer.active = false;
      pointer.nx = 0;
      pointer.ny = 0;
    };

    const dom = renderer.domElement;
    const handlePointerDown = (e: PointerEvent) => {
      orbit.isDragging = true;
      orbit.moved = false;
      orbit.startX = e.clientX;
      orbit.startY = e.clientY;
      dom.setPointerCapture?.(e.pointerId);
      dom.style.cursor = 'grabbing';
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!orbit.isDragging) return;
      orbit.isDragging = false;
      dom.releasePointerCapture?.(e.pointerId);
      dom.style.cursor = 'grab';
      if (!orbit.moved) {
        setGazeMode((prev) => (prev === 'crimson' ? 'blue' : 'crimson'));
      }
    };

    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointermove', handleGlobalPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Sync iris texture & dynamic bounce light color cleanly
    let lastMode: GazeMode = gazeModeRef.current;
    const eyeTargetWorld = new THREE.Vector3();

    let rafId = 0;
    const animate = (now: number) => {
      if (gazeModeRef.current !== lastMode) {
        lastMode = gazeModeRef.current;
        eyeMat.map = lastMode === 'crimson' ? textures.crimsonIris : textures.blueIris;
        eyeMat.needsUpdate = true;
        eyeLight.color.setHex(lastMode === 'crimson' ? 0xff2438 : 0x38bdf8);
      }

      // Smooth idle micro-glance when mouse hasn't moved
      let tx = pointer.nx;
      let ty = pointer.ny;
      if (!prefersReduced && (!pointer.active || now - pointer.lastMove > 3500)) {
        tx = tx * (pointer.active ? 0.85 : 0) + Math.sin(now * 0.00055) * 0.22;
        ty = ty * (pointer.active ? 0.85 : 0) + Math.cos(now * 0.00042) * 0.1;
      }

      const gazeLerp = prefersReduced ? 1 : 0.12;
      currentGaze.nx += (tx - currentGaze.nx) * gazeLerp;
      currentGaze.ny += (ty - currentGaze.ny) * gazeLerp;

      // Smooth figurine drag-to-orbit interpolation
      orbit.currentYaw += (orbit.targetYaw - orbit.currentYaw) * 0.12;
      orbit.currentPitch += (orbit.targetPitch - orbit.currentPitch) * 0.12;
      figurine.rotation.y = orbit.currentYaw;
      figurine.rotation.x = orbit.currentPitch;

      // Subtle living head turn toward cursor (clamped naturally)
      headGroup.rotation.y = currentGaze.nx * 0.26;
      headGroup.rotation.x = currentGaze.ny * 0.14;

      // Direct 3D eyeball rotation tracking cursor inside sockets
      eyeTargetWorld.set(
        currentGaze.nx * 0.9,
        2.72 - currentGaze.ny * 0.55,
        2.1
      );
      leftEye.rotation.set(
        currentGaze.ny * 0.42,
        currentGaze.nx * 0.54,
        0
      );
      rightEye.rotation.set(
        currentGaze.ny * 0.42,
        currentGaze.nx * 0.54,
        0
      );

      // Subtle floating halo hover & slow rotation
      if (!prefersReduced) {
        haloRingGroup.position.y = 0.78 + Math.sin(now * 0.0014) * 0.028;
        haloRingGroup.rotation.y = now * 0.00018;
        // Menacing subtle pulse on the glowing eye bounce light
        eyeLight.intensity = 1.65 + Math.sin(now * 0.0022) * 0.35;
      }

      // Position dynamic bounce light slightly out in front of the eyes' gaze direction
      eyeLight.position.set(
        Math.sin(orbit.currentYaw) * 0.72 + eyeTargetWorld.x * 0.12,
        2.7 + Math.sin(orbit.currentPitch) * -0.4 - currentGaze.ny * 0.08,
        Math.cos(orbit.currentYaw) * 0.78
      );

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointermove', handleGlobalPointerMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);

      textures.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      className="statue-3d-wrapper"
      title={`Statue of God 3D Figurine (${gazeMode === 'crimson' ? 'Crimson' : 'Blue'} eyes) — drag to rotate, click to toggle eyes`}
    >
      <div ref={containerRef} className="statue-3d-canvas" />
      <span className="statue-3d-hint" aria-hidden="true">
        Drag to spin · Click eyes
      </span>
    </div>
  );
};
