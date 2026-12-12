import { envelope, furniture, hallLink } from '../data/atelier';
import { useEffect, useMemo } from 'react';
import { Shape, ShapeGeometry } from 'three';
import { type UnitType, type Unit } from '../data/catalog';
import { worldPolygon } from '../data/validate';
import { interiorWalls, roomBounds } from '../domain/interiors';
import { Solid } from './geometry';
import type { Materials } from './materials';

function RoomSurface({
  room,
  material,
}: {
  room: UnitType['rooms'][number];
  material: Materials['wood'];
}) {
  const geometry = useMemo(() => {
    const shape = new Shape();
    room.polygon.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    shape.closePath();
    return new ShapeGeometry(shape);
  }, [room]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      position={[0, 0.225, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      geometry={geometry}
      material={material}
      receiveShadow
    />
  );
}
function RoomFurniture({
  room,
  materials: m,
}: {
  room: UnitType['rooms'][number];
  materials: Materials;
}) {
  const { x, z, w, d, cx, cz } = roomBounds(room);
  if (room.id.startsWith('bed'))
    return (
      <group>
        <Solid position={[cx, 0.39, cz]} size={[1.65, 0.32, 2.15]} material={m.wood} />
        <Solid position={[cx, 0.62, cz]} size={[1.61, 0.2, 2.08]} material={m.fabric} />
        <Solid position={[cx, 0.94, cz - 0.98]} size={[1.85, 0.9, 0.12]} material={m.wood} />
        {[-0.39, 0.39].map((dx) => (
          <Solid
            key={dx}
            position={[cx + dx, 0.77, cz - 0.68]}
            size={[0.64, 0.15, 0.43]}
            material={m.porcelain}
          />
        ))}
        <Solid position={[cx, 0.75, cz + 0.42]} size={[1.62, 0.055, 0.78]} material={m.inside} />
        <Solid
          position={[cx + 1.13, 0.48, cz - 0.65]}
          size={[0.46, 0.47, 0.46]}
          material={m.wood}
        />
        <mesh position={[cx + 1.13, 0.84, cz - 0.65]} material={m.fabric}>
          <cylinderGeometry args={[0.15, 0.23, 0.28, 16]} />
        </mesh>
        <Solid
          position={[x + w - 0.35, 0.98, z + d * 0.45]}
          size={[0.56, 1.5, Math.min(d - 1, 2.2)]}
          material={m.inside}
        />
        <Solid position={[cx, 0.235, cz + 0.1]} size={[2.8, 0.015, 3]} material={m.fabric} />
      </group>
    );
  if (room.id === 'living')
    return (
      <group>
        <Solid position={[cx, 0.24, cz + 0.5]} size={[3.4, 0.025, 2.3]} material={m.fabric} />
        <Solid position={[cx - 0.5, 0.52, cz + 0.5]} size={[2.8, 0.5, 0.95]} material={m.inside} />
        <Solid
          position={[cx - 0.5, 0.93, cz + 0.91]}
          size={[2.8, 0.55, 0.14]}
          material={m.fabric}
        />
        {[-1.75, 0.75].map((dx) => (
          <Solid
            key={dx}
            position={[cx + dx, 0.77, cz + 0.5]}
            size={[0.18, 0.6, 0.95]}
            material={m.fabric}
          />
        ))}
        {[-1.3, -0.5, 0.3].map((dx) => (
          <Solid
            key={dx}
            position={[cx + dx, 0.8, cz + 0.47]}
            size={[0.72, 0.14, 0.7]}
            material={m.fabric}
          />
        ))}
        <Solid position={[cx - 0.45, 0.49, cz - 0.6]} size={[1.3, 0.12, 0.6]} material={m.wood} />
        <Solid position={[cx - 0.45, 0.34, cz - 0.6]} size={[0.8, 0.25, 0.35]} material={m.metal} />
        <Solid position={[x + 0.42, 0.75, z + 1.8]} size={[0.7, 1.05, 3]} material={m.inside} />
        <Solid
          position={[x + 0.42, 1.29, z + 1.8]}
          size={[0.76, 0.07, 3.05]}
          material={m.porcelain}
        />
        {[0, 0.7, 1.4, 2.1].map((offset) => (
          <group key={offset}>
            <Solid
              position={[x + 0.81, 0.75, z + 0.65 + offset]}
              size={[0.035, 0.95, 0.018]}
              material={m.dark}
            />
            <Solid
              position={[x + 0.83, 1.02, z + 0.65 + offset]}
              size={[0.04, 0.04, 0.19]}
              material={m.metal}
            />
          </group>
        ))}
        <Solid
          position={[x + 0.42, 1.34, z + 2.2]}
          size={[0.51, 0.03, 0.9]}
          material={m.glassDark}
        />
        <mesh position={[cx + 1.8, 0.89, cz]} material={m.wood} castShadow>
          <cylinderGeometry args={[0.62, 0.62, 0.09, 24]} />
        </mesh>
        <Solid position={[cx + 1.8, 0.56, cz]} size={[0.1, 0.6, 0.1]} material={m.metal} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <Solid
              position={[cx + 1.8, 0.54, cz + side * 0.85]}
              size={[0.48, 0.12, 0.48]}
              material={m.wood}
            />
            <Solid
              position={[cx + 1.8, 0.89, cz + side * 1.04]}
              size={[0.48, 0.6, 0.07]}
              material={m.wood}
            />
          </group>
        ))}
      </group>
    );
  return (
    <group>
      <Solid position={[x + 0.5, 0.65, z + 0.6]} size={[0.68, 0.7, 0.92]} material={m.porcelain} />
      <mesh
        position={[x + 0.5, 1.03, z + 0.6]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={m.porcelain}
      >
        <torusGeometry args={[0.23, 0.08, 8, 24]} />
      </mesh>
      <Solid position={[x + w - 0.48, 0.7, z + 0.6]} size={[0.7, 0.8, 1.1]} material={m.wood} />
      <Solid
        position={[x + w - 0.48, 1.13, z + 0.6]}
        size={[0.76, 0.08, 1.15]}
        material={m.porcelain}
      />
      <Solid
        position={[x + w - 0.48, 1.18, z + 0.6]}
        size={[0.4, 0.02, 0.5]}
        material={m.glassDark}
      />
      <Solid
        position={[x + 0.6, 0.28, z + d - 0.6]}
        size={[1.1, 0.1, 1.1]}
        material={m.porcelain}
      />
      <Solid position={[x + 1.1, 1.02, z + d - 0.6]} size={[0.035, 1.55, 1.1]} material={m.glass} />
    </group>
  );
}
function AtelierPreview({
  unit,
  materials: m,
  type,
}: {
  unit: Unit;
  materials: Materials;
  type: UnitType;
}) {
  const { walls, windows } = envelope(unit);
  const link = hallLink(unit),
    width = link[1][0] - 1;
  return (
    <>
      <Solid
        position={[Math.abs(unit.placement.x - 1 - width / 2), 0.06, 8.8]}
        size={[width, 0.26, 1.6]}
        material={m.inside}
      />
      {type.rooms.map((r) => (
        <RoomSurface key={r.id} room={r} material={r.id === 'bath' ? m.stone : m.wood} />
      ))}
      {walls.map(([x, z, a, b], i) => (
        <Solid
          key={i}
          position={[(x + a) / 2, 1, (z + b) / 2]}
          size={[a - x + 0.12, 1.55, b - z + 0.12]}
          material={m.stone}
        />
      ))}
      {windows.map(([x, z, a, b], i) => (
        <group
          key={i}
          position={[(x + a) / 2, 0, (z + b) / 2]}
          rotation={[0, x === a ? Math.PI / 2 : 0, 0]}
        >
          <Solid position={[0, 0.39, 0]} size={[2.38, 0.36, 0.13]} material={m.stone} />
          <Solid position={[0, 1.14, 0]} size={[2.38, 1.12, 0.04]} material={m.glass} />
          <Solid position={[0, 1.7, 0]} size={[2.4, 0.07, 0.1]} material={m.metal} />
          <Solid position={[0, 1.12, 0]} size={[0.04, 1.15, 0.07]} material={m.metal} />
        </group>
      ))}
      {Object.entries(furniture).map(([k, [x, z, w, d]]) => {
        const h =
          k === 'wardrobe'
            ? 1.54
            : k === 'kitchen' || k === 'pantry'
              ? 0.9
              : k === 'shower'
                ? 0.08
                : k === 'table'
                  ? 0.76
                  : 0.42;
        return (
          <group key={k}>
            {k === 'table' || k === 'coffee' ? (
              <>
                <mesh position={[x, h + 0.2, z]} material={m.wood} castShadow scale={[1, 1, d / w]}>
                  <cylinderGeometry args={[w / 2, w / 2, 0.09, 24]} />
                </mesh>
                <Solid position={[x, h / 2 + 0.2, z]} size={[0.32, h, 0.32]} material={m.wood} />
              </>
            ) : (
              <Solid
                position={[x, h / 2 + 0.225, z]}
                size={[w, h, d]}
                material={
                  ['bed', 'sofa'].includes(k)
                    ? m.fabric
                    : k === 'shower' || k === 'wc'
                      ? m.porcelain
                      : m.wood
                }
              />
            )}
          </group>
        );
      })}
      <Solid position={[6.78, 0.88, 2.32]} size={[0.18, 0.69, 2.78]} material={m.fabric} />
      <Solid position={[1.34, 0.98, 4.18]} size={[1.85, 0.94, 0.1]} material={m.wood} />
      {[0.94, 1.74].map((x) => (
        <Solid
          key={x}
          position={[x, 0.74, 3.77]}
          size={[0.69, 0.17, 0.42]}
          material={m.porcelain}
        />
      ))}
      <Solid position={[1.34, 0.68, 2.53]} size={[1.74, 0.055, 0.76]} material={m.inside} />
      <Solid position={[6.63, 1.15, 6.02]} size={[0.7, 0.085, 3.8]} material={m.porcelain} />
      <Solid position={[6.58, 1.21, 5.39]} size={[0.45, 0.045, 0.64]} material={m.dark} />
      <Solid position={[1, 0.95, 6.48]} size={[0.04, 1.4, 1.5]} material={m.glass} />
    </>
  );
}
export function ApartmentInterior(props: { type: UnitType; unit: Unit; materials: Materials }) {
  return props.type.id === 'one' ? <AtelierPreview {...props} /> : <StandardInterior {...props} />;
}
function StandardInterior({
  type,
  unit,
  materials: m,
}: {
  type: UnitType;
  unit: Unit;
  materials: Materials;
}) {
  const partitions = useMemo(() => interiorWalls(type), [type]);
  const entryEdge = type.footprint
    .map((a, i) => {
      const b = type.footprint[(i + 1) % type.footprint.length],
        p = worldPolygon(unit, [a, b]);
      return {
        i,
        distance: Math.abs(p[0][0] - p[1][0]) < 0.01 ? Math.abs((p[0][0] + p[1][0]) / 2) : Infinity,
      };
    })
    .sort((a, b) => a.distance - b.distance)[0].i;
  return (
    <group>
      {type.rooms.map((room) => (
        <group key={room.id}>
          <RoomSurface room={room} material={room.id === 'bath' ? m.stone : m.wood} />
          <RoomFurniture room={room} materials={m} />
        </group>
      ))}
      {type.footprint.map((a, i) => {
        const b = type.footprint[(i + 1) % type.footprint.length],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          length = Math.hypot(dx, dz);
        const living = roomBounds(type.rooms.find((room) => room.id === 'living')!);
        const entryOffset =
          ((living.cx - (a[0] + b[0]) / 2) * dx + (living.cz - (a[1] + b[1]) / 2) * dz) / length;
        const doorOffset = Math.max(-length / 2 + 0.65, Math.min(length / 2 - 0.65, entryOffset));
        if (i === entryEdge)
          return (
            <group
              key={i}
              position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]}
              rotation={[0, -Math.atan2(dz, dx), 0]}
            >
              {[
                [-length / 2, doorOffset - 0.5],
                [doorOffset + 0.5, length / 2],
              ].map(([start, end], j) => (
                <Solid
                  key={j}
                  position={[(start + end) / 2, 1, 0]}
                  size={[end - start, 1.6, 0.18]}
                  material={m.stone}
                />
              ))}
              <Solid position={[doorOffset, 1.66, 0]} size={[1, 0.25, 0.18]} material={m.stone} />
              <Solid
                position={[doorOffset + 0.43, 0.86, 0.34]}
                size={[0.08, 1.3, 0.86]}
                material={m.wood}
              />
            </group>
          );
        return (
          <group
            key={i}
            position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]}
            rotation={[0, -Math.atan2(dz, dx), 0]}
          >
            <Solid position={[0, 0.45, 0]} size={[length, 0.45, 0.18]} material={m.stone} />
            <Solid position={[0, 1.72, 0]} size={[length, 0.16, 0.18]} material={m.stone} />
            {[-length / 2 + 0.12, length / 2 - 0.12].map((x) => (
              <Solid key={x} position={[x, 1.04, 0]} size={[0.24, 1.5, 0.22]} material={m.stone} />
            ))}
            <Solid
              position={[0, 1.05, 0]}
              size={[Math.max(0.1, length - 0.5), 1.05, 0.04]}
              material={m.glass}
            />
            {Array.from({ length: Math.floor(length / 1.7) }, (_, j) => (
              <Solid
                key={j}
                position={[-length / 2 + 1.5 + j * 1.7, 1.05, 0]}
                size={[0.045, 1.15, 0.1]}
                material={m.metal}
              />
            ))}
          </group>
        );
      })}
      {partitions.map((wall, i) => {
        const len = wall.end - wall.start,
          door = Math.min(0.85, len * 0.32),
          remaining = (len - door) / 2;
        return (
          <group
            key={i}
            position={
              wall.axis === 'x'
                ? [(wall.start + wall.end) / 2, 0, wall.fixed]
                : [wall.fixed, 0, (wall.start + wall.end) / 2]
            }
            rotation={[0, wall.axis === 'z' ? -Math.PI / 2 : 0, 0]}
          >
            {!wall.door ? (
              <Solid position={[0, 1, 0]} size={[len, 1.55, 0.12]} material={m.stone} />
            ) : (
              <>
                {[-1, 1].map((side) => (
                  <Solid
                    key={side}
                    position={[side * (door / 2 + remaining / 2), 1, 0]}
                    size={[remaining, 1.55, 0.12]}
                    material={m.stone}
                  />
                ))}
                <Solid position={[0, 1.65, 0]} size={[door, 0.25, 0.12]} material={m.stone} />
                <Solid
                  position={[-door * 0.45, 0.83, door * 0.36]}
                  size={[0.055, 1.25, door * 0.85]}
                  material={m.wood}
                />
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}
