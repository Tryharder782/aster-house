import { useMemo } from 'react';
import { BackSide, Color, Vector3 } from 'three';
import { lighting, type TimeOfDay } from './lighting';

// Visible atmosphere is separate from the photographed HDR used for material reflections.
export function SkyBackdrop({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const palette = lighting[timeOfDay];
  const uniforms = useMemo(
    () => ({
      horizon: { value: new Color(palette.horizon) },
      zenith: { value: new Color(palette.zenith) },
      sunDirection: {
        value: new Vector3(palette.sunX, palette.sunHeight, palette.sunZ).normalize(),
      },
      sunset: { value: timeOfDay === 'evening' ? 1 : 0 },
    }),
    [palette, timeOfDay],
  );
  return (
    <mesh frustumCulled={false} renderOrder={-1000}>
      <sphereGeometry args={[450, 32, 16]} />
      <shaderMaterial
        side={BackSide}
        depthWrite={false}
        toneMapped={false}
        uniforms={uniforms}
        vertexShader={`varying vec3 vWorld;void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`}
        fragmentShader={`uniform vec3 horizon;uniform vec3 zenith;uniform vec3 sunDirection;uniform float sunset;varying vec3 vWorld;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 ray=normalize(vWorld-cameraPosition);float height=clamp(ray.y,0.0,1.0);vec3 sky=mix(horizon,zenith,pow(smoothstep(0.0,0.52,height),0.65));
vec2 p=ray.xz/max(ray.y+0.19,0.13)*3.4;float cloud=noise(p)*0.52+noise(p*2.13+7.0)*0.28+noise(p*4.03)*0.14+noise(p*8.01)*0.06;
float coverage=smoothstep(mix(0.55,0.49,sunset),mix(0.74,0.69,sunset),cloud)*smoothstep(0.01,0.12,height);
vec3 cloudColor=mix(vec3(0.92,0.95,0.98),vec3(0.86,0.68,0.55),sunset);
sky=mix(sky,cloudColor,coverage*0.75);
float sunDot=max(dot(ray,sunDirection),0.0);sky+=vec3(0.16,0.095,0.045)*pow(sunDot,24.0)*(0.3+sunset);
sky+=vec3(0.8,0.64,0.42)*pow(sunDot,1800.0);
// Low, hazy ridgelines give the courtyard a horizon at pedestrian eye level.
vec2 bearing=normalize(ray.xz+vec2(.00001));
float farRidge=.022+.023*noise(bearing*5.3)+.009*noise(bearing*17.0);
float nearRidge=.008+.015*noise(bearing*8.1+2.0)+.005*noise(bearing*39.0);
sky=mix(sky,horizon*vec3(.75,.85,.91),1.0-smoothstep(farRidge-.001,farRidge+.001,ray.y));
sky=mix(sky,horizon*vec3(.59,.73,.73),1.0-smoothstep(nearRidge-.001,nearRidge+.001,ray.y));
gl_FragColor=vec4(sky,1.0);
#include <colorspace_fragment>
}`}
      />
    </mesh>
  );
}

export function LandscapeGround({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const uniforms = useMemo(() => {
    const evening = timeOfDay === 'evening';
    const haze = new Color(lighting[timeOfDay].horizon);
    haze.r *= 0.59;
    haze.g *= 0.73;
    haze.b *= 0.73;
    return {
      meadow: { value: new Color(evening ? '#73795e' : '#98b279') },
      horizon: { value: haze },
      modelGround: { value: new Color(evening ? '#bac0bd' : '#e2e5db') },
    };
  }, [timeOfDay]);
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
        fragmentShader={`uniform vec3 meadow, horizon, modelGround; varying vec3 vGround;
          void main() {
            float distanceXZ = length(vGround.xz - cameraPosition.xz);
            float variation = .025 * sin(dot(vGround.xz, vec2(.027, .041))) + .015 * sin(vGround.x * .065);
            vec3 lowView = mix(meadow * (1.0 + variation), horizon, smoothstep(85.0, 340.0, distanceXZ));
            vec3 ground = mix(lowView, modelGround, smoothstep(12.0, 75.0, cameraPosition.y));
            gl_FragColor = vec4(ground, 1.0);
            #include <colorspace_fragment>
          }`}
      />
    </mesh>
  );
}
