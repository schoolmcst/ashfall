/* ================================================================== 1.2.198 OPTICS
   Scope and sight glass is coated: head-on it stays as clear as before (aiming through it is unchanged), at an angle it shows the
   purple-green multicoat sheen real lenses have and mirrors the room (fresnel). Scopes got real rubber eyecups and flip-open lens
   covers (hq/atts.py). window.OPT_OFF = plain glass. */
const OPT = { on: true };
function optPatchLens(m) {
  if (!m || m.userData.optK || window.OPT_OFF) return;
  m.userData.optK = 1; m.envMapIntensity = 0.9; m.roughness = 0.03; m.color.setHex(0x1a2a30);
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', `
      { vec3 vd = normalize(vViewPosition); float ct = clamp(abs(dot(vd, normal)), 0.0, 1.0), fr = pow(1.0 - ct, 1.3);
        vec3 coat = mix(vec3(0.34, 0.08, 0.55), vec3(0.05, 0.5, 0.26), smoothstep(0.04, 0.5, fr));
        gl_FragColor.rgb = gl_FragColor.rgb * 0.55 + coat * (0.07 + 0.55 * fr);
        gl_FragColor.a = clamp(gl_FragColor.a + 0.03 + 0.75 * fr, 0.0, 0.92); }
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => 'optLens';
  m.needsUpdate = true;
}
function optApply() { try { armoryMats(); optPatchLens(VM.lens); } catch (e) { OPT.err = String(e); } }
{ const _am = armoryMats; armoryMats = function () { const r = _am.apply(this, arguments); try { if (VM.lens && !VM.lens.userData.optK) optPatchLens(VM.lens); } catch (e) {} return r; }; }
window.OPT_GET = () => OPT;
