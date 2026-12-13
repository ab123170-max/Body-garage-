import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { BodyMeasurementEntry } from '../shared/types.ts';

interface MalePhysique3DProps {
  current: BodyMeasurementEntry;
  baseline?: BodyMeasurementEntry | null;
}

function buildSculptedTorso(
  shoulderCm: number,
  chestCm: number,
  waistCm: number
): THREE.Group {
  const group = new THREE.Group();

  // Normalize anthropometric scales around athletic reference (Shoulder 118, Chest 102, Waist 82)
  const shoulderScale = THREE.MathUtils.clamp(shoulderCm / 118, 0.78, 1.32);
  const chestScale = THREE.MathUtils.clamp(chestCm / 102, 0.78, 1.34);
  const waistScale = THREE.MathUtils.clamp(waistCm / 82, 0.72, 1.35);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.08,
  });
  const muscleAccentMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.35,
    metalness: 0.14,
  });

  // Lathe torso profile from pelvis (y = 0.88) to clavicle (y = 1.48)
  const torsoProfile = [
    new THREE.Vector2(0.01, 0.86),
    new THREE.Vector2(0.155 * waistScale, 0.92),
    new THREE.Vector2(0.14 * waistScale, 1.04),
    new THREE.Vector2(0.148 * waistScale, 1.15),
    new THREE.Vector2(0.195 * chestScale, 1.31),
    new THREE.Vector2(0.215 * shoulderScale, 1.44),
    new THREE.Vector2(0.085, 1.49),
    new THREE.Vector2(0.01, 1.50),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 32);
  torsoGeo.scale(1.18, 1, 0.72);
  const torso = new THREE.Mesh(torsoGeo, skinMat);
  torso.castShadow = true;
  group.add(torso);

  // Subtle sculpted upper-chest plates
  [-1, 1].forEach((side) => {
    const pecGeo = new THREE.SphereGeometry(0.115, 20, 16);
    pecGeo.scale(chestScale * 0.92, 0.68, 0.52 * chestScale);
    const pec = new THREE.Mesh(pecGeo, muscleAccentMat);
    pec.position.set(side * 0.088 * chestScale, 1.34, 0.092 * chestScale);
    pec.rotation.y = side * -0.18;
    group.add(pec);
  });

  // Neck & Head
  const neckGeo = new THREE.CylinderGeometry(0.052, 0.062, 0.13, 20);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 1.54, 0.0);
  group.add(neck);

  const headGeo = new THREE.SphereGeometry(0.102, 24, 20);
  headGeo.scale(0.86, 1.08, 0.95);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 1.68, 0.01);
  head.castShadow = true;
  group.add(head);

  return group;
}

