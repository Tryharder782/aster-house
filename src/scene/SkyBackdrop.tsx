import { useEffect, useMemo } from 'react';
import { Environment, useEnvironment } from '@react-three/drei';
import {
  BackSide,
  Color,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  Vector3,
  type Texture,
} from 'three';
import { interiorLighting, lighting, type TimeOfDay } from './lighting';

const foothills = { day: '#91b3c6', golden: '#d3b899', evening: '#7e7886' };

// The sun disk in the source panorama peaks at 61,408. Remove it from the diffuse
// light probe, otherwise unshadowed IBL lights the same surfaces as the key light.
function diffuseSky(source: Texture) {
  const { data, width, height } = source.image as {
    data: Uint16Array;
    width: number;
    height: number;
  };
  const pixels = data.slice();
  const threshold = DataUtils.toHalfFloat(2.4);
  for (let i = 0; i < pixels.length; i += 4) {
    const peak = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
    if (peak <= threshold) continue;
    const scale = 2.4 / DataUtils.fromHalfFloat(peak);
    for (let c = 0; c < 3; c++)
      pixels[i + c] = DataUtils.toHalfFloat(DataUtils.fromHalfFloat(pixels[i + c]) * scale);
  }
  const texture = new DataTexture(pixels, width, height, undefined, HalfFloatType);
  texture.flipY = source.flipY;
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = source.colorSpace;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function Daylight({
  timeOfDay,
  interior,
  sun = lighting[timeOfDay],
}: {
  timeOfDay: TimeOfDay;
  interior: boolean;
  sun?: { sunX: number; sunZ: number; sunHeight: number };
}) {
  const source = useEnvironment({ files: '/assets/architecture/daylight.hdr' });
  const sky = useMemo(() => diffuseSky(source), [source]);
  useEffect(() => () => sky.dispose(), [sky]);
  const palette = lighting[timeOfDay];
  // Longitude of the sun in daylight.hdr (609,119 in the 1024 × 512 panorama).
  const rotation = Math.atan2(sun.sunZ, sun.sunX) - 2 * Math.PI * (609 / 1024 - 0.5);
  const uniforms = useMemo(
    () => ({
      panorama: { value: sky },
      rotation: { value: rotation },
      horizon: { value: new Color(palette.horizon) },
      foothillHaze: { value: new Color(foothills[timeOfDay]) },
      zenith: { value: new Color(palette.zenith) },
      sunDirection: {
        value: new Vector3(sun.sunX, sun.sunHeight, sun.sunZ).normalize(),
      },
      sunset: { value: timeOfDay === 'evening' ? 1 : timeOfDay === 'golden' ? 0.52 : 0 },
      gold: { value: timeOfDay === 'golden' ? 1 : 0 },
    }),
    [palette, timeOfDay, sky, rotation, sun],
  );
  return (
    <>
      <Environment
        map={interior ? source : sky}
        environmentIntensity={interior ? interiorLighting.environment : palette.environment}
        environmentRotation={[0, interior ? 0.8 : -rotation, 0]}
      />
      {!interior && (
        <mesh frustumCulled={false} renderOrder={-1000}>
          <sphereGeometry args={[520, 48, 24]} />
          <shaderMaterial
            side={BackSide}
            depthWrite={false}
            toneMapped={false}
            uniforms={uniforms}
            vertexShader={`varying vec3 vWorld;
        void main(){
          vWorld=position;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);
        }`}
            fragmentShader={`
        uniform sampler2D panorama;
        uniform vec3 horizon, zenith, sunDirection, foothillHaze;
        uniform float sunset, rotation, gold;
        varying vec3 vWorld;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){
          vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
        }
        float ridge(vec2 d){
          return noise(d*4.)*.062 +noise(d*12.)*.026 +noise(d*39.)*.012
            +noise(d*82.)*.006+noise(d*255.)*.003+noise(d*594.)*.002;
        }
        void main(){
          vec3 ray=normalize(vWorld);
          float h=max(ray.y,0.);
          float longitude=fract((atan(ray.z,ray.x)-rotation)*.15915494+.5);
          float latitude=asin(h)*.31830989+.5;
          vec3 photo=texture2D(panorama, vec2(longitude,latitude)).rgb;
          float scatter = pow(max(dot(ray,sunDirection),0.), 6.);
          float clouds=smoothstep(.23,1.55,photo.r);
          vec3 tint=mix(horizon,zenith,pow(smoothstep(.0,mix(.54,.42,sunset),h),.54));
          vec3 sky=mix(tint,1.-exp(-photo*1.9),.42*(1.-sunset)*smoothstep(.0,.15,h));
          sky=mix(sky,mix(vec3(.98,1.,1.),vec3(.94,.53,.34),sunset),clouds*mix(.6,.43,sunset));
          sky+=vec3(1.,.60,.32)*scatter*(.23+.7*sunset);
          sky+=vec3(3.,2.,1.)*pow(max(dot(ray,sunDirection),0.),2600.);
          float aureole=pow(max(dot(ray,sunDirection),0.),44.);
          sky+=gold*(vec3(.52,.23,.044)*aureole+vec3(.25,.087,.01)*exp(-h*6.));
          if(ray.y<.13){
            vec2 d=normalize(ray.xz+vec2(.00001));
            float farRidge=.016+ridge(d), nearRidge=ridge(d+5.)*.65;
            vec3 hills=mix(vec3(.45,.61,.74),vec3(.32,.25,.32),sunset);
            sky=mix(sky,hills,1.-smoothstep(farRidge-.002,farRidge+.002,ray.y));
            sky=mix(sky,hills*vec3(.63,.74,.76),1.-smoothstep(nearRidge-.001,nearRidge+.001,ray.y));
            // Match the distant ground at the far clipping plane, even in aerial views.
            float depth=ray.y+max(cameraPosition.y,0.)*.001;
            sky=mix(foothillHaze,sky,smoothstep(.0,.054,depth));
          }
          gl_FragColor=vec4(sky,1.0);
          #include <colorspace_fragment>
        }`}
          />
        </mesh>
      )}
    </>
  );
}

export function LandscapeGround({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const uniforms = useMemo(
    () => ({
      meadow: {
        value: new Color(
          timeOfDay === 'evening' ? '#465141' : timeOfDay === 'golden' ? '#8f8e52' : '#718453',
        ),
      },
      horizon: { value: new Color(foothills[timeOfDay]) },
    }),
    [timeOfDay],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-8, -0.18, 4]}>
      <planeGeometry args={[2000, 2000]} />
      <shaderMaterial
        uniforms={uniforms}
        toneMapped={false}
        vertexShader={`varying vec3 vGround;
          void main() {
            vGround = (modelMatrix * vec4(position, 1.0)).xyz;
            gl_Position = projectionMatrix * viewMatrix * vec4(vGround, 1.0);
          }`}
        fragmentShader={`uniform vec3 meadow, horizon; varying vec3 vGround;
          void main() {
            vec2 p=vGround.xz;
            float variation=.12*sin(dot(p,vec2(.091,.12)))+.055*sin(p.x*.45)+.04*sin(p.y*1.1);
            float dist=length(p-cameraPosition.xz) - max(cameraPosition.y-40.,0.)*1.25;
            vec3 ground=mix(meadow*(1.+variation),horizon,smoothstep(87.,315.,dist));
            gl_FragColor = vec4(ground,1.);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}
