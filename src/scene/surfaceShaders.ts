import { ShaderChunk, Vector3, type MeshPhysicalMaterial, type MeshStandardMaterial } from 'three';

export const reflectionOrigin = new Vector3(-4, 8.5, 19);

export function setSurfaceProjection(
  material: MeshStandardMaterial,
  metresPerTile: number,
  joints = false,
) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCladdingWorld;')
      .replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vec4 claddingPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          claddingPosition = instanceMatrix * claddingPosition;
        #endif
        vCladdingWorld = (modelMatrix * claddingPosition).xyz;
      `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCladdingWorld;')
      .replace(
        '#include <map_fragment>',
        `
        vec3 face = abs(normalize(cross(dFdx(vCladdingWorld), dFdy(vCladdingWorld))));
        vec2 wallPlane = face.x > face.z ? vCladdingWorld.zy : vCladdingWorld.xy;
        vec2 surfaceUv = (face.y > max(face.x, face.z) ? vCladdingWorld.xz : wallPlane) / ${metresPerTile.toFixed(3)};
        diffuseColor *= texture2D(map, surfaceUv);
        ${
          joints
            ? `
        vec2 panel = wallPlane / vec2(1.38, .59);
        panel.x += mod(floor(panel.y), 2.0) * .5;
        vec2 panelId = floor(panel);
        float stoneVariation = fract(sin(dot(panelId, vec2(127.1, 311.7))) * 43758.5453);
        vec2 edges = min(fract(panel), 1.0 - fract(panel));
        vec2 aa = max(fwidth(panel), vec2(.001));
        vec2 joint = 1.0 - smoothstep(vec2(.004, .009) - aa, vec2(.004, .009) + aa, edges);
        float wall = smoothstep(.15, .85, 1.0 - face.y);
        diffuseColor.rgb *= mix(1.0, (.87 + .23 * stoneVariation) * (1.0 - .24 * max(joint.x, joint.y)), wall);
        `
            : ''
        }
      `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
        float roughnessFactor = roughness;
        #ifdef USE_ROUGHNESSMAP
          roughnessFactor *= texture2D(roughnessMap, surfaceUv).g;
        #endif
      `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
        vec3 surfaceNormal = texture2D(normalMap, surfaceUv).xyz * 2.0 - 1.0;
        surfaceNormal.xy *= normalScale;
        normal = normalize(getTangentFrame(-vViewPosition, normal, surfaceUv) * surfaceNormal);
      `,
      );
  };
  material.customProgramCacheKey = () => `aster-projected-${metresPerTile}-${joints}`;
}

export function setWindowFresnel(material: MeshPhysicalMaterial, localProbe?: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      ShaderChunk.opaque_fragment.replace(
        'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
        `float grazing = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
         gl_FragColor = vec4(outgoingLight, mix(diffuseColor.a, 0.97, grazing));`,
      ),
    );
    if (!localProbe) return;
    shader.uniforms.useCourtyardProbe = localProbe;
    shader.uniforms.courtyardProbeOrigin = { value: reflectionOrigin };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWindowWorld;')
      .replace(
        '#include <project_vertex>',
        `
        #include <project_vertex>
        vec4 windowPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          windowPosition = instanceMatrix * windowPosition;
        #endif
        vWindowWorld = (modelMatrix * windowPosition).xyz;
      `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
        #include <common>
        uniform float useCourtyardProbe;
        uniform vec3 courtyardProbeOrigin;
        varying vec3 vWindowWorld;
        vec3 projectedCourtyardRay(vec3 ray) {
          // Intersect the approximate courtyard volume and sample it relative to the probe.
          vec3 boxMin = vec3(-64.0, -0.1, 10.0);
          vec3 boxMax = vec3(33.0, 55.0, 56.0);
          vec3 edge = mix(boxMin, boxMax, step(vec3(0.0), ray));
          vec3 safeRay = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), ray)) * max(abs(ray), vec3(.0001));
          vec3 hit = (edge - vWindowWorld) / safeRay;
          float distanceToEdge = max(0.0, min(hit.x, min(hit.y, hit.z)));
          return normalize(vWindowWorld + ray * distanceToEdge - courtyardProbeOrigin);
        }
      `,
      )
      .replace(
        '#include <envmap_physical_pars_fragment>',
        ShaderChunk.envmap_physical_pars_fragment.replace(
          'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );',
          `if (useCourtyardProbe > .5) reflectVec = projectedCourtyardRay(reflectVec);
           vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );`,
        ),
      );
  };
  material.customProgramCacheKey = () =>
    localProbe ? 'aster-window-local-v2' : 'aster-window-sky-v1';
}
