import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CatmullRomCurve3, Vector3, type Camera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { floorById } from '../data/catalog';
import { WalkCamera, type walkInput } from './Walk';

export type CameraPreset =
  | 'overview'
  | 'building'
  | 'garden'
  | 'entry'
  | 'terrace'
  | 'playground'
  | 'gate';
export type Mode = 'orbit' | 'intro' | 'tour' | 'walk';
export type Direction = {
  mode: Mode;
  stop: number;
  input: ReturnType<typeof walkInput>;
  finish: () => void;
  focus: string | null;
  reveal: () => void;
  skip: RefObject<() => void>;
};
type Flight = {
  mode: Mode;
  start: Vector3;
  from: Vector3;
  target: Vector3;
  to: Vector3;
  elapsed: number;
  duration: number;
  path?: CatmullRomCurve3;
  complete?: () => void;
};
function composeShot(
  camera: Camera,
  controls: OrbitControlsImpl,
  size: { width: number; height: number },
  floorId: string | null,
  preset: CameraPreset,
) {
  const target = floorId
    ? new Vector3(0, floorById[floorId].elevation, 0)
    : preset === 'playground'
      ? new Vector3(-41.3, 1.25, 14)
      : preset === 'gate'
        ? new Vector3(24.6, 3.12, 48.7)
        : preset === 'garden'
          ? new Vector3(-35.4, 1.35, 0.8)
          : preset === 'entry'
            ? new Vector3(-1, 2, 17.4)
            : preset === 'terrace'
              ? new Vector3(-5, 48, 2)
              : preset === 'building'
                ? new Vector3(size.width > size.height ? -5 : 0, 23, 1)
                : new Vector3(-22, 10, 6.5);
  const delta = camera.position.clone().sub(controls.target);
  const angle =
    !floorId && preset === 'overview'
      ? 0.57
      : floorId && !controls.target.lengthSq()
        ? 0.36
        : Math.atan2(delta.x, delta.z);
  const framing = Math.max(1, (floorId ? 1.25 : 0.95) / (size.width / size.height));
  const radius = (floorId ? 34 : preset === 'overview' ? 166 : 105) * framing;
  let to = target
    .clone()
    .add(
      new Vector3(
        Math.sin(angle) * radius,
        (floorId ? 32 : preset === 'overview' ? 98 : 41) * framing,
        Math.cos(angle) * radius,
      ),
    );
  if (!floorId) {
    if (preset === 'building') {
      const fit = Math.max(1, (0.725 * size.height) / size.width);
      to = target.clone().add(new Vector3(37, -9, 89).multiplyScalar(fit));
    }
    const closeFraming = Math.max(1, 0.9 / (size.width / size.height));
    if (preset === 'garden')
      to = target.clone().add(new Vector3(10.7, 2.6, 9.5).multiplyScalar(closeFraming));
    if (preset === 'entry')
      to = target.clone().add(new Vector3(-4.25, 0.4, 21.3).multiplyScalar(closeFraming));
    if (preset === 'terrace')
      to = target.clone().add(new Vector3(10.4, 3.45, 13.9).multiplyScalar(closeFraming));
    if (preset === 'playground')
      to = target.clone().add(new Vector3(-6.8, 3.4, -19.5).multiplyScalar(closeFraming));
    if (preset === 'gate')
      to = target.clone().add(new Vector3(10, 1.23, 25).multiplyScalar(closeFraming));
  }

  return { target, to };
}

