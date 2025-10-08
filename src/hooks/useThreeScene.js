import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { FlyControls } from "three/examples/jsm/controls/FlyControls";
import { gsap } from "gsap";
import indiaMap from "../assets/india_map.webp";

export function useThreeScene(controlMode) {
  const mountRef = useRef();
  const canvasRef = useRef();
  const textureRef = useRef();

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Scene + Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111111);

    const camera = new THREE.PerspectiveCamera(
      75,
      mount.clientWidth / mount.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 200);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    // Controls
    const orbitControls = new OrbitControls(camera, renderer.domElement);
    orbitControls.target.set(0, 0, 0);
    orbitControls.enableDamping = true;
    orbitControls.dampingFactor = 0.05;
    orbitControls.enableZoom = true;
    orbitControls.enablePan = true;
    orbitControls.maxPolarAngle = Math.PI / 2;
    orbitControls.minPolarAngle = 0;

    const flyControls = new FlyControls(camera, renderer.domElement);
    flyControls.movementSpeed = 50;
    flyControls.rollSpeed = Math.PI / 12;
    flyControls.dragToLook = true;
    flyControls.autoForward = false;
    flyControls.enabled = false;

    const clock = new THREE.Clock();

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 1));
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight.position.set(50, 100, 50);
    scene.add(directionalLight);

    // Plane with India Map
    let plane;
    const loader = new THREE.TextureLoader();
    loader.load(indiaMap, (texture) => {
      const aspect = texture.image.width / texture.image.height;
      const planeWidth = 200;
      const planeHeight = planeWidth / aspect;

      const geometry = new THREE.PlaneGeometry(planeWidth, planeHeight);
      const material = new THREE.MeshBasicMaterial({ map: texture });
      plane = new THREE.Mesh(geometry, material);
      plane.position.set(0, 0, 0);
      scene.add(plane);
      scene.userData.plane = plane;
    });

    // Raycaster for click-to-zoom
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function onMouseMove(event) {
      mouse.x = (event.clientX / mount.clientWidth) * 2 - 1;
      mouse.y = -(event.clientY / mount.clientHeight) * 2 + 1;
      if (!plane) return;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(plane);
      document.body.style.cursor = intersects.length > 0 ? "pointer" : "default";
    }

    function onClick(event) {
      mouse.x = (event.clientX / mount.clientWidth) * 2 - 1;
      mouse.y = -(event.clientY / mount.clientHeight) * 2 + 1;
      if (!plane) return;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(plane);
      if (intersects.length > 0) {
        const point = intersects[0].point;

        gsap.to(camera.position, {
          x: point.x,
          y: point.y,
          z: 50,
          duration: 1.5,
          onUpdate: () => {
            orbitControls.target.set(point.x, point.y, 0);
            orbitControls.update();
          },
        });
      }
    }

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("click", onClick);

    // Animate loop
    const animate = () => {
      requestAnimationFrame(animate);

      const delta = clock.getDelta();

      if (controlMode === "orbit") {
        orbitControls.enabled = true;
        orbitControls.update();
        flyControls.enabled = false;
      } else {
        flyControls.enabled = true;
        flyControls.update(delta);
        orbitControls.enabled = false;
      }

      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", handleResize);

    // Cleanup
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("click", onClick);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (mount && renderer.domElement) mount.removeChild(renderer.domElement);
    };
  }, [controlMode]);

  return { mountRef, canvasRef, textureRef };
}
