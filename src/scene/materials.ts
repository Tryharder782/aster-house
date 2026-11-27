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
  if (kind === 'wood')
    for (let i = 0; i < 8; i++) {
      c.fillStyle = `hsl(32,27%,${46 + random() * 12}%)`;
      c.fillRect(i * 64 + 1, 0, 62, 512);
      for (let j = 0; j < 55; j++) {
        c.strokeStyle = `rgba(65,42,22,${random() * 0.22})`;
        c.beginPath();
        const x = i * 64 + random() * 60;
        c.moveTo(x, 0);
        c.bezierCurveTo(x + 8, 160, x - 7, 350, x + 3, 512);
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
    cladding.color.set('#fff9ef').multiplyScalar(1.15);
    cladding.roughness = 0.94;
    setSurfaceProjection(cladding, 2.25, true);
    const graphite = stone.clone();
    graphite.color.set('#74838a');
    graphite.normalScale.setScalar(0.31);
    graphite.roughness = 0.97;
    setSurfaceProjection(graphite, 1.45, true);
    const castStone = stone.clone();
    castStone.color.set('#e5ddd0');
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
      color: '#688796',
      roughness: 0.09,
      metalness: 0.04,
      ior: 1.5,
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
      warmWindow: new MeshStandardMaterial({
        color: '#bda57a',
        roughness: 0.35,
        metalness: 0.15,
        emissive: '#f8a552',
        emissiveIntensity: 0.8,
      }),
      lamp: new MeshStandardMaterial({ color: '#fff2d9', roughness: 0.28, emissive: '#ffc583' }),
      wood: new MeshStandardMaterial({ map: wood, roughness: 0.71 }),
      paving: new MeshStandardMaterial({
        map: textures[5],
        normalMap: textures[6],
        roughnessMap: textures[7],
        normalScale: new Vector2(0.65, 0.65),
        color: '#f3e8d7',
        roughness: 0.93,
      }),
      grass: new MeshStandardMaterial({
        map: textures[3],
        normalMap: textures[4],
        normalScale: new Vector2(0.45, 0.45),
        color: '#a7ce7d',
        roughness: 1,
      }),
      fabric: new MeshStandardMaterial({ map: linen, roughness: 0.98, color: '#eee9dc' }),
      porcelain: new MeshStandardMaterial({ color: '#f0f0e8', roughness: 0.28 }),
      earth: new MeshStandardMaterial({ color: '#554936', roughness: 1 }),
      asphalt: new MeshStandardMaterial({
        map: textures[8],
        normalMap: textures[9],
        roughnessMap: textures[10],
        normalScale: new Vector2(0.38, 0.38),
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
      skin: new MeshStandardMaterial({ color: '#c49b7a', roughness: 0.8 }),
      hair: new MeshStandardMaterial({ color: '#3d352f', roughness: 1 }),
      trousers: new MeshStandardMaterial({ color: '#3b454e', roughness: 0.95 }),
      headlight: new MeshStandardMaterial({
        color: '#f2e8cf',
        roughness: 0.15,
        emissive: '#f8e7ba',
        emissiveIntensity: 0.2,
      }),
      taillight: new MeshStandardMaterial({ color: '#a44136', roughness: 0.22 }),
    };
    materials.grass.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>\nfloat lawnLuma=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));\ndiffuseColor.rgb=mix(diffuseColor.rgb,lawnLuma*vec3(0.61,1.34,0.33),0.78);`,
      );
    };
    materials.grass.customProgramCacheKey = () => 'aster-lawn-v1';
    return { materials, textures: [...textures, wood, linen, ...rubberMaps] };
  }, [loaded]);
  useLayoutEffect(() => {
    result.materials.lamp.emissiveIntensity = evening ? 3 : 0.05;
    result.materials.glass.envMapIntensity = evening ? 0.75 : 1.2;
    result.materials.facadeGlass.envMapIntensity = evening ? 0.85 : 1.35;
    result.materials.localGlass.envMapIntensity = evening ? 1.55 : 2.45;
    result.materials.facadeGlass.opacity = evening ? 0.51 : 0.76;
    result.materials.localGlass.opacity = evening ? 0.49 : 0.75;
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
