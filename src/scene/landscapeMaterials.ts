import type { MeshStandardMaterial } from 'three';

// Small-scale aggregate and metre-scale staining have different frequencies.
// Keep the variation in world metres, including across separate road pieces.
const noise = `
  float grain(vec2 p){
    vec3 f=fract(p.xyx*vec3(.1031,.1030,.0973));
    f+=dot(f,f.yzx+33.33);
    return fract((f.x+f.y)*f.z);
  }
  float field(vec2 p){
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(grain(a),grain(a+vec2(1,0)),b.x),
               mix(grain(a+vec2(0,1)),grain(a+vec2(1)),b.x),b.y);
  }
`;
export function shadeRoad(surface: MeshStandardMaterial) {
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 roadXZ;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nroadXZ=(modelMatrix*vec4(transformed,1.)).xz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 roadXZ;' + noise)
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float aggregate=dot(diffuseColor.rgb,vec3(.213,.715,.072));
      float mottle=field(roadXZ*.24);
      float fine=field(roadXZ*2.4);
      float tireAxis=roadXZ.y>55.6?roadXZ.y-60.:roadXZ.x-30.;
      float track=abs(abs(abs(tireAxis+.15*mottle)-1.84)-.79);
      float wear=(1.-smoothstep(.038,.45,track))*(.04+.23*fine);
      float curb=min(abs(roadXZ.x-19.55),abs(roadXZ.x-36.94));
      float grime=(1.-smoothstep(0.,.52,curb))*(1.-step(55.5,roadXZ.y));
      float chips=texture2D(map,vMapUv.yx*2.71).g;
      float stone=max(.032, .106+1.63*(aggregate-.096)+.68*(chips-.094));
      diffuseColor.rgb=stone*vec3(.83,.89,.96)*(.82+.32*mottle+.19*fine-wear-.38*grime);
      `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor*(.87+.21*fine)-.48*wear,.53,.99);
      `,
      );
  };
  surface.customProgramCacheKey = () => 'aster-road';
}

// Precisely staggered 900 x 450 mm slabs. The joint narrows below a pixel
// instead of turning into a moiré pattern when viewed from the upper floors.
export function shadePromenade(surface: MeshStandardMaterial) {
  surface.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + noise)
      .replace(
        '#include <map_fragment>',
        `
      vec2 metres=vMapUv*2.1;
      vec2 tile=metres/vec2(.90,.45);
      vec2 footprint=max(fwidth(metres),vec2(.0001));
      tile.x+=.3333333*floor(tile.y);
      vec2 id=floor(tile),local=fract(tile)-.5;
      vec2 d=(.5-abs(local))*vec2(.90,.45);
      vec2 aa=footprint*.56;
      vec2 edge=(1.-smoothstep(vec2(.004)-aa,vec2(.004)+aa,d))*min(vec2(1.),.008/footprint);
      float joint=max(edge.x,edge.y);
      float tone=grain(id);
      float fleck=texture2D(map,vMapUv*1.87).g-.092;
      float sanding=field(metres*1.8)-.5;
      vec3 colour=mix(vec3(.255,.224,.191),vec3(.377,.354,.307),tone);
      if(grain(id+34.)>.932)colour*=.79;
      diffuseColor.rgb=(colour+fleck*1.61+.037*sanding)*(1.-.58*joint);
    `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
      #include <normal_fragment_maps>
      vec2 bevel=sign(local)*(1.-smoothstep(vec2(.002),vec2(.01),d))*min(vec2(1.),.01/footprint);
      normal=normalize(normal+mat3(viewMatrix)*vec3(bevel.x,0.,-bevel.y)*.49);
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.74+.115*tone+.09*joint-fleck,.62,.96);
    `,
      );
  };
  surface.customProgramCacheKey = () => 'aster-cut-stone';
}

export function alongGrain(surface: MeshStandardMaterial) {
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
    #include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 pos=position*dims;
      vec3 sizes=abs(normal);
      vec2 board=dims.x>=max(dims.y,dims.z)?vec2(sizes.z>.5?pos.y:pos.z,pos.x):
        dims.z>=dims.y?vec2(sizes.x>.5?pos.y:pos.x,pos.z):vec2(sizes.x>.5?pos.z:pos.x,pos.y);
      vMapUv=board*vec2(1.55,.59)+fract(instanceMatrix[3].xz*.523+instanceMatrix[3].y*.347);
    #endif
    `,
    );
  };
  surface.customProgramCacheKey = () => 'aster-timber';
}
