import { lazy } from 'react';
import { views } from '../data/atelier';
const Atelier = lazy(() => import('./atelier/Atelier'));
import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { SceneCamera, type Direction, type CameraPreset, type Mode } from './SceneCamera';
import { WalkPad, walkInput } from './Walk';
import { walkStops } from './walkRoute';
import { ComplexEnvironment } from './ComplexEnvironment';
import { Daylight } from './SkyBackdrop';
import { FixtureLighting } from './FixtureLighting';
import { interiorLighting, lighting, type TimeOfDay } from './lighting';
import { CourtyardReflection } from './CourtyardReflection';
import { GroundContacts } from './GroundContacts';
import { useMaterials, type Materials } from './materials';
import { BuildingModel } from './BuildingModel';
import { Courtyard } from './Courtyard';
import { ApartmentInterior } from './ApartmentInterior';
import {
  MeshBasicMaterial,
  type DirectionalLight,
  Object3D,
  type Group,
  Vector3,
  Shape,
  ExtrudeGeometry,
} from 'three';
import {
  amenities,
  building,
  commonFacilities,
  floors,
  floorById,
  unitById,
  typeById,
  type Unit,
  type Point2,
} from '../data/catalog';
import type { View } from '../domain/navigation';
import { worldPolygon } from '../data/validate';
import { Solid } from './geometry';
type Props = {
  view: View;
  exitInterior: () => void;
  eligible: Set<string>;
  onFloor: (id: string) => void;
  onUnit: (id: string) => void;
  onAmenity: (id: string) => void;
  activeAmenity: string | null;
  lowQuality: boolean;
  reducedMotion: boolean;
  cameraCommand: number;
  autoIntro: boolean;
  onLost: () => void;
  onReady: () => void;
};
const stone = '#d4ccbb',
  slab = '#ebe6db',
  green = '#0b2a28';
