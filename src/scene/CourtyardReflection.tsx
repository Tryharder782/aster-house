import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CubeCamera,
  HalfFloatType,
  UnsignedByteType,
  WebGLCubeRenderTarget,
  type MeshPhysicalMaterial,
} from 'three';
import type { TimeOfDay } from './lighting';
import { reflectionOrigin } from './surfaceShaders';

export function CourtyardReflection({
  material,
  mode,
  enabled,
}: {
  material: MeshPhysicalMaterial;
  mode: TimeOfDay;
  enabled: boolean;
}) {
  const { gl, scene, invalidate } = useThree();
  const maps = useRef(new Map<TimeOfDay, WebGLCubeRenderTarget>());
  const pending = useRef<TimeOfDay | null>(null);
  const apply = (target?: WebGLCubeRenderTarget) => {
    material.envMap = target?.texture ?? null;
    material.userData.localProbe.value = target ? 1 : 0;
    material.needsUpdate = true;
    gl.domElement.dataset.reflection = target ? 'courtyard' : 'sky';
  };
  useEffect(() => {
    const cached = enabled ? maps.current.get(mode) : undefined;
    apply(cached);
    invalidate();
    if (!enabled || cached) return;

    // The first render can spend longer compiling than a timer. Wait for browser frames
    // before starting the grace period so the new sky can actually be seen first.
    let secondFrame = 0;
    let timer = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        timer = window.setTimeout(() => {
          pending.current = mode;
          invalidate();
        }, 650);
      });
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
      window.clearTimeout(timer);
      pending.current = null;
    };
  }, [mode, enabled, gl, invalidate, material]);
  useEffect(() => {
    const targets = maps.current;
    return () => {
      material.envMap = null;
      for (const target of targets.values()) target.dispose();
      targets.clear();
    };
  }, [material]);

  useFrame(() => {
    const requested = pending.current;
    if (!enabled || !requested || requested !== mode || gl.getContext().isContextLost()) return;
    pending.current = null;
    const target = new WebGLCubeRenderTarget(128, {
      type: gl.extensions.has('EXT_color_buffer_float') ? HalfFloatType : UnsignedByteType,
    });
    const probe = new CubeCamera(0.4, 180, target);
    probe.position.copy(reflectionOrigin);
    const shadowsAutoUpdate = gl.shadowMap.autoUpdate;
    const shadowsNeedUpdate = gl.shadowMap.needsUpdate;
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = false;
    try {
      // The material still uses sky IBL here. Assign the local map after the capture.
      probe.update(gl, scene);
      maps.current.set(requested, target);
      apply(target);
    } catch (err) {
      target.dispose();
      throw err;
    } finally {
      gl.shadowMap.autoUpdate = shadowsAutoUpdate;
      gl.shadowMap.needsUpdate = shadowsNeedUpdate;
    }
  });
  return null;
}
