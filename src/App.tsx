import { lazy, Suspense, useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  amenities,
  building,
  floors,
  floorById,
  units,
  unitById,
  typeById,
  type Availability,
} from './data/catalog';
import { validateCatalog } from './data/validate';
import { matches, serializeUrl } from './domain/navigation';
import { useExplorer } from './state/useExplorer';
import { AmenityArt, FloorPlan, UnitPlan } from './ui/Plans';
import { useSceneFullscreen } from './ui/useSceneFullscreen';
import { SceneBoundary } from './ui/SceneBoundary';
const Scene = lazy(() => import('./scene/Scene'));
const money = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
const catalogErrors = validateCatalog();
function Icon({
  name,
}: {
  name:
    | 'arrow'
    | 'heart'
    | 'share'
    | 'layers'
    | 'reset'
    | 'sliders'
    | 'sun'
    | 'close'
    | 'expand'
    | 'shrink';
}) {
  const paths = {
    arrow: 'M4 12h16M14 6l6 6-6 6',
    heart:
      'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',
    share: 'M12 16V3M7 8l5-5 5 5M5 13v7h14v-7',
    layers: 'm12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5',
    reset: 'M3 10a9 9 0 1 1 2 9M3 3v7h7',
    sliders: 'M4 7h16M4 17h16M8 4v6M16 14v6',
    sun: 'M12 3v2M12 19v2M3 12h2M19 12h2M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
    shrink: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
    close: 'm6 6 12 12M18 6 6 18',
  };
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function canRender() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
export default function App() {
  const explorer = useExplorer();
  const {
    view,
    notice,
    favorites,
    selectFloor,
    selectUnit,
    updateFilters,
    resetFilters,
    toggleFavorite,
  } = explorer;
  const [panel, setPanel] = useState<'apartments' | 'amenities' | 'favorites'>('apartments');
  const [activeAmenity, setActiveAmenity] = useState<string | null>('terrace');
  const [fallback, setFallback] = useState(
    () => new URLSearchParams(location.search).get('view') === '2d' || !canRender(),
  );
  const [fallbackReason, setFallbackReason] = useState(
    '3D is unavailable. Explore every apartment using the floor plans and lists.',
  );
  const [sceneKey, setSceneKey] = useState(0),
    [sceneReady, setSceneReady] = useState(false);
  const [lowQuality, setLowQuality] = useState(() => window.innerWidth < 768),
    [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [cameraCommand, setCameraCommand] = useState(0),
    [share, setShare] = useState('');
  const onReady = useCallback(() => setSceneReady(true), []);
  const onLost = useCallback(() => {
    setFallbackReason('The graphics connection was lost. Your apartment selection is safe in 2D.');
    setFallback(true);
  }, []);
  const onError = useCallback(() => {
    setFallbackReason(
      'The 3D scene could not start. You can continue with plans and apartment lists.',
    );
    setFallback(true);
  }, []);
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)'),
      change = () => setReduced(q.matches);
    q.addEventListener('change', change);
    return () => q.removeEventListener('change', change);
  }, []);
  const details = useRef<HTMLElement>(null);
  useEffect(() => {
    if (details.current) details.current.scrollTop = 0;
  }, [view.floorId, view.unitId, panel]);
  const inside = Boolean(view.interior && !fallback);
  const screen = useSceneFullscreen((!view.floorId || inside) && !fallback);
  useEffect(() => {
    const restore = () => {
      setPanel('apartments');
      setShare('');
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  const eligible = useMemo(
    () => new Set(units.filter((u) => matches(u, view.filters)).map((u) => u.id)),
    [view.filters],
  );
  const floor = view.floorId ? floorById[view.floorId] : null,
    unit = view.unitId ? unitById[view.unitId] : null,
    type = unit ? typeById[unit.typeId] : null;
  const chooseFloor = (id: string | null) => {
    setPanel('apartments');
    selectFloor(id);
    setShare('');
  };
  const chooseUnit = (id: string) => {
    setPanel('apartments');
    selectUnit(id);
    setShare('');
  };
  const sample = eligible.has('F04-U03')
    ? unitById['F04-U03']
    : units.find((u) => eligible.has(u.id) && u.typeId === 'one' && u.availability === 'available');
  function openInterior(id: string) {
    setPanel('apartments');
    setShare('');
    selectUnit(id, true);
    screen.container.current?.scrollIntoView({ block: 'nearest' });
  }
  async function shareUnit() {
    const url = location.origin + location.pathname + serializeUrl(view);
    setShare(url);
    try {
      await navigator.clipboard.writeText(url);
      explorer.setNotice('Apartment link copied.');
    } catch {
      explorer.setNotice('Copy the apartment link below.');
    }
  }
  function retry() {
    setSceneKey((k) => k + 1);
    setSceneReady(false);
    setFallback(false);
  }
  if (catalogErrors.length)
    return (
      <main className="data-error">
        <h1>Apartment data needs attention</h1>
        <p>{catalogErrors.join(' · ')}</p>
      </main>
    );
  return (
    <div className="app-shell">
      <header className="topbar">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            chooseFloor(null);
          }}
          className="brand"
          aria-label="Aster House home"
        >
          <span className="brand-symbol">A</span>
          <span>
            ASTER<span className="brand-sub">HOUSE</span>
          </span>
        </a>
        <nav aria-label="Main navigation">
          <button
            className={panel === 'apartments' ? 'nav-active' : ''}
            onClick={() => setPanel('apartments')}
          >
            Apartments
          </button>
          <button
            className={panel === 'amenities' ? 'nav-active' : ''}
            onClick={() => {
              setPanel('amenities');
              selectFloor(null);
            }}
          >
            Amenities
          </button>
          <button
            className={panel === 'favorites' ? 'nav-active' : ''}
            onClick={() => setPanel('favorites')}
          >
            <Icon name="heart" />
            <span>Saved</span>
            <span className="saved-count">{favorites.length}</span>
          </button>
        </nav>
        <span className="project-label">
          <span /> FICTIONAL RESIDENCES
        </span>
      </header>
      <div className="workspace">
        <section
          ref={screen.container}
          className={`scene-section ${floor ? 'is-floor' : fallback ? '' : 'exterior'} ${inside ? 'inside' : ''} ${screen.expanded ? 'expanded' : ''}`}
          aria-label="Building explorer"
        >
          <div className="scene-heading">
            <div className="eyebrow">ASTER RESIDENCES / BUILDING A</div>
            <h1>{floor ? `A closer look.` : building.subtitle}</h1>
            <p>
              {floor
                ? `Floor ${String(floor.number).padStart(2, '0')} · ${floor.layoutTypeId === 'garden' ? 'Garden' : 'Sky'} collection`
                : 'Twelve floors. Forty-eight individual stories.'}
            </p>
          </div>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <button onClick={() => chooseFloor(null)} aria-current={!floor ? 'page' : undefined}>
              Building
            </button>
            {floor && (
              <>
                <span>/</span>
                <button
                  onClick={() => {
                    setPanel('apartments');
                    explorer.backToFloor();
                  }}
                  aria-current={!unit ? 'page' : undefined}
                >
                  Floor {floor.number}
                </button>
              </>
            )}
            {unit && (
              <>
                <span>/</span>
                <span aria-current="page">{unit.id}</span>
              </>
            )}
          </nav>
          <div className="scene-stage" data-testid="scene-stage">
            {!floor && !fallback && !sceneReady && (
              <div className="scene-poster" role="status">
                <span>Loading interactive view…</span>
              </div>
            )}
            {!fallback ? (
              <SceneBoundary key={sceneKey} onError={onError}>
                <Suspense
                  fallback={
                    floor && (
                      <div className="loading-scene" role="status">
                        Preparing your perspective…
                      </div>
                    )
                  }
                >
                  <Scene
                    view={view}
                    eligible={eligible}
                    onFloor={chooseFloor}
                    onUnit={chooseUnit}
                    exitInterior={() => {
                      if (unit) chooseUnit(unit.id);
                    }}
                    onAmenity={(id) => {
                      if (screen.expanded) screen.close();
                      setActiveAmenity(id);
                      setPanel('amenities');
                    }}
                    activeAmenity={panel === 'amenities' ? activeAmenity : null}
                    lowQuality={lowQuality}
                    autoIntro={!sceneReady && sceneKey === 0 && !view.floorId}
                    reducedMotion={reduced}
                    cameraCommand={cameraCommand}
                    onLost={onLost}
                    onReady={onReady}
                  />
                </Suspense>
              </SceneBoundary>
            ) : (
              <div className="fallback-scene">
                <div className="eyebrow">2D APARTMENT BROWSER</div>
                {floor ? (
                  <FloorPlan
                    ids={floor.unitIds}
                    selected={view.unitId}
                    eligible={eligible}
                    onSelect={chooseUnit}
                  />
                ) : (
                  <div className="fallback-floors">
                    {[...floors].reverse().map((f) => (
                      <button key={f.id} onClick={() => chooseFloor(f.id)}>
                        Floor {String(f.number).padStart(2, '0')}
                        <span>
                          {f.unitIds.filter((id) => eligible.has(id)).length} matching apartments{' '}
                          <Icon name="arrow" />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <p role="status">{fallbackReason}</p>
                <button className="text-button" onClick={retry}>
                  Retry 3D <Icon name="reset" />
                </button>
              </div>
            )}
          </div>
          {!inside && !fallback && unit?.typeId === 'one' && (
            <button className="suite-entry" onClick={() => openInterior(unit.id)}>
              Explore interior <Icon name="arrow" />
            </button>
          )}
          <div className="floor-selector">
            <div className="floor-selector-label">
              <Icon name="layers" />
              <span>FLOORS</span>
            </div>
            <div className="floor-buttons">
              {[...floors].reverse().map((f) => (
                <button
                  key={f.id}
                  aria-label={`Select floor ${f.number}`}
                  aria-pressed={view.floorId === f.id}
                  className={`${view.floorId === f.id ? 'selected' : ''} ${f.unitIds.some((id) => eligible.has(id)) ? '' : 'no-matches'}`}
                  onClick={() => chooseFloor(f.id)}
                >
                  {String(f.number).padStart(2, '0')}
                  <span className="floor-dot" />
                </button>
              ))}
            </div>
            <button
              className="building-button"
              aria-label="Back to building"
              onClick={() => chooseFloor(null)}
            >
              <Icon name="layers" />
            </button>
          </div>
          {!fallback && (
            <div className="scene-toolbar">
              {(!floor || inside) && (
                <button
                  aria-label={screen.expanded ? 'Exit fullscreen' : 'Enter fullscreen'}
                  title={screen.expanded ? 'Exit fullscreen' : 'Enter fullscreen'}
                  onClick={screen.toggle}
                >
                  <Icon name={screen.expanded ? 'shrink' : 'expand'} />
                </button>
              )}
              <button
                aria-label="Reset camera"
                title="Reset camera"
                onClick={() => setCameraCommand((n) => Math.abs(n) + 1)}
              >
                <Icon name="reset" />
              </button>
              <button
                aria-label="Toggle low graphics quality"
                aria-pressed={lowQuality}
                title={`Graphics: ${lowQuality ? 'Light' : 'Standard'}`}
                onClick={() => setLowQuality((q) => !q)}
              >
                <Icon name="sun" />
              </button>
              <button
                className="view-toggle"
                onClick={() => {
                  setFallbackReason('Plan view selected. All apartment controls remain available.');
                  setFallback(true);
                }}
              >
                2D
              </button>
            </div>
          )}
          <div className="scene-footer">
            <span>
              {fallback
                ? 'Plan view'
                : floor
                  ? 'Tap an apartment to explore'
                  : 'Drag to orbit · Select a floor'}
              <span className="footer-dot">·</span>
              {lowQuality ? 'Light quality' : 'Standard quality'}
            </span>
            <span className="north">
              <span>↑</span> N
            </span>
          </div>
        </section>
        <aside ref={details} className="information-panel" aria-label="Apartment information">
          <details className="filters">
            <summary>
              <span>
                <Icon name="sliders" /> Refine your search
              </span>
              <span className="match-count">{eligible.size} / 48</span>
            </summary>
            <div className="filter-content">
              <label>
                Bedrooms
                <select
                  aria-label="Bedrooms"
                  value={view.filters.bedrooms ?? 'all'}
                  onChange={(e) =>
                    updateFilters({
                      ...view.filters,
                      bedrooms: e.target.value === 'all' ? null : Number(e.target.value),
                    })
                  }
                >
                  <option value="all">Any bedrooms</option>
                  {[1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n} bedroom{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <div className="price-inputs">
                <label>
                  Min sample price
                  <input
                    aria-label="Minimum sample price"
                    type="number"
                    min="0"
                    max={view.filters.maxPrice}
                    step="10000"
                    value={view.filters.minPrice}
                    onChange={(e) =>
                      updateFilters({
                        ...view.filters,
                        minPrice: Math.min(
                          view.filters.maxPrice,
                          Math.max(0, Number(e.target.value)),
                        ),
                      })
                    }
                  />
                </label>
                <label>
                  Max sample price
                  <input
                    aria-label="Maximum sample price"
                    type="number"
                    min={view.filters.minPrice}
                    max="1000000"
                    step="10000"
                    value={view.filters.maxPrice}
                    onChange={(e) =>
                      updateFilters({
                        ...view.filters,
                        maxPrice: Math.max(
                          view.filters.minPrice,
                          Math.min(1000000, Number(e.target.value)),
                        ),
                      })
                    }
                  />
                </label>
              </div>
              <label>
                Sample availability
                <select
                  aria-label="Availability"
                  value={view.filters.availability}
                  onChange={(e) =>
                    updateFilters({
                      ...view.filters,
                      availability: e.target.value as Availability | 'all',
                    })
                  }
                >
                  <option value="all">Any status</option>
                  <option value="available">Available</option>
                  <option value="reserved">Reserved</option>
                  <option value="sold">Sold</option>
                </select>
              </label>
              <button className="text-button" onClick={resetFilters}>
                Reset filters <Icon name="reset" />
              </button>
            </div>
          </details>
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button aria-label="Dismiss message" onClick={() => explorer.setNotice('')}>
                <Icon name="close" />
              </button>
            </div>
          )}
          {eligible.size === 0 && panel === 'apartments' && (
            <div className="empty-state">
              <h2>A different perspective?</h2>
              <p>No apartments match these filters.</p>
              <button className="primary" onClick={resetFilters}>
                Reset filters
              </button>
            </div>
          )}
          {panel === 'apartments' &&
            (!floor ? (
              <div className="building-info">
                <div className="eyebrow">THE ASTER COLLECTION</div>
                <h2>
                  Room to <br />
                  make it yours.
                </h2>
                <p className="lead">
                  One to three bedrooms, with a garden court below and a shared terrace above.
                </p>
                <div className="building-stats">
                  <div>
                    <strong>12</strong>
                    <span>FLOORS</span>
                  </div>
                  <div>
                    <strong>48</strong>
                    <span>APARTMENTS</span>
                  </div>
                  <div>
                    <strong>3</strong>
                    <span>HOME TYPES</span>
                  </div>
                </div>
                <button className="primary explore" onClick={() => chooseFloor('F03')}>
                  Explore apartments <Icon name="arrow" />
                </button>
                {!fallback && sample ? (
                  <button className="suite-invite" onClick={() => openInterior(sample.id)}>
                    Tour a furnished home <span>{sample.id}</span> <Icon name="arrow" />
                  </button>
                ) : (
                  <p className="hint">
                    Select a floor in the building or use the floor list to begin.
                  </p>
                )}
                <div className="collection-note">
                  <span className="tiny-rule" />
                  <div className="eyebrow">CONSIDERED FROM EVERY ANGLE</div>
                  <p>From intimate one-bedroom ateliers to generous three-bedroom residences.</p>
                  <div className="range">
                    56–112 <small>m²</small>
                    <span>
                      1–3 <small>bedrooms</small>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="floor-info">
                <div className="panel-title">
                  <div>
                    <div className="eyebrow">{unit ? 'YOUR PERSPECTIVE' : 'FIND YOUR SPACE'}</div>
                    <h2>{unit ? type!.name : `Floor ${String(floor.number).padStart(2, '0')}`}</h2>
                  </div>
                  <span className="floor-stamp">
                    {String(floor.number).padStart(2, '0')}
                    <small>FLOOR</small>
                  </span>
                </div>
                {unit && type ? (
                  <div className="unit-detail" data-testid="unit-card">
                    <div className="unit-id-row">
                      <strong>{unit.id}</strong>
                      <span className={`status ${unit.availability}`}>{unit.availability}</span>
                    </div>
                    <div className="unit-stats">
                      <div>
                        <strong>{type.bedrooms}</strong>
                        <span>Bedrooms</span>
                      </div>
                      <div>
                        <strong>
                          {type.areaM2}
                          <small> m²</small>
                        </strong>
                        <span>Interior area</span>
                      </div>
                    </div>
                    <div className="plan-heading">
                      <span className="eyebrow">A PLAN FOR LIVING</span>
                      <span>
                        N{' '}
                        <span
                          style={{
                            display: 'inline-block',
                            transform: `rotate(${unit.placement.rotationY}rad)`,
                          }}
                        >
                          ↑
                        </span>
                      </span>
                    </div>
                    <UnitPlan unit={unit} />
                    {type.id === 'one' && !fallback && (
                      <button
                        className="suite-invite"
                        onClick={() => (inside ? chooseUnit(unit.id) : openInterior(unit.id))}
                      >
                        {inside ? 'Return to floor view' : 'See inside The Atelier'}{' '}
                        <Icon name="arrow" />
                      </button>
                    )}
                    <p className="plan-note">
                      Schematic plan · approximate layout · not a construction drawing
                    </p>
                    <div className="price">
                      <span>SAMPLE PRICE · USD</span>
                      <strong>{money(unit.samplePriceUsd)}</strong>
                    </div>
                    <div className="unit-actions">
                      <button
                        className={`primary ${favorites.includes(unit.id) ? 'saved' : ''}`}
                        aria-label={
                          favorites.includes(unit.id) ? 'Remove favorite' : 'Add favorite'
                        }
                        onClick={() => toggleFavorite(unit.id)}
                      >
                        <Icon name="heart" />
                        {favorites.includes(unit.id) ? 'Saved apartment' : 'Favorite'}
                      </button>
                      <button className="secondary" onClick={shareUnit}>
                        <Icon name="share" /> Share
                      </button>
                    </div>
                    {share && (
                      <label className="share-field">
                        Apartment link
                        <input
                          aria-label="Apartment share link"
                          readOnly
                          value={share}
                          onFocus={(e) => e.target.select()}
                        />
                      </label>
                    )}
                    <button
                      aria-label="Back to floor"
                      className="text-button back"
                      onClick={() => {
                        explorer.backToFloor();
                        setShare('');
                      }}
                    >
                      <span>←</span> Back to floor
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="lead floor-description">
                      Four distinct homes, one shared perspective. Select an apartment below or in
                      the scene.
                    </p>
                    <FloorPlan
                      ids={floor.unitIds}
                      selected={view.unitId}
                      eligible={eligible}
                      onSelect={chooseUnit}
                    />
                    <div className="plan-note">
                      Floor {floor.number} · {floor.layoutTypeId === 'garden' ? 'Garden' : 'Sky'}{' '}
                      layout · common hall at centre
                    </div>
                  </>
                )}
                <div
                  className={`unit-list ${unit ? 'compact' : ''}`}
                  aria-label={`Apartments on floor ${floor.number}`}
                >
                  {floor.unitIds.map((id) => {
                    const u = unitById[id],
                      t = typeById[u.typeId],
                      enabled = eligible.has(id);
                    return (
                      <button
                        key={id}
                        aria-label={`Open apartment ${id}`}
                        aria-pressed={view.unitId === id}
                        disabled={!enabled}
                        className={`unit-row ${view.unitId === id ? 'active' : ''}`}
                        onClick={() => chooseUnit(id)}
                      >
                        <span>
                          <strong>{id}</strong>
                          <small>
                            {t.bedrooms} bed · {t.areaM2} m²{' '}
                            <span className={`availability-dot ${u.availability}`} />
                            {u.availability}
                          </small>
                        </span>
                        <span>
                          {money(u.samplePriceUsd)}
                          <Icon name="arrow" />
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button className="text-button back" onClick={() => chooseFloor(null)}>
                  ← Back to building
                </button>
              </div>
            ))}
          {panel === 'amenities' && (
            <div className="amenities-panel">
              <div className="eyebrow">LIFE BEYOND YOUR DOOR</div>
              <h2>
                Shared spaces.
                <br />
                Personal rituals.
              </h2>
              <p className="lead">Three places to find your own pace.</p>
              {amenities.map((a) => (
                <section
                  className={`amenity-card ${activeAmenity === a.id ? 'active' : ''}`}
                  key={a.id}
                >
                  <button
                    aria-expanded={activeAmenity === a.id}
                    onClick={() => setActiveAmenity(a.id)}
                  >
                    <span>
                      <small>{a.location}</small>
                      <strong>{a.name}</strong>
                    </span>
                    <Icon name="arrow" />
                  </button>
                  {activeAmenity === a.id && (
                    <>
                      <AmenityArt kind={a.kind} />
                      <div className="eyebrow">{a.tag}</div>
                      <p>{a.description}</p>
                    </>
                  )}
                </section>
              ))}
              <p className="plan-note">Conceptual amenities in a fictional building.</p>
            </div>
          )}
          {panel === 'favorites' && (
            <div className="favorites-panel">
              <div className="eyebrow">YOUR SHORTLIST</div>
              <h2>A few favorites.</h2>
              <p className="lead">Saved on this browser for another look.</p>
              {!favorites.length ? (
                <div className="empty-state">
                  <Icon name="heart" />
                  <p>Your collection starts with an apartment.</p>
                  <button className="primary" onClick={() => chooseFloor('F03')}>
                    Explore apartments <Icon name="arrow" />
                  </button>
                </div>
              ) : (
                favorites.map((id) => {
                  const u = unitById[id],
                    t = typeById[u.typeId];
                  return (
                    <div className="favorite-row" key={id}>
                      <button disabled={!eligible.has(id)} onClick={() => chooseUnit(id)}>
                        <strong>{id}</strong>
                        <span>
                          {t.bedrooms} bedrooms · {t.areaM2} m²
                        </span>
                        <span>
                          {money(u.samplePriceUsd)} · {u.availability}
                          {!eligible.has(id) ? ' · outside filters' : ''}
                        </span>
                      </button>
                      <button
                        aria-label={`Remove ${id} from favorites`}
                        onClick={() => toggleFavorite(id)}
                      >
                        <Icon name="close" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
          <footer className="panel-footer">
            <span className="fictional-dot" />
            <p>
              Personal portfolio project.
              <br />
              Fictional building, availability and sample prices.
            </p>
            <span>01 / 01</span>
          </footer>
        </aside>
      </div>
      <footer className="bottom-bar">
        <span>
          ASTER HOUSE <span>—</span> AN EXPLORATION IN LIVING
        </span>
        <span>
          DESIGNED TO BE DISCOVERED <Icon name="arrow" />
        </span>
      </footer>
    </div>
  );
}
