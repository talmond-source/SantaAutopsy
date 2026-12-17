import * as THREE from 'three';
import { NOISE } from './glsl.js';
// A standard PBR material whose colour, roughness and fine bump come from a GLSL
// function of the object-space position, so organs get believable surfaces
// without image textures.
//   surface: GLSL body defining  void surf(vec3 p, inout vec3 col, inout float rough, inout float h)
export function procMaterial({ attrs = [], color = 0xffffff, roughness = 0.5, metalness = 0, surface, bump = 0.0, uniforms = {}, side = THREE.FrontSide, transparent = false, opacity = 1, envMapIntensity = 1 }) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, side, transparent, opacity, envMapIntensity });
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    const udecl = Object.entries(uniforms).map(([k, u]) => {
      const v = u.value; const t = typeof v === 'number' ? 'float' : v.isVector3 ? 'vec3' : v.isColor ? 'vec3' : v.isVector2 ? 'vec2' : 'float';
      return `uniform ${t} ${k};`; }).join('\n');
    const av = attrs.map(a => `attribute float ${a}; varying float v_${a};`).join('\n');
    const aset = attrs.map(a => `v_${a} = ${a};`).join('\n');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;\n' + av)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;\n' + aset);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOP;
${attrs.map(a => `varying float v_${a};`).join('\n')}
${udecl}
${NOISE}
${surface}
vec3 _sc; float _sr; float _sh;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
_sc = diffuseColor.rgb; _sr = roughness; _sh = 0.0;
surf(vOP, _sc, _sr, _sh);
diffuseColor.rgb = pow(max(_sc, vec3(0.0)), vec3(2.2)); // colours are written in sRGB`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = _sr;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ // procedural bump from height _sh (screen-space derivatives)
  vec3 vSigmaX = dFdx( -vViewPosition ); vec3 vSigmaY = dFdy( -vViewPosition );
  vec3 R1 = cross( vSigmaY, normal ); vec3 R2 = cross( normal, vSigmaX );
  float fDet = dot( vSigmaX, R1 );
  vec2 dH = vec2( dFdx(_sh), dFdy(_sh) ) * ${bump.toFixed(5)};
  vec3 vGrad = sign( fDet ) * ( dH.x * R1 + dH.y * R2 );
  if (abs(fDet) > 1e-12) normal = normalize( abs( fDet ) * normal - vGrad );
}`);
  };
  m.customProgramCacheKey = () => surface + bump;
  m.extensions = { derivatives: true };
  return m;
}
