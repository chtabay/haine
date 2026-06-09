import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { Indicator } from '../types';

const SCALE = 10; // échelle de la scène

export default function ThreeAxisChart({ indicator }: { indicator: Indicator }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // --- Scène ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      100,
    );
    camera.position.set(SCALE * 1.2, SCALE * 1.1, SCALE * 1.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    // Renderer pour les étiquettes (CSS2D)
    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(container.clientWidth, container.clientHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    container.appendChild(labelRenderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Lumières
    scene.add(new THREE.AmbientLight(0x404040, 2));
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(10, 10, 10);
    scene.add(directionalLight);

    // --- Construction du contenu lié à l'indicateur ---
    const normalize = (value: number, min = -10, max = 10) =>
      ((value - min) / (max - min) - 0.5) * SCALE;

    const createAxis = (dir: THREE.Vector3, color: number) => {
      const material = new THREE.LineBasicMaterial({ color });
      const points = [
        dir.clone().multiplyScalar(-SCALE * 0.6),
        dir.clone().multiplyScalar(SCALE * 0.6),
      ];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      return new THREE.Line(geometry, material);
    };
    scene.add(createAxis(new THREE.Vector3(1, 0, 0), 0xff4444));
    scene.add(createAxis(new THREE.Vector3(0, 1, 0), 0x44ff44));
    scene.add(createAxis(new THREE.Vector3(0, 0, 1), 0x4444ff));

    const createLabel = (text: string, position: THREE.Vector3, className = 'axis-label') => {
      const div = document.createElement('div');
      div.className = className;
      div.textContent = text;
      const label = new CSS2DObject(div);
      label.position.copy(position);
      return label;
    };

    // Labels des axes principaux
    scene.add(createLabel(indicator.axisX.label, new THREE.Vector3(SCALE * 0.7, 0, 0)));
    scene.add(createLabel(indicator.axisY.label, new THREE.Vector3(0, SCALE * 0.7, 0)));
    scene.add(createLabel(indicator.axisZ.label, new THREE.Vector3(0, 0, SCALE * 0.7)));

    // Labels négatifs / positifs
    const axisPolarLabels: Array<[string | undefined, string, THREE.Vector3]> = [
      [indicator.axisX.labelNegative, 'axis-label-negative', new THREE.Vector3(-SCALE * 0.6, -0.5, 0)],
      [indicator.axisX.labelPositive, 'axis-label-positive', new THREE.Vector3(SCALE * 0.6, -0.5, 0)],
      [indicator.axisY.labelNegative, 'axis-label-negative', new THREE.Vector3(-0.5, -SCALE * 0.6, 0)],
      [indicator.axisY.labelPositive, 'axis-label-positive', new THREE.Vector3(-0.5, SCALE * 0.6, 0)],
      [indicator.axisZ.labelNegative, 'axis-label-negative', new THREE.Vector3(0, -0.5, -SCALE * 0.6)],
      [indicator.axisZ.labelPositive, 'axis-label-positive', new THREE.Vector3(0, -0.5, SCALE * 0.6)],
    ];
    for (const [text, className, pos] of axisPolarLabels) {
      if (text) {
        const sign = className.endsWith('positive') ? '+' : '−';
        scene.add(createLabel(`${sign} ${text}`, pos, className));
      }
    }

    // Points de données
    for (const point of indicator.data) {
      const posX = normalize(point.x, indicator.axisX.min, indicator.axisX.max);
      const posY = normalize(point.y, indicator.axisY.min, indicator.axisY.max);
      const posZ = normalize(point.z, indicator.axisZ.min, indicator.axisZ.max);

      const geometry = new THREE.SphereGeometry(SCALE * 0.025, 32, 32);
      const material = new THREE.MeshStandardMaterial({
        color: point.color,
        roughness: 0.5,
        metalness: 0.5,
      });
      const sphere = new THREE.Mesh(geometry, material);
      sphere.position.set(posX, posY, posZ);
      scene.add(sphere);

      scene.add(
        createLabel(point.label, new THREE.Vector3(posX, posY + SCALE * 0.04, posZ), 'point-label'),
      );

      // Ligne de projection vers le plan XZ
      const lineMaterial = new THREE.LineDashedMaterial({
        color: 0xaaaaaa,
        dashSize: 0.1,
        gapSize: 0.1,
      });
      const lineGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(posX, posY, posZ),
        new THREE.Vector3(posX, 0, posZ),
      ]);
      const projectionLine = new THREE.Line(lineGeometry, lineMaterial);
      projectionLine.computeLineDistances();
      scene.add(projectionLine);
    }

    // Grille de référence
    const gridHelper = new THREE.GridHelper(SCALE, 10, 0xcccccc, 0xcccccc);
    gridHelper.material.opacity = 0.2;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    controls.target.set(0, 0, 0);
    camera.lookAt(0, 0, 0);
    controls.update();

    // --- Boucle de rendu ---
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    animate();

    // --- Redimensionnement ---
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width === 0 || height === 0) continue;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        labelRenderer.setSize(width, height);
      }
    });
    resizeObserver.observe(container);

    // --- Nettoyage ---
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      if (container.contains(labelRenderer.domElement))
        container.removeChild(labelRenderer.domElement);
    };
  }, [indicator]);

  return <div ref={containerRef} className="h-full w-full overflow-hidden" />;
}
