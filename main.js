import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ---------- Device & Viewport Adaptation ----------
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const hintText = document.querySelector('#hintText');
if (isTouchDevice && hintText) {
  hintText.textContent = 'Tap for fireworks · Drag to rotate · Pinch to zoom';
}

const fullscreenBtn = document.querySelector('#fullscreenBtn');
const canFullscreen = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
if (!canFullscreen && fullscreenBtn) {
  fullscreenBtn.style.display = 'none';
}

function getResponsiveZoom() {
  const aspect = window.innerWidth / window.innerHeight;
  // Pull back the camera on portrait screens to frame the snowman and sleigh
  if (aspect < 0.75) return 23.5;
  if (aspect < 1.1) return 19.5;
  return 16.5;
}

// ---------- Scene Setup ----------
const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.38;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040712);
scene.fog = new THREE.FogExp2(0x060a18, 0.024);

let zoom = getResponsiveZoom();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 150);
camera.position.set(0, 4.3, zoom);

const ambient = new THREE.AmbientLight(0xb8c8e8, 0.8);
scene.add(ambient);
const warmLight = new THREE.PointLight(0xffd27d, 105, 42);
warmLight.position.set(4.5, 7.5, 6.5);
scene.add(warmLight);
const redLight = new THREE.PointLight(0xff3b56, 65, 32);
redLight.position.set(-5.5, 3.8, 3);
scene.add(redLight);
const greenLight = new THREE.PointLight(0x28d17c, 55, 30);
greenLight.position.set(0, 2.2, 4.5);
scene.add(greenLight);

const world = new THREE.Group();
scene.add(world);

// ---------- Procedural Textures ----------
function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.15, 'rgba(255,244,214,.92)');
  g.addColorStop(0.4, 'rgba(255,205,130,.32)');
  g.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function flareTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.translate(128, 128);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,225,150,.8)');
  g.addColorStop(0.5, 'rgba(255,180,80,.18)');
  g.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 120, 0, Math.PI * 2);
  ctx.fill();
  for (let r = 0; r < 2; r++) {
    ctx.save();
    ctx.rotate((r * Math.PI) / 2);
    const lg = ctx.createLinearGradient(-125, 0, 125, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255,248,225,.95)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(-125, -2.8, 250, 5.6);
    ctx.restore();
  }
  return new THREE.CanvasTexture(c);
}

const glowMap = glowTexture();
const flareMap = flareTexture();

// ---------- Particle Christmas Tree ----------
const treeGroup = new THREE.Group();
world.add(treeGroup);

const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.28, 0.38, 0.7, 16),
  new THREE.MeshStandardMaterial({ color: 0x4a2c18, emissive: 0x241208, roughness: 0.8 })
);
trunk.position.y = 0.35;
treeGroup.add(trunk);

const treeCount = isTouchDevice ? 14000 : 19000;
const treePositions = new Float32Array(treeCount * 3);
const treeColors = new Float32Array(treeCount * 3);
const treeSizes = new Float32Array(treeCount);
const treePhases = new Float32Array(treeCount);

const emeraldDeep = new THREE.Color(0x168f4e);
const emeraldBright = new THREE.Color(0x3be07c);
const warmGold = new THREE.Color(0xffd269);
const festiveRed = new THREE.Color(0xff384c);
const snowTip = new THREE.Color(0xfff9eb);

for (let i = 0; i < treeCount; i++) {
  const t = Math.pow(Math.random(), 0.86);
  const y = 0.55 + t * 6.45;
  const tierWave = Math.sin(t * Math.PI * 11) * 0.16 * (1 - t);
  const maxR = Math.max(0.04, (1 - t) * 2.38 + tierWave);
  const angle = Math.random() * Math.PI * 2;
  const rFactor = Math.random() > 0.22 ? 0.62 + 0.38 * Math.random() : Math.sqrt(Math.random());
  const radius = maxR * rFactor;

  treePositions[i * 3] = Math.cos(angle) * radius;
  treePositions[i * 3 + 1] = y;
  treePositions[i * 3 + 2] = Math.sin(angle) * radius;

  const pick = Math.random();
  let color;
  if (pick < 0.56) {
    color = Math.random() > 0.4 ? emeraldDeep : emeraldBright;
  } else if (pick < 0.78) {
    color = warmGold;
  } else if (pick < 0.92) {
    color = festiveRed;
  } else {
    color = snowTip;
  }

  const shimmer = 0.78 + Math.random() * 0.65;
  treeColors[i * 3] = color.r * shimmer;
  treeColors[i * 3 + 1] = color.g * shimmer;
  treeColors[i * 3 + 2] = color.b * shimmer;

  treeSizes[i] = (0.85 + Math.random() * 2.4) * (color === warmGold || color === festiveRed ? 1.35 : 0.95);
  treePhases[i] = Math.random() * Math.PI * 2;
}

