/* =========================================================
   KETINE v2 — 3D hero scene (Three.js)
   Glowing crystalline shapes + particle field + selective bloom.
   Fails silently to the CSS aurora background if the CDN /
   WebGL is unavailable, and adapts quality to the device.
   ========================================================= */

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = document.getElementById("scene");

async function boot() {
  if (!canvas || prefersReduced) return;

  // WebGL support probe (release the throwaway context immediately)
  try {
    const test = document.createElement("canvas");
    const gl = test.getContext("webgl2") || test.getContext("webgl");
    if (!gl) return;
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
  } catch (_) { return; }

  let THREE, EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
  try {
    THREE = await import("three");
    ({ EffectComposer } = await import("three/addons/postprocessing/EffectComposer.js"));
    ({ RenderPass } = await import("three/addons/postprocessing/RenderPass.js"));
    ({ UnrealBloomPass } = await import("three/addons/postprocessing/UnrealBloomPass.js"));
    ({ OutputPass } = await import("three/addons/postprocessing/OutputPass.js"));
  } catch (err) {
    console.warn("[KETINE] Three.js unavailable — using CSS background.", err);
    return;
  }

  const isSmall = window.innerWidth < 768;
  const DPR = Math.min(window.devicePixelRatio || 1, isSmall ? 1.25 : 1.5);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 12);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  /* ---- Procedural gradient environment for glossy, tinted reflections ---- */
  const envCanvas = document.createElement("canvas");
  envCanvas.width = 128; envCanvas.height = 256;
  const ectx = envCanvas.getContext("2d");
  const g = ectx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "#241a5c");
  g.addColorStop(0.35, "#12204a");
  g.addColorStop(0.6, "#0a1836");
  g.addColorStop(1.0, "#04030a");
  ectx.fillStyle = g; ectx.fillRect(0, 0, 128, 256);
  // a couple of soft light blooms in the env for livelier speculars
  const glow = (x, y, r, col) => { const rg = ectx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, "transparent"); ectx.fillStyle = rg; ectx.fillRect(0, 0, 128, 256); };
  glow(34, 50, 90, "rgba(139,92,246,.5)");
  glow(96, 150, 90, "rgba(34,211,238,.4)");
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  envTex.dispose();
  pmrem.dispose();

  /* ---- Lights ---- */
  scene.add(new THREE.AmbientLight(0x404060, 0.6));
  const lights = [
    new THREE.PointLight(0x8b5cf6, 60, 40),
    new THREE.PointLight(0x22d3ee, 55, 40),
    new THREE.PointLight(0xf472b6, 45, 40),
  ];
  lights[0].position.set(-6, 4, 6);
  lights[1].position.set(6, -3, 5);
  lights[2].position.set(0, 5, -4);
  lights.forEach((l) => scene.add(l));

  /* ---- Crystalline shapes (a few, deliberately composed) ---- */
  const group = new THREE.Group();
  scene.add(group);

  const shapeDefs = [
    { geo: new THREE.IcosahedronGeometry(1, 0),  color: 0x8b5cf6, p: [-4.4, 1.6, 0],  s: 1.5 },
    { geo: new THREE.OctahedronGeometry(1, 0),   color: 0x22d3ee, p: [4.3, -1.4, -1], s: 1.25 },
    { geo: new THREE.DodecahedronGeometry(1, 0), color: 0xf472b6, p: [3.1, 2.4, -2],  s: 0.95 },
    { geo: new THREE.IcosahedronGeometry(1, 0),  color: 0x818cf8, p: [-0.2, -0.6, -3], s: 2.4 },
  ];

  const shapes = [];
  shapeDefs.forEach((def, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0a0a16,
      metalness: 0.6,
      roughness: 0.1,
      emissive: def.color,
      emissiveIntensity: 0.25,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(def.geo, mat);

    // Glowing wireframe overlay (additive) → the selective "3D glow" edge look
    const wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(def.geo),
      new THREE.LineBasicMaterial({ color: def.color, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending })
    );
    mesh.add(wire);

    mesh.position.set(...def.p);
    mesh.scale.setScalar(def.s);
    mesh.userData = {
      floatAmp: 0.28 + (i % 3) * 0.14,
      floatSpd: 0.45 + (i % 4) * 0.12,
      phase: i * 1.7,
      baseY: def.p[1],
      rot: new THREE.Vector3(0.12 + i * 0.04, 0.18 - i * 0.03, 0.06),
    };
    group.add(mesh);
    shapes.push(mesh);
  });

  /* ---- Particle field ---- */
  const pCount = isSmall ? 320 : 650;
  const pGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 26;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2;
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));

  const sprCanvas = document.createElement("canvas");
  sprCanvas.width = sprCanvas.height = 64;
  const sctx = sprCanvas.getContext("2d");
  const rg = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(255,255,255,0.95)");
  rg.addColorStop(0.4, "rgba(160,200,255,0.5)");
  rg.addColorStop(1, "rgba(160,200,255,0)");
  sctx.fillStyle = rg; sctx.fillRect(0, 0, 64, 64);
  const sprite = new THREE.CanvasTexture(sprCanvas);

  const pMat = new THREE.PointsMaterial({
    size: 0.09, map: sprite, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xbcd4ff, opacity: 0.9,
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  /* ---- Post-processing: selective bloom (edges + particles glow) ---- */
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(DPR);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    isSmall ? 0.6 : 0.75, // strength
    0.5,  // radius
    0.35  // threshold → only bright edges/particles bloom, dark bodies don't
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  let useBloom = true;

  /* ---- Pointer parallax + scroll linkage ---- */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("mousemove", (e) => {
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  });
  let scrollN = 0;
  window.addEventListener("scroll", () => {
    scrollN = Math.min(window.scrollY / (window.innerHeight * 1.2), 1);
  }, { passive: true });

  /* ---- Resize (debounced; ignores mobile URL-bar height noise) ---- */
  let lastW = window.innerWidth, lastH = window.innerHeight, rzTimer = null;
  const doResize = (w, h) => {
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h); composer.setSize(w, h);
  };
  window.addEventListener("resize", () => {
    clearTimeout(rzTimer);
    rzTimer = setTimeout(() => {
      const w = window.innerWidth, h = window.innerHeight;
      if (w === lastW && Math.abs(h - lastH) < 120) return; // URL-bar show/hide → skip
      lastW = w; lastH = h; doResize(w, h);
    }, 160);
  });

  /* ---- Animate (single rAF chain; adaptive quality) ---- */
  const clock = new THREE.Clock();
  let rafId = null, stopped = false, heroVisible = true;
  let fpsAcc = 0, fpsFrames = 0, downgrades = 0;

  function loop() {
    if (stopped) { rafId = null; return; }
    rafId = requestAnimationFrame(loop);

    const dt = clock.getDelta();      // real per-frame delta (read BEFORE elapsed)
    const t = clock.elapsedTime;

    // Adaptive quality: sample fps and back off on weak GPUs
    if (dt > 0) { fpsAcc += dt; fpsFrames++; }
    if (fpsFrames >= 60) {
      const fps = fpsFrames / fpsAcc;
      fpsAcc = 0; fpsFrames = 0;
      if (fps < 40 && useBloom) { useBloom = false; downgrades++; }
      else if (fps < 24) {
        if (++downgrades >= 2) { stopped = true; canvas.classList.remove("is-ready"); return; }
      }
    }

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    shapes.forEach((m) => {
      const u = m.userData;
      m.rotation.x += u.rot.x * dt;
      m.rotation.y += u.rot.y * dt;
      m.rotation.z += u.rot.z * dt;
      m.position.y = u.baseY + Math.sin(t * u.floatSpd + u.phase) * u.floatAmp;
    });

    group.rotation.y = pointer.x * 0.35 + scrollN * 0.9;
    group.rotation.x = pointer.y * 0.22 + scrollN * 0.28;
    particles.rotation.y = t * 0.02;

    camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.04;
    camera.position.y += (-pointer.y * 0.9 - camera.position.y) * 0.04;
    camera.position.z = 12 + scrollN * 3.5;
    camera.lookAt(0, 0, 0);

    if (useBloom) composer.render();
    else renderer.render(scene, camera);
  }

  const pause = () => { if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } };
  const maybeStart = () => {
    if (rafId === null && !stopped && heroVisible && !document.hidden) {
      clock.getDelta(); // drop accumulated idle-time delta
      loop();
    }
  };

  // Pause the render loop while the tab is hidden…
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); else maybeStart(); });

  // …and while the hero (the only place the 3D is seen) is scrolled away.
  const heroEl = document.getElementById("hero");
  if (heroEl && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      heroVisible = entries.some((e) => e.isIntersecting);
      if (heroVisible) maybeStart(); else pause();
    }, { threshold: 0 }).observe(heroEl);
  }

  // First render + fade in
  composer.render();
  canvas.classList.add("is-ready");
  loop();
}

boot();
