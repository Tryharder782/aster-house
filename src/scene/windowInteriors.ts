import { MeshStandardMaterial } from 'three';

// A shallow box behind each pane acts as an aperture onto a deeper room.
// Trace in unit room coordinates; the outer glass still shades and reflects
// independently. Variation is stable in world space, even on rotated facades.
export function makeWindowInterior() {
  const material = new MeshStandardMaterial();
  const dusk = { value: 0 };
  material.userData.dusk = dusk;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDusk = dusk;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vThrough;
        flat varying vec3 vRoom;
        varying vec2 vPane;`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        mat4 frame=modelMatrix*instanceMatrix;
        vec3 across=normalize(frame[0].xyz),up=normalize(frame[1].xyz),outward=normalize(frame[2].xyz);
        vec3 ray=(frame*vec4(position,1.)).xyz-cameraPosition;
        vThrough=vec3(dot(ray,across),dot(ray,up),-dot(ray,outward));
        vRoom=frame[3].xyz;
        vPane=position.xy+.5;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vThrough;
        flat varying vec3 vRoom;
        varying vec2 vPane;
        uniform float uDusk;
        float roomHash(vec3 p) {
          p=fract(p*vec3(.1031,.1030,.0973));
          p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float seed=roomHash(vRoom);
        float other=roomHash(vRoom.zxy+7.);
        float lobby=1.-step(3.,vRoom.y);
        float occupied=max(lobby,step(.61,seed))*uDusk;
        vec3 dir=normalize(vThrough)*vec3(1.,1.,.62);
        vec3 origin=vec3(vPane,.0);
        vec3 t=(step(vec3(0.),dir)-origin)/(sign(dir)*max(abs(dir),vec3(.0001))+.00001);
        vec3 hit=origin+dir*min(t.x,min(t.y,t.z));
        vec3 edge=min(hit,1.-hit);
        float ceiling=step(.999,hit.y);
        float floorPlane=1.-step(.001,hit.y);
        float corner=smoothstep(.0,.12,max(min(edge.x,edge.y),max(min(edge.y,edge.z),min(edge.x,edge.z))));
        float light=1./(1.+7.*distance(hit,vec3(.35+other*.3,.95,.62)));
        float direct=smoothstep(.1,.84,hit.y+.25*hit.x);
        vec3 room=mix(vec3(.042,.043,.038),vec3(.18,.155,.125),other)*(.4+direct*.6);
        room*=mix(1.,.16,uDusk);
        vec3 kelvin=mix(vec3(1.,.29,.072),vec3(1.,.58,.22),other);
        room+=occupied*kelvin*(.09+1.65*light)*(.5+seed);
        room*=1.+.38*ceiling-.69*floorPlane;
        room*=.54+.46*corner;
        float trim=1.-smoothstep(.013,.02,abs(hit.y-.93));
        room*=1.-.39*trim;
        // Thin sheers and linen side curtains, with independent opening widths.
        float sideDistance=min(vPane.x+other*.19,1.-vPane.x+seed*.12);
        float curtains=1.-smoothstep(.0,.032,sideDistance-.07-.3*other);
        float folds=.78+.22*sin(110.*vPane.x+other*18.)*(1.-smoothstep(.008,.06,fwidth(vPane.x)));
        vec3 linen=mix(vec3(.29,.255,.21),vec3(.04,.046,.056),uDusk)+occupied*kelvin*.68;
        room=mix(room,linen*folds*(.65+.35*vPane.y),curtains*(1.-lobby));
        // A suspended disk seen against the back wall at night.
        vec2 lamp=vPane+dir.xy/max(dir.z,.01)*.32;
        float lampRadius=length((lamp-vec2(.41+.2*other,.69))*vec2(1.,1.65));
        room+=occupied*kelvin*(1.6*(1.-smoothstep(.036,.075,lampRadius))+.13*exp(-lampRadius*7.));
        float recess=smoothstep(.0,.13,min(min(vPane.x,1.-vPane.x),min(vPane.y,1.-vPane.y)));
        outgoingLight=room*diffuseColor.rgb*(.54+.46*recess);
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'aster-room';
  return material;
}