export function SceneCamera({
  floorId,
  reducedMotion,
  cameraCommand,
  onReady,
  preset,
  direction,
}: {
  floorId: string | null;
  reducedMotion: boolean;
  cameraCommand: number;
  onReady: () => void;
  preset: CameraPreset;
  direction: Direction;
}) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, invalidate, size } = useThree();
  const flight = useRef<Flight | null>(null),
    keepPose = useRef(false),
    wasWalking = useRef(false);
  const { mode, finish, focus, reveal, skip, input, stop } = direction;
  const walking = mode === 'walk';
  const apply = (where: Vector3, look: Vector3) => {
    camera.position.copy(where);
    controls.current!.target.copy(look);
    controls.current!.update();
  };
  useLayoutEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const previous = flight.current;
    flight.current = null;
    if (walking) {
      wasWalking.current = true;
      return;
    }
    if (keepPose.current) {
      keepPose.current = false;
      if (mode === 'orbit' && !focus && !floorId) return;
    }
    const { target, to } = composeShot(camera, orbit, size, floorId, preset);
    const firstAfterWalk = wasWalking.current;
    wasWalking.current = false;
    if (reducedMotion || firstAfterWalk) {
      apply(to, target);
      invalidate();
      if (focus) reveal();
      return;
    }
    const f: Flight = {
      mode,
      start: camera.position.clone(),
      from: orbit.target.clone(),
      to,
      target,
      elapsed: 0,
      duration: floorId ? 0.74 : 0.92,
    };
    if (focus) {
      const y = floorById[focus].elevation + 1.76;
      f.target.set(0, y, 4);
      f.to.set(16, y + 7, 54);
      f.duration = 0.62;
      f.complete = reveal;
    } else if (mode === 'intro' || mode === 'tour') {
      // Arc over the gardens with a clear line of sight to Building A.
      const portrait = Math.max(1, (0.8 * size.height) / size.width);
      const long = mode === 'tour';
      f.start
        .copy(long ? new Vector3(-75, 61, 113) : new Vector3(66, 39, 95))
        .multiplyScalar(portrait);
      f.from.set(long ? -18 : -6, long ? 15 : 21, 2);
      f.duration = long ? 9 : 2.75;
      if (long)
        f.path = new CatmullRomCurve3([
          f.start,
          new Vector3(-36, 42, 103).multiplyScalar(portrait),
          new Vector3(6, 28, 93).multiplyScalar(portrait),
          new Vector3(25, 19, 92).multiplyScalar(portrait),
          to,
        ]);
      f.complete = finish;
      // Resizing or entering fullscreen during playback keeps the current playhead.
      if (previous?.mode === mode) f.elapsed = previous.elapsed;
      else apply(f.start, f.from);
    }
    flight.current = f;
    invalidate();
  }, [
    floorId,
    preset,
    mode,
    walking,
    focus,
    cameraCommand,
    size.width,
    size.height,
    reducedMotion,
    camera,
    invalidate,
    finish,
    reveal,
  ]);
  useLayoutEffect(() => {
    skip.current = () => {
      const f = flight.current;
      if (f && controls.current) apply(f.to, f.target);
      flight.current = null;
      keepPose.current = true;
      finish();
      invalidate();
    };
    return () => {
      skip.current = () => {};
    };
  }, [skip, finish, invalidate, camera]);
  useEffect(() => {
    let next = 0;
    const first = requestAnimationFrame(() => {
      next = requestAnimationFrame(onReady);
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(next);
    };
  }, [onReady]);
  useFrame((_, dt) => {
    const f = flight.current;
    if (!f || !controls.current) return;
    // An idle demand canvas may report the whole idle interval on its first frame.
    f.elapsed += Math.min(dt, 0.064);
    const t = Math.min(f.elapsed / f.duration, 1),
      ease = t * t * (3 - 2 * t);
    if (f.path) f.path.getPoint(ease, camera.position);
    else camera.position.lerpVectors(f.start, f.to, ease);
    controls.current.target.lerpVectors(f.from, f.target, ease);
    controls.current.update();
    if (t === 1) {
      flight.current = null;
      if (mode === 'intro' || mode === 'tour') keepPose.current = true;
      f.complete?.();
    } else invalidate();
  });
  return (
    <>
      <OrbitControls
        ref={controls}
        makeDefault
        enabled={!walking}
        enablePan={false}
        enableDamping
        dampingFactor={0.12}
        minDistance={floorId ? 25 : 9}
        maxDistance={floorId ? 180 : 350}
        minPolarAngle={0.25}
        maxPolarAngle={preset === 'building' && !floorId ? Math.PI * 0.545 : Math.PI / 2.025}
        onStart={() => {
          flight.current = null;
          if (focus) reveal();
          if (mode === 'intro' || (mode === 'tour' && !reducedMotion)) {
            keepPose.current = true;
            finish();
          }
        }}
      />
      {walking && <WalkCamera stop={stop} input={input} />}
    </>
  );
}
