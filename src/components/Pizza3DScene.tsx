'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export function Pizza3DScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 4.1, 5.2);
    camera.lookAt(0, 0.1, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio warm Italian lighting
    const ambient = new THREE.AmbientLight(0xfff1dc, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffdfb8, 2.2);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xe05a33, 2.6, 18);
    rimLight.position.set(-4.5, 2.5, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xf6c97e, 1.3, 14);
    fillLight.position.set(3.5, 1.8, -3);
    scene.add(fillLight);

    // Pizza root group
    const pizza = new THREE.Group();
    scene.add(pizza);

    // 1. Stone / walnut serving peel underneath
    const boardGeo = new THREE.CylinderGeometry(2.38, 2.45, 0.14, 48);
    const boardMat = new THREE.MeshStandardMaterial({
      color: 0x3b2a22,
      roughness: 0.78,
      metalness: 0.05,
    });
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.y = -0.16;
    pizza.add(board);

    // 2. Base dough disc
    const baseGeo = new THREE.CylinderGeometry(2.02, 2.04, 0.14, 48);
    const crustMat = new THREE.MeshStandardMaterial({
      color: 0xd99b52,
      roughness: 0.82,
      metalness: 0.02,
    });
    const base = new THREE.Mesh(baseGeo, crustMat);
    base.position.y = -0.02;
    pizza.add(base);

    // 3. Puffed artisanal cornicione (crust ring) with organic blister bumps
    const crustGeo = new THREE.TorusGeometry(1.94, 0.23, 22, 64);
    const pos = crustGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(y, x);
      const wave = 1 + 0.05 * Math.sin(angle * 7) + 0.03 * Math.cos(angle * 13);
      pos.setXYZ(i, x * wave, y * wave, z * (1 + 0.12 * Math.sin(angle * 9)));
    }
    crustGeo.computeVertexNormals();
    const crust = new THREE.Mesh(crustGeo, crustMat);
    crust.rotation.x = Math.PI / 2;
    crust.position.y = 0.08;
    pizza.add(crust);

    // Subtle wood-fired char blisters on crust
    const charMat = new THREE.MeshStandardMaterial({ color: 0x3c2114, roughness: 0.9 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.12;
      const blister = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (i % 3) * 0.02, 10, 10), charMat);
      blister.scale.set(1.2, 0.45, 0.9);
      blister.position.set(Math.cos(a) * 1.94, 0.27, Math.sin(a) * 1.94);
      pizza.add(blister);
    }

    // 4. San Marzano tomato sauce
    const sauceGeo = new THREE.CylinderGeometry(1.78, 1.78, 0.05, 48);
    const sauceMat = new THREE.MeshStandardMaterial({
      color: 0xa92616,
      roughness: 0.36,
      metalness: 0.05,
    });
    const sauce = new THREE.Mesh(sauceGeo, sauceMat);
    sauce.position.y = 0.06;
    pizza.add(sauce);

    // 5. Melted fior di latte mozzarella pools
    const mozzMat = new THREE.MeshStandardMaterial({
      color: 0xfdf6e6,
      roughness: 0.32,
      metalness: 0.02,
    });
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.2;
      const r = i % 2 === 0 ? 1.15 : 0.72;
      const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.05, 18), mozzMat);
      patch.scale.set(1.15, 1, 0.85);
      patch.rotation.y = a;
      patch.position.set(Math.cos(a) * r, 0.095, Math.sin(a) * r);
      pizza.add(patch);
    }

    // 6. Signature creamy whole Burrata in the center
    const burrataMat = new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.26,
      metalness: 0.03,
    });
    const burrata = new THREE.Mesh(new THREE.SphereGeometry(0.46, 28, 20), burrataMat);
    burrata.scale.set(1.08, 0.68, 1.05);
    burrata.position.set(0, 0.24, 0);
    pizza.add(burrata);

    // 7. Crispy pepperoni / bresaola slices
    const pepMat = new THREE.MeshStandardMaterial({
      color: 0x8f1d14,
      roughness: 0.42,
      metalness: 0.08,
    });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = i % 2 === 0 ? 1.32 : 0.94;
      const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 20), pepMat);
      slice.position.set(Math.cos(a) * r, 0.125, Math.sin(a) * r);
      slice.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.05;
      pizza.add(slice);
    }

    // 8. Taggiasca olives & cherry tomatoes
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x261d22, roughness: 0.25, metalness: 0.1 });
    const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xd93524, roughness: 0.22, metalness: 0.06 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const olive = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), oliveMat);
      olive.scale.set(1.2, 0.75, 0.9);
      olive.position.set(Math.cos(a) * 1.45, 0.135, Math.sin(a) * 1.45);
      pizza.add(olive);

      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), tomatoMat);
      cherry.scale.set(1, 0.65, 1);
      cherry.position.set(Math.cos(a + 0.28) * 1.05, 0.145, Math.sin(a + 0.28) * 1.05);
      pizza.add(cherry);
    }

    // 9. Fresh emerald basil leaves (3D curved discs)
    const basilMat = new THREE.MeshStandardMaterial({
      color: 0x2f6a34,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    const basilPositions = [
      [0.12, 0.52, 0.08, 0.3],
      [-0.18, 0.49, -0.06, -0.8],
      [0.85, 0.17, 0.52, 1.2],
      [-0.92, 0.17, 0.42, 2.3],
      [0.35, 0.17, -1.05, 0.7],
      [-0.52, 0.17, -0.92, -1.4],
      [1.15, 0.17, -0.35, 2.0],
    ];
    for (const [bx, by, bz, rot] of basilPositions) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), basilMat);
      leaf.scale.set(1.45, 0.14, 0.78);
      leaf.position.set(bx, by, bz);
      leaf.rotation.set(0.18, rot, 0.12);
      pizza.add(leaf);
    }

    // 10. Floating warm wood-oven embers / flour particles
    const particleCount = 45;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.6 + Math.random() * 2.4;
      const theta = Math.random() * Math.PI * 2;
      pPositions[i * 3] = Math.cos(theta) * r;
      pPositions[i * 3 + 1] = -0.5 + Math.random() * 2.6;
      pPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xf4c47a,
      size: 0.06,
      transparent: true,
      opacity: 0.75,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Interactive pointer drag rotation
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = 0.4;
    let targetRotX = 0.18;
    let currentRotY = 0.4;
    let currentRotX = 0.18;

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';
    domEl.style.touchAction = 'none';

    function onPointerDown(e: PointerEvent) {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      domEl.style.cursor = 'grabbing';
      domEl.setPointerCapture(e.pointerId);
    }

    function onPointerMove(e: PointerEvent) {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotY += dx * 0.012;
      targetRotX = Math.max(-0.45, Math.min(0.65, targetRotX + dy * 0.008));
    }

    function onPointerUp(e: PointerEvent) {
      isDragging = false;
      domEl.style.cursor = 'grab';
      try {
        domEl.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointercancel', onPointerUp);

    function onResize() {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    function animate() {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!prefersReduced && !isDragging) {
        targetRotY += 0.0045;
      }

      currentRotY += (targetRotY - currentRotY) * 0.09;
      currentRotX += (targetRotX - currentRotX) * 0.09;

      pizza.rotation.y = currentRotY;
      pizza.rotation.x = currentRotX;
      pizza.position.y = prefersReduced ? 0 : Math.sin(t * 1.4) * 0.09;

      if (!prefersReduced) {
        particles.rotation.y = t * 0.08;
      }

      renderer.render(scene, camera);
    }
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative h-full w-full select-none">
      <div ref={containerRef} className="h-full w-full" aria-label="Pizza artisanale interactive en 3D" />
      <div className="pointer-events-none absolute right-3 bottom-3 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[11px] font-medium text-[#f4dfc0] backdrop-blur-sm">
        Glissez pour tourner en 3D · 360°
      </div>
    </div>
  );
}
