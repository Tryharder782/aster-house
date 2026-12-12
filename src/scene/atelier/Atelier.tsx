import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Object3D, Vector3, type PerspectiveCamera, type DirectionalLight } from 'three';
import type { OrbitControls as Controls } from 'three-stdlib';
import { WalkCamera, type walkInput } from '../Walk';
import { Daylight } from '../SkyBackdrop';
import { Courtyard } from '../Courtyard';
import { ComplexEnvironment } from '../ComplexEnvironment';
import { GroundContacts } from '../GroundContacts';
import { FixtureLighting } from '../FixtureLighting';
import { lighting, type TimeOfDay } from '../lighting';
import type { Materials } from '../materials';
import { Solid } from '../geometry';
import { building, type Unit } from '../../data/catalog';
import { Model } from './Model';
import { routeFor } from './route';

function CutawayCamera({
  center,
  rotation,
  reset,
  reduced,
}: {
  center: Vector3;
  rotation: number;
  reset: number;
  reduced: boolean;
}) {
  const controls = useRef<Controls>(null);
  const { camera, size, invalidate } = useThree();
  const play = useRef(0);
  const end = useMemo(
    () =>
      new Vector3(3.84, 14.55, 8.24)
        .multiplyScalar(Math.max(1, (0.91 * size.height) / size.width))
        .applyAxisAngle(new Vector3(0, 1, 0), rotation)
        .add(center),
    [size, rotation, center],
  );
  const start = useMemo(
    () =>
      end
        .clone()
        .sub(center)
        .multiplyScalar(1.53)
        .applyAxisAngle(new Vector3(0, 1, 0), 0.22)
        .add(center),
    [end, center],
  );
  useLayoutEffect(() => {
    if (!controls.current) return;
    play.current = reduced ? 1 : 0;
    controls.current.target.copy(center);
    camera.position.copy(reduced ? end : start);
    controls.current.update();
    invalidate();
  }, [reset, end, center, camera, start, reduced, invalidate]);
  useFrame((_, dt) => {
    if (!controls.current || play.current >= 1) return;
    const t = (play.current = Math.min(1, play.current + Math.min(dt, 0.05) / 0.85));
    camera.position.lerpVectors(start, end, 1 - (1 - t) ** 3);
    controls.current.update();
    invalidate();
  });
  return (
    <OrbitControls
      makeDefault
      ref={controls}
      minDistance={6.8}
      maxDistance={54}
      minPolarAngle={0.01}
      maxPolarAngle={1.25}
      enablePan={false}
      onStart={() => {
        play.current = 1;
      }}
    />
  );
}
type Props = {
  unit: Unit;
  materials: Materials;
  time: TimeOfDay;
  light: boolean;
  room: number;
  reset: number;
  input: ReturnType<typeof walkInput>;
  reduced: boolean;
  onReady: () => void;
};
export default function Atelier({
  unit,
  materials,
  time,
  light,
  room,
  reset,
  input,
  reduced,
  onReady,
}: Props) {
  const { invalidate, camera, gl } = useThree();
  const route = useMemo(() => routeFor(unit), [unit]);
  const o = route.origin!,
    cut = room === 0,
    evening = time === 'evening',
    palette = lighting[time];
  const center = useMemo(
    () =>
      new Vector3(3.5, 0.32, 4.02)
        .applyAxisAngle(new Vector3(0, 1, 0), o.rotation)
        .add(new Vector3(o.x, o.y, o.z)),
    [o],
  );
  const sun = useRef<DirectionalLight>(null);
  const target = useMemo(() => {
    const t = new Object3D();
    t.position.copy(center);
    t.updateMatrixWorld();
    return t;
  }, [center]);
  // A lower sun clears the projecting balcony. Keep the sky and shadow azimuth aligned.
  const sunPose = useMemo(
    () =>
      time === 'golden'
        ? { sunX: -22, sunHeight: 33, sunZ: 81 }
        : time === 'day'
          ? { sunX: -23, sunHeight: 62, sunZ: 96 }
          : palette,
    [time, palette],
  );
  const offset = cut ? [-5, 12, 6] : [sunPose.sunX, sunPose.sunHeight, sunPose.sunZ];
  useLayoutEffect(() => {
    const lens = camera as PerspectiveCamera,
      old = lens.near;
    lens.near = 0.045;
    lens.updateProjectionMatrix();
    invalidate();
    return () => {
      lens.near = old;
      lens.updateProjectionMatrix();
    };
  }, [camera, invalidate]);
  useLayoutEffect(() => {
    if (sun.current) {
      sun.current.shadow.camera.updateProjectionMatrix();
      sun.current.shadow.needsUpdate = true;
    }
    gl.toneMappingExposure = cut ? 1.13 : evening ? 1.29 : 1.16;
    invalidate();
  }, [time, cut, light, unit, invalidate, gl, evening]);
  useEffect(() => {
    let next = 0;
    const handle = requestAnimationFrame(() => {
      next = requestAnimationFrame(() => {
        onReady();
        gl.domElement.dataset.atelier = String(room);
      });
    });
    return () => {
      cancelAnimationFrame(handle);
      cancelAnimationFrame(next);
      delete gl.domElement.dataset.atelier;
    };
  }, [gl, room, onReady]);
  return (
    <>
      <color attach="background" args={['#eae7df']} />
      <fog attach="fog" args={[palette.fog, 95, 355]} />
      <Daylight timeOfDay={time} interior={cut} sun={sunPose} />
      <ambientLight intensity={cut ? 0.29 : evening ? 0.105 : 0.16} />
      <hemisphereLight
        args={[
          cut ? '#fff6e5' : palette.skyLight,
          evening ? '#c57949' : '#e6c9ab',
          cut ? 1.02 : evening ? 0.37 : 0.81,
        ]}
      />
      <primitive object={target} />
      <directionalLight
        ref={sun}
        position={[center.x + offset[0], center.y + offset[1], center.z + offset[2]]}
        target={target}
        intensity={cut ? (evening ? 1.5 : 3.3) : palette.sunIntensity}
        color={palette.sun}
        castShadow
        shadow-mapSize={[light ? 1024 : 2048, light ? 1024 : 2048]}
        shadow-normalBias={0.009}
        shadow-bias={-0.00013}
        shadow-radius={2}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-far={260}
        shadow-autoUpdate={false}
      />
      <group position={[o.x, o.y, o.z]} rotation={[0, o.rotation, 0]}>
        <Model evening={evening} cut={cut} unit={unit} low={light} />
        {cut && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, -0.227, 4]} receiveShadow>
            <planeGeometry args={[170, 170]} />
            <shadowMaterial transparent opacity={0.21} />
          </mesh>
        )}
        <pointLight
          position={[5.04, 2.19, 2.09]}
          color="#ffdcab"
          intensity={evening ? 11 : 2.15}
          distance={5}
        />
        <pointLight
          position={[5.14, 1.74, 5.55]}
          color="#ffca85"
          intensity={evening ? 7 : 2.56}
          distance={4.25}
        />
        <pointLight
          position={[1.34, 2.17, 3.28]}
          color="#ffca87"
          intensity={evening ? 7 : 1.8}
          distance={4}
        />
        <pointLight position={[1.45, 2.08, 6.98]} color="#ffe1ba" intensity={4.9} distance={3.4} />
      </group>
      {cut ? (
        <CutawayCamera center={center} rotation={o.rotation} reset={reset} reduced={reduced} />
      ) : (
        <>
          {/* Only the podium and storeys below the eye are visible from this suite.
              The opaque exterior tower would otherwise fill the apartment. */}
          <Solid
            position={[0, building.podiumHeight - 0.125, 0]}
            size={[28.06, 0.39, 30.06]}
            material={materials.castStone}
          />
          {o.y > 4 && (
            <Solid
              position={[0, (o.y + building.podiumHeight - 0.24) / 2, 0]}
              size={[22.48, o.y - building.podiumHeight - 0.24, 26.48]}
              material={materials.stone}
            />
          )}
          <Suspense fallback={null}>
            <ComplexEnvironment materials={materials} lowQuality={light} timeOfDay={time} />
            <Courtyard materials={materials} lowQuality={light} timeOfDay={time} />
            <GroundContacts />
            <FixtureLighting
              evening={evening}
              materials={materials}
              lowQuality={true}
              focus={[o.x, 0, o.z]}
            />
          </Suspense>
          <WalkCamera key={reset} stop={room - 1} input={input} route={route} />
        </>
      )}
    </>
  );
}
