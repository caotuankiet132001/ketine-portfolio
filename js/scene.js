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
  g.addColorStop(0.0, "#3a2c0d");
  g.addColorStop(0.4, "#231a09");
  g.addColorStop(0.72, "#120c05");
  g.addColorStop(1.0, "#060402");
  ectx.fillStyle = g; ectx.fillRect(0, 0, 128, 256);
  // a couple of soft light blooms in the env for livelier speculars
  const glow = (x, y, r, col) => { const rg = ectx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, "transparent"); ectx.fillStyle = rg; ectx.fillRect(0, 0, 128, 256); };
  glow(32, 44, 100, "rgba(255,226,150,.8)");
  glow(100, 150, 80, "rgba(214,160,60,.45)");
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  envTex.dispose();
  pmrem.dispose();

  /* ---- Lights ---- */
  scene.add(new THREE.AmbientLight(0x2c2416, 0.65));
  // Two large "power lights" raking in from the top corners of the frame
  const keyL = new THREE.PointLight(0xfff1d4, 260, 80, 2); keyL.position.set(-10, 8, 6);
  const keyR = new THREE.PointLight(0xffe0a4, 220, 80, 2); keyR.position.set(10, 8, 6);
  const fill = new THREE.PointLight(0xf0b45e, 90, 60, 2);  fill.position.set(0, -4, 6);
  scene.add(keyL, keyR, fill);
  // Visible lamp heads in those corners (bloom into soft flares)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2d2 });
  [[-10, 8, 3], [10, 8, 3]].forEach((p) => {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 24), lampMat);
    lamp.position.set(p[0], p[1], p[2]);
    scene.add(lamp);
  });

  /* ---- Gold media gear (built from primitives) ---- */
  const group = new THREE.Group();
  scene.add(group);

  const MAT = {
    gold:   new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 1.0, roughness: 0.26 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0xb8860b, metalness: 1.0, roughness: 0.38 }),
    dark:   new THREE.MeshStandardMaterial({ color: 0x191512, metalness: 0.5, roughness: 0.55 }),
    glass:  new THREE.MeshStandardMaterial({ color: 0x0b0b0d, metalness: 0.4, roughness: 0.05 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x241a08, metalness: 0.2, roughness: 0.4, emissive: 0xffb347, emissiveIntensity: 0.6 }),
  };
  const B = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const C = (rt, rb, h, m, s = 24) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m);
  const put = (mesh, x, y, z, rx = 0, ry = 0, rz = 0) => { mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); return mesh; };
  const HALF = Math.PI / 2;

  // Cinema camera (Sony FX6 / FX3 vibe)
  function cinemaCamera() {
    const g = new THREE.Group();
    g.add(put(B(1.7, 1.05, 1.15, MAT.gold), 0, 0, 0));
    g.add(put(B(1.72, 0.5, 1.17, MAT.bronze), 0, -0.32, 0));
    g.add(put(C(0.42, 0.44, 1.0, MAT.bronze), 1.25, 0, 0, 0, 0, HALF));   // lens
    g.add(put(C(0.5, 0.46, 0.28, MAT.dark), 1.85, 0, 0, 0, 0, HALF));     // hood
    g.add(put(C(0.38, 0.38, 0.05, MAT.glass), 2.0, 0, 0, 0, 0, HALF));    // front element
    g.add(put(C(0.46, 0.46, 0.08, MAT.gold), 0.78, 0, 0, 0, 0, HALF));    // mount ring
    g.add(put(B(0.14, 0.42, 0.14, MAT.gold), -0.45, 0.72, 0));            // handle posts
    g.add(put(B(0.14, 0.42, 0.14, MAT.gold), 0.45, 0.72, 0));
    g.add(put(B(1.25, 0.16, 0.24, MAT.gold), 0, 0.95, 0));                // handle bar
    g.add(put(B(0.55, 0.4, 0.34, MAT.dark), -0.55, 0.15, 0.7));           // EVF
    g.add(put(C(0.16, 0.2, 0.22, MAT.dark), -0.55, 0.15, 0.95, HALF, 0, 0)); // eyecup
    g.add(put(B(0.09, 0.72, 0.96, MAT.dark), -0.9, 0.05, 0.05));          // monitor frame
    g.add(put(B(0.07, 0.66, 0.9, MAT.screen), -0.96, 0.05, 0.05));        // monitor screen
    g.add(put(C(0.1, 0.1, 0.08, MAT.bronze), 0.5, 0.56, 0.3));            // top dial
    return g;
  }

  // Mirrorless stills camera (Sony A7 IV / A7 V vibe)
  function mirrorless() {
    const g = new THREE.Group();
    g.add(put(B(1.25, 0.82, 0.5, MAT.gold), 0, 0, 0));                    // body
    g.add(put(B(0.32, 0.86, 0.56, MAT.bronze), 0.62, 0, 0));             // grip
    g.add(put(B(0.42, 0.26, 0.22, MAT.gold), -0.15, 0.5, 0));            // EVF hump
    g.add(put(C(0.14, 0.14, 0.1, MAT.bronze), 0.4, 0.5, 0, HALF, 0, 0)); // mode dial
    g.add(put(B(0.16, 0.06, 0.12, MAT.dark), -0.15, 0.66, 0));           // hot shoe
    g.add(put(C(0.34, 0.36, 0.5, MAT.bronze), 0, -0.05, 0.5, HALF, 0, 0)); // lens
    g.add(put(C(0.3, 0.3, 0.05, MAT.glass), 0, -0.05, 0.78, HALF, 0, 0));  // front glass
    g.add(put(C(0.38, 0.38, 0.06, MAT.gold), 0, -0.05, 0.3, HALF, 0, 0));  // mount ring
    g.add(put(B(0.5, 0.34, 0.03, MAT.screen), -0.1, -0.05, -0.27));       // rear screen
    return g;
  }

  // Handheld gimbal (DJI RS4 Pro vibe)
  function gimbal() {
    const g = new THREE.Group();
    g.add(put(C(0.24, 0.26, 1.1, MAT.gold), 0, -0.6, 0));                 // grip
    g.add(put(B(0.56, 0.48, 0.18, MAT.dark), 0, 0.05, 0.14));            // screen housing
    g.add(put(B(0.5, 0.42, 0.12, MAT.screen), 0, 0.05, 0.2));            // touchscreen
    g.add(put(C(0.16, 0.16, 0.5, MAT.bronze), 0, 0.55, 0));              // pan post
    g.add(put(C(0.26, 0.26, 0.3, MAT.gold), 0, 0.85, 0));                // pan motor
    g.add(put(B(0.16, 0.16, 0.9, MAT.bronze), 0, 1.0, 0.4));             // arm to roll
    g.add(put(C(0.26, 0.26, 0.3, MAT.gold), 0, 1.0, 0.9, HALF, 0, 0));   // roll motor
    g.add(put(B(0.7, 0.16, 0.16, MAT.bronze), 0.4, 0.7, 0.9));           // tilt arm
    g.add(put(C(0.24, 0.24, 0.28, MAT.gold), 0.8, 0.4, 0.9, 0, 0, HALF)); // tilt motor
    g.add(put(B(0.7, 0.5, 0.6, MAT.gold), 0.5, 0.35, 0.55));             // mounted cam body
    g.add(put(C(0.2, 0.22, 0.4, MAT.bronze), 0.5, 0.35, 0.95, HALF, 0, 0)); // cam lens
    g.add(put(C(0.17, 0.17, 0.04, MAT.glass), 0.5, 0.35, 1.16, HALF, 0, 0)); // cam glass
    return g;
  }

  const rigs = [
    { make: cinemaCamera, p: [-3.9, 0.3, 0],  s: 0.95, ry: 0.5 },
    { make: gimbal,       p: [3.8, -0.7, -1], s: 0.95, ry: -0.4 },
    { make: mirrorless,   p: [0.7, 2.5, -3],  s: 0.9,  ry: 0.3 },
  ];

  const shapes = [];
  rigs.forEach((r, i) => {
    const rig = r.make();
    rig.position.set(r.p[0], r.p[1], r.p[2]);
    rig.scale.setScalar(r.s);
    rig.rotation.y = r.ry;
    rig.userData = {
      floatAmp: 0.22 + (i % 3) * 0.1,
      floatSpd: 0.32 + (i % 3) * 0.08,
      phase: i * 2.1,
      baseY: r.p[1],
      rot: new THREE.Vector3(0, 0.12 - i * 0.025, 0), // gentle turntable spin (Y only)
    };
    group.add(rig);
    shapes.push(rig);
  });

  /* ---- Particle field ---- */
  const pCount = isSmall ? 220 : 440;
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
  rg.addColorStop(0, "rgba(255,244,210,0.95)");
  rg.addColorStop(0.4, "rgba(240,200,120,0.5)");
  rg.addColorStop(1, "rgba(240,200,120,0)");
  sctx.fillStyle = rg; sctx.fillRect(0, 0, 64, 64);
  const sprite = new THREE.CanvasTexture(sprCanvas);

  const pMat = new THREE.PointsMaterial({
    size: 0.08, map: sprite, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, color: 0xffe6ad, opacity: 0.85,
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
    isSmall ? 0.5 : 0.62, // strength — restrained, tasteful gold glint
    0.55, // radius
    0.45  // threshold → only bright gold speculars/particles bloom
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

    // Bloom only while the hero is on screen; elsewhere keep rendering (and
    // reacting to the mouse) with the cheaper direct render so nothing freezes.
    if (useBloom && heroVisible) composer.render();
    else renderer.render(scene, camera);
  }

  const pause = () => { if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } };
  const maybeStart = () => {
    if (rafId === null && !stopped && !document.hidden) {
      clock.getDelta(); // drop accumulated idle-time delta
      loop();
    }
  };

  // Pause the render loop while the tab is hidden…
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); else maybeStart(); });

  // Track hero visibility to gate ONLY the expensive bloom pass — the scene
  // keeps rendering and following the mouse even when scrolled far down.
  const heroEl = document.getElementById("hero");
  if (heroEl && "IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      heroVisible = entries.some((e) => e.isIntersecting);
    }, { threshold: 0, rootMargin: "10% 0px 10% 0px" }).observe(heroEl);
  }

  // First render + fade in
  composer.render();
  canvas.classList.add("is-ready");
  loop();
}

boot();
