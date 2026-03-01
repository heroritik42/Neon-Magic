// ================= HERO RITIK ULTRA ENGINE + AI VOICE =================

// ===== GLOBALS =====
let scene, camera, renderer, particles;
let particleGeometry, particleMaterial;
let particleScale = 1;
let currentShape = 0;
let magneticMode = false;
let galaxyMode = false;

let lastHandX = 0;
let lastHandY = 0;
let velocity = 0;

let smoothX = 0.5;
let smoothY = 0.5;
let targetScale = 1;

let audioAnalyser = null;
let audioDataArray = null;
let voiceLevel = 0;

// 🌈 RAINBOW
let rainbowHue = 0;
let rainbowSpeed = 0.0025;
let rainbowEnabled = true;

// 🎤 VOICE AI
let recognition = null;
let lastVoiceTime = 0;
const VOICE_COOLDOWN = 800;

let clapThreshold = 0.65;
let lastClapTime = 0;

const SMOOTHING = 0.18;
const shapes = ["heart", "flower", "saturn", "fireworks"];
let positionsArray;

// ================= INIT =================
init();
initAudio();
initVoiceCommands();
initHandTracking();
animate();

// ================= THREE INIT =================
function init() {
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.z = 5;

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  createParticles("heart");

  window.addEventListener("resize", onWindowResize);
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ================= AUDIO =================
function initAudio() {
  navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(stream);

    audioAnalyser = ctx.createAnalyser();
    audioAnalyser.fftSize = 512;
    audioDataArray = new Uint8Array(audioAnalyser.frequencyBinCount);

    src.connect(audioAnalyser);
  }).catch(()=>{});
}

// ================= VOICE COMMANDS =================
function initVoiceCommands() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.warn("Voice commands not supported");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = "en-US";

  recognition.onresult = (event) => {
    const now = performance.now();
    if (now - lastVoiceTime < VOICE_COOLDOWN) return;

    const text =
      event.results[event.results.length - 1][0].transcript
        .toLowerCase()
        .trim();

    console.log("🎤 Voice:", text);
    handleVoiceCommand(text);

    lastVoiceTime = now;
  };

  recognition.onerror = () => recognition.start();
  recognition.onend = () => recognition.start();
  recognition.start();
}

function handleVoiceCommand(text) {
  if (text.includes("galaxy")) galaxyMode = !galaxyMode;
  else if (text.includes("magnetic on")) magneticMode = true;
  else if (text.includes("magnetic off")) magneticMode = false;
  else if (text.includes("change shape")) {
    currentShape = (currentShape + 1) % shapes.length;
    createParticles(shapes[currentShape]);
  }
  else if (text.includes("rainbow on")) rainbowEnabled = true;
  else if (text.includes("rainbow off")) rainbowEnabled = false;
  else if (text.includes("explode")) burstParticles();
  else if (text.includes("reset")) createParticles("heart");
}

// ================= PARTICLES =================
function createParticles(type) {
  if (particles) scene.remove(particles);

  const count = 1800;
  particleGeometry = new THREE.BufferGeometry();
  positionsArray = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    let x, y, z;

    if (type === "heart") {
      const t = Math.random() * Math.PI * 2;
      x = 16 * Math.pow(Math.sin(t), 3);
      y = 13 * Math.cos(t) - 5 * Math.cos(2*t)
        - 2 * Math.cos(3*t) - Math.cos(4*t);
      z = (Math.random() - 0.5) * 2;
      x *= 0.05; y *= 0.05;
    }

    else if (type === "flower") {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sin(6 * a) * 1.5;
      x = Math.cos(a) * r;
      y = Math.sin(a) * r;
      z = (Math.random() - 0.5);
    }

    else if (type === "saturn") {
      const a = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random()*0.4;
      x = Math.cos(a) * r;
      y = (Math.random()-0.5)*0.3;
      z = Math.sin(a) * r;
    }

    else {
      x = (Math.random()-0.5)*4;
      y = (Math.random()-0.5)*4;
      z = (Math.random()-0.5)*4;
    }

    positionsArray[i*3] = x;
    positionsArray[i*3+1] = y;
    positionsArray[i*3+2] = z;
  }

  particleGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positionsArray, 3)
  );

  particleMaterial = new THREE.PointsMaterial({
    size: 0.045,
    color: 0x00ffff,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.95
  });

  particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);
}

