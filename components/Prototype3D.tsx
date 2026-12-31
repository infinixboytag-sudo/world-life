"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

// Prototype: a top-down 3D district of Bonanjo. Procedural materials only (no external assets).
export default function Prototype3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#9fd3e6");
    scene.fog = new THREE.Fog("#c9e6ef", 260, 700);

    const camera = new THREE.PerspectiveCamera(45, mount.clientWidth / mount.clientHeight, 0.5, 1200);
    const target = new THREE.Vector3(0, 0, 0);

    // Sun with soft shadows.
    const sun = new THREE.DirectionalLight("#fff1d6", 2.4);
    sun.position.set(120, 220, 80);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -200; sc.right = 200; sc.top = 200; sc.bottom = -200; sc.far = 600;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    scene.add(new THREE.HemisphereLight("#bfe3ff", "#8a7a5c", 0.9));

    // Procedural noise texture for ground and asphalt (no image files).
    const noiseTexture = (base: string, speck: string, size = 256) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d")!;
      g.fillStyle = base;
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 2500; i++) {
        g.fillStyle = speck;
        g.globalAlpha = Math.random() * 0.25;
        g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
      }
      g.globalAlpha = 1;
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const groundTex = noiseTexture("#d9b98a", "#8a6a3c");
    groundTex.repeat.set(60, 60);
    const asphaltTex = noiseTexture("#4a4f57", "#22262b");
    asphaltTex.repeat.set(20, 20);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(900, 900),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 1 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Roads: two avenues crossing at the centre (Bonanjo).
    const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.9 });
    const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, cast = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = cast;
      m.receiveShadow = true;
      scene.add(m);
      return m;
    };
    addBox(900, 0.2, 60, 0, 0.1, 0, roadMat, false);
    addBox(60, 0.2, 900, 0, 0.1, 0, roadMat, false);
    // Lane markings.
    const lineMat = new THREE.MeshStandardMaterial({ color: "#f4d35e" });
    for (let x = -400; x < 400; x += 24) {
      if (Math.abs(x) < 40) continue;
      addBox(12, 0.22, 0.8, x, 0.12, 0, lineMat, false);
    }
    // Sidewalks.
    const walkMat = new THREE.MeshStandardMaterial({ color: "#e8dcc4", roughness: 0.95 });
    addBox(900, 0.4, 10, 0, 0.2, 40, walkMat, false);
    addBox(900, 0.4, 10, 0, 0.2, -40, walkMat, false);

    // Buildings: seeded pseudo-random blocks along the avenues.
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const palette = ["#f2c14e", "#e76f51", "#2a9d8f", "#315b7d", "#e9c46a", "#f4f1e8", "#8d5524"];
    for (let i = 0; i < 90; i++) {
      const side = rnd() < 0.5 ? -1 : 1;
      const x = -420 + i * 9.5 + rnd() * 3;
      if (Math.abs(x) < 36) continue;
      const h = 8 + rnd() * 26;
      const w = 6 + rnd() * 5;
      const d = 14 + rnd() * 6;
      const mat = new THREE.MeshStandardMaterial({ color: palette[Math.floor(rnd() * palette.length)], roughness: 0.7 });
      addBox(w, h, d, x, h / 2, side * (50 + d / 2), mat);
      // Windows band.
      addBox(w + 0.1, 1.2, d + 0.1, x, h * 0.6, side * (50 + d / 2), new THREE.MeshStandardMaterial({ color: "#2b3f55", roughness: 0.2, metalness: 0.4 }), false);
    }

    // Trees.
    const trunkMat = new THREE.MeshStandardMaterial({ color: "#6b4a2b" });
    const leafMat = new THREE.MeshStandardMaterial({ color: "#2f8a4a", roughness: 0.9 });
    for (let i = 0; i < 30; i++) {
      const x = -400 + rnd() * 800;
      const z = (rnd() < 0.5 ? -1 : 1) * (32 + rnd() * 8);
      if (Math.abs(x) < 30) continue;
      addBox(0.8, 4, 0.8, x, 2, z, trunkMat);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(3 + rnd() * 1.5, 12, 10), leafMat);
      crown.position.set(x, 5.5, z);
      crown.castShadow = true;
      scene.add(crown);
    }

    // Bus stop (Arrêt Bonanjo) in the centre.
    addBox(4, 0.4, 2.2, 14, 0.3, 42, new THREE.MeshStandardMaterial({ color: "#2a9d8f" }));
    addBox(0.2, 3, 0.2, 14, 1.8, 42, new THREE.MeshStandardMaterial({ color: "#222" }));

    // Player: a simple stylised character.
    const player = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 1.4, 6, 12), new THREE.MeshStandardMaterial({ color: "#f4d35e", roughness: 0.6 }));
    body.position.y = 1.5;
    body.castShadow = true;
    player.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), new THREE.MeshStandardMaterial({ color: "#7a4a32" }));
    head.position.y = 3.1;
    head.castShadow = true;
    player.add(head);
    player.position.set(0, 0, 0);
    scene.add(player);

    // Keyboard movement (arrows / ZQSD / WASD).
    const keys = new Set<string>();
    const down = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    const onResize = () => {
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    let frame = 0;
    let last = performance.now();
    const speed = 14;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let dx = 0, dz = 0;
      if (keys.has("arrowup") || keys.has("z") || keys.has("w")) dz -= 1;
      if (keys.has("arrowdown") || keys.has("s")) dz += 1;
      if (keys.has("arrowleft") || keys.has("q") || keys.has("a")) dx -= 1;
      if (keys.has("arrowright") || keys.has("d")) dx += 1;
      if (dx || dz) {
        const len = Math.hypot(dx, dz);
        player.position.x = THREE.MathUtils.clamp(player.position.x + (dx / len) * speed * dt, -440, 440);
        player.position.z = THREE.MathUtils.clamp(player.position.z + (dz / len) * speed * dt, -440, 440);
        player.rotation.y = Math.atan2(dx, dz);
      }
      // Top-down camera following the player.
      target.lerp(player.position, 0.12);
      camera.position.set(target.x + 0, 70, target.z + 55);
      camera.lookAt(target.x, 0, target.z);
      sun.position.set(target.x + 120, 220, target.z + 80);
      sun.target.position.copy(target);
      sun.target.updateMatrixWorld();
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000" }}>
      <div ref={mountRef} style={{ width: "100%", height: "100%" }} />
      <div style={{ position: "absolute", top: 12, left: 12, color: "#fff", font: "600 14px system-ui", background: "rgba(0,0,0,.45)", padding: "8px 12px", borderRadius: 8 }}>
        Prototype 3D · Bonanjo · flèches / ZQSD pour marcher
      </div>
    </div>
  );
}