export const MalePhysique3D: React.FC<MalePhysique3DProps> = ({ current, baseline }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [compareBaseline, setCompareBaseline] = useState(false);

  const activeEntry = compareBaseline && baseline ? baseline : current;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(280, container.clientWidth);
    const height = 340;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererString);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    camera.position.set(0.65, 1.32, 2.75);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.96, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.8;
    controls.maxDistance = 4.5;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minPolarAngle = Math.PI * 0.22;

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(2.2, 3.6, 2.4);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.9);
    rimLight.position.set(-2.4, 2.2, -1.8);
    scene.add(rimLight);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));

    // Studio plinth
    const plinthGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.08, 40);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.45,
      metalness: 0.25,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.04;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const ringGeo = new THREE.RingGeometry(0.56, 0.59, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.082;
    scene.add(ring);

    // Build complete articulated male physique driven by measurements
    const figure = new THREE.Group();
    const { shoulderCm, chestCm, waistCm, armCm, thighCm } = activeEntry;
    const shoulderScale = THREE.MathUtils.clamp(shoulderCm / 118, 0.78, 1.32);
    const armScale = THREE.MathUtils.clamp(armCm / 36, 0.75, 1.38);
    const thighScale = THREE.MathUtils.clamp(thighCm / 57, 0.78, 1.35);

    const limbMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.48,
      metalness: 0.08,
    });
    const deltMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.36,
      metalness: 0.14,
    });

    figure.add(buildSculptedTorso(shoulderCm, chestCm, waistCm));

    // Left & Right Deltoids + Upper Arms + Forearms
    [-1, 1].forEach((side) => {
      const shoulderOffsetX = side * 0.245 * shoulderScale;
      const deltGeo = new THREE.SphereGeometry(0.072 * Math.max(shoulderScale, armScale * 0.95), 20, 16);
      deltGeo.scale(1.05, 1.15, 0.92);
      const delt = new THREE.Mesh(deltGeo, deltMat);
      delt.position.set(shoulderOffsetX, 1.40, 0);
      delt.castShadow = true;
      figure.add(delt);

      const upperArmGeo = new THREE.CapsuleGeometry(0.046 * armScale, 0.21, 8, 16);
      const upperArm = new THREE.Mesh(upperArmGeo, limbMat);
      upperArm.position.set(shoulderOffsetX + side * 0.025, 1.21, 0);
      upperArm.rotation.z = side * -0.10;
      upperArm.castShadow = true;
      figure.add(upperArm);

      const forearmGeo = new THREE.CapsuleGeometry(0.036 * armScale, 0.21, 8, 16);
      const forearm = new THREE.Mesh(forearmGeo, limbMat);
      forearm.position.set(shoulderOffsetX + side * 0.048, 0.96, 0.02);
      forearm.rotation.z = side * -0.06;
      forearm.castShadow = true;
      figure.add(forearm);

      // Thighs + Calves + Feet
      const hipX = side * 0.108;
      const thighGeo = new THREE.CapsuleGeometry(0.074 * thighScale, 0.30, 10, 18);
      const thigh = new THREE.Mesh(thighGeo, limbMat);
      thigh.position.set(hipX, 0.68, 0);
      thigh.rotation.z = side * 0.03;
      thigh.castShadow = true;
      figure.add(thigh);

      const calfGeo = new THREE.CapsuleGeometry(0.049 * Math.sqrt(thighScale), 0.29, 8, 16);
      const calf = new THREE.Mesh(calfGeo, limbMat);
      calf.position.set(hipX, 0.30, -0.01);
      calf.castShadow = true;
      figure.add(calf);

      const footGeo = new THREE.BoxGeometry(0.078, 0.045, 0.18);
      const foot = new THREE.Mesh(footGeo, plinthMat);
      foot.position.set(hipX, 0.105, 0.04);
      figure.add(foot);
    });

    figure.position.y = 0.0;
    scene.add(figure);

    let rafId = 0;
    const renderFrame = () => {
      controls.update();
      renderer.render(scene, camera);
    };

    const onControlChange = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(renderFrame);
    };
    controls.addEventListener('change', onControlChange);

    const onResize = () => {
      if (!container) return;
      const nextW = Math.max(260, container.clientWidth);
      camera.aspect = nextW / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, height);
      renderFrame();
    };
    window.addEventListener('resize', onResize);

    // Initial render + gentle spin settle
    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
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
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [activeEntry]);

  const shoulderWaistRatio =
    activeEntry.waistCm > 0 ? +(activeEntry.shoulderCm / activeEntry.waistCm).toFixed(2) : 0;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-emerald-400">
            Interactive 3D Physique Model · Drag to Orbit
          </p>
          <p className="text-[11px] text-slate-400">
            Scaled strictly from recorded tape measurements ({activeEntry.date}) — not a sensor scan.
          </p>
        </div>

        {baseline && baseline.id !== current.id && (
          <div className="inline-flex rounded-lg bg-slate-800 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCompareBaseline(false)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                !compareBaseline ? 'bg-emerald-600 text-white' : 'text-slate-300'
              }`}
            >
              Current
            </button>
            <button
              type="button"
              onClick={() => setCompareBaseline(true)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                compareBaseline ? 'bg-emerald-600 text-white' : 'text-slate-300'
              }`}
            >
              Baseline
            </button>
          </div>
        )}
      </div>

      <div
        ref={containerRef}
        className="w-full h-[340px] rounded-xl bg-gradient-to-b from-slate-950 to-slate-900 overflow-hidden"
        aria-label="3D Male Physique Measurement Visualization"
      />

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-[11px] font-mono tabular-nums pt-1 border-t border-slate-800">
        <div>
          <span className="text-slate-400 block">Shoulders</span>
          <span className="font-semibold text-white">{activeEntry.shoulderCm} cm</span>
        </div>
        <div>
          <span className="text-slate-400 block">Chest</span>
          <span className="font-semibold text-white">{activeEntry.chestCm} cm</span>
        </div>
        <div>
          <span className="text-slate-400 block">Waist</span>
          <span className="font-semibold text-white">{activeEntry.waistCm} cm</span>
        </div>
        <div>
          <span className="text-slate-400 block">Arms</span>
          <span className="font-semibold text-white">{activeEntry.armCm} cm</span>
        </div>
        <div>
          <span className="text-slate-400 block">Thighs</span>
          <span className="font-semibold text-white">{activeEntry.thighCm} cm</span>
        </div>
        <div>
          <span className="text-slate-400 block">V-Ratio (Est.)</span>
          <span className="font-semibold text-emerald-400">{shoulderWaistRatio}:1</span>
        </div>
      </div>
    </div>
  );
};
