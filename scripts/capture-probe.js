// Loaded in place of CourtyardReflection by the local baking script.
import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import {
  CubeCamera,
  WebGLCubeRenderTarget,
  HalfFloatType,
  WebGLRenderTarget,
  ShaderMaterial,
} from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { reflectionOrigin } from './surfaceShaders';

export function CourtyardReflection({ mode, enabled }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(() => {
      const cube = new WebGLCubeRenderTarget(256, { type: HalfFloatType });
      const probe = new CubeCamera(0.3, 740, cube);
      probe.position.copy(reflectionOrigin);
      const canvas = document.createElement('canvas');
      const w = (canvas.width = 1024),
        h = (canvas.height = 512);
      const target = new WebGLRenderTarget(w, h);
      const mat = new ShaderMaterial({
        uniforms: { panorama: { value: cube.texture } },
        vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.);}`,
        fragmentShader: `varying vec2 vUv;uniform samplerCube panorama;
      void main(){
        float longitude=6.2831853*(vUv.x-.5);
        float latitude=3.14159265*(.5-vUv.y);
        vec3 dir=vec3(cos(longitude)*cos(latitude),sin(latitude),sin(longitude)*cos(latitude));
        vec3 rgb=textureCube(panorama,dir).rgb;
        gl_FragColor=vec4(sqrt(max(vec3(0.),rgb*.5)),1.);
      }`,
      });
      const quad = new FullScreenQuad(mat);
      const prior = gl.getRenderTarget();
      try {
        probe.update(gl, scene);
        gl.setRenderTarget(target);
        quad.render(gl);
        const data = new Uint8Array(w * h * 4);
        gl.readRenderTargetPixels(target, 0, 0, w, h, data);
        canvas
          .getContext('2d')
          .putImageData(new ImageData(new Uint8ClampedArray(data.buffer), w, h), 0, 0);
        window['probe_' + mode] = canvas.toDataURL('image/webp', 0.91);
      } finally {
        gl.setRenderTarget(prior);
        quad.dispose();
        mat.dispose();
        target.dispose();
        cube.dispose();
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [mode, enabled, gl, scene]);
  return null;
}