function Box({
  position,
  size,
  color = stone,
  ...props
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  return (
    <mesh position={position} {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}
function polygonGeometry(points: Point2[]) {
  const s = new Shape();
  points.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  s.closePath();
  return new ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false });
}
function Apartment({
  unit,
  eligible,
  selected,
  onSelect,
  materials,
}: {
  unit: Unit;
  eligible: boolean;
  selected: boolean;
  onSelect: (id: string) => void;
  materials: Materials;
}) {
  const type = typeById[unit.typeId],
    geometry = useMemo(() => polygonGeometry(type.footprint), [type]);
  const toned = useMemo(() => {
    const result = Object.fromEntries(
      Object.entries(materials).map(([key, value]) => [key, value.clone()]),
    ) as Materials;
    if (!eligible) Object.values(result).forEach((mat) => mat.color.multiplyScalar(0.27));
    else if (selected) {
      result.stone.color.set('#91a990');
      result.wood.color.set('#cad5bf');
    }
    return result;
  }, [materials, eligible, selected]);
  useEffect(() => () => Object.values(toned).forEach((mat) => mat.dispose()), [toned]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group
      position={[unit.placement.x, 0.16, unit.placement.z]}
      rotation={[0, unit.placement.rotationY, 0]}
    >
      <mesh
        geometry={geometry}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (eligible && e.delta <= 4) onSelect(unit.id);
        }}
        onPointerOver={() => {
          if (eligible) document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        receiveShadow
      >
        <meshStandardMaterial
          color={selected ? green : eligible ? '#9db492' : '#737c71'}
          roughness={0.8}
        />
      </mesh>
      <ApartmentInterior unit={unit} type={type} materials={toned} />
    </group>
  );
}
function IsolatedFloor({
  view,
  eligible,
  onUnit,
  materials,
  reducedMotion,
  sun,
}: Pick<Props, 'view' | 'eligible' | 'onUnit' | 'reducedMotion'> & {
  materials: Materials;
  sun: RefObject<DirectionalLight | null>;
}) {
  const f = floorById[view.floorId!];
  const layer = useRef<Group>(null),
    { invalidate } = useThree();
  useLayoutEffect(() => {
    layer.current!.scale.y = reducedMotion ? 1 : 0.08;
    invalidate();
  }, [f, reducedMotion, invalidate]);
  useFrame((_, dt) => {
    const group = layer.current;
    if (!group || group.scale.y >= 1) return;
    group.scale.y = Math.min(1, group.scale.y + Math.min(dt, 0.055) * 2.1);
    if (sun.current) sun.current.shadow.needsUpdate = true;
    invalidate();
  });
  return (
    <group ref={layer} position={[0, f.elevation, 0]}>
      <Box position={[0, -0.12, 0]} size={[23.5, 0.35, 27.5]} color={slab} receiveShadow />
      <Box position={[0, 0.06, 0]} size={[1.8, 0.15, 25.8]} color="#b6b9a8" />
      <Solid position={[-4.3, 0.08, 2]} size={[6.6, 0.18, 3.8]} material={materials.stone} />
      {commonFacilities.lifts.map((p, i) => {
        const x = (p[0][0] + p[2][0]) / 2,
          z = (p[0][1] + p[2][1]) / 2;
        return (
          <group key={i}>
            <Solid position={[x, 0.85, z]} size={[2.2, 1.7, 1.55]} material={materials.dark} />
            <Solid
              position={[x + 1.12, 0.85, z]}
              size={[0.05, 1.6, 1.25]}
              material={materials.metal}
            />
            <Solid
              position={[x + 1.16, 0.85, z]}
              size={[0.02, 1.6, 0.035]}
              material={materials.dark}
            />
          </group>
        );
      })}
      {Array.from({ length: 12 }, (_, i) => (
        <Solid
          key={i}
          position={[-6.2, 0.16 + i * 0.13, 0.45 + i * 0.26]}
          size={[1.2, 0.19, 0.3]}
          material={materials.stone}
        />
      ))}
      <Solid position={[-7.3, 0.85, 2]} size={[0.12, 1.7, 3.6]} material={materials.stone} />
      {f.unitIds.map((id) => (
        <Apartment
          key={id}
          unit={unitById[id]}
          eligible={eligible.has(id)}
          selected={view.unitId === id}
          onSelect={onUnit}
          materials={materials}
        />
      ))}
    </group>
  );
}
type Marker = {
  id: string;
  position: [number, number, number];
  kind: 'unit' | 'amenity' | 'hall' | 'hover';
};
type OverlayProps = { markers: Marker[]; elements: RefObject<Map<string, HTMLDivElement>> };
function ProjectedMarkers({ markers, elements }: OverlayProps) {
  const { camera, size } = useThree();
  const positions = useMemo(
    () => markers.map((m) => ({ id: m.id, vector: new Vector3(...m.position) })),
    [markers],
  );
  const point = useMemo(() => new Vector3(), []);
  useFrame(() => {
    camera.updateMatrixWorld();
    for (const marker of positions) {
      const element = elements.current.get(marker.id);
      if (!element) continue;
      point.copy(marker.vector).project(camera);
      const inView =
        point.z >= -1 && point.z <= 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1;
      const x = Math.max(23, Math.min(size.width - 23, (point.x + 1) * size.width * 0.5));
      const y = Math.max(23, Math.min(size.height - 23, (1 - point.y) * size.height * 0.5));
      element.style.visibility = inView ? 'visible' : 'hidden';
      const transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`;
      if (element.style.transform !== transform) element.style.transform = transform;
    }
  });
  return null;
}
function World(
  props: Props &
    OverlayProps & {
      onHover: (id: string | null) => void;
      room: number;
      direction: Direction;
      preset: CameraPreset;
      timeOfDay: TimeOfDay;
    },
) {
  const { gl, invalidate, scene, camera } = useThree();
  const sun = useRef<DirectionalLight>(null);
  const prepared = useRef({ exterior: false, apartment: false });
  useFrame(() => {
    if (props.view.floorId && (!props.view.interior || !props.room)) return;
    const pass = props.view.interior ? 'apartment' : 'exterior';
    if (prepared.current[pass]) return;
    prepared.current[pass] = true;
    // Establish shadow textures before prelinking the physically based shaders.
    const depth = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const prior = scene.overrideMaterial;
    scene.overrideMaterial = depth;
    try {
      gl.render(scene, camera);
    } finally {
      scene.overrideMaterial = prior;
      depth.dispose();
    }
    void gl.compileAsync(scene, camera).then(() => invalidate());
  }, -2);
  const evening = (!props.view.floorId || !!props.view.interior) && props.timeOfDay === 'evening';
  const palette =
    props.view.floorId && !props.view.interior ? interiorLighting : lighting[props.timeOfDay];
  const materials = useMaterials(evening);
  useLayoutEffect(() => {
    gl.toneMappingExposure = palette.exposure;
    invalidate();
  }, [gl, palette.exposure, invalidate]);
  const sunTarget = useMemo(() => {
    const target = new Object3D();
    const focus: [number, number, number] =
      props.direction.mode === 'walk'
        ? [-13, 0, 20]
        : props.view.floorId
          ? [0, floorById[props.view.floorId].elevation, 0]
          : props.preset === 'playground'
            ? [-42, 0, 14]
            : props.preset === 'gate'
              ? [26, 0, 51]
              : props.preset === 'garden'
                ? [-27, 0, 3]
                : props.preset === 'entry'
                  ? [0, 0, 16]
                  : props.preset === 'terrace'
                    ? [-5, 47, 2]
                    : props.preset === 'building'
                      ? [0, 18, 0]
                      : [-22, 10, 3];
    target.position.set(...focus);
    target.updateMatrixWorld();
    return target;
  }, [props.view.floorId, props.preset, props.direction.mode]);
  const shadowRange =
    props.direction.mode === 'walk' || props.direction.mode === 'tour'
      ? 80
      : props.view.floorId
        ? 28
        : props.preset === 'overview'
          ? 105
          : props.preset === 'building'
            ? 55
            : props.preset === 'entry' || props.preset === 'playground'
              ? 28
              : 35;
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      props.onLost();
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      document.body.style.cursor = '';
    };
  }, [gl, props.onLost]);
  if (props.view.interior && props.view.unitId)
    return (
      <Atelier
        key={props.view.unitId}
        unit={unitById[props.view.unitId]}
        materials={materials}
        time={props.timeOfDay}
        light={props.lowQuality}
        room={props.room}
        reset={props.cameraCommand}
        input={props.direction.input}
        reduced={props.reducedMotion}
        onReady={props.onReady}
      />
    );
  return (
    <>
      <color attach="background" args={['#e6e9e5']} />
      <fog
        attach="fog"
        args={[
          props.view.floorId ? interiorLighting.horizon : lighting[props.timeOfDay].fog,
          props.view.floorId ? 180 : props.preset === 'overview' ? 181 : 80,
          props.view.floorId ? 450 : props.preset === 'overview' ? 425 : 335,
        ]}
      />
      <Daylight timeOfDay={props.timeOfDay} interior={!!props.view.floorId} />
      <primitive object={sunTarget} />
      <ambientLight intensity={palette.ambient} />
      <hemisphereLight args={[palette.skyLight, palette.groundLight, palette.hemisphere]} />
      <directionalLight
        ref={sun}
        onUpdate={(light) => {
          light.shadow.camera.updateProjectionMatrix();
          light.shadow.needsUpdate = true;
        }}
        target={sunTarget}
        position={[
          sunTarget.position.x + palette.sunX,
          sunTarget.position.y + palette.sunHeight,
          sunTarget.position.z + palette.sunZ,
        ]}
        intensity={palette.sunIntensity}
        color={palette.sun}
        castShadow
        shadow-mapSize={props.lowQuality ? [1024, 1024] : [3072, 3072]}
        shadow-camera-left={-shadowRange}
        shadow-camera-right={shadowRange}
        shadow-camera-top={shadowRange}
        shadow-camera-bottom={-shadowRange}
        shadow-camera-far={350}
        shadow-radius={props.preset === 'overview' ? 1.35 : 1.85}
        shadow-bias={-0.00008}
        shadow-normalBias={props.preset === 'overview' ? 0.06 : 0.026}
        shadow-autoUpdate={false}
      />
      {props.view.floorId ? (
        <IsolatedFloor {...props} materials={materials} sun={sun} />
      ) : (
        <>
          <ComplexEnvironment
            materials={materials}
            lowQuality={props.lowQuality}
            timeOfDay={props.timeOfDay}
          />
          <Courtyard
            materials={materials}
            lowQuality={props.lowQuality}
            timeOfDay={props.timeOfDay}
          />
          <GroundContacts />
          <BuildingModel
            {...props}
            materials={materials}
            pickable={props.direction.mode !== 'walk' && !props.direction.focus}
          />
          {props.direction.focus && (
            <mesh position={[0, floorById[props.direction.focus].elevation + 1.77, 0]}>
              <boxGeometry args={[27.4, 3.54, 31.4]} />
              <meshBasicMaterial transparent opacity={0.32} color="#f8d496" depthWrite={false} />
            </mesh>
          )}
          <FixtureLighting
            materials={materials}
            evening={evening}
            lowQuality={props.lowQuality}
            focus={[sunTarget.position.x, 0, sunTarget.position.z]}
          />
        </>
      )}
      <CourtyardReflection
        material={materials.localGlass}
        mode={props.timeOfDay}
        enabled={!props.view.floorId && !props.lowQuality}
      />
      <SceneCamera {...props} floorId={props.view.floorId} />
      <ProjectedMarkers markers={props.markers} elements={props.elements} />
    </>
  );
}
export default function Scene(props: Props) {
  const [preset, setPreset] = useState<CameraPreset>('building');
  const inside = props.view.interior;
  const [room, setRoom] = useState(0);
  const [pending, setPending] = useState(!!inside);
  useLayoutEffect(() => {
    setRoom(0);
    setPending(!!inside);
  }, [inside, props.view.unitId]);
  useEffect(() => {
    if (!inside) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.inside.expanded')) props.exitInterior();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [inside, props.exitInterior]);
  const [reframe, setReframe] = useState(0);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [hoverFloor, setHoverFloor] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(() =>
    props.autoIntro && !props.reducedMotion && !props.view.floorId ? 'intro' : 'orbit',
  );
  const [stop, setStop] = useState(0);
  const [slide, setSlide] = useState(0);
  const [shownFloor, setShownFloor] = useState(props.view.floorId);
  const ready = useRef(false);
  const reportReady = useCallback(() => {
    setPending(false);
    ready.current = true;
    props.onReady();
  }, [props.onReady]);
  const finish = useCallback(() => setMode('orbit'), []);
  const reveal = useCallback(() => setShownFloor(props.view.floorId), [props.view.floorId]);
  const skip = useRef<() => void>(() => {});
  const input = useMemo(walkInput, []);
  const walking = mode === 'walk',
    tour = mode === 'tour',
    slides = tour && props.reducedMotion;
  const focus =
    !shownFloor && ready.current && !props.view.unitId && !props.reducedMotion && !walking
      ? props.view.floorId
      : null;
  const actualMode = props.view.floorId ? 'orbit' : mode;
  const direction: Direction = { mode: actualMode, stop, input, finish, reveal, skip, focus };
  const choose = (name: CameraPreset) => {
    setHoverFloor(null);
    finish();
    setPreset(name);
  };
  const exitMode = () => {
    if (walking || slides) choose('building');
    else skip.current();
  };
  useLayoutEffect(() => {
    if (!focus) setShownFloor(props.view.floorId);
  }, [focus, props.view.floorId]);
  useEffect(() => {
    if (props.reducedMotion && mode === 'intro') finish();
    if (mode === 'orbit') return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape') exitMode();
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [mode, props.reducedMotion]);
  useEffect(() => {
    if (props.cameraCommand > 0) choose('building');
  }, [props.cameraCommand]);
  const elements = useRef(new Map<string, HTMLDivElement>());
  useEffect(() => {
    if (props.view.floorId) finish();
    setHoverFloor(null);
    setPreset('building');
  }, [props.view.floorId]);
  useEffect(() => {
    if (props.activeAmenity) finish();
    setPreset(
      props.activeAmenity === 'terrace'
        ? 'terrace'
        : props.activeAmenity === 'courtyard'
          ? 'garden'
          : props.activeAmenity === 'fitness'
            ? 'entry'
            : 'building',
    );
  }, [props.activeAmenity]);
  const markers = useMemo<Marker[]>(() => {
    const floor = props.view.floorId ? floorById[props.view.floorId] : null;
    if (floor)
      return [
        ...floor.unitIds.map((id) => {
          const u = unitById[id],
            polygon = worldPolygon(u, typeById[u.typeId].footprint);
          const x = polygon.reduce((n, p) => n + p[0], 0) / polygon.length,
            z = polygon.reduce((n, p) => n + p[1], 0) / polygon.length;
          return {
            id,
            position: [x, floor.elevation + 1.56, z] as [number, number, number],
            kind: 'unit' as const,
          };
        }),
        { id: 'hall', position: [0, floor.elevation + 0.8, 10], kind: 'hall' },
      ];
    const result: Marker[] = amenities.map((a) => ({
      id: a.id,
      position:
        preset === 'building' && a.id === 'terrace'
          ? [-5, 53, 2]
          : preset === 'entry' && a.id === 'fitness'
            ? [10.8, 3.92, 14.8]
            : a.position,
      kind: 'amenity',
    }));
    if (hoverFloor)
      result.push({
        id: hoverFloor,
        position: [14, floorById[hoverFloor].elevation + 1.5, 15],
        kind: 'hover',
      });
    return result;
  }, [props.view.floorId, hoverFloor, preset]);
  return (
    <div
      className="scene-canvas-host"
      data-room={inside ? views[room] : undefined}
      data-mode={actualMode}
      data-focus={focus ?? undefined}
      data-time-of-day={timeOfDay}
      data-preset={preset}
    >
      <Canvas
        aria-label="Interactive 3D architecture"
        shadows="percentage"
        frameloop="demand"
        dpr={[1, props.lowQuality ? 1 : 1.6]}
        camera={{ position: [37, 17, 93], fov: 43, near: 0.2, far: 1000 }}
        gl={{ antialias: !props.lowQuality, powerPreference: 'default', toneMappingExposure: 1.1 }}
      >
        <Suspense fallback={null}>
          <World
            {...props}
            room={room}
            cameraCommand={props.cameraCommand + reframe}
            view={focus ? { ...props.view, floorId: null, unitId: null } : props.view}
            direction={direction}
            onReady={reportReady}
            markers={markers}
            elements={elements}
            onHover={setHoverFloor}
            preset={preset}
            timeOfDay={timeOfDay}
          />
        </Suspense>
      </Canvas>
      {inside && (
        <>
          {pending && (
            <div role="status" className="suite-loading">
              {room ? 'Preparing room…' : 'Preparing The Atelier…'}
            </div>
          )}
          <button className="suite-exit" onClick={props.exitInterior} aria-label="Exit interior">
            ← <span>{props.view.unitId} · </span>Floor view
          </button>
          {room === 0 && (
            <div className="suite-title">
              <small>FURNISHED HOME　/　{typeById.one.areaM2} M²</small>
              <h1>{typeById.one.name}</h1>
            </div>
          )}
          <div className="suite-dock">
            <div role="group" aria-label="Apartment views">
              {views.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={room === i}
                  onClick={() => {
                    if (i === room) {
                      if (i) input.reset();
                      else setReframe((n) => n + 1);
                    }
                    if (!room && i) setPending(true);
                    setRoom(i);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <span>
              {room
                ? 'Drag to look around · WASD or arrows to walk'
                : 'Drag to orbit · Choose a room to step inside'}
            </span>
          </div>
          {room !== 0 && <WalkPad input={input} />}
        </>
      )}
      {(!props.view.floorId || inside) && (
        <div className="scene-time" role="group" aria-label="Time of day">
          {(['day', 'golden', 'evening'] as const).map((time) => (
            <button
              title={time === 'golden' ? 'Golden hour' : time === 'day' ? 'Daylight' : 'Evening'}
              key={time}
              aria-label={`View ${time}`}
              aria-pressed={timeOfDay === time}
              onClick={() => setTimeOfDay(time)}
            >
              <span aria-hidden="true">
                {time === 'day' ? '☀' : time === 'golden' ? '◒' : '☾'}
              </span>{' '}
              {time === 'day' ? 'Day' : time === 'golden' ? 'Golden' : 'Evening'}
            </button>
          ))}
        </div>
      )}
      {!props.view.floorId && (
        <>
          <div className="visit-actions">
            {mode === 'intro' || tour ? (
              <button onClick={exitMode}>
                {mode === 'intro' ? 'Skip introduction' : 'End tour'}
              </button>
            ) : walking ? (
              <button onClick={exitMode}>Exit walk</button>
            ) : (
              <>
                <button
                  aria-label="Play architectural tour"
                  title="Play architectural tour"
                  onClick={() => {
                    setHoverFloor(null);
                    setPreset(props.reducedMotion ? 'overview' : 'building');
                    setSlide(0);
                    setMode('tour');
                  }}
                >
                  <svg
                    viewBox="0 0 20 20"
                    width="15"
                    height="15"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M5 3l12 7-12 7Z" />
                  </svg>
                  Tour
                </button>
                <button
                  aria-label="Walk through courtyard"
                  onClick={() => {
                    setHoverFloor(null);
                    setStop(
                      preset === 'garden'
                        ? 1
                        : preset === 'playground'
                          ? 2
                          : preset === 'gate'
                            ? 4
                            : 0,
                    );
                    setMode('walk');
                  }}
                >
                  <svg
                    viewBox="0 0 20 20"
                    width="17"
                    height="17"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.65"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="3" r="1.4" />
                    <path d="M5 10l2-3 4-1 2 4 3 1m-5-5-2 6 4 2 1 4m-5-6-1 3-4 3" />
                  </svg>
                  Walk
                </button>
              </>
            )}
            {slides && (
              <button
                onClick={() => {
                  const shots = [
                    'overview',
                    'gate',
                    'garden',
                    'playground',
                    'entry',
                    'building',
                  ] as const;
                  const next = (slide + 1) % shots.length;
                  setSlide(next);
                  setPreset(shots[next]);
                }}
              >
                Next · {slide + 1}/6
              </button>
            )}
          </div>
          {walking && (
            <>
              <WalkPad input={input} />
              <span className="walk-tip">Drag to look · WASD or arrows to move</span>
            </>
          )}
        </>
      )}
      <div className="scene-markers">
        {!inside &&
          !focus &&
          !walking &&
          !tour &&
          markers.map((marker) => (
            <div
              key={marker.id}
              className="scene-marker-anchor"
              ref={(element) => {
                if (element) elements.current.set(marker.id, element);
                else elements.current.delete(marker.id);
              }}
            >
              {marker.kind === 'unit' ? (
                <button
                  disabled={!props.eligible.has(marker.id)}
                  className={`unit-marker ${props.view.unitId === marker.id ? 'selected' : ''}`}
                  aria-label={`Select ${marker.id} in 3D`}
                  onClick={() => props.onUnit(marker.id)}
                >
                  {marker.id.slice(-3)}
                  <small>{typeById[unitById[marker.id].typeId].bedrooms} BED</small>
                </button>
              ) : marker.kind === 'amenity' ? (
                <button
                  className={`hotspot ${props.activeAmenity === marker.id ? 'active' : ''}`}
                  aria-label={`Explore ${amenities.find((a) => a.id === marker.id)!.name}`}
                  onClick={() => props.onAmenity(marker.id)}
                >
                  <span>+</span>
                  <span className="hotspot-caption">
                    {amenities.find((a) => a.id === marker.id)!.name}
                  </span>
                </button>
              ) : marker.kind === 'hall' ? (
                <span className="hall-marker">COMMON HALL</span>
              ) : (
                <span className="floor-tooltip">Floor {floorById[marker.id].number}</span>
              )}
            </div>
          ))}
      </div>
      {!props.view.floorId && (
        <div className="scene-views" aria-label="Architectural views">
          {walking
            ? walkStops.map(({ name }, i) => (
                <button
                  key={name}
                  aria-label={'Walk to ' + name}
                  aria-pressed={stop === i}
                  onClick={() => {
                    if (stop === i) input.reset();
                    else setStop(i);
                  }}
                >
                  {name}
                </button>
              ))
            : (['overview', 'building', 'garden', 'playground', 'gate', 'entry'] as const).map(
                (name) => (
                  <button
                    key={name}
                    aria-label={`View ${name}`}
                    aria-pressed={preset === name}
                    onClick={() => {
                      if (name === preset) setReframe((n) => n + 1);
                      choose(name);
                    }}
                  >
                    {name === 'overview'
                      ? 'Complex'
                      : name === 'building'
                        ? 'Building A'
                        : name === 'playground'
                          ? 'Playground'
                          : name === 'gate'
                            ? 'Arrival'
                            : name === 'garden'
                              ? 'Garden'
                              : 'Entrance'}
                  </button>
                ),
              )}
        </div>
      )}
    </div>
  );
}
