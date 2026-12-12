import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { TextureLoader, RepeatWrapping, type Texture, type MeshPhysicalMaterial } from 'three';
import type { TimeOfDay } from './lighting';

// The complex is static. Capture each lighting state once at authoring time,
// then adjust the reflected ray per pane as the viewer moves.
export function CourtyardReflection({
  material,
  mode,
  enabled,
}: {
  material: MeshPhysicalMaterial;
  mode: TimeOfDay;
  enabled: boolean;
}) {
  const { gl, invalidate } = useThree();
  const cache = useRef(new Map<TimeOfDay, Texture>());
  useEffect(() => {
    const maps = cache.current;
    return () => {
      maps.forEach((texture) => texture.dispose());
      maps.clear();
    };
  }, []);
  useEffect(() => {
    const apply = (texture?: Texture) => {
      material.userData.courtyardMap.value = texture ?? null;
      material.userData.localProbe.value = texture ? 1 : 0;
      gl.domElement.dataset.reflection = texture ? 'courtyard' : 'sky';
      invalidate();
    };
    const cached = enabled ? cache.current.get(mode) : undefined;
    apply(cached);
    if (!enabled || cached) return;
    let active = true;
    new TextureLoader().load(
      '/assets/views/probe-' + mode + '.webp',
      (texture) => {
        if (!active) {
          texture.dispose();
          return;
        }
        texture.wrapS = RepeatWrapping;
        cache.current.set(mode, texture);
        apply(texture);
      },
      undefined,
      () => {
        if (active) apply();
      },
    );
    return () => {
      active = false;
    };
  }, [material, mode, enabled, gl, invalidate]);
  return null;
}
