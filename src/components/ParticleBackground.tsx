"use client";

import { useMemo, useRef, useEffect, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "next-themes";

const vertexShader = `
uniform float uTime;
uniform vec3 uMouse;
uniform float uThemeMode;

attribute float aBranchAngle;
attribute float aRadius;
attribute vec3 aRandomness;
attribute float aScale;
attribute vec3 aColor;

varying vec3 vColor;
varying float vDistanceToCenter;

#define MAX_RADIUS 20.0

void main() {
    float inwardSpeed = 0.5;
    float globalRotationSpeed = 0.05;
    float spinFactor = 0.5;
    
    // Calculate current radius with wrapping
    float currentRadius = mod(aRadius - uTime * inwardSpeed, MAX_RADIUS);
    
    // Update angle based on current radius to maintain spiral shape
    float currentAngle = aBranchAngle + currentRadius * spinFactor + (uTime * globalRotationSpeed);
    
    vec3 pos = vec3(
        cos(currentAngle) * currentRadius,
        0.0,
        sin(currentAngle) * currentRadius
    );
    
    // Add randomness (scale down randomness as it gets closer to center)
    float randomnessScale = currentRadius / MAX_RADIUS;
    pos += aRandomness * randomnessScale;
    
    vDistanceToCenter = length(pos);
    
    // Mouse Deflection
    float interactionRadius = 5.0;
    float distToMouse = length(pos - uMouse);
    
    if (distToMouse < interactionRadius) {
        vec3 dir = normalize(pos - uMouse);
        dir.y = 0.0; // Keep repulsion roughly horizontal
        
        float falloff = 1.0 - (distToMouse / interactionRadius);
        falloff = falloff * falloff; // Ease-out
        
        // Deflection strength proportional to distance from center
        float centerFactor = smoothstep(1.0, 15.0, vDistanceToCenter); 
        
        // Prevent repulsion when uMouse is at origin (init state usually)
        float mouseValid = step(0.1, length(uMouse));
        
        pos += dir * falloff * 4.0 * centerFactor * mouseValid;
    }
    
    // Slightly raised center (bulge)
    float height = max(0.0, 1.0 - (vDistanceToCenter / 5.0));
    pos.y += height * 1.5;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Base size attenuation
    float baseSize = 80.0 * aScale;
    float centerGlow = 1.0 + (1.0 - min(vDistanceToCenter / MAX_RADIUS, 1.0)) * 2.0;
    
    // In light mode, particles should be half the size
    float sizeMultiplier = mix(1.0, 0.5, uThemeMode);
    
    gl_PointSize = (baseSize * centerGlow * sizeMultiplier) / -mvPosition.z;
    
    // Dark/Light theme handling for color
    // In light mode, make colors more saturated and less white-washed
    // We mix the original color with a deeper, slightly darker version of itself but keep it vibrant
    vec3 finalColor = mix(aColor, aColor * 0.85, uThemeMode);
    
    vColor = finalColor;
}
`;

const fragmentShader = `
varying vec3 vColor;
varying float vDistanceToCenter;
uniform float uThemeMode;

void main() {
    // 2D Distance to the center of the point
    float dp = distance(gl_PointCoord, vec2(0.5));
    
    // Create a smooth glowing circle
    float glow = 0.05 / dp - 0.1;
    glow = clamp(glow, 0.0, 1.0);
    
    float core = smoothstep(0.5, 0.0, dp);
    core = pow(core, 3.0);
    
    float alpha = clamp(glow + core, 0.0, 1.0);
    
    // Fade boundaries (max radius 20.0)
    float edgeFade = 1.0 - smoothstep(16.0, 20.0, vDistanceToCenter);
    float centerFade = smoothstep(0.0, 1.5, vDistanceToCenter);
    
    float baseOpacity = mix(1.0, 0.8, uThemeMode);
    
    if (uThemeMode > 0.5) {
        // Light mode (Normal blending works better due to white bg)
        // Show normal particles without any glow
        float dotAlpha = smoothstep(0.5, 0.4, dp);
        gl_FragColor = vec4(vColor, dotAlpha * edgeFade * centerFade * baseOpacity);
    } else {
        // Dark mode (Additive blending expects un-premultiplied alpha or just RGB factored by alpha)
        vec3 color = mix(vec3(0.0), vColor, alpha);
        gl_FragColor = vec4(color, alpha * edgeFade * centerFade * baseOpacity);
    }
}
`;

function generateGalaxyAttributes(count: number, isLight: boolean) {
    const aRadius = new Float32Array(count);
    const aBranchAngle = new Float32Array(count);
    const aRandomness = new Float32Array(count * 3);
    const aScale = new Float32Array(count);
    const aColor = new Float32Array(count * 3);

    const colorTarget = new THREE.Color();
    const branches = 8;
    const radius = 18;

    for (let i = 0; i < count; i++) {
        const r = Math.random() * radius;
        aRadius[i] = r;
        aBranchAngle[i] = ((i % branches) / branches) * Math.PI * 2;

        const randomPower = 2.5;
        const spread = 0.4;
        const rx = Math.pow(Math.random(), randomPower) * (Math.random() < 0.5 ? 1 : -1) * spread * r;
        const ry = Math.pow(Math.random(), randomPower) * (Math.random() < 0.5 ? 1 : -1) * spread * r * 0.3;
        const rz = Math.pow(Math.random(), randomPower) * (Math.random() < 0.5 ? 1 : -1) * spread * r;

        aRandomness[i * 3 + 0] = rx;
        aRandomness[i * 3 + 1] = ry;
        aRandomness[i * 3 + 2] = rz;

        aScale[i] = Math.random() * 0.5 + 0.5;

        const hue = isLight
            ? 0.60 + Math.random() * 0.08
            : 0.62 + Math.random() * 0.12;
        const saturation = isLight ? 0.42 : 0.50;
        const lightness = isLight
            ? 0.46 + Math.random() * 0.16
            : 0.62 + Math.random() * 0.20;

        colorTarget.setHSL(hue, saturation, lightness);
        aColor[i * 3 + 0] = colorTarget.r;
        aColor[i * 3 + 1] = colorTarget.g;
        aColor[i * 3 + 2] = colorTarget.b;
    }

    return { aRadius, aBranchAngle, aRandomness, aScale, aColor };
}

function Galaxy({ count = 10000 }) {
    const { theme } = useTheme();
    const mounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    );
    const isLight = mounted && theme === "light";
    const materialRef = useRef<THREE.ShaderMaterial>(null);
    const geometryRef = useRef<THREE.BufferGeometry>(null);
    const { camera } = useThree();
    
    // Raycaster for mouse interaction with the ground plane
    const raycaster = useMemo(() => new THREE.Raycaster(), []);
    const mouseVec = useMemo(() => new THREE.Vector2(), []);
    
    useEffect(() => {
        const handleMouseMove = (event: MouseEvent) => {
            mouseVec.set(
              (event.clientX / window.innerWidth) * 2 - 1,
              -(event.clientY / window.innerHeight) * 2 + 1
            );
        };
        window.addEventListener("mousemove", handleMouseMove, { passive: true });
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, [mouseVec]);

    const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
    const targetVec = useMemo(() => new THREE.Vector3(), []);
    const currentMouseVec = useMemo(() => new THREE.Vector3(), []);

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uMouse: { value: new THREE.Vector3(0, 0, 0) },
        uThemeMode: { value: 0 }
    }), []);

    useEffect(() => {
        if (materialRef.current) {
            materialRef.current.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
            materialRef.current.needsUpdate = true;
            // Three.js uniforms are intentionally mutated in place
            // eslint-disable-next-line react-hooks/immutability -- R3F shader uniform
            uniforms.uThemeMode.value = isLight ? 1 : 0;
        }
    }, [isLight, uniforms]);

    const attributes = useMemo(
        () => generateGalaxyAttributes(count, isLight),
        [count, isLight]
    );

    useEffect(() => {
        if (!geometryRef.current) return;
        const geo = geometryRef.current;
        geo.setAttribute("aRadius", new THREE.BufferAttribute(attributes.aRadius, 1));
        geo.setAttribute("aBranchAngle", new THREE.BufferAttribute(attributes.aBranchAngle, 1));
        geo.setAttribute("aRandomness", new THREE.BufferAttribute(attributes.aRandomness, 3));
        geo.setAttribute("aScale", new THREE.BufferAttribute(attributes.aScale, 1));
        geo.setAttribute("aColor", new THREE.BufferAttribute(attributes.aColor, 3));
    }, [attributes]);

    useFrame((state, delta) => {
        if (!materialRef.current) return;
        
        // eslint-disable-next-line react-hooks/immutability -- R3F shader uniform
        uniforms.uTime.value += delta;
        
        // Only run raycast if mouse is active (not exactly at 0,0 default)
        if (Math.abs(mouseVec.x) > 0.001 || Math.abs(mouseVec.y) > 0.001) {
            raycaster.setFromCamera(mouseVec, camera);
            const intersectsPlane = raycaster.ray.intersectPlane(plane, targetVec);
            
            if (intersectsPlane) {
                // Smoothly move the repulsion center towards the target
                currentMouseVec.lerp(targetVec, 0.05);
                uniforms.uMouse.value.copy(currentMouseVec);
            }
        }
    });

    return (
        <points>
            <bufferGeometry ref={geometryRef}>
                <bufferAttribute
                    attach="attributes-position"
                    args={[new Float32Array(count * 3), 3]}
                />
                <bufferAttribute
                    attach="attributes-aRadius"
                    args={[attributes.aRadius, 1]}
                />
                <bufferAttribute
                    attach="attributes-aBranchAngle"
                    args={[attributes.aBranchAngle, 1]}
                />
                <bufferAttribute
                    attach="attributes-aRandomness"
                    args={[attributes.aRandomness, 3]}
                />
                <bufferAttribute
                    attach="attributes-aScale"
                    args={[attributes.aScale, 1]}
                />
                <bufferAttribute
                    attach="attributes-aColor"
                    args={[attributes.aColor, 3]}
                />
            </bufferGeometry>
            <shaderMaterial
                ref={materialRef}
                depthWrite={false}
                transparent={true}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                uniforms={uniforms}
            />
        </points>
    );
}

function GalaxyScene() {
    const { camera } = useThree();
    
    // Automatically set the camera to look at the center of the galaxy (0,0,0)
    useEffect(() => {
        camera.lookAt(0, 0, 0);
    }, [camera]);
    
    return <Galaxy count={10000} />;
}

export function ParticleBackground() {
  return (
    <div 
      className="fixed inset-0 z-[-1] pointer-events-none bg-background transition-colors duration-500"
      style={{ transform: "translateZ(0)" }}
    >
      {/* Theme-aware radial gradients */}
      <div className="absolute inset-0 bg-radial-page" />

      {/* Grid overlay */}
      <div className="absolute inset-0 bg-grid-overlay pointer-events-none" />
      
      {/* Noise Texture Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`
        }}
      />
      
      {/* Isometric Camera settings */}
      <Canvas 
        camera={{ position: [10, 3, 10], fov: 45, near: 0.1, far: 100 }} 
        dpr={[1, 1.5]}
        gl={{ powerPreference: "high-performance", alpha: true, antialias: false, depth: false, stencil: false }}
      >
        <GalaxyScene />
      </Canvas>
    </div>
  );
}