const treeGeo = new THREE.BufferGeometry();
treeGeo.setAttribute('position', new THREE.BufferAttribute(treePositions, 3));
treeGeo.setAttribute('color', new THREE.BufferAttribute(treeColors, 3));
treeGeo.setAttribute('aSize', new THREE.BufferAttribute(treeSizes, 1));
treeGeo.setAttribute('aPhase', new THREE.BufferAttribute(treePhases, 1));

const treeShaderMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uMap: { value: glowMap },
    uPixelRatio: { value: renderer.getPixelRatio() }
  },
  vertexShader: `
    attribute float aSize;
    attribute float aPhase;
    varying vec3 vColor;
    varying float vTwinkle;
    uniform float uTime;
    uniform float uPixelRatio;
    void main() {
      vColor = color;
      float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + aPhase * 3.2);
      vTwinkle = twinkle;
      vec3 pos = position;
      pos.x += sin(uTime * 1.1 + aPhase) * 0.014;
      pos.z += cos(uTime * 1.1 + aPhase) * 0.014;
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = aSize * (0.75 + 0.45 * twinkle) * (24.0 / -mvPosition.z) * uPixelRatio;
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform sampler2D uMap;
    varying vec3 vColor;
    varying float vTwinkle;
    void main() {
      vec4 tex = texture2D(uMap, gl_PointCoord);
      if (tex.a < 0.02) discard;
      gl_FragColor = vec4(vColor * (0.85 + 0.55 * vTwinkle), tex.a * (0.68 + 0.32 * vTwinkle));
    }
  `,
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});

treeGroup.add(new THREE.Points(treeGeo, treeShaderMat));

// ---------- Ornaments ----------
const ornamentGroup = new THREE.Group();
treeGroup.add(ornamentGroup);
const ornamentColors = [0xff2e44, 0xffcf56, 0xff2e44, 0xffffff, 0xffb732];
const ornamentGeo = new THREE.SphereGeometry(0.09, 14, 14);
const ornamentCount = 72;
const ornaments = [];

for (let i = 0; i < ornamentCount; i++) {
  const t = 0.05 + (i / ornamentCount) * 0.87;
  const y = 0.6 + t * 6.35;
  const tierWave = Math.sin(t * Math.PI * 11) * 0.16 * (1 - t);
  const radius = ((1 - t) * 2.36 + tierWave) * 0.96;
  const angle = i * 2.39996;

  const col = ornamentColors[i % ornamentColors.length];
  const mat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 0.9,
    roughness: 0.14,
    metalness: 0.88
  });
  const ball = new THREE.Mesh(ornamentGeo, mat);
  const scale = 0.78 + (1 - t) * 0.55;
  ball.scale.setScalar(scale);
  ball.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  ornamentGroup.add(ball);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowMap,
      color: col,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  halo.scale.setScalar(0.55 * scale);
  ball.add(halo);
  ornaments.push({ mesh: ball, phase: i * 0.65, baseEmissive: 0.9 });
}

// ---------- Dual Spiral Ribbons ----------
function createSpiralRibbon(turns, phaseOffset, colorHex, particleColorHex, radiusOffset) {
  const points = [];
  const steps = 900;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = 0.6 + t * 6.35;
    const radius = (1 - t) * 2.46 + radiusOffset;
    const a = t * Math.PI * 2 * turns + phaseOffset;
    points.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 320, 0.02, 6, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  treeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

  const flowCount = 320;
  const flowPos = new Float32Array(flowCount * 3);
  const flowProgress = new Float32Array(flowCount);
  for (let i = 0; i < flowCount; i++) flowProgress[i] = i / flowCount;
  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute('position', new THREE.BufferAttribute(flowPos, 3));
  treeGroup.add(
    new THREE.Points(
      flowGeo,
      new THREE.PointsMaterial({
        color: particleColorHex,
        size: 0.135,
        map: glowMap,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    )
  );

  return { curve, flowGeo, flowProgress, flowCount, tubeMat };
}

const goldRibbon = createSpiralRibbon(5.5, 0, 0xffcf66, 0xfff0be, 0.09);
const redRibbon = createSpiralRibbon(5.5, Math.PI, 0xff3b52, 0xffb3bc, 0.07);

// ---------- Tree Topper Star ----------
const starGroup = new THREE.Group();
starGroup.position.set(0, 7.38, 0);
treeGroup.add(starGroup);

function createStarMesh(outerR, innerR, pointsCount, color, depth) {
  const shape = new THREE.Shape();
  for (let i = 0; i < pointsCount * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / pointsCount;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  geo.center();
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color }));
}

