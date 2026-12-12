import { envelope, doors, furniture, hallLink } from '../data/atelier';
import {
  building,
  commonFacilities,
  typeById,
  unitById,
  type Unit,
  type Point2,
} from '../data/catalog';
import { worldPolygon } from '../data/validate';
import { roomBounds, interiorWalls } from '../domain/interiors';
const points = (p: Point2[]) => p.map((v) => v.join(',')).join(' ');
const center = (p: Point2[]) => [
  p.reduce((s, v) => s + v[0], 0) / p.length,
  p.reduce((s, v) => s + v[1], 0) / p.length,
];
function AtelierPlan({ unit }: { unit: Unit }) {
  const { walls, windows } = envelope(unit);
  return (
    <svg
      className="unit-plan atelier-plan"
      viewBox="-.45 -.42 7.9 9.16"
      role="img"
      aria-label={unit.id + ' schematic 1 bedroom floor plan'}
    >
      {typeById.one.rooms.map((room) => (
        <polygon
          key={room.id}
          points={points(room.polygon)}
          fill={room.id === 'bath' ? '#dce4de' : '#eee7d9'}
        />
      ))}
      <g fill="#fcfaf4" stroke="#978d79" strokeWidth=".027">
        {Object.entries(furniture).map(([k, [x, z, w, d]]) => (
          <rect
            key={k}
            x={x - w / 2}
            y={z - d / 2}
            width={w}
            height={d}
            rx={k === 'table' || k === 'coffee' ? 0.6 : 0.06}
          />
        ))}
        <path
          d="M.5 3.28h1.68M6.13 .95v2.74M6.13 1.87h.74m-.74 .94h.74M.12 5.72l.91 2.16M.12 7.88l.91-2.16"
          fill="none"
        />
        {[0.62, 1.38].map((x) => (
          <rect key={x} x={x} y={3.56} width={0.67} height={0.39} rx={0.08} />
        ))}
        <circle cx="5.02" cy="4.64" r=".21" />
        <circle cx="5.02" cy="6.29" r=".21" />
        <rect x="1.41" y="7.5" width=".73" height=".32" rx=".12" />
      </g>
      {walls.map(([x, y, a, b], i) => (
        <path
          key={i}
          d={`M${x} ${y}L${a} ${b}`}
          stroke="#243b35"
          strokeWidth=".12"
          strokeLinecap="square"
        />
      ))}
      {windows.map(([x, y, a, b], i) => (
        <path key={i} d={`M${x} ${y}L${a} ${b}`} stroke="#668a90" strokeWidth=".06" />
      ))}
      {Object.entries(doors).map(([k, d]) => (
        <path
          key={k}
          transform={`translate(${d.x} ${d.z}) rotate(${k === 'bath' ? 90 : 0})`}
          d={`M${-d.width / 2} 0h${d.width}`}
          stroke="#907039"
          strokeWidth=".04"
          strokeDasharray=".1 .045"
        />
      ))}
      <path
        d="M3.48 8.55v-.49m-.17 .21l.17-.21.17.21"
        stroke="#234236"
        strokeWidth=".055"
        fill="none"
      />
      <g fontSize=".36" fill="#193c32" textAnchor="middle" fontWeight="500">
        <text x="1.62" y="1.18">
          Bedroom
        </text>
        <text x="5.12" y=".64">
          Living
        </text>
        <text x="5.22" y="7.02">
          Kitchen
        </text>
        <text x="1.73" y="6.96">
          Bath
        </text>
        <text x="3.43" y="6.95">
          Entry
        </text>
      </g>
    </svg>
  );
}
export function UnitPlan({ unit }: { unit: Unit }) {
  if (unit.typeId === 'one') return <AtelierPlan unit={unit} />;
  const type = typeById[unit.typeId],
    w = Math.max(...type.footprint.map((p) => p[0])),
    d = Math.max(...type.footprint.map((p) => p[1]));
  return (
    <svg
      className="unit-plan"
      viewBox={`-0.7 -0.7 ${w + 1.4} ${d + 1.4}`}
      role="img"
      aria-label={`${unit.id} schematic ${type.bedrooms} bedroom floor plan`}
    >
      <polygon points={points(type.footprint)} fill="#fffdfa" stroke="#0b2a28" strokeWidth=".16" />
      <defs>
        <pattern id={`parquet-${unit.id}`} width=".45" height="1.6" patternUnits="userSpaceOnUse">
          <path d="M0 0V1.6M.45 0V1.6M0 .8H.45" stroke="#d3c9b4" strokeWidth=".015" />
        </pattern>
      </defs>
      {type.rooms.map((room, i) => {
        const c = center(room.polygon);
        return (
          <g key={room.id}>
            <polygon
              points={points(room.polygon)}
              fill={i === 0 ? '#e3e9df' : i === type.rooms.length - 1 ? '#ede7da' : '#f8f5ef'}
              stroke="#7c8a7b"
              strokeWidth=".07"
            />
            <polygon
              points={points(room.polygon)}
              fill={`url(#parquet-${unit.id})`}
              opacity={room.id === 'bath' ? 0 : 0.65}
            />
            {(() => {
              const { cx, cz, x, z, w } = roomBounds(room);
              return room.id.startsWith('bed') ? (
                <g fill="#fffdf6" stroke="#8b8b7d" strokeWidth=".035">
                  <rect x={cx - 0.825} y={cz - 1.08} width="1.65" height="2.15" rx=".08" />
                  <rect x={cx - 0.72} y={cz - 0.92} width=".65" height=".4" rx=".06" />
                  <rect x={cx + 0.07} y={cz - 0.92} width=".65" height=".4" rx=".06" />
                  <path d={`M${cx - 0.825} ${cz + 0.25}h1.65`} />
                </g>
              ) : room.id === 'living' ? (
                <g fill="#e7e2d3" stroke="#8b8b7d" strokeWidth=".035">
                  <rect x={cx - 1.9} y={cz + 0.05} width="2.8" height=".95" rx=".12" />
                  <rect x={cx - 1.1} y={cz - 0.95} width="1.3" height=".6" rx=".1" />
                  <rect x={x + 0.05} y={z + 0.3} width=".76" height="3" />
                  <circle cx={cx + 1.8} cy={cz} r=".62" />
                </g>
              ) : (
                <g fill="#faf9f4" stroke="#8b8b7d" strokeWidth=".035">
                  <rect x={x + 0.15} y={z + 0.12} width=".7" height=".95" rx=".25" />
                  <rect x={x + w - 0.85} y={z + 0.1} width=".75" height="1.1" />
                </g>
              );
            })()}
            <text
              x={c[0]}
              y={Math.min(...room.polygon.map((p) => p[1])) + 0.4}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize=".39"
              fill="#25413c"
            >
              {room.label.split(' / ').map((line, j) => (
                <tspan key={line} x={c[0]} dy={j ? '.5' : 0}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}
      {interiorWalls(type).map((wall, i) => {
        const mid = (wall.start + wall.end) / 2,
          door = Math.min(0.85, (wall.end - wall.start) * 0.32);
        const segment = (start: number, end: number) =>
          wall.axis === 'x' ? `M${start} ${wall.fixed}H${end}` : `M${wall.fixed} ${start}V${end}`;
        return (
          <g key={i} fill="none" stroke="#31493d" strokeWidth=".1">
            <path
              d={
                wall.door
                  ? segment(wall.start, mid - door / 2) + segment(mid + door / 2, wall.end)
                  : segment(wall.start, wall.end)
              }
            />
          </g>
        );
      })}
      <path d="M.4 1.4V.4h1" stroke="#0b2a28" strokeWidth=".09" fill="none" />
    </svg>
  );
}
export function FloorPlan({
  ids,
  selected,
  eligible,
  onSelect,
}: {
  ids: string[];
  selected: string | null;
  eligible: Set<string>;
  onSelect: (id: string) => void;
}) {
  return (
    <svg className="floor-plan" viewBox="-12 -14 24 28" aria-label="Interactive floor plan">
      <rect x="-11.4" y="-13.4" width="22.8" height="26.8" rx=".2" fill="#deddd3" />
      {ids.map(
        (id) =>
          unitById[id].typeId === 'one' && (
            <polygon key={id} points={points(hallLink(unitById[id]))} fill="#c9cdbf" />
          ),
      )}
      <polygon points={points(building.commonArea)} fill="#c9cdbf" />
      <polygon points={points(commonFacilities.lobby)} fill="#c9cdbf" />
      {commonFacilities.lifts.map((p, i) => (
        <g key={i}>
          <polygon points={points(p)} fill="#9ca795" stroke="#f3f1ec" strokeWidth=".1" />
          <text
            x={(p[0][0] + p[2][0]) / 2}
            y={(p[0][1] + p[2][1]) / 2 + 0.2}
            textAnchor="middle"
            fontSize=".4"
          >
            LIFT
          </text>
        </g>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M-7.2 ${0.35 + i * 0.27}H-4.6`} stroke="#87957f" strokeWidth=".1" />
      ))}
      {ids.map((id) => {
        const u = unitById[id],
          p = worldPolygon(u, typeById[u.typeId].footprint),
          c = center(p),
          enabled = eligible.has(id);
        return (
          <g
            key={id}
            role="button"
            tabIndex={enabled ? 0 : -1}
            aria-disabled={!enabled}
            aria-label={`Choose ${id}`}
            onClick={() => enabled && onSelect(id)}
            onKeyDown={(e) => {
              if (enabled && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelect(id);
              }
            }}
            className={enabled ? 'plan-choice' : 'plan-disabled'}
          >
            <polygon
              points={points(p)}
              fill={id === selected ? '#0b2a28' : enabled ? '#c8d8c0' : '#c5c5c0'}
              stroke="#f3f1ec"
              strokeWidth=".2"
            />
            <text
              x={c[0]}
              y={c[1]}
              textAnchor="middle"
              fontSize="1.1"
              fill={id === selected ? '#fff' : '#25413c'}
            >
              {id.slice(-3)}
            </text>
          </g>
        );
      })}
      <text x="0" y="0" fontSize=".55" textAnchor="middle" transform="rotate(-90)">
        COMMON HALL
      </text>
    </svg>
  );
}
export function AmenityArt({ kind }: { kind: string }) {
  return (
    <img
      className="amenity-art"
      src={`/assets/views/${kind}.webp`}
      width="720"
      height="360"
      alt={`${kind === 'terrace' ? 'Sky terrace' : kind === 'fitness' ? 'Podium entrance' : 'Garden courtyard'} — view of the actual fictional 3D model`}
      loading="lazy"
    />
  );
}
