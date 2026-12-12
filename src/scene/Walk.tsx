import { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from 'three';
import { walkStep, walkStops } from './walkRoute';

const commands: Record<string, string> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
};
export function walkInput() {
  return {
    keys: new Set<string>(),
    wake: () => {},
    reset: () => {},
    step: (_code: string) => {},
  };
}
type Input = ReturnType<typeof walkInput>;

export type Route = {
  stops: readonly { x: number; z: number; yaw: number; pitch: number }[];
  step: typeof walkStep;
  eye: number;
  fov: number;
  origin?: { x: number; y: number; z: number; rotation: number };
};
const outside: Route = { stops: walkStops, step: walkStep, eye: 1.72, fov: 63 };
export function WalkCamera({
  stop,
  input,
  route = outside,
}: {
  stop: number;
  input: Input;
  route?: Route;
}) {
  const { gl, camera, invalidate } = useThree();
  const pose = useRef<{ x: number; z: number; yaw: number; pitch: number }>({
    ...route.stops[stop],
  });
  const awake = useRef(false);
  function move(seconds: number, buttons: Set<string>) {
    const axis = (a: string, b: string) => Number(buttons.has(a)) - Number(buttons.has(b));
    const forward = axis('forward', 'back'),
      right = axis('right', 'left');
    const p = pose.current;
    p.yaw += axis('turnRight', 'turnLeft') * seconds * 1.42;
    const distance = (seconds * 2.35) / Math.max(1, Math.hypot(forward, right));
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw);
    Object.assign(
      p,
      route.step(
        p.x,
        p.z,
        (forward * sin + right * cos) * distance,
        (right * sin - forward * cos) * distance,
      ),
    );
  }
  useLayoutEffect(() => {
    pose.current = { ...route.stops[stop] };
    const el = gl.domElement;
    let drag: { id: number; x: number; y: number } | undefined;
    const clear = () => {
      input.keys.clear();
      drag = undefined;
      awake.current = false;
    };
    input.wake = () => invalidate();
    input.reset = () => {
      clear();
      pose.current = { ...route.stops[stop] };
      invalidate();
    };
    input.step = (code) => {
      move(0.18, new Set([code]));
      invalidate();
    };
    const onKey = (event: KeyboardEvent) => {
      const command = commands[event.code];
      if (!command) return;
      if (event.type === 'keyup') {
        input.keys.delete(command);
        return;
      }
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target !== document.body &&
        !target.closest('.scene-section')
      )
        return;
      event.preventDefault();
      input.keys.add(command);
      invalidate();
    };
    const start = (event: PointerEvent) => {
      if (drag || event.button !== 0) return;
      el.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const look = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return;
      const p = pose.current;
      p.yaw -= (event.clientX - drag.x) * 0.005;
      p.pitch = Math.max(-1.1, Math.min(1.37, p.pitch + (event.clientY - drag.y) * 0.005));
      drag.x = event.clientX;
      drag.y = event.clientY;
      invalidate();
    };
    const end = (event: PointerEvent) => {
      if (drag?.id === event.pointerId) drag = undefined;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointermove', look);
    el.addEventListener('lostpointercapture', end);
    const lens = camera as PerspectiveCamera;
    const fov = lens.fov;
    lens.fov = route.fov;
    lens.updateProjectionMatrix();
    invalidate();
    return () => {
      clear();
      lens.fov = fov;
      lens.updateProjectionMatrix();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
      el.removeEventListener('pointerdown', start);
      el.removeEventListener('pointermove', look);
      el.removeEventListener('lostpointercapture', end);
      input.wake = () => {};
      input.reset = () => {};
      input.step = () => {};
    };
  }, [stop, input, gl, camera, invalidate, route]);
  useFrame((_, dt) => {
    if (input.keys.size) {
      move(awake.current ? Math.min(dt, 0.065) : 1 / 60, input.keys);
      invalidate();
    }
    awake.current = input.keys.size > 0;
    const { x, z, yaw, pitch } = pose.current;
    const o = route.origin;
    if (o) {
      const c = Math.cos(o.rotation),
        s = Math.sin(o.rotation);
      camera.position.set(o.x + x * c + z * s, o.y + route.eye, o.z + z * c - x * s);
    } else camera.position.set(x, route.eye, z);
    camera.rotation.set(pitch, (o?.rotation ?? 0) - yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  });
  return null;
}

const directions = [
  ['forward', 'Move forward', 0],
  ['turnLeft', 'Turn left', -90],
  ['back', 'Move backward', 180],
  ['turnRight', 'Turn right', 90],
] as const;
export function WalkPad({ input }: { input: Input }) {
  const pressed = useRef(0);
  return (
    <div className="walk-pad" role="group" aria-label="Walking controls">
      {directions.map(([code, label, angle]) => (
        <button
          key={code}
          aria-label={label}
          title={label}
          onPointerDown={(e) => {
            pressed.current = performance.now();
            e.currentTarget.setPointerCapture(e.pointerId);
            input.keys.add(code);
            input.wake();
          }}
          onLostPointerCapture={() => input.keys.delete(code)}
          onClick={(e) => {
            if (!e.detail || performance.now() - pressed.current < 110) input.step(code);
          }}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            style={{ transform: 'rotate(' + angle + 'deg)' }}
            aria-hidden="true"
          >
            <path d="M3 13l7-7 7 7" />
          </svg>
        </button>
      ))}
    </div>
  );
}