const mainStar = createStarMesh(0.48, 0.17, 5, 0xffe885, 0.05);
const subStar = createStarMesh(0.35, 0.1, 4, 0xffb833, 0.03);
subStar.rotation.z = Math.PI / 4;
starGroup.add(mainStar, subStar);

const haloRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.65, 0.013, 12, 64),
  new THREE.MeshBasicMaterial({
    color: 0xffd269,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
  })
);
haloRing.rotation.x = Math.PI / 2.6;
starGroup.add(haloRing);

const starFlare = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: flareMap,
    color: 0xffe094,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 1
  })
);
starFlare.scale.set(3.4, 3.4, 1);
starGroup.add(starFlare);

const starLight = new THREE.PointLight(0xffd773, 30, 14);
starGroup.add(starLight);

// ---------- Wireframe Mesh Helper ----------
function createGlowingPart(geometry, colorHex, fillOpacity = 0.18, lineOpacity = 0.9) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: fillOpacity,
      blending: THREE.AdditiveBlending
    })
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: lineOpacity })
  );
  group.add(mesh, edges);
  return group;
}

// ---------- Snowman (Left) ----------
const snowmanGroup = new THREE.Group();
snowmanGroup.position.set(-2.75, 0.05, 1.35);
snowmanGroup.rotation.y = 0.55;
world.add(snowmanGroup);

const bodyBottom = createGlowingPart(new THREE.IcosahedronGeometry(0.55, 1), 0xe6f4ff, 0.16, 0.78);
bodyBottom.position.y = 0.52;
const head = createGlowingPart(new THREE.IcosahedronGeometry(0.38, 1), 0xf5faff, 0.18, 0.85);
head.position.y = 1.32;
snowmanGroup.add(bodyBottom, head);

const scarf = new THREE.Mesh(
  new THREE.TorusGeometry(0.33, 0.055, 10, 28),
  new THREE.MeshBasicMaterial({ color: 0xff2e44 })
);
scarf.rotation.x = Math.PI / 2;
scarf.position.y = 1.02;
const scarfTail = new THREE.Mesh(
  new THREE.BoxGeometry(0.11, 0.36, 0.05),
  new THREE.MeshBasicMaterial({ color: 0xff2e44 })
);
scarfTail.position.set(0.24, 0.86, 0.2);
scarfTail.rotation.z = -0.25;
snowmanGroup.add(scarf, scarfTail);

const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.045, 0.24, 10),
  new THREE.MeshBasicMaterial({ color: 0xff8c24 })
);
nose.rotation.x = Math.PI / 2;
nose.position.set(0, 1.32, 0.44);
const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffd76e });
const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
leftEye.position.set(-0.12, 1.42, 0.34);
const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
rightEye.position.set(0.12, 1.42, 0.34);
snowmanGroup.add(nose, leftEye, rightEye);

const hatBrim = new THREE.Mesh(
  new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20),
  new THREE.MeshBasicMaterial({ color: 0xffcf56 })
);
hatBrim.position.y = 1.66;
const hatTop = createGlowingPart(new THREE.CylinderGeometry(0.22, 0.24, 0.34, 16), 0xff3b52, 0.35, 0.95);
hatTop.position.y = 1.84;
snowmanGroup.add(hatBrim, hatTop);

const armPoints = [
  new THREE.Vector3(-0.45, 0.72, 0), new THREE.Vector3(-0.92, 0.98, 0.15),
  new THREE.Vector3(0.45, 0.72, 0), new THREE.Vector3(0.92, 1.02, 0.15)
];
snowmanGroup.add(
  new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(armPoints),
    new THREE.LineBasicMaterial({ color: 0xffcf75 })
  )
);

// ---------- Reindeer & Sleigh (Right) ----------
const sleighGroup = new THREE.Group();
sleighGroup.position.set(2.7, 0.05, 1.1);
sleighGroup.rotation.y = -0.62;
world.add(sleighGroup);

const deer = new THREE.Group();
deer.position.set(0, 0, 0.95);
sleighGroup.add(deer);

const deerBody = createGlowingPart(new THREE.BoxGeometry(0.36, 0.34, 0.72), 0xffcf70, 0.2, 0.9);
deerBody.position.y = 0.62;
const deerNeck = createGlowingPart(new THREE.BoxGeometry(0.18, 0.36, 0.22), 0xffcf70, 0.2, 0.9);
deerNeck.position.set(0, 0.88, 0.28);
deerNeck.rotation.x = 0.28;
const deerHead = createGlowingPart(new THREE.BoxGeometry(0.22, 0.22, 0.34), 0xffe099, 0.25, 0.95);
deerHead.position.set(0, 1.08, 0.42);
deer.add(deerBody, deerNeck, deerHead);

