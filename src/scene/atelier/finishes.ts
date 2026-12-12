import { partitions, furniture } from '../../data/atelier';
import {
  CanvasTexture,
  RepeatWrapping,
  SRGBColorSpace,
  MeshStandardMaterial,
  MeshBasicMaterial,
  DoubleSide,
} from 'three';

// Small tiling surfaces generated once when the furnished apartment opens.
export function finishes(light: boolean) {
  let seed = 157;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function tile(size: number, paint: (ctx: CanvasRenderingContext2D, n: number) => void) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    paint(c.getContext('2d')!, size);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = light ? 2 : 8;
    return t;
  }
  const grain = (oak: boolean) =>
    tile(oak ? 1024 : 512, (c, n) => {
      const w = oak ? n / 12 : n;
      for (let i = 0; i < n / w; i++) {
        const left = i * w;
        for (let j = 0; j < (oak ? 3 : 1); j++) {
          const start = oak ? ((j - 1) * n) / 2 + ((i % 4) * n) / 8 : 0,
            h = oak ? n / 2 : n;
          c.save();
          c.beginPath();
          c.rect(left, start, w, h);
          c.clip();
          const tone = oak ? 54 + rand() * 10 : 66;
          c.fillStyle = 'hsl(' + (oak ? 32 : 34) + ', ' + (oak ? 38 : 35) + '%, ' + tone + '%)';
          c.fillRect(left, start, w, h);
          for (let k = 0; k < (oak ? 240 : 820); k++) {
            const x = left + rand() * w;
            c.strokeStyle = rand() > 0.45 ? 'rgba(77,38,13,.18)' : 'rgba(255,223,165,.15)';
            c.lineWidth = 0.2 + rand() * 1.9;
            c.beginPath();
            c.moveTo(x, start);
            for (let a = 1; a <= 18; a++)
              c.lineTo(
                x + Math.sin(x * 0.032 + a * 0.25) * 6 + Math.cos(a * 0.65) * 1.6 + rand() * 0.77,
                start + (a * h) / 18,
              );
            c.stroke();
          }
          if (oak) {
            c.strokeStyle = '#45280d80';
            c.lineWidth = 1.35;
            c.strokeRect(left, start, w, h);
            c.strokeStyle = '#fff8';
            c.lineWidth = 0.75;
            c.strokeRect(left + 1, start + 1, w - 2, h - 2);
          }
          c.restore();
        }
      }
    });
  const oak = grain(true);
  oak.repeat.set(2.8, 3.2);
  const wood = grain(false);
  const weave = tile(256, (c, n) => {
    c.fillStyle = '#ebe9df';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < n; i += 2) {
      c.fillStyle = 'rgba(105,83,61,' + (0.04 + 0.24 * rand()) + ')';
      c.fillRect(i, 0, 1, n);
      c.fillRect(0, i, n, 1);
    }
  });
  weave.repeat.set(3, 3);
  const plaster = tile(256, (c, n) => {
    const pix = c.createImageData(n, n);
    for (let i = 0; i < pix.data.length; i += 4) {
      pix.data[i] = pix.data[i + 1] = pix.data[i + 2] = 225 + rand() * 30;
      pix.data[i + 3] = 255;
    }
    c.putImageData(pix, 0, 0);
  });
  plaster.repeat.set(3, 3);
  const marble = tile(512, (c, n) => {
    c.fillStyle = '#e7e0d2';
    c.fillRect(0, 0, n, n);
    for (let j = 0; j < 16; j++) {
      let x = rand() * n;
      for (let i = 0; i < n; i++) {
        x += Math.sin(i * 0.04) * 1.25 - 1 + (rand() - 0.5) * 7;
        c.fillStyle = 'rgba(86,64,45,' + rand() * 0.15 + ')';
        for (let k = -1; k <= 1; k++) c.fillRect(x + k * n, i, 2 + rand() * 12, 1);
      }
    }
    for (let i = 0; i < 18000; i++) {
      c.fillStyle = rand() < 0.5 ? '#88755520' : '#ffffff65';
      c.fillRect(rand() * n, rand() * n, 1 + rand() * 6, 1);
    }
  });
  const art = tile(512, (c, n) => {
    c.fillStyle = '#efe3cb';
    c.fillRect(0, 0, n, n);
    c.fillStyle = '#ba5c36';
    c.beginPath();
    c.arc(336, 160, 107, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#284940';
    c.beginPath();
    c.moveTo(0, 80);
    c.bezierCurveTo(216, 125, 78, 347, 432, 512);
    c.lineTo(0, 512);
    c.fill();
    c.strokeStyle = '#a9946a';
    c.lineWidth = 2.6;
    for (let i = 0; i < 33; i++) {
      c.beginPath();
      c.arc(315 + i * 3, 429 - i * 2, 142 + i * 4, 3.14, 6.4);
      c.stroke();
    }
  });
  const shadow = tile(128, (c, n) => {
    let grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#1c0e00cb');
    grad.addColorStop(0.52, '#1c10065a');
    grad.addColorStop(1, '#1c0e0000');
    c.fillStyle = grad;
    c.fillRect(0, 0, n, n);
  });
  // Two channels store falloff from wall and furniture edges on the floor.
  const ao = tile(256, (c, n) => {
    c.scale(n / 7, n / 8);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 7, 8);
    c.strokeStyle = 'rgba(0,255,255,.145)';
    for (let i = 1; i <= 10; i++) {
      c.lineWidth = 0.08 + 0.007 * i * i;
      c.strokeRect(0, 0, 7, 8);
      for (const [x, z, a, b] of partitions) {
        c.beginPath();
        c.moveTo(x, z);
        c.lineTo(a, b);
        c.stroke();
      }
    }
    c.fillStyle = 'rgba(255,0,255,.167)';
    c.globalCompositeOperation = 'multiply';
    for (const [x, z, w, d] of Object.values(furniture))
      for (let i = 0; i < 9; i++) {
        const s = 0.004 * i * i;
        c.fillRect(x - w / 2 - s, z - d / 2 - s, w + 2 * s, d + 2 * s);
      }
  });
  const p = (map?: CanvasTexture, roughness = 0.74, metalness = 0, bumpScale = 0) =>
    new MeshStandardMaterial({
      map: map ?? null,
      roughness,
      metalness,
      ...(map && bumpScale ? { bumpMap: map, bumpScale } : {}),
    });
  const palette = {
    oak: p(oak, 0.54, 0, 0.017),
    wood: p(wood, 0.53, 0, 0.015),
    cloth: p(weave, 0.94, 0, 0.019),
    wall: p(plaster, 0.85, 0, 0.007),
    marble: p(marble, 0.33, 0, 0.006),
    art: p(art),
    clay: p(),
    metal: p(undefined, 0.28, 0.78),
    satin: p(undefined, 0.25, 0.07),
    leaf: p(undefined, 0.76),
    screen: p(undefined, 0.14, 0.65),
    glow: new MeshBasicMaterial({ color: '#ffeac0', toneMapped: false }),
    glass: new MeshStandardMaterial({
      transparent: true,
      opacity: 0.14,
      color: '#84a7ad',
      side: DoubleSide,
      depthWrite: false,
      metalness: 0.33,
      roughness: 0.09,
    }),
    contact: new MeshBasicMaterial({
      map: shadow,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  };
  const interior = { value: 1 };
  const dusk = { value: 0 };
  for (const material of Object.values(palette)) {
    if (!(material instanceof MeshStandardMaterial) || material === palette.glass) continue;
    material.customProgramCacheKey = () => 'atelier-bounce-1';
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uContact = { value: ao };
      shader.uniforms.uInterior = interior;
      shader.uniforms.uEvening = dusk;
      shader.vertexShader =
        'varying vec3 vApartment;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
      vApartment=(instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `,
        );
      shader.fragmentShader =
        'varying vec3 vApartment; uniform sampler2D uContact; uniform float uInterior, uEvening;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
     vec3 p=vApartment;
     vec2 occlusion=texture2D(uContact,clamp(p.xz/vec2(7.,8.),.001,.999)).rg;
     float ground=1.-smoothstep(.03,.45,p.y);
     float corner=1.-smoothstep(0.,.38,3.07-p.y);
     float bounce=1.-smoothstep(.2,5.8,p.z);
     float exterior=step(p.z,-.09);
     vec3 fill=mix(vec3(.66,.59,.51),vec3(1.12,1.12,1.14),bounce);
     fill=mix(fill,vec3(.7,.61,.55),uEvening);
     vec3 ambient=reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular;
     outgoingLight+=ambient*(fill-1.)*uInterior*(1.-exterior);
     outgoingLight*=1.-(1.-occlusion.r)*(.4*ground+.23*corner);
     outgoingLight*=1.-(1.-occlusion.g)*(.58*ground);
     #include <opaque_fragment>
    `,
        );
    };
  }
  return {
    interior,
    dusk,
    palette,
    dispose() {
      [oak, wood, weave, plaster, marble, art, shadow, ao].forEach((t) => t.dispose());
      Object.values(palette).forEach((m) => m.dispose());
    },
  };
}
export type Finish = keyof ReturnType<typeof finishes>['palette'];
