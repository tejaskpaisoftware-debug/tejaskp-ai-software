"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Renders the 3D Donald Duck GLB model walking realistically left-to-right
 * and right-to-left along the top border of the login card.
 */
export default function DonaldDuckWalker() {
    const mountRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const container = mountRef.current;
        if (!container) return;

        let animId = 0;
        let disposed = false;

        const width = container.clientWidth || 440;
        const height = container.clientHeight || 112;

        const scene = new THREE.Scene();

        // Orthographic-like narrow FOV perspective so perspective distortion stays minimal across width
        const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
        camera.position.set(0, 1.05, 8.2);
        camera.lookAt(0, 0.65, 0);

        const renderer = new THREE.WebGLRenderer({
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        container.innerHTML = "";
        container.appendChild(renderer.domElement);

        // Warm studio lighting matching the obsidian-and-gold theme
        const ambient = new THREE.AmbientLight(0xfff8e7, 1.45);
        scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
        keyLight.position.set(4, 7, 6);
        scene.add(keyLight);

        const goldRim = new THREE.DirectionalLight(0xfbbf24, 1.6);
        goldRim.position.set(-5, 3, -3);
        scene.add(goldRim);

        const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.7);
        fillLight.position.set(-4, 2, 5);
        scene.add(fillLight);

        // Soft contact shadow disc that glides underneath Donald's feet on the card top edge
        const shadowGeo = new THREE.CircleGeometry(0.45, 32);
        const shadowMat = new THREE.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
        });
        const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.set(0, 0.02, 0);
        shadowDisc.scale.set(1.1, 0.6, 1);
        scene.add(shadowDisc);

        const walkerGroup = new THREE.Group();
        scene.add(walkerGroup);

        let mixer: THREE.AnimationMixer | null = null;
        let modelLoaded = false;

        const loader = new GLTFLoader();
        loader.load(
            "/3d/donald_duck.glb",
            (gltf) => {
                if (disposed) return;
                const model = gltf.scene;

                // Normalize scale & align feet flush to y = 0
                const box = new THREE.Box3().setFromObject(model);
                const size = new THREE.Vector3();
                const center = new THREE.Vector3();
                box.getSize(size);
                box.getCenter(center);

                const maxDim = Math.max(size.x, size.y, size.z) || 1;
                const targetHeight = 1.45;
                const scale = targetHeight / maxDim;

                model.scale.setScalar(scale);
                model.position.set(
                    -center.x * scale,
                    -box.min.y * scale,
                    -center.z * scale
                );

                walkerGroup.add(model);

                // Play built-in animation if the GLB includes one (preferring walk/run)
                if (gltf.animations && gltf.animations.length > 0) {
                    mixer = new THREE.AnimationMixer(model);
                    const walkClip =
                        gltf.animations.find((c) => /walk|run|move|stride/i.test(c.name)) ||
                        gltf.animations[0];
                    const action = mixer.clipAction(walkClip);
                    action.play();
                }

                modelLoaded = true;
            },
            undefined,
            (err) => {
                console.warn("Failed to load donald_duck.glb:", err);
            }
        );

        const handleResize = () => {
            if (!container) return;
            const w = container.clientWidth || 440;
            const h = container.clientHeight || 112;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        };
        window.addEventListener("resize", handleResize);

        const clock = new THREE.Clock();
        let posX = -2.1;
        let dir = 1; // 1 = walking right, -1 = walking left
        let currentYaw = Math.PI / 2;
        let walkCycle = 0;

        const animate = () => {
            if (disposed) return;
            const delta = Math.min(clock.getDelta(), 0.05);

            if (modelLoaded) {
                if (mixer) mixer.update(delta);

                // Compute safe horizontal walk span based on viewport aspect ratio
                const walkLimit = Math.max(1.4, Math.min(2.75, camera.aspect * 0.72));
                const speed = 1.15;

                posX += dir * speed * delta;
                if (posX >= walkLimit) {
                    posX = walkLimit;
                    dir = -1;
                } else if (posX <= -walkLimit) {
                    posX = -walkLimit;
                    dir = 1;
                }

                // Smoothly turn around when changing direction
                const targetYaw = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
                let diff = targetYaw - currentYaw;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                currentYaw += diff * Math.min(1, delta * 8);

                // Natural duck-waddle gait + step bounce
                walkCycle += delta * 8.5;
                const stepBob = Math.abs(Math.sin(walkCycle)) * 0.065;
                const waddleRoll = Math.sin(walkCycle) * 0.085;
                const forwardLean = 0.06;

                walkerGroup.position.set(posX, stepBob, 0);
                walkerGroup.rotation.set(forwardLean, currentYaw, waddleRoll);

                shadowDisc.position.x = posX;
                const shadowScale = 1 - stepBob * 1.6;
                shadowDisc.scale.set(1.1 * shadowScale, 0.55 * shadowScale, 1);
            }

            renderer.render(scene, camera);
            animId = requestAnimationFrame(animate);
        };

        animId = requestAnimationFrame(animate);

        return () => {
            disposed = true;
            cancelAnimationFrame(animId);
            window.removeEventListener("resize", handleResize);
            shadowGeo.dispose();
            shadowMat.dispose();
            renderer.dispose();
        };
    }, []);

    return (
        <div
            ref={mountRef}
            aria-hidden="true"
            className="w-full h-24 sm:h-28 pointer-events-none select-none overflow-visible"
        />
    );
}