const redNose = new THREE.Mesh(
  new THREE.SphereGeometry(0.045, 10, 10),
  new THREE.MeshBasicMaterial({ color: 0xff2438 })
);
redNose.position.set(0, 1.07, 0.61);
const noseGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowMap,
    color: 0xff2e44,
    transparent: true,
    blending: THREE.AdditiveBlending
  })
);
noseGlow.scale.set(0.45, 0.45, 1);
redNose.add(noseGlow);
deer.add(redNose);

const deerLines = [
  new THREE.Vector3(-0.12, 0.45, 0.25), new THREE.Vector3(-0.14, 0, 0.32),
  new THREE.Vector3(0.12, 0.45, 0.25), new THREE.Vector3(0.14, 0, 0.22),
  new THREE.Vector3(-0.12, 0.45, -0.25), new THREE.Vector3(-0.14, 0, -0.32),
  new THREE.Vector3(0.12, 0.45, -0.25), new THREE.Vector3(0.14, 0, -0.22),
  new THREE.Vector3(-0.06, 1.18, 0.36), new THREE.Vector3(-0.22, 1.52, 0.32),
  new THREE.Vector3(-0.14, 1.35, 0.34), new THREE.Vector3(-0.08, 1.46, 0.44),
  new THREE.Vector3(0.06, 1.18, 0.36), new THREE.Vector3(0.22, 1.52, 0.32),
  new THREE.Vector3(0.14, 1.35, 0.34), new THREE.Vector3(0.08, 1.46, 0.44)
];
deer.add(
  new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(deerLines),
    new THREE.LineBasicMaterial({ color: 0xffe49e })
  )
);

const sleigh = new THREE.Group();
sleigh.position.set(0, 0, -0.55);
sleighGroup.add(sleigh);

const sleighSeat = createGlowingPart(new THREE.BoxGeometry(0.62, 0.36, 0.95), 0xff384c, 0.26, 0.92);
sleighSeat.position.y = 0.38;
const sleighBack = createGlowingPart(new THREE.BoxGeometry(0.62, 0.35, 0.12), 0xffcf56, 0.3, 0.95);
sleighBack.position.set(0, 0.68, -0.42);
sleighBack.rotation.x = -0.22;
sleigh.add(sleighSeat, sleighBack);

const sleighLines = [
  new THREE.Vector3(-0.26, 0.04, -0.62), new THREE.Vector3(-0.26, 0.04, 0.58),
  new THREE.Vector3(-0.26, 0.04, 0.58), new THREE.Vector3(-0.26, 0.22, 0.72),
  new THREE.Vector3(0.26, 0.04, -0.62), new THREE.Vector3(0.26, 0.04, 0.58),
  new THREE.Vector3(0.26, 0.04, 0.58), new THREE.Vector3(0.26, 0.22, 0.72),
  new THREE.Vector3(-0.18, 0.52, 0.45), new THREE.Vector3(-0.1, 0.85, 1.75),
  new THREE.Vector3(0.18, 0.52, 0.45), new THREE.Vector3(0.1, 0.85, 1.75)
];
sleigh.add(
  new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(sleighLines),
    new THREE.LineBasicMaterial({ color: 0xffd978 })
  )
);

const sleighGift = createGlowingPart(new THREE.BoxGeometry(0.36, 0.32, 0.36), 0x3be07c, 0.35, 0.95);
sleighGift.position.set(0, 0.65, -0.1);
sleighGift.rotation.y = 0.35;
sleigh.add(sleighGift);

// ---------- Gift Boxes ----------
const giftsGroup = new THREE.Group();
world.add(giftsGroup);
const giftSpecs = [
  { w: 0.65, h: 0.5, d: 0.65, x: -1.35, z: 1.45, rot: 0.35, col: 0xff384c },
  { w: 0.48, h: 0.65, d: 0.48, x: -0.82, z: 1.82, rot: -0.25, col: 0xffcf56 },
  { w: 0.7, h: 0.44, d: 0.56, x: 1.25, z: 1.5, rot: -0.45, col: 0x3be07c },
  { w: 0.52, h: 0.5, d: 0.52, x: 1.75, z: 0.9, rot: 0.2, col: 0xffcf56 },
  { w: 0.56, h: 0.4, d: 0.56, x: 0.18, z: 2.02, rot: 0.15, col: 0xff384c }
];
giftSpecs.forEach(g => {
  const box = createGlowingPart(new THREE.BoxGeometry(g.w, g.h, g.d), g.col, 0.22, 0.9);
  box.position.set(g.x, g.h / 2 + 0.05, g.z);
  box.rotation.y = g.rot;
  giftsGroup.add(box);
});

