"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import {
  getSpaceState,
  subscribeSpace,
  type SpaceMode,
} from "@/lib/space-store";

function random(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function createCloud(
  positions: Float32Array,
  colors: Float32Array,
  size: number,
  opacity: number,
) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
}

function createStars(count: number, size: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const radius = random(50, 140);
    const theta = random(0, Math.PI * 2);
    const phi = Math.acos(random(-1, 1));
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
    color.setHSL(Math.random() < 0.5 ? 0.6 : 0.08, 0.5, random(0.7, 1));
    colors.set([color.r, color.g, color.b], i * 3);
  }

  return createCloud(positions, colors, size, 0.9);
}

function createGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);

  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,250,220,1)");
  gradient.addColorStop(0.18, "rgba(255,190,90,.9)");
  gradient.addColorStop(0.5, "rgba(255,110,40,.25)");
  gradient.addColorStop(1, "rgba(255,80,20,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

export type SpaceBackgroundProps = {
  mode?: SpaceMode;
  progress?: number;
  planetCount?: number;
};

export function SpaceBackground(props: SpaceBackgroundProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(props.mode ?? "idle");
  const progressRef = useRef(props.progress ?? 0);
  const storeState = useSyncExternalStore(
    subscribeSpace,
    getSpaceState,
    getSpaceState,
  );
  const hoverRef = useRef(false);
  const mode = props.mode ?? storeState.mode;
  const progress = props.progress ?? storeState.progress;
  const planetCount = props.planetCount ?? storeState.planetCount;

  useEffect(() => {
    modeRef.current = mode;
    progressRef.current = progress;
  }, [mode, progress]);

  useEffect(() => {
    hoverRef.current = storeState.hover;
  }, [storeState.hover]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowEnd =
      navigator.hardwareConcurrency <= 4 ||
      window.matchMedia("(max-width: 768px)").matches;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#02030a");
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
    camera.position.set(0, 0, 16);

    const starsA = createStars(lowEnd ? 700 : 1600, 0.35);
    const starsB = createStars(lowEnd ? 500 : 1200, 0.5);
    scene.add(starsA, starsB);

    const galaxyCount = lowEnd ? 3000 : 7000;
    const galaxyPositions = new Float32Array(galaxyCount * 3);
    const galaxyColors = new Float32Array(galaxyCount * 3);
    const inner = new THREE.Color("#ffb067");
    const outer = new THREE.Color("#4a7dff");
    const galaxyColor = new THREE.Color();

    for (let i = 0; i < galaxyCount; i += 1) {
      const radius = Math.pow(Math.random(), 1.5) * 16;
      const angle =
        radius * 0.5 + (i % 3) * ((Math.PI * 2) / 3);
      const spread = 0.5 + radius * 0.12;
      galaxyPositions[i * 3] =
        Math.cos(angle) * radius + random(-1, 1) * spread;
      galaxyPositions[i * 3 + 1] =
        random(-0.5, 0.5) * (1 - radius / 18);
      galaxyPositions[i * 3 + 2] =
        Math.sin(angle) * radius + random(-1, 1) * spread;
      galaxyColor.copy(inner).lerp(outer, Math.min(1, radius / 13));
      galaxyColors.set([galaxyColor.r, galaxyColor.g, galaxyColor.b], i * 3);
    }

    const galaxy = new THREE.Group();
    galaxy.add(createCloud(galaxyPositions, galaxyColors, 0.07, 0.85));
    galaxy.rotation.x = 0.95;
    galaxy.position.set(-2, 2.5, -14);
    galaxy.scale.setScalar(1.15);
    scene.add(galaxy);

    const solarSystem = new THREE.Group();
    const sun = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createGlowTexture(),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sun.scale.setScalar(4.2);
    solarSystem.add(
      sun,
      new THREE.PointLight(0xffe2b0, 2.2, 60),
      new THREE.AmbientLight(0x35406a, 1),
    );

    const planetDefs = [
      [2, 0.14, "#b8aea2", 0.9],
      [3.1, 0.26, "#3d86ff", 0.6],
      [4.2, 0.2, "#d9573a", 0.45],
      [5.6, 0.55, "#d9b98a", 0.28],
      [7.4, 0.45, "#e8d29a", 0.2],
    ] as const;
    const planets: Array<{ pivot: THREE.Group; speed: number }> = [];

    planetDefs.slice(0, planetCount).forEach((def, index) => {
      const [distance, size, color, speed] = def;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(size, 24, 24),
        new THREE.MeshLambertMaterial({ color }),
      );
      const pivot = new THREE.Group();
      mesh.position.x = distance;
      pivot.rotation.y = random(0, Math.PI * 2);
      pivot.add(mesh);
      solarSystem.add(pivot);

      const orbitPoints = Array.from({ length: 97 }, (_, pointIndex) =>
        new THREE.Vector3(
          Math.cos((pointIndex / 96) * Math.PI * 2) * distance,
          0,
          Math.sin((pointIndex / 96) * Math.PI * 2) * distance,
        ),
      );
      solarSystem.add(
        new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(orbitPoints),
          new THREE.LineBasicMaterial({
            color: 0x8fb0ff,
            transparent: true,
            opacity: 0.14,
          }),
        ),
      );

      if (index === 4) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.7, 1.1, 64),
          new THREE.MeshBasicMaterial({
            color: 0xcdb27a,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.65,
          }),
        );
        ring.rotation.x = 1.9;
        mesh.add(ring);
      }
      planets.push({ pivot, speed });
    });

    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.25, 96),
      new THREE.MeshBasicMaterial({
        color: 0x89aaff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      }),
    );
    ripple.rotation.x = Math.PI / 2;
    solarSystem.add(ripple);

    solarSystem.rotation.x = 0.45;
    scene.add(solarSystem);

    const shooterCount = lowEnd ? 1 : 3;
    const shooters = Array.from({ length: shooterCount }, () => {
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(),
          new THREE.Vector3(-3, 1.2, 0),
        ]),
        new THREE.LineBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
        }),
      );
      line.userData = { life: 0, wait: random(1, 5) };
      scene.add(line);
      return line;
    });

    let mouseX = 0;
    let mouseY = 0;
    let scrollProgress = 0;
    let cameraZ = 16;
    let lastTime = performance.now();
    let animationFrame = 0;
    let hidden = false;

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (camera.aspect > 1.1) {
        solarSystem.position.set(6.5, -1.5, -3);
      } else {
        solarSystem.position.set(0, -3.5, -8);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      mouseX = event.clientX / window.innerWidth - 0.5;
      mouseY = event.clientY / window.innerHeight - 0.5;
    };
    const onScroll = () => {
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      scrollProgress = distance > 0 ? window.scrollY / distance : 0;
    };
    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden) lastTime = performance.now();
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    let rippleAge = 0;
    const frame = (now: number) => {
      if (hidden) {
        animationFrame = requestAnimationFrame(frame);
        return;
      }

      const delta = reducedMotion
        ? 0
        : Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const currentMode = modeRef.current;
      const currentProgress = progressRef.current;
      const speedMultiplier =
        currentMode === "uploading"
          ? 1 + currentProgress * 2.5
          : currentMode === "threat" || currentMode === "error"
            ? 0.4
            : hoverRef.current
              ? 1.25
              : 1;

      galaxy.rotation.y += delta * 0.04 * speedMultiplier;
      starsA.rotation.y += delta * 0.004 * speedMultiplier;
      starsB.rotation.y -= delta * 0.006 * speedMultiplier;
      planets.forEach((planet) => {
        planet.pivot.rotation.y += delta * planet.speed * 0.5 * speedMultiplier;
      });

      if (currentMode === "scanning") {
        rippleAge = (rippleAge + delta) % 2.4;
        const scale = 1 + rippleAge * 5;
        ripple.scale.setScalar(scale);
        const rippleMaterial = ripple.material as THREE.MeshBasicMaterial;
        rippleMaterial.opacity = Math.max(0, 0.8 - rippleAge / 3);
      } else {
        rippleAge = 0;
        (ripple.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      const isThreat = currentMode === "threat";
      const isError = currentMode === "error";
      const isSecured = currentMode === "secured";
      const pulse = isSecured && !reducedMotion ? 0.55 + Math.abs(Math.sin(now * 0.006)) * 0.45 : 1;
      sun.scale.setScalar(
        isThreat || isError
          ? 3.5
          : 4.2 * pulse * (hoverRef.current ? 1.1 : 1),
      );
      const sunMaterial = sun.material as THREE.SpriteMaterial;
      sunMaterial.color.set(isThreat || isError ? "#ff5a67" : isSecured ? "#ffd98a" : "#ffffff");

      shooters.forEach((line) => {
        const userData = line.userData as { life: number; wait: number };
        if (userData.life > 0) {
          userData.life -= delta;
          line.position.x += delta * 40;
          line.position.y -= delta * 16;
          (line.material as THREE.LineBasicMaterial).opacity = Math.max(0, userData.life / 0.9);
        } else {
          userData.wait -= delta;
          (line.material as THREE.LineBasicMaterial).opacity = 0;
          if (!reducedMotion && userData.wait <= 0) {
            userData.life = 0.9;
            userData.wait = random(3, 8);
            line.position.set(random(-30, -5), random(8, 20), random(-30, -10));
          }
        }
      });

      cameraZ += (16 - scrollProgress * 7 - cameraZ) * 0.05;
      camera.position.z = cameraZ;
      camera.position.x += (mouseX * 3 - camera.position.x) * 0.04;
      camera.position.y += (-mouseY * 2 - scrollProgress * 4 - camera.position.y) * 0.04;
      camera.lookAt(0, -scrollProgress * 3, 0);
      renderer.render(scene, camera);
      animationFrame = requestAnimationFrame(frame);
    };

    animationFrame = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Line) {
          object.geometry?.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if ("map" in material && material.map) material.map.dispose();
            material.dispose();
          });
        }
      });
      renderer.dispose();
    };
  }, [planetCount]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}
