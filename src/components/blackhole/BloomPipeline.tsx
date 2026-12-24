"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { BlackHoleConfig, QualityPreset } from "./config";
import {
  postVertex,
  bloomPrefilterFragment,
  bloomDownFragment,
  bloomUpFragment,
  bloomCompositeFragment,
} from "./shaders";
import { useSceneUniforms } from "./timeContext";

/** Smallest mip edge in pixels — stop halving below this */
const MIN_MIP_EDGE = 8;

function makeHdrTarget(w: number, h: number): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

/**
 * HDR bloom for the dark theme.
 *
 * A positive useFrame priority disables R3F's automatic render, so this owns
 * the frame: it draws the scene into a half-float target, builds a dual-filter
 * bloom chain, then composites and tone-maps to the canvas with alpha-correct
 * coverage. Light theme (or GPUs without float targets) renders directly.
 */
export function BloomPipeline({
  config,
  quality,
}: {
  config: BlackHoleConfig;
  quality: QualityPreset;
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const shared = useSceneUniforms();

  const ctx = useMemo(() => {
    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeometry = new THREE.PlaneGeometry(2, 2);
    const quadMesh = new THREE.Mesh(quadGeometry);

    const prefilterMat = new THREE.ShaderMaterial({
      vertexShader: postVertex,
      fragmentShader: bloomPrefilterFragment,
      uniforms: {
        tDiffuse: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uExposure: { value: config.exposure },
        uThreshold: { value: 1.3 },
        uKnee: { value: 0.6 },
      },
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });

    const downMat = new THREE.ShaderMaterial({
      vertexShader: postVertex,
      fragmentShader: bloomDownFragment,
      uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });

    const upMat = new THREE.ShaderMaterial({
      vertexShader: postVertex,
      fragmentShader: bloomUpFragment,
      uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
    });

    const compositeMat = new THREE.ShaderMaterial({
      vertexShader: postVertex,
      fragmentShader: bloomCompositeFragment,
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        uExposure: { value: config.exposure },
        uStrength: { value: 0.9 },
        uFade: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
      blending: THREE.NoBlending,
    });

    return {
      quadCamera,
      quadGeometry,
      quadMesh,
      prefilterMat,
      downMat,
      upMat,
      compositeMat,
      hdrTarget: makeHdrTarget(2, 2),
      mips: [] as THREE.WebGLRenderTarget[],
      size: new THREE.Vector2(),
      bufferSize: new THREE.Vector2(),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep post exposure in sync with config
  useEffect(() => {
    ctx.prefilterMat.uniforms.uExposure.value = config.exposure;
    ctx.compositeMat.uniforms.uExposure.value = config.exposure;
  }, [config.exposure, ctx]);

  useEffect(() => {
    return () => {
      ctx.hdrTarget.dispose();
      ctx.mips.forEach((m) => m.dispose());
      ctx.quadGeometry.dispose();
      ctx.prefilterMat.dispose();
      ctx.downMat.dispose();
      ctx.upMat.dispose();
      ctx.compositeMat.dispose();
    };
  }, [ctx]);

  function resize(w: number, h: number) {
    if (ctx.size.x === w && ctx.size.y === h) return;
    ctx.size.set(w, h);
    ctx.hdrTarget.setSize(w, h);

    const wanted: Array<[number, number]> = [];
    let mw = Math.max(1, w >> 1);
    let mh = Math.max(1, h >> 1);
    while (wanted.length < quality.bloomMips && Math.min(mw, mh) >= MIN_MIP_EDGE) {
      wanted.push([mw, mh]);
      mw = Math.max(1, mw >> 1);
      mh = Math.max(1, mh >> 1);
    }

    while (ctx.mips.length > wanted.length) ctx.mips.pop()!.dispose();
    wanted.forEach(([tw, th], i) => {
      if (ctx.mips[i]) ctx.mips[i].setSize(tw, th);
      else ctx.mips[i] = makeHdrTarget(tw, th);
    });
  }

  function blit(material: THREE.Material, target: THREE.WebGLRenderTarget | null) {
    ctx.quadMesh.material = material;
    gl.setRenderTarget(target);
    gl.render(ctx.quadMesh, ctx.quadCamera);
  }

  useFrame(() => {
    const hdrMode = config.themeMode < 0.5;
    shared.uHdr.value = hdrMode ? 1 : 0;

    if (!hdrMode) {
      gl.setRenderTarget(null);
      gl.render(scene, camera);
      return;
    }

    const buffer = gl.getDrawingBufferSize(ctx.bufferSize);
    const w = Math.max(1, Math.floor(buffer.x));
    const h = Math.max(1, Math.floor(buffer.y));
    resize(w, h);

    // 1. Scene → HDR target
    const prevAutoClear = gl.autoClear;
    gl.autoClear = true;
    gl.setRenderTarget(ctx.hdrTarget);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, false, false);
    gl.render(scene, camera);

    const mips = ctx.mips;
    try {
      if (mips.length > 0) {
        // 2a. Bright prefilter + first downsample
        ctx.prefilterMat.uniforms.tDiffuse.value = ctx.hdrTarget.texture;
        ctx.prefilterMat.uniforms.uTexel.value.set(1 / w, 1 / h);
        blit(ctx.prefilterMat, mips[0]);

        // 2b. Progressive downsample
        for (let i = 1; i < mips.length; i++) {
          const src = mips[i - 1];
          ctx.downMat.uniforms.tDiffuse.value = src.texture;
          ctx.downMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
          blit(ctx.downMat, mips[i]);
        }

        // 2c. Progressive upsample, adding each level onto the next-larger one
        gl.autoClear = false;
        for (let i = mips.length - 1; i > 0; i--) {
          const src = mips[i];
          ctx.upMat.uniforms.tDiffuse.value = src.texture;
          ctx.upMat.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
          blit(ctx.upMat, mips[i - 1]);
        }
      }

      // 3. Composite to the canvas. Divide by level count so bloom brightness
      // does not grow just because a higher tier builds a deeper chain.
      ctx.compositeMat.uniforms.tScene.value = ctx.hdrTarget.texture;
      ctx.compositeMat.uniforms.tBloom.value = mips.length > 0 ? mips[0].texture : ctx.hdrTarget.texture;
      ctx.compositeMat.uniforms.uStrength.value =
        mips.length > 0 ? quality.bloomStrength / mips.length : 0;
      ctx.compositeMat.uniforms.uFade.value = shared.uFade.value;
      blit(ctx.compositeMat, null);
    } finally {
      gl.autoClear = prevAutoClear;
    }
  }, 1);

  return null;
}