// ---------- Ground Rings & Stardust ----------
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(9.5, 80),
  new THREE.MeshBasicMaterial({ color: 0x0b101f, transparent: true, opacity: 0.66 })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0.04;
world.add(ground);

const magicRings = new THREE.Group();
magicRings.position.y = 0.06;
world.add(magicRings);
[2.6, 3.8, 5.0].forEach((r, idx) => {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(r - 0.018, r + 0.018, 96),
    new THREE.MeshBasicMaterial({
      color: idx === 1 ? 0xff384c : 0xffcf66,
      transparent: true,
      opacity: 0.34 - idx * 0.05,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  ring.rotation.x = -Math.PI / 2;
  magicRings.add(ring);
});

const groundCount = isTouchDevice ? 2400 : 3400;
const groundPos = new Float32Array(groundCount * 3);
const groundColors = new Float32Array(groundCount * 3);
for (let i = 0; i < groundCount; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 1.5 + Math.random() * 7.2;
  groundPos[i * 3] = Math.cos(a) * r;
  groundPos[i * 3 + 1] = 0.07 + Math.random() * 0.06;
  groundPos[i * 3 + 2] = Math.sin(a) * r;
  const pick = Math.random();
  const c = pick > 0.65 ? new THREE.Color(0xffd269) : pick > 0.35 ? new THREE.Color(0x3be07c) : new THREE.Color(0xff5266);
  groundColors[i * 3] = c.r;
  groundColors[i * 3 + 1] = c.g;
  groundColors[i * 3 + 2] = c.b;
}
const groundGeo = new THREE.BufferGeometry();
groundGeo.setAttribute('position', new THREE.BufferAttribute(groundPos, 3));
groundGeo.setAttribute('color', new THREE.BufferAttribute(groundColors, 3));
world.add(
  new THREE.Points(
    groundGeo,
    new THREE.PointsMaterial({
      size: 0.06,
      map: glowMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
);

const fireflyCount = 360;
const fireflyPos = new Float32Array(fireflyCount * 3);
const fireflySpeeds = new Float32Array(fireflyCount);
for (let i = 0; i < fireflyCount; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 1.2 + Math.random() * 3.8;
  fireflyPos[i * 3] = Math.cos(a) * r;
  fireflyPos[i * 3 + 1] = Math.random() * 8.5;
  fireflyPos[i * 3 + 2] = Math.sin(a) * r;
  fireflySpeeds[i] = 0.25 + Math.random() * 0.55;
}
const fireflyGeo = new THREE.BufferGeometry();
fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
world.add(
  new THREE.Points(
    fireflyGeo,
    new THREE.PointsMaterial({
      color: 0xffd978,
      size: 0.088,
      map: glowMap,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
);

// ---------- Stars & Aurora ----------
const starsCount = 2000;
const starsPos = new Float32Array(starsCount * 3);
for (let i = 0; i < starsCount; i++) {
  starsPos[i * 3] = (Math.random() - 0.5) * 65;
  starsPos[i * 3 + 1] = Math.random() * 26 - 2;
  starsPos[i * 3 + 2] = -8 - Math.random() * 30;
}
const starsGeo = new THREE.BufferGeometry();
starsGeo.setAttribute('position', new THREE.BufferAttribute(starsPos, 3));
scene.add(
  new THREE.Points(
    starsGeo,
    new THREE.PointsMaterial({
      color: 0xfff3db,
      size: 0.05,
      transparent: true,
      opacity: 0.88,
      map: glowMap,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
);

function makeAurora(color, y, phase, amplitude, width, opacity) {
  const segments = 160;
  const verts = [];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const x = -22 + (44 * i) / segments;
    const wave = Math.sin(i * 0.055 + phase) * amplitude + Math.sin(i * 0.021 + phase * 1.7) * amplitude * 0.65;
    const centerY = y + wave;
    verts.push(x, centerY - width / 2, -12);
    verts.push(x, centerY + width / 2, -12);
    if (i < segments) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData = { base: y, phase, amplitude, width, segments };
  scene.add(mesh);
  return mesh;
}
const auroras = [
  makeAurora(0x16db78, 6.4, 0.2, 0.85, 2.6, 0.13),
  makeAurora(0xffb84d, 7.1, 2.1, 0.55, 1.6, 0.09),
  makeAurora(0x8c4dff, 8.3, 1.1, 0.95, 2.8, 0.11)
];

// ---------- Snowfall ----------
const snowCount = isTouchDevice ? 1600 : 2200;
const snowPositions = new Float32Array(snowCount * 3);
const snowSpeeds = new Float32Array(snowCount);
const snowDrifts = new Float32Array(snowCount);
for (let i = 0; i < snowCount; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 26;
  snowPositions[i * 3 + 1] = Math.random() * 17 - 2;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 20;
  snowSpeeds[i] = 0.65 + Math.random() * 1.75;
  snowDrifts[i] = 0.25 + Math.random() * 0.85;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
const snow = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({
    color: 0xfffaf2,
    size: 0.095,
    map: glowMap,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
);
scene.add(snow);
let snowEnabled = true;

// ---------- Fireworks ----------
const fireworks = [];
function launchWishFirework() {
  const trailCount = 85;
  const trailPos = new Float32Array(trailCount * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailMesh = new THREE.Points(
    trailGeo,
    new THREE.PointsMaterial({
      color: 0xffd978,
      size: 0.16,
      map: glowMap,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  world.add(trailMesh);

  const burstCount = 260;
  const burstPos = new Float32Array(burstCount * 3);
  const burstVel = [];
  const burstCols = new Float32Array(burstCount * 3);
  const fwColors = [0xffcf56, 0xff384c, 0x3be07c, 0xfff5d6, 0xff944d];
  for (let i = 0; i < burstCount; i++) {
    burstPos[i * 3] = 0;
    burstPos[i * 3 + 1] = 7.45;
    burstPos[i * 3 + 2] = 0;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 1.8 + Math.random() * 3.8;
    burstVel.push(
      new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 0.85,
        Math.sin(phi) * Math.sin(theta) * speed
      )
    );
    const c = new THREE.Color(fwColors[i % fwColors.length]);
    burstCols[i * 3] = c.r;
    burstCols[i * 3 + 1] = c.g;
    burstCols[i * 3 + 2] = c.b;
  }
  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
  burstGeo.setAttribute('color', new THREE.BufferAttribute(burstCols, 3));
  const burstMat = new THREE.PointsMaterial({
    size: 0.165,
    map: glowMap,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const burstMesh = new THREE.Points(burstGeo, burstMat);
  world.add(burstMesh);

  fireworks.push({
    age: 0,
    climbDuration: 0.92,
    burstDuration: 2.2,
    trailMesh,
    trailGeo,
    trailCount,
    burstMesh,
    burstGeo,
    burstMat,
    burstVel,
    burstCount,
    startAngle: Math.random() * Math.PI * 2
  });
}

document.querySelector('#wishBtn').addEventListener('click', launchWishFirework);

// ---------- Mouse & Multi-touch Controls ----------
let dragging = false;
let moved = false;
let lastX = 0;
let lastY = 0;
let targetRotY = 0;
let targetRotX = 0;

const activePointers = new Map();
let initialPinchDistance = null;
let initialZoom = zoom;

function getPinchDistance() {
  const pts = Array.from(activePointers.values());
  if (pts.length < 2) return null;
  const dx = pts[0].x - pts[1].x;
  const dy = pts[0].y - pts[1].y;
  return Math.hypot(dx, dy);
}

canvas.addEventListener('pointerdown', e => {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);

  if (activePointers.size === 1) {
    dragging = true;
    moved = false;
    lastX = e.clientX;
    lastY = e.clientY;
  } else if (activePointers.size === 2) {
    dragging = false;
    moved = true;
    initialPinchDistance = getPinchDistance();
    initialZoom = zoom;
  }
});

canvas.addEventListener('pointermove', e => {
  if (!activePointers.has(e.pointerId)) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 2 && initialPinchDistance) {
    const currentDist = getPinchDistance();
    if (currentDist) {
      const ratio = initialPinchDistance / currentDist;
      zoom = THREE.MathUtils.clamp(initialZoom * ratio, 9.5, 29);
    }
    return;
  }

  if (!dragging || activePointers.size !== 1) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
  targetRotY += dx * 0.0065;
  targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.0032, -0.28, 0.32);
  lastX = e.clientX;
  lastY = e.clientY;
});

function handlePointerEnd(e) {
  const wasSingleTap = activePointers.size === 1 && dragging && !moved;
  activePointers.delete(e.pointerId);

  if (activePointers.size < 2) {
    initialPinchDistance = null;
  }
  if (activePointers.size === 1) {
    const remaining = Array.from(activePointers.values())[0];
    dragging = true;
    lastX = remaining.x;
    lastY = remaining.y;
  } else {
    dragging = false;
  }

  if (wasSingleTap) {
    launchWishFirework();
  }
}

canvas.addEventListener('pointerup', handlePointerEnd);
canvas.addEventListener('pointercancel', handlePointerEnd);

canvas.addEventListener(
  'wheel',
  e => {
    zoom = THREE.MathUtils.clamp(zoom + e.deltaY * 0.012, 9.5, 29);
  },
  { passive: true }
);

// ---------- UI Controls ----------
let autoRotate = true;
const rotateBtn = document.querySelector('#rotateBtn');
rotateBtn.addEventListener('click', () => {
  autoRotate = !autoRotate;
  rotateBtn.textContent = autoRotate ? 'Pause' : 'Rotate';
});

const snowBtn = document.querySelector('#snowBtn');
snowBtn.addEventListener('click', () => {
  snowEnabled = !snowEnabled;
  snow.visible = snowEnabled;
  snowBtn.textContent = snowEnabled ? 'Snow Off' : 'Snow On';
});

if (fullscreenBtn) {
  fullscreenBtn.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        fullscreenBtn.textContent = 'Exit Fullscreen';
      } else {
        await document.exitFullscreen();
        fullscreenBtn.textContent = 'Fullscreen';
      }
    } catch {
      fullscreenBtn.style.display = 'none';
    }
  });
}

// ---------- Music Box Synthesizer (Jingle Bells) ----------
let audioContext = null;
let masterGain = null;
let musicTimer = null;
let musicOn = false;
const musicBtn = document.querySelector('#musicBtn');

function startMusic() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    musicBtn.textContent = 'Audio Unsupported';
    return;
  }
  audioContext = audioContext || new AudioCtx();
  if (audioContext.state === 'suspended') audioContext.resume();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.0001;
  masterGain.connect(audioContext.destination);
  masterGain.gain.setTargetAtTime(0.14, audioContext.currentTime, 0.4);

  const E5 = 659.25;
  const G5 = 783.99;
  const C5 = 523.25;
  const D5 = 587.33;
  const F5 = 698.46;
  const melody = [
    [E5, 1], [E5, 1], [E5, 2],
    [E5, 1], [E5, 1], [E5, 2],
    [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
    [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5],
    [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
    [E5, 1], [D5, 1], [D5, 1], [E5, 1], [D5, 2], [G5, 2]
  ];
  let idx = 0;
  const beatMs = 310;

  function playNext() {
    if (!musicOn || !audioContext || !masterGain) return;
    const [freq, beats] = melody[idx % melody.length];
    const now = audioContext.currentTime;
    const dur = (beats * beatMs) / 1000;

    const osc = audioContext.createOscillator();
    const bell = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = 'sine';
    bell.type = 'triangle';
    osc.frequency.value = freq;
    bell.frequency.value = freq * 2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.26, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.6, dur * 1.4));

    osc.connect(gain);
    bell.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    bell.start(now);
    osc.stop(now + Math.max(0.7, dur * 1.5));
    bell.stop(now + Math.max(0.7, dur * 1.5));

    idx++;
    musicTimer = window.setTimeout(playNext, beats * beatMs);
  }
  playNext();
}

function stopMusic() {
  if (musicTimer) window.clearTimeout(musicTimer);
  musicTimer = null;
  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.25);
    window.setTimeout(() => {
      if (masterGain) {
        masterGain.disconnect();
        masterGain = null;
      }
    }, 1200);
  }
}

musicBtn.addEventListener('click', () => {
  musicOn = !musicOn;
  if (musicOn) {
    startMusic();
    musicBtn.textContent = 'Stop Music';
  } else {
    stopMusic();
    musicBtn.textContent = 'Play Music';
  }
});

// ---------- Animation Loop ----------
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.04);
  const elapsed = clock.elapsedTime;

  treeShaderMat.uniforms.uTime.value = elapsed;

  if (autoRotate && !dragging) targetRotY += delta * 0.15;
  treeGroup.rotation.y += (targetRotY - treeGroup.rotation.y) * 0.05;
  treeGroup.rotation.x += (targetRotX - treeGroup.rotation.x) * 0.05;
  camera.position.z += (zoom - camera.position.z) * 0.08;
  camera.lookAt(0, 3.5, 0);

  snowmanGroup.rotation.z = Math.sin(elapsed * 2.1) * 0.045;
  deer.position.y = Math.abs(Math.sin(elapsed * 3.2)) * 0.06;
  deerHead.rotation.x = Math.sin(elapsed * 2.5) * 0.08;

  mainStar.rotation.y = elapsed * 0.9;
  subStar.rotation.y = -elapsed * 1.2;
  haloRing.rotation.z = elapsed * 0.7;
  starGroup.scale.setScalar(1 + Math.sin(elapsed * 3.4) * 0.07);
  starFlare.material.rotation = elapsed * 0.25;
  starLight.intensity = 28 + Math.sin(elapsed * 4.0) * 8;

  for (let i = 0; i < ornaments.length; i++) {
    const o = ornaments[i];
    o.mesh.material.emissiveIntensity = o.baseEmissive + Math.sin(elapsed * 2.8 + o.phase) * 0.45;
  }

  [goldRibbon, redRibbon].forEach((rib, idx) => {
    const arr = rib.flowGeo.attributes.position.array;
    const speed = idx === 0 ? 0.14 : 0.11;
    for (let i = 0; i < rib.flowCount; i++) {
      rib.flowProgress[i] = (rib.flowProgress[i] + delta * speed) % 1;
      const pt = rib.curve.getPointAt(rib.flowProgress[i]);
      arr[i * 3] = pt.x;
      arr[i * 3 + 1] = pt.y;
      arr[i * 3 + 2] = pt.z;
    }
    rib.flowGeo.attributes.position.needsUpdate = true;
    rib.tubeMat.opacity = 0.58 + Math.sin(elapsed * 2.0 + idx) * 0.2;
  });

  magicRings.rotation.y = elapsed * 0.18;
  const ffArr = fireflyGeo.attributes.position.array;
  for (let i = 0; i < fireflyCount; i++) {
    const k = i * 3;
    ffArr[k + 1] += fireflySpeeds[i] * delta;
    ffArr[k] += Math.sin(elapsed * 1.2 + i) * 0.18 * delta;
    ffArr[k + 2] += Math.cos(elapsed * 1.2 + i) * 0.18 * delta;
    if (ffArr[k + 1] > 8.8) ffArr[k + 1] = 0.1;
  }
  fireflyGeo.attributes.position.needsUpdate = true;

  for (let i = fireworks.length - 1; i >= 0; i--) {
    const fw = fireworks[i];
    fw.age += delta;
    if (fw.age < fw.climbDuration) {
      const p = fw.age / fw.climbDuration;
      const tArr = fw.trailGeo.attributes.position.array;
      for (let j = 0; j < fw.trailCount; j++) {
        const subP = Math.max(0, p - (j / fw.trailCount) * 0.28);
        const y = 0.4 + subP * 7.05;
        const r = (1 - subP) * 2.55 + 0.25;
        const a = fw.startAngle + subP * Math.PI * 6;
        tArr[j * 3] = Math.cos(a) * r;
        tArr[j * 3 + 1] = y;
        tArr[j * 3 + 2] = Math.sin(a) * r;
      }
      fw.trailGeo.attributes.position.needsUpdate = true;
    } else {
      fw.trailMesh.visible = false;
      const bAge = fw.age - fw.climbDuration;
      const bRatio = bAge / fw.burstDuration;
      if (bRatio >= 1) {
        world.remove(fw.trailMesh, fw.burstMesh);
        fw.trailGeo.dispose();
        fw.burstGeo.dispose();
        fireworks.splice(i, 1);
        continue;
      }
      fw.burstMat.opacity = Math.sin((1 - bRatio) * Math.PI * 0.5);
      const bArr = fw.burstGeo.attributes.position.array;
      for (let j = 0; j < fw.burstCount; j++) {
        const k = j * 3;
        fw.burstVel[j].y -= 2.2 * delta;
        fw.burstVel[j].multiplyScalar(0.985);
        bArr[k] += fw.burstVel[j].x * delta;
        bArr[k + 1] += fw.burstVel[j].y * delta;
        bArr[k + 2] += fw.burstVel[j].z * delta;
      }
      fw.burstGeo.attributes.position.needsUpdate = true;
    }
  }

  auroras.forEach((mesh, index) => {
    const attr = mesh.geometry.attributes.position;
    const d = mesh.userData;
    for (let i = 0; i <= d.segments; i++) {
      const wave = Math.sin(i * 0.055 + d.phase + elapsed * 0.24) * d.amplitude +
                   Math.sin(i * 0.021 + d.phase * 1.7 - elapsed * 0.18) * d.amplitude * 0.65;
      const cy = d.base + wave;
      attr.setY(i * 2, cy - d.width / 2);
      attr.setY(i * 2 + 1, cy + d.width / 2);
    }
    attr.needsUpdate = true;
    mesh.material.opacity = 0.09 + (Math.sin(elapsed * 0.45 + index) + 1) * 0.035;
  });

  const positions = snowGeo.attributes.position.array;
  for (let i = 0; i < snowCount; i++) {
    const k = i * 3;
    positions[k + 1] -= snowSpeeds[i] * delta;
    positions[k] += Math.sin(elapsed * 0.7 + i) * snowDrifts[i] * delta;
    positions[k + 2] += Math.cos(elapsed * 0.45 + i * 0.2) * 0.12 * delta;
    if (positions[k + 1] < -2.5) {
      positions[k + 1] = 14 + Math.random() * 3;
      positions[k] = (Math.random() - 0.5) * 26;
      positions[k + 2] = (Math.random() - 0.5) * 20;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;
  renderer.render(scene, camera);
}
animate();

setTimeout(launchWishFirework, 700);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  zoom = getResponsiveZoom();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  treeShaderMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  renderer.setSize(window.innerWidth, window.innerHeight);
});