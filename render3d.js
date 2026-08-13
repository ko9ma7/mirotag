import * as THREE from "three";

const host = document.getElementById("threeLayer");

if (host) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  camera.position.set(0, 9, 12);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  host.appendChild(renderer.domElement);

  const group = new THREE.Group();
  scene.add(group);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(28, 18, 18, 12),
    new THREE.MeshBasicMaterial({ color: 0x0b1614, wireframe: true, transparent: true, opacity: 0.22 })
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  const markerGeometry = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const markerMaterial = new THREE.MeshBasicMaterial({ color: 0x36d487, transparent: true, opacity: 0.38 });
  for (let i = 0; i < 90; i += 1) {
    const marker = new THREE.Mesh(markerGeometry, markerMaterial);
    marker.position.set((Math.random() - 0.5) * 24, Math.random() * 2.2, (Math.random() - 0.5) * 14);
    marker.userData.phase = Math.random() * Math.PI * 2;
    group.add(marker);
  }

  const portal = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.035, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0x4fd1ff, transparent: true, opacity: 0.55 })
  );
  portal.position.set(5.4, 0.8, -2.6);
  portal.rotation.x = Math.PI / 2;
  group.add(portal);

  function resize() {
    const rect = host.getBoundingClientRect();
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = Math.max(1, rect.width) / Math.max(1, rect.height);
    camera.updateProjectionMatrix();
  }

  function animate(time) {
    const t = time * 0.001;
    group.rotation.y = Math.sin(t * 0.16) * 0.06;
    portal.rotation.z = t * 0.8;
    group.children.forEach((child) => {
      if (child.userData.phase !== undefined) child.position.y = 0.25 + Math.sin(t * 1.8 + child.userData.phase) * 0.16;
    });
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(animate);
}
