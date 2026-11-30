import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, OrbitControls } from '@react-three/drei';
import { ComplexEnvironment } from './ComplexEnvironment';
import { SkyBackdrop } from './SkyBackdrop';
import { FixtureLighting } from './FixtureLighting';
import { interiorLighting, lighting, type TimeOfDay } from './lighting';
import { CourtyardReflection } from './CourtyardReflection';
import { GroundContacts } from './GroundContacts';
import { useMaterials, type Materials } from './materials';
import { BuildingModel } from './BuildingModel';
import { Courtyard } from './Courtyard';
import { ApartmentInterior } from './ApartmentInterior';
import { Object3D, Vector3, Shape, ExtrudeGeometry } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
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
  eligible: Set<string>;
  onFloor: (id: string) => void;
  onUnit: (id: string) => void;
  onAmenity: (id: string) => void;
  activeAmenity: string | null;
  lowQuality: boolean;
  reducedMotion: boolean;
  cameraCommand: number;
  onLost: () => void;
  onReady: () => void;
};
type CameraPreset =
  | 'overview'
  | 'building'
  | 'garden'
  | 'entry'
  | 'terrace'
  | 'playground'
  | 'gate';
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
          if (eligible) onSelect(unit.id);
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
}: Pick<Props, 'view' | 'eligible' | 'onUnit'> & { materials: Materials }) {
  const f = floorById[view.floorId!];
  return (
    <group position={[0, f.elevation, 0]}>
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
function Camera({
  view,
  reducedMotion,
  cameraCommand,
  onReady,
  preset,
}: Pick<Props, 'view' | 'reducedMotion' | 'cameraCommand' | 'onReady'> & { preset: CameraPreset }) {
  const controls = useRef<OrbitControlsImpl>(null),
    { camera, invalidate, size } = useThree();
  const flight = useRef<{
    start: Vector3;
    from: Vector3;
    target: Vector3;
    to: Vector3;
    elapsed: number;
    active: boolean;
  } | null>(null);
  useEffect(() => {
    if (!controls.current) return;
    const target = view.floorId
      ? new Vector3(0, floorById[view.floorId].elevation, 0)
      : preset === 'playground'
        ? new Vector3(-41.3, 1.25, 14)
        : preset === 'gate'
          ? new Vector3(18.2, 2.3, 46.5)
          : preset === 'garden'
            ? new Vector3(-35.4, 1.35, 0.8)
            : preset === 'entry'
              ? new Vector3(-1, 2, 17.4)
              : preset === 'terrace'
                ? new Vector3(-5, 48, 2)
                : preset === 'building'
                  ? new Vector3(0, 22, 0)
                  : new Vector3(-22, 10, 6.5);
    const delta = camera.position.clone().sub(controls.current.target);
    const angle = !view.floorId && preset === 'overview' ? 0.57 : Math.atan2(delta.x, delta.z);
    const framing = Math.max(1, (view.floorId ? 1.25 : 0.95) / (size.width / size.height));
    const radius = (view.floorId ? 34 : preset === 'overview' ? 166 : 105) * framing;
    let to = target
      .clone()
      .add(
        new Vector3(
          Math.sin(angle) * radius,
          (view.floorId ? 32 : preset === 'overview' ? 98 : 41) * framing,
          Math.cos(angle) * radius,
        ),
      );
    if (!view.floorId) {
      const closeFraming = Math.max(1, 0.9 / (size.width / size.height));
      if (preset === 'garden')
        to = target.clone().add(new Vector3(13.8, 5.8, 12.5).multiplyScalar(closeFraming));
      if (preset === 'entry')
        to = target.clone().add(new Vector3(2.4, 1.25, 23.5).multiplyScalar(closeFraming));
      if (preset === 'terrace')
        to = target.clone().add(new Vector3(17, 13, 21).multiplyScalar(closeFraming));
      if (preset === 'playground')
        to = target.clone().add(new Vector3(-6.8, 3.4, -19.5).multiplyScalar(closeFraming));
      if (preset === 'gate')
        to = target.clone().add(new Vector3(10.5, 9, 26).multiplyScalar(closeFraming));
    }
    flight.current = {
      start: camera.position.clone(),
      from: controls.current.target.clone(),
      target,
      to,
      elapsed: 0,
      active: !reducedMotion,
    };
    if (reducedMotion) {
      camera.position.copy(to);
      controls.current.target.copy(target);
      controls.current.update();
    }
    invalidate();
  }, [
    view.floorId,
    reducedMotion,
    cameraCommand,
    camera,
    invalidate,
    size.width,
    size.height,
    preset,
  ]);
  useEffect(() => {
    onReady();
  }, [onReady]);
  useFrame((_, dt) => {
    const f = flight.current;
    if (!f?.active || !controls.current) return;
    f.elapsed += dt;
    const t = Math.min(f.elapsed / 0.85, 1),
      ease = 1 - (1 - t) ** 3;
    camera.position.lerpVectors(f.start, f.to, ease);
    controls.current.target.lerpVectors(f.from, f.target, ease);
    controls.current.update();
    if (t === 1) f.active = false;
    else invalidate();
  });
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.12}
      minDistance={view.floorId ? 25 : 9}
      maxDistance={view.floorId ? 180 : 350}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2.025}
      onStart={() => {
        if (flight.current) flight.current.active = false;
      }}
    />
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
      element.style.visibility = inView ? 'visible' : 'hidden';
      const transform = `translate3d(${(((point.x + 1) * size.width) / 2).toFixed(1)}px,${(((-point.y + 1) * size.height) / 2).toFixed(1)}px,0) translate(-50%,-50%)`;
      if (element.style.transform !== transform) element.style.transform = transform;
    }
  });
  return null;
}
function World(
  props: Props &
    OverlayProps & {
      onHover: (id: string | null) => void;
      preset: CameraPreset;
      timeOfDay: TimeOfDay;
    },
) {
  const { gl, invalidate } = useThree();
  const evening = !props.view.floorId && props.timeOfDay === 'evening';
  const palette = props.view.floorId ? interiorLighting : lighting[evening ? 'evening' : 'day'];
  const materials = useMaterials(evening);
  useLayoutEffect(() => {
    gl.toneMappingExposure = palette.exposure;
    invalidate();
  }, [gl, palette.exposure, invalidate]);
  const sunTarget = useMemo(() => {
    const target = new Object3D();
    const focus: [number, number, number] = props.view.floorId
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
  }, [props.view.floorId, props.preset]);
  const shadowRange = props.view.floorId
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
  return (
    <>
      <color attach="background" args={['#e6e9e5']} />
      <fog attach="fog" args={[palette.horizon, 180, 450]} />
      <Environment
        files="/assets/architecture/daylight.hdr"
        environmentIntensity={palette.environment}
        environmentRotation={[0, 0.8, 0]}
      />
      {!props.view.floorId && <SkyBackdrop timeOfDay={props.timeOfDay} />}
      <primitive object={sunTarget} />
      <ambientLight intensity={palette.ambient} />
      <hemisphereLight args={[palette.skyLight, palette.groundLight, palette.hemisphere]} />
      <directionalLight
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
        castShadow={!props.lowQuality}
        shadow-mapSize={props.lowQuality ? [512, 512] : [2048, 2048]}
        shadow-camera-left={-shadowRange}
        shadow-camera-right={shadowRange}
        shadow-camera-top={shadowRange}
        shadow-camera-bottom={-shadowRange}
        shadow-camera-far={350}
        shadow-radius={props.preset === 'overview' ? 2 : 2.7}
        shadow-bias={-0.0003}
        shadow-normalBias={props.preset === 'overview' ? 0.075 : 0.039}
        shadow-autoUpdate={false}
      />
      {props.view.floorId ? (
        <IsolatedFloor {...props} materials={materials} />
      ) : (
        <>
          <ComplexEnvironment
            materials={materials}
            lowQuality={props.lowQuality}
            evening={evening}
          />
          <Courtyard materials={materials} lowQuality={props.lowQuality} evening={evening} />
          <GroundContacts />
          <BuildingModel {...props} materials={materials} evening={evening} />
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
        mode={evening ? 'evening' : 'day'}
        enabled={!props.view.floorId && !props.lowQuality}
      />
      <Camera {...props} />
      <ProjectedMarkers markers={props.markers} elements={props.elements} />
    </>
  );
}
export default function Scene(props: Props) {
  const [preset, setPreset] = useState<CameraPreset>('overview');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [hoverFloor, setHoverFloor] = useState<string | null>(null);
  const elements = useRef(new Map<string, HTMLDivElement>());
  useEffect(() => {
    setHoverFloor(null);
    setPreset('overview');
  }, [props.view.floorId]);
  useEffect(() => {
    setPreset(
      props.activeAmenity === 'terrace'
        ? 'terrace'
        : props.activeAmenity === 'courtyard'
          ? 'garden'
          : props.activeAmenity === 'fitness'
            ? 'entry'
            : 'overview',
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
      position: a.position,
      kind: 'amenity',
    }));
    if (hoverFloor)
      result.push({
        id: hoverFloor,
        position: [14, floorById[hoverFloor].elevation + 1.5, 15],
        kind: 'hover',
      });
    return result;
  }, [props.view.floorId, hoverFloor]);
  return (
    <div className="scene-canvas-host" data-time-of-day={timeOfDay}>
      <Canvas
        aria-label="Interactive 3D architecture"
        shadows={props.lowQuality ? false : 'percentage'}
        frameloop="demand"
        dpr={[1, props.lowQuality ? 1 : 1.6]}
        camera={{ position: [64, 49, 73], fov: 43, near: 0.2, far: 1000 }}
        gl={{ antialias: !props.lowQuality, powerPreference: 'default', toneMappingExposure: 1.1 }}
      >
        <Suspense fallback={null}>
          <World
            {...props}
            markers={markers}
            elements={elements}
            onHover={setHoverFloor}
            preset={preset}
            timeOfDay={timeOfDay}
          />
        </Suspense>
      </Canvas>
      {!props.view.floorId && (
        <div className="scene-time" role="group" aria-label="Time of day">
          {(['day', 'evening'] as const).map((time) => (
            <button
              key={time}
              aria-label={`View ${time}`}
              aria-pressed={timeOfDay === time}
              onClick={() => setTimeOfDay(time)}
            >
              <span aria-hidden="true">{time === 'day' ? '☀' : '☾'}</span>{' '}
              {time === 'day' ? 'Day' : 'Evening'}
            </button>
          ))}
        </div>
      )}
      <div className="scene-markers">
        {markers.map((marker) => (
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
          {(['overview', 'building', 'garden', 'playground', 'gate', 'entry'] as const).map(
            (name) => (
              <button
                key={name}
                aria-label={`View ${name}`}
                aria-pressed={preset === name}
                onClick={() => setPreset(name)}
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
