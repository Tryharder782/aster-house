import { useEffect, useLayoutEffect, useMemo } from 'react';
import { useTexture } from '@react-three/drei';
import {
  CanvasTexture,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
} from 'three';
import { shadeRoad, shadePromenade, alongGrain } from './landscapeMaterials';
import { makeWindowInterior } from './windowInteriors';
import { makeRubberTextures } from './rubberTexture';
import { setSurfaceProjection, setWindowFresnel } from './surfaceShaders';

function pattern(kind: 'wood' | 'linen') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d')!;
  let seed = 73;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  c.fillStyle = kind === 'wood' ? '#8b7150' : '#d9d1bf';
  c.fillRect(0, 0, 512, 512);
  if (kind === 'wood') {
    // Thin, longitudinal growth rings. Each timber gets its own UV offset.
    c.fillStyle = '#ad7848';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 950; i++) {
      const x = random() * 512;
      c.lineWidth = random() * 2 + 0.3;
      c.strokeStyle =
        random() < 0.55
          ? 'rgba(69,37,24,' + random() * 0.31 + ')'
          : 'rgba(244,187,106,' + random() * 0.27 + ')';
      c.beginPath();
      c.moveTo(x, 0);
      for (let y = 0; y <= 512; y += 8) {
        const wave =
          Math.sin((y * Math.PI) / 128 + x * 0.019) * 3 + Math.cos((y * Math.PI) / 256 + x * 0.05);
        const knot = (x - 295) * Math.exp(-((x - 295) ** 2 / 340 + (y - 320) ** 2 / 16000));
        c.lineTo(x + wave + knot * 1.2, y);
      }
      c.stroke();
    }
  }
  for (let i = 0; i < 20000; i++) {
    c.fillStyle = `rgba(${random() > 0.5 ? '255,255,255' : '0,0,0'},${random() * 0.09})`;
    c.fillRect(random() * 512, random() * 512, 1, 1);
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  if (kind === 'wood') texture.repeat.setScalar(0.65);
  return texture;
}
export function useMaterials(evening = false) {
  const loaded = useTexture([
    '/assets/architecture/stone-color.webp',
    '/assets/architecture/stone-normal.webp',
    '/assets/architecture/stone-rough.webp',
    '/assets/architecture/grass-color.webp',
    '/assets/architecture/grass-normal.webp',
    '/assets/architecture/pavers-color.webp',
    '/assets/architecture/pavers-normal.webp',
    '/assets/architecture/pavers-rough.webp',
    '/assets/architecture/asphalt-color.webp',
    '/assets/architecture/asphalt-normal.webp',
    '/assets/architecture/asphalt-rough.webp',
  ]);
  const result = useMemo(() => {
    const textures = loaded.map((t) => t.clone());
    textures.forEach((t) => {
      t.wrapS = t.wrapT = RepeatWrapping;
      t.anisotropy = 8;
      t.needsUpdate = true;
    });
    for (const index of [0, 3, 5, 8]) textures[index].colorSpace = SRGBColorSpace;
    textures[3].repeat.set(16, 16);
    textures[4].repeat.set(16, 16);
    for (const index of [5, 6, 7]) textures[index].repeat.setScalar(1 / 1.9);
    for (const index of [8, 9, 10]) textures[index].repeat.setScalar(1 / 2.1);
    const wood = pattern('wood'),
      linen = pattern('linen');
    const stone = new MeshStandardMaterial({
      map: textures[0],
      normalMap: textures[1],
      roughnessMap: textures[2],
      normalScale: new Vector2(0.14, 0.14),
      color: '#fff8ed',
      roughness: 0.84,
    });
    const cladding = stone.clone();
    cladding.normalScale.set(0.3, 0.3);
    cladding.color.set('#fffaf4').multiplyScalar(1.29);
    cladding.roughness = 0.94;
    setSurfaceProjection(cladding, 2.25, true);
    const graphite = stone.clone();
    graphite.color.set('#626e77');
    graphite.normalScale.setScalar(0.31);
    graphite.roughness = 0.97;
    setSurfaceProjection(graphite, 1.45, true);
    const castStone = stone.clone();
    castStone.color.set('#e8e4df');
    castStone.normalScale.setScalar(0.48);
    castStone.roughness = 0.94;
    setSurfaceProjection(castStone, 1.15);
    const rubberMaps = makeRubberTextures();
    const rubber = new MeshStandardMaterial({
      color: '#e99a72',
      map: rubberMaps[0],
      normalMap: rubberMaps[1],
      normalScale: new Vector2(0.62, 0.62),
      roughness: 0.94,
    });
    const rubberSage = rubber.clone();
    rubberSage.color.set('#62b6ae');
    const rubberSand = rubber.clone();
    rubberSand.color.set('#f8cc79');
    for (const finish of [rubber, rubberSage, rubberSand]) setSurfaceProjection(finish, 0.48);
    const facadeGlass = new MeshPhysicalMaterial({
      color: '#233e50',
      roughness: 0.064,
      metalness: 0.04,
      ior: 1.62,
      specularIntensity: 1,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      envMapIntensity: 1.35,
    });
    const localGlass = facadeGlass.clone();
    const shopGlass = facadeGlass.clone();
    shopGlass.color.set('#a3bbc0');
    shopGlass.roughness = 0.18;
    shopGlass.opacity = 0.27;
    shopGlass.envMapIntensity = 0.85;
    setWindowFresnel(facadeGlass);
    const localProbe = { value: 0 };
    localGlass.userData.localProbe = localProbe;
    setWindowFresnel(localGlass, localProbe);
    const materials = {
      room: makeWindowInterior(),
      bronze: new MeshStandardMaterial({ color: '#bc9465', roughness: 0.34, metalness: 0.68 }),
      stone,
      cladding,
      graphite,
      castStone,
      facadeGlass,
      localGlass,
      shopGlass,
      dark: new MeshStandardMaterial({ color: '#373c3b', roughness: 0.72 }),
      metal: new MeshStandardMaterial({ color: '#293331', roughness: 0.34, metalness: 0.72 }),
      glass: new MeshPhysicalMaterial({
        color: '#9bb5c1',
        roughness: 0.12,
        metalness: 0.24,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        envMapIntensity: 1.2,
      }),
      glassDark: new MeshStandardMaterial({
        color: '#26363d',
        roughness: 0.25,
        metalness: 0.36,
        side: DoubleSide,
      }),
      inside: new MeshStandardMaterial({ color: '#c1b8a3', roughness: 0.95 }),
      lamp: new MeshStandardMaterial({ color: '#fff2d9', roughness: 0.28, emissive: '#ffc583' }),
      wood: new MeshStandardMaterial({ map: wood, roughness: 0.71 }),
      paving: new MeshStandardMaterial({
        map: textures[5],
        normalMap: textures[6],
        roughnessMap: textures[7],
        normalScale: new Vector2(0.65, 0.65),
        color: '#f3efea',
        roughness: 0.93,
      }),
      grass: new MeshStandardMaterial({
        map: textures[3],
        normalMap: textures[4],
        normalScale: new Vector2(0.45, 0.45),
        color: '#a9cc74',
        roughness: 1,
      }),
      fabric: new MeshStandardMaterial({ map: linen, roughness: 0.98, color: '#eee9dc' }),
      porcelain: new MeshStandardMaterial({ color: '#f0f0e8', roughness: 0.28 }),
      earth: new MeshStandardMaterial({ color: '#554936', roughness: 1 }),
      roadPaint: new MeshStandardMaterial({
        map: textures[8],
        normalMap: textures[9],
        normalScale: new Vector2(0.42, 0.42),
        color: '#ffffff',
        roughness: 0.85,
      }),
      promenade: new MeshStandardMaterial({
        map: textures[8],
        normalMap: textures[9],
        normalScale: new Vector2(0.34, 0.34),
        roughness: 0.86,
      }),
      asphalt: new MeshStandardMaterial({
        map: textures[8],
        normalMap: textures[9],
        roughnessMap: textures[10],
        normalScale: new Vector2(0.79, 0.79),
        roughness: 0.98,
      }),
      rubber,
      rubberSage,
      rubberSand,
      playground: new MeshStandardMaterial({
        color: '#59a9ae',
        roughness: 0.65,
        metalness: 0.08,
        side: DoubleSide,
      }),
      tyre: new MeshStandardMaterial({ color: '#1e2426', roughness: 0.95 }),
      headlight: new MeshStandardMaterial({
        color: '#f2e8cf',
        roughness: 0.15,
        emissive: '#f8e7ba',
        emissiveIntensity: 0.2,
      }),
      taillight: new MeshStandardMaterial({ color: '#a44136', roughness: 0.22 }),
    };
    materials.roadPaint.color.setRGB(6.1, 6.45, 7.14);
    setSurfaceProjection(materials.roadPaint, 0.54);
    shadeRoad(materials.asphalt);
    shadePromenade(materials.promenade);
    alongGrain(materials.wood);
    materials.grass.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>\nfloat lawnLuma=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));\ndiffuseColor.rgb=mix(diffuseColor.rgb,lawnLuma*vec3(0.63,1.37,0.255),0.71);
      float turf=texture2D(map,vMapUv*.21+vec2(.2,.71)).g;
      diffuseColor.rgb*=.88+clamp(turf*1.6,.0,.43);
      diffuseColor.rgb*=.984+.036*sin(vMapUv.x*9.4+vMapUv.y*1.3);`,
      );
    };
    materials.grass.customProgramCacheKey = () => 'aster-lawn-v1';
    return { materials, textures: [...textures, wood, linen, ...rubberMaps] };
  }, [loaded]);
  useLayoutEffect(() => {
    result.materials.cladding.userData.glow.value = evening ? 1 : 0;
    result.materials.graphite.userData.glow.value = evening ? 0.75 : 0;
    result.materials.room.userData.dusk.value = evening ? 1 : 0;
    result.materials.lamp.emissiveIntensity = evening ? 3 : 0.05;
    result.materials.glass.envMapIntensity = evening ? 0.75 : 1.2;
    result.materials.facadeGlass.envMapIntensity = evening ? 0.76 : 2.4;
    result.materials.localGlass.envMapIntensity = evening ? 1.25 : 3.35;
    result.materials.facadeGlass.opacity = evening ? 0.31 : 0.58;
    result.materials.localGlass.opacity = evening ? 0.29 : 0.54;
    result.materials.headlight.emissiveIntensity = evening ? 0.55 : 0.2;
  }, [evening, result]);
  useEffect(
    () => () => {
      Object.values(result.materials).forEach((m) => m.dispose());
      result.textures.forEach((t) => t.dispose());
    },
    [result],
  );
  return result.materials;
}
export type Materials = ReturnType<typeof useMaterials>;