// ================= HAND TRACKING =================
function initHandTracking() {
  const video = document.getElementById("webcam");

  navigator.mediaDevices.getUserMedia({ video: true }).then(stream => {
    video.srcObject = stream;
  });

  const hands = new Hands({
    locateFile: file =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
  });

  hands.setOptions({
    maxNumHands: 1,
    modelComplexity: 0,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6,
  });

  hands.onResults(results => {
    if (!results.multiHandLandmarks.length) return;

    const lm = results.multiHandLandmarks[0];

    const handX = lm[9].x;
    const handY = lm[9].y;

    smoothX += (handX - smoothX) * SMOOTHING;
    smoothY += (handY - smoothY) * SMOOTHING;

    const depth = Math.abs(lm[5].x - lm[17].x);
    targetScale = THREE.MathUtils.clamp(depth * 4, 0.6, 2.5);

    velocity = Math.hypot(handX - lastHandX, handY - lastHandY);
    lastHandX = handX;
    lastHandY = handY;

    detectGesture(lm, smoothX, smoothY);
  });

  const cam = new Camera(video, {
    onFrame: async () => {
      await hands.send({ image: video });
    },
    width: 640,
    height: 480,
  });

  cam.start();
}

// ================= GESTURES =================
function detectGesture(landmarks, hx, hy) {
  const fingers = countFingers(landmarks);

  if (fingers === 5) magneticMode = true;
  if (fingers === 0) magneticMode = false;
  if (fingers === 3) galaxyMode = !galaxyMode;
  if (fingers === 4) rainbowEnabled = !rainbowEnabled;

  if (fingers === 1) {
    particleMaterial.color.setHSL(Math.random(),1,0.5);
  }

  if (fingers === 2) {
    currentShape = (currentShape + 1) % shapes.length;
    createParticles(shapes[currentShape]);
  }

  if (velocity > 0.18) burstParticles();
  if (magneticMode) attractParticles(hx, hy);
}

function countFingers(lm) {
  let c = 0;
  if (lm[8].y < lm[6].y) c++;
  if (lm[12].y < lm[10].y) c++;
  if (lm[16].y < lm[14].y) c++;
  if (lm[20].y < lm[18].y) c++;
  if (lm[4].x < lm[3].x) c++;
  return c;
}

// ================= VOICE LEVEL =================
function updateVoiceEffects() {
  if (!audioAnalyser || !audioDataArray) return;

  audioAnalyser.getByteFrequencyData(audioDataArray);

  let sum = 0;
  for (let i = 0; i < audioDataArray.length; i++) sum += audioDataArray[i];

  voiceLevel = sum / audioDataArray.length / 255;

  const now = performance.now();
  if (voiceLevel > clapThreshold && now - lastClapTime > 400) {
    burstParticles();
    lastClapTime = now;
  }

  rainbowSpeed = 0.0025 + voiceLevel * 0.02;
}

// ================= PHYSICS =================
function attractParticles(hx, hy) {
  for (let i = 0; i < positionsArray.length; i += 3) {
    const tx = (hx - 0.5) * 6;
    const ty = -(hy - 0.5) * 6;

    positionsArray[i] += (tx - positionsArray[i]) * 0.02;
    positionsArray[i+1] += (ty - positionsArray[i+1]) * 0.02;
  }
  particleGeometry.attributes.position.needsUpdate = true;
}

function burstParticles() {
  for (let i = 0; i < positionsArray.length; i += 3) {
    positionsArray[i] += (Math.random()-0.5)*0.3;
    positionsArray[i+1] += (Math.random()-0.5)*0.3;
    positionsArray[i+2] += (Math.random()-0.5)*0.3;
  }
  particleGeometry.attributes.position.needsUpdate = true;
}

// ================= ANIMATION =================
function animate() {
  requestAnimationFrame(animate);

  updateVoiceEffects();

  let audioLevel = voiceLevel;

  if (particles) {
    particleScale += (targetScale - particleScale) * 0.12;
    particles.scale.setScalar(particleScale);

    const targetX = (smoothX - 0.5) * 6;
    const targetY = -(smoothY - 0.5) * 4;

    particles.position.x += (targetX - particles.position.x) * 0.12;
    particles.position.y += (targetY - particles.position.y) * 0.12;

    // 🌈 rainbow
    if (particleMaterial && rainbowEnabled) {
      rainbowHue += rainbowSpeed;
      if (rainbowHue > 1) rainbowHue = 0;
      particleMaterial.color.setHSL(rainbowHue, 1, 0.55);
      particleMaterial.opacity = 0.85 + voiceLevel * 0.4;
    }

    if (galaxyMode) {
      particles.rotation.y += 0.01;
      particleMaterial.size = 0.06 + audioLevel * 0.08;
    } else {
      particles.rotation.y += 0.0025;
      particleMaterial.size = 0.045 + audioLevel * 0.06;
    }
  }

  renderer.render(scene, camera);
}