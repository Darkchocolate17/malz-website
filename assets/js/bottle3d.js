// Photoreal 3D MALZ Liquid Balm bottle for the hero, built with three.js, modelled on photos
// of the real product: a square thick-walled glass roll-on bottle with rounded corners, a
// polished silver screw cap with a ridged collar, a front label and a back label.
// Labels are drawn in high resolution on canvases. A studio environment with tall softbox
// strips gives the moving reflections. If WebGL or the CDN is unavailable, the flat photo
// in .bottle stays on screen.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const stage = document.querySelector('.stage');
const photo = document.querySelector('.bottle img');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Phones and tablets (no hover / coarse pointer) and low-end devices get a lighter render
const TOUCH = matchMedia('(hover: none), (pointer: coarse)').matches;
// (deviceMemory is Chrome/Android only; Safari doesn't report it, so iPhones aren't misclassified)
const LOW_END = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 2;

/* ---------- Proportions (1 unit = outer width of the glass), measured from the photos ---------- */
const BODY_H = 2.87;                  // glass body height
const Y0 = -2.0;                      // bottom of the glass
const BODY_TOP = Y0 + BODY_H;         // shoulder
const CAP_TOP = 2.0;
const BASE = 0.16, WALL = 0.09;       // thick base and wall
const LABEL_W = 0.8, LABEL_H = 2.6;   // both labels
const LABEL_TOP = BODY_TOP - 0.25;
const TOTAL_H = CAP_TOP - Y0;

async function init() {
  const canvas = document.createElement('canvas');
  canvas.className = 'bottle3d';
  canvas.setAttribute('aria-hidden', 'true');

  // Phones/tablets and low-end devices get fewer pixels; desktop stays at up to 1.5x
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LOW_END, alpha: true, premultipliedAlpha: true, powerPreference: TOUCH ? 'low-power' : 'default' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LOW_END ? 1 : TOUCH ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(renderer);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  await Promise.all(['700 80px Poppins', '800 80px Poppins', '600 40px Poppins'].map(f => document.fonts.load(f))).catch(() => {});
  const logo = await loadImage('assets/img/web/logo.webp').catch(() => null);
  const tex = c => {
    if (TOUCH) c = downscale(c, 640); // ~2.5x less texture memory and a faster upload on phones
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  const frontTex = tex(drawFrontLabel(logo));
  const backTex = tex(drawBackLabel());

  const bottle = new THREE.Group();

  /* --- Glass: outer shell, inner cavity, and the neck under the collar --- */
  const outerGeo = new RoundedBoxGeometry(1, BODY_H, 1, 6, 0.09);
  const outerY = Y0 + BODY_H / 2;
  const cavH = BODY_H - BASE - 0.12, cavY = Y0 + BASE + cavH / 2;
  const cavGeo = new RoundedBoxGeometry(1 - 2 * WALL, cavH, 1 - 2 * WALL, 4, 0.06);
  const neckGeo = new THREE.CylinderGeometry(0.3, 0.32, 0.14, 48, 1, true);

  const shine = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.03, metalness: 0, ior: 1.5, envMapIntensity: 1.7 });
  lightOnly(shine);
  const shineBack = shine.clone(); shineBack.side = THREE.BackSide; lightOnly(shineBack);

  const add = (geo, mat, y, order) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.renderOrder = order; bottle.add(m); return m; };

  // Liquid: clear herbal oil, filled to a little below the shoulder
  const liqH = cavH - 0.1;
  add(new RoundedBoxGeometry(1 - 2 * WALL - 0.01, liqH, 1 - 2 * WALL - 0.01, 3, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xf1f5dc, transparent: true, opacity: 0.2, depthWrite: false }),
    Y0 + BASE + liqH / 2, 1);
  // Thin bright meniscus line at the liquid surface
  const meniscus = new THREE.Mesh(new THREE.PlaneGeometry(1 - 2 * WALL - 0.02, 1 - 2 * WALL - 0.02),
    new THREE.MeshBasicMaterial({ color: 0x2a302c }));
  lightOnly(meniscus.material);
  meniscus.rotation.x = -Math.PI / 2; meniscus.position.y = Y0 + BASE + liqH; meniscus.renderOrder = 2;
  bottle.add(meniscus);

  add(cavGeo, glassTint(Y0 + BASE, cavY, 0.55), cavY, 2);      // inner wall lines
  add(outerGeo, shineBack, outerY, 3);                          // far side reflections
  add(outerGeo, glassTint(Y0 + BASE, outerY, 1), outerY, 4);    // edges + thick base
  add(outerGeo, shine, outerY, 5);                              // near side reflections
  add(neckGeo, glassTint(-99, BODY_TOP + 0.07, 0.8), BODY_TOP + 0.07, 4);
  add(neckGeo, shine, BODY_TOP + 0.07, 5);

  /* --- Labels: paper stuck to the front and back faces (white backing shows through the glass) --- */
  const labelGeo = new THREE.PlaneGeometry(LABEL_W, LABEL_H);
  const labelY = LABEL_TOP - LABEL_H / 2;
  const paper = map => new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, clearcoat: TOUCH ? 0 : 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.42 });
  const backing = new THREE.MeshStandardMaterial({ color: 0xe9ece8, roughness: 0.9, side: THREE.BackSide });
  for (const [map, rot] of [[frontTex, 0], [backTex, Math.PI]]) {
    const face = new THREE.Group();
    const lbl = new THREE.Mesh(labelGeo, paper(map));
    const bk = new THREE.Mesh(labelGeo, backing);
    lbl.position.set(0, labelY, 0.503); bk.position.copy(lbl.position);
    face.add(lbl, bk); face.rotation.y = rot;
    bottle.add(face);
  }

  /* --- Cap: polished silver, rounded top, ring and ridged collar --- */
  const capPts = [];
  const P = (r, y) => capPts.push(new THREE.Vector2(r, y));
  const c0 = BODY_TOP + 0.02;
  P(0.29, c0); P(0.365, c0); P(0.372, c0 + 0.01);
  for (const y of [c0 + 0.05, c0 + 0.11]) { P(0.372, y - 0.012); P(0.382, y); P(0.372, y + 0.012); }
  P(0.372, c0 + 0.16); P(0.366, c0 + 0.17);          // groove under the ring
  P(0.366, c0 + 0.19); P(0.392, c0 + 0.205);
  P(0.392, c0 + 0.24);
  arc(capPts, 0.392 - 0.045, CAP_TOP - 0.045, 0.045, 0, Math.PI / 2, 10);
  P(0.18, CAP_TOP + 0.006); P(0, CAP_TOP + 0.008);
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f6, metalness: 1, roughness: 0.1, envMapIntensity: 2.6, clearcoat: 0.5, clearcoatRoughness: 0.08 });
  bottle.add(new THREE.Mesh(new THREE.LatheGeometry(capPts, 128), chrome));

  const rig = new THREE.Group(); // tilt + float
  rig.add(bottle);
  scene.add(rig);

  const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(3, 4, 6);
  const rim = new THREE.DirectionalLight(0xdfffe8, 0.7); rim.position.set(-5, 2, -4);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.85));

  /* --- Soft contact shadow --- */
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sg = sc.getContext('2d'), grd = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = grd; sg.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.position.y = Y0 - 0.32;
  scene.add(shadow);

  /* --- Sizing: model takes ~78% of the stage height --- */
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const visible = TOTAL_H / 0.78;
    camera.position.set(0, 0.4, visible / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(fit).observe(stage);
  fit();

  /* --- Phones/tablets: the bottle is drawn only when it moves ---
     Desktop: idle auto-spin + float. Touch: one short intro turn, then it holds still and the
     GPU does no work at all until the visitor drags it (which spins it with a natural glide). */
  const STILL = TOUCH;
  const autoSpeed = reduce || STILL ? 0 : 0.35;
  const settle = STILL ? 2.5 : 1.5; // how fast a flick slows down (per second)

  /* --- Interaction: drag to spin (with inertia), cursor tilts --- */
  let spin = -0.35, vel = reduce ? 0 : STILL ? 1.6 : 0.35, dragging = false, lastX = 0, lastT = 0;
  const tilt = { x: 0, y: 0 }, tiltTo = { x: 0, y: 0 };
  let hint = null;
  canvas.addEventListener('pointerdown', e => {
    dragging = true; lastX = e.clientX; lastT = performance.now(); vel = 0;
    canvas.setPointerCapture(e.pointerId); canvas.classList.add('grabbing');
    if (hint) { hint.classList.add('gone'); hint = null; }
    wake();
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lastX;
    spin += dx * 0.012;
    vel = (dx * 0.012) / Math.max((now - lastT) / 1000, 0.008);
    lastX = e.clientX; lastT = now;
  });
  const end = () => { dragging = false; canvas.classList.remove('grabbing'); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  document.querySelector('.hero')?.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; // a finger scrolling the page shouldn't tilt the bottle
    tiltTo.y = (e.clientX / innerWidth - 0.5) * 0.5;
    tiltTo.x = (e.clientY / innerHeight - 0.5) * 0.3;
  });

  /* --- Loop (paused when the hero is off screen; on touch, stops entirely once the bottle is still) --- */
  let visible = true, raf = 0, prev = performance.now();
  // Low-end desktops: 30 fps cap for the idle spin. Touch devices don't need it: they only draw while moving.
  const FRAME_MS = LOW_END && !STILL ? 1000 / 30 : 0;
  const wake = () => { if (!raf && visible) { prev = performance.now(); raf = requestAnimationFrame(loop); } };
  const loop = now => {
    if (!dragging && now - prev < FRAME_MS - 2) { raf = visible ? requestAnimationFrame(loop) : 0; return; }
    const dt = Math.min((now - prev) / 1000, 0.05); prev = now;
    const t = now / 1000;
    if (!dragging) {
      vel += (autoSpeed - vel) * Math.min(dt * settle, 1); // ease back to the idle spin (0 on touch)
      spin += vel * dt;
    }
    tilt.x += (tiltTo.x - tilt.x) * 0.08;
    tilt.y += (tiltTo.y - tilt.y) * 0.08;
    const bob = reduce || STILL ? 0 : Math.sin(t * 1.25);
    bottle.rotation.y = spin + tilt.y;
    rig.rotation.x = tilt.x;
    rig.rotation.z = reduce || STILL ? 0 : Math.sin(t * 0.8) * 0.04 - tilt.y * 0.12;
    rig.position.y = 0.1 + bob * 0.13;
    shadow.scale.setScalar(1 - bob * 0.12);
    shadow.material.opacity = 0.9 - bob * 0.2;
    renderer.render(scene, camera);
    // Touch: once the flick has died down, stop the loop; nothing is drawn until the next drag
    if (STILL && !dragging && Math.abs(vel) < 0.02) { raf = 0; return; }
    raf = visible ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !STILL) wake();
  }).observe(stage);
  // A still bottle still needs one fresh frame after the canvas is resized (rotation, address bar)
  if (STILL) new ResizeObserver(() => { if (!raf) renderer.render(scene, camera); }).observe(stage);

  // Compile shaders off the main thread where supported, so the first frames don't stutter
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera).catch(() => {});

  // Swap in the 3D bottle once it has rendered a frame
  stage.insertBefore(canvas, stage.querySelector('.chip'));
  renderer.render(scene, camera);
  stage.classList.add('is-3d');
  if (STILL) {
    hint = document.createElement('span');
    hint.className = 'spin-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = '<b>‹</b>Drag to spin<b>›</b>';
    stage.insertBefore(hint, stage.querySelector('.chip'));
  }
  raf = requestAnimationFrame(loop);
}

/* Glass body colour: almost clear face-on, darker and greener where the glass is seen
   edge-on (rounded corners, walls turning away) and in the thick base. */
function glassTint(baseTop, offsetY, strength) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { baseTop: { value: baseTop }, offsetY: { value: offsetY }, k: { value: strength } },
    vertexShader: /* glsl */`
      uniform float offsetY; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position,1.);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vY = position.y + offsetY;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float baseTop; uniform float k; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){
        float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.);
        float thick = 1. - smoothstep(baseTop - .02, baseTop + .02, vY);
        // Slightly opaque, faintly milky glass: the page shows through softly rather than crystal clear
        vec3 col = mix(vec3(.93,.97,.96), vec3(.16,.26,.24), f);
        float a = (.32 + f * .5) * k + thick * .3;
        gl_FragColor = vec4(col, clamp(a, 0., .9));
      }`
  });
}

/* Adds light without covering what is behind it: rgb is added, canvas alpha is left alone,
   so glass highlights sit on top of the page background instead of turning it black. */
function lightOnly(mat) {
  mat.transparent = true;
  mat.depthWrite = false;
  mat.blending = THREE.CustomBlending;
  mat.blendEquation = THREE.AddEquation;
  mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneFactor;
  mat.blendSrcAlpha = THREE.ZeroFactor; mat.blendDstAlpha = THREE.OneFactor;
}

function arc(pts, cx, cy, r, a0, a1, steps) {
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps;
    pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
}

/* Studio lighting: the stock room plus two tall softbox strips, which give the long
   highlights you see on glass and polished metal in product photography. */
function studioEnvironment(renderer) {
  const env = new RoomEnvironment();
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(9) });
  for (const [x, z, w] of [[-5.5, 3, 1.1], [6, 1.5, 0.7]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 14), strip);
    m.position.set(x, 1, z); m.lookAt(0, 1, 0);
    env.add(m);
  }
  // Large soft white sweep behind the camera, so polished metal facing us reads as bright silver
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(16, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(1.7) }));
  sweep.position.set(0, 1, 7); sweep.lookAt(0, 1, 0);
  env.add(sweep);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  return tex;
}

/* ---------- Labels (1024 px wide; layout measured from the product photos) ---------- */
const LW = 1024, LH = Math.round(LW * LABEL_H / LABEL_W);

function paperCanvas(seed) {
  const c = document.createElement('canvas'); c.width = LW; c.height = LH;
  const g = c.getContext('2d');
  g.fillStyle = '#fcfdfc'; g.fillRect(0, 0, LW, LH);
  // Paper grain: one small noise tile repeated (far cheaper than tens of thousands of dots)
  const t = document.createElement('canvas'); t.width = t.height = 256;
  const tg = t.getContext('2d'), rnd = mulberry32(seed);
  for (let i = 0; i < 1600; i++) {
    tg.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.6)';
    tg.fillRect(rnd() * 256, rnd() * 256, 2, 2);
  }
  g.fillStyle = g.createPattern(t, 'repeat'); g.fillRect(0, 0, LW, LH);
  return [c, g];
}

function drawFrontLabel(logo) {
  const [c, g] = paperCanvas(7);
  const Y = f => f * LH, cx = LW / 2;
  const band = (a, b, col) => { g.fillStyle = col; g.fillRect(0, Y(a), LW, Y(b) - Y(a)); };
  band(0.006, 0.024, '#1f9ad6'); band(0.03, 0.056, '#8cc63f');
  band(0.962, 0.98, '#8cc63f'); band(0.984, 1, '#1f9ad6');

  // Watercolour blue disc in the lower half, fading out at the top
  {
    const r = 0.37 * LW, x = cx, y = Y(0.792) - 2 * r;
    const o = document.createElement('canvas'); o.width = o.height = Math.ceil(r * 2);
    const og = o.getContext('2d');
    og.beginPath(); og.arc(r, r, r, 0, Math.PI * 2); og.clip();
    const lg = og.createLinearGradient(0, 0, 0, 2 * r);
    lg.addColorStop(0, '#eef8fc'); lg.addColorStop(.5, '#bfe4f3'); lg.addColorStop(1, '#3aa9e0');
    og.fillStyle = lg; og.fillRect(0, 0, 2 * r, 2 * r);
    const wr = mulberry32(11);
    for (let i = 0; i < 110; i++) {
      const bx = wr() * 2 * r, by = (0.2 + wr() * 0.85) * 2 * r, br = (0.05 + wr() * 0.2) * r;
      const rg = og.createRadialGradient(bx, by, 0, bx, by, br);
      rg.addColorStop(0, wr() < .5 ? 'rgba(255,255,255,.3)' : 'rgba(20,130,200,.22)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      og.fillStyle = rg; og.fillRect(bx - br, by - br, br * 2, br * 2);
    }
    og.globalCompositeOperation = 'destination-in';
    const fade = og.createLinearGradient(0, 0, 0, 2 * r);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(.4, 'rgba(0,0,0,1)');
    og.fillStyle = fade; og.fillRect(0, 0, 2 * r, 2 * r);
    g.drawImage(o, x - r, y);
  }

  // Green star with a dark-blue outline
  starPath(g, cx, Y(0.39), 0.2 * LW, 0.45);
  const sg = g.createLinearGradient(0, Y(0.39) - 0.2 * LW, 0, Y(0.39) + 0.2 * LW);
  sg.addColorStop(0, '#8dc63f'); sg.addColorStop(1, '#6aa92a');
  g.fillStyle = sg; g.fill();
  g.lineWidth = 9; g.lineJoin = 'miter'; g.strokeStyle = '#21409a'; g.stroke();

  // MALZ wordmark in navy
  if (logo) {
    const w = 0.78 * LW, h = w * logo.height / logo.width;
    const o = document.createElement('canvas'); o.width = Math.ceil(w); o.height = Math.ceil(h);
    const og = o.getContext('2d');
    og.drawImage(logo, 0, 0, w, h);
    og.globalCompositeOperation = 'source-in';
    og.fillStyle = '#22409c'; og.fillRect(0, 0, w, h);
    g.drawImage(o, cx - w / 2, Y(0.53) - h / 2);
  }

  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 92px Poppins, Arial, sans-serif';
  g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#3d3a0c'; g.strokeText('Liquid Balm', cx, Y(0.608));
  g.fillStyle = '#f2e42c'; g.fillText('Liquid Balm', cx, Y(0.608));
  g.font = '700 74px Arial, sans-serif'; g.fillStyle = '#1d1f21';
  g.fillText('7ml.Approx', cx, Y(0.935));
  return c;
}

function drawBackLabel() {
  const [c, g] = paperCanvas(13);
  const M = 46, MAXW = LW - 2 * M;
  g.textBaseline = 'alphabetic';

  // Lay the label out at scale F; with draw=false it only measures. The scale is chosen so
  // the text fills the label's length, as it does on the real label.
  const layout = (F, draw) => {
    let y = M;
    const fnt = (w, px, fam) => `${w} ${Math.round(px * F)}px ${fam}`;
    const SANS = 'Arial, Helvetica, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
    const text = (s, x, yy, font, col, sx = 1, align = 'left') => {
      if (!draw) return;
      g.save(); g.font = font; g.fillStyle = col; g.textAlign = align;
      g.translate(x, yy); g.scale(sx, 1); g.fillText(s, 0, 0); g.restore();
    };
    const width = (s, font, sx) => { g.font = font; return g.measureText(s).width * sx; };
    const para = (s, font, col, sx, lh) => {
      const words = s.split(' '); let line = '';
      for (const w of words) {
        const t = line ? line + ' ' + w : w;
        if (width(t, font, sx) > MAXW && line) { y += lh; text(line, M, y, font, col, sx); line = w; } else line = t;
      }
      y += lh; text(line, M, y, font, col, sx);
    };

    // "Proprietary Herbal Product." in pink script on a pale blue box
    const boxH = 190 * F;
    if (draw) { g.fillStyle = '#c5e7f3'; g.fillRect(M - 8, y, 600 * F, boxH); }
    const script = fnt('italic 700', 70, '"Segoe Script", "Brush Script MT", "Lucida Handwriting", cursive');
    text('Proprietary', M + 16, y + 80 * F, script, '#d6207f');
    text('Herbal Product.', M + 16, y + 165 * F, script, '#d6207f');
    y += boxH + 6 * F;

    g.letterSpacing = '3px';
    para('Introducing Malz, a convenient and effective solution for everyday aches and pains. Description : A handy balm for the whole family, our roll on solution provides instant relief from :',
      fnt('italic 400', 40, SANS), '#2b2e31', 0.92, 50 * F);
    g.letterSpacing = '0px';
    y += 16 * F;

    const big = fnt('700', 104, SERIF);
    for (const s of ['Cold and congestion,', 'Sneezing, Headache', 'Neck pain, Leg pain,', 'Knee pain, Body pain,', 'Shoulder pain.']) {
      y += 118 * F; text(s, M, y, big, '#1d1f21', Math.min(0.72, MAXW / width(s, big, 1)));
    }
    y += 26 * F;

    const ing = fnt('700', 54, SERIF);
    y += 64 * F;
    text('Ingredients :', M, y, ing, '#1d1f21', 0.78);
    let x = M + width('Ingredients : ', ing, 0.78);
    text('●', x, y, ing, '#1f9ad6', 0.6); text('Menthol', x + 40 * F, y, ing, '#1d1f21', 0.78);
    y += 64 * F;
    text('●', M, y, ing, '#1f9ad6', 0.6); x = M + 40 * F;
    text('Thymol', x, y, ing, '#1d1f21', 0.78); x += width('Thymol  ', ing, 0.78) + 40 * F;
    text('●', x, y, ing, '#1f9ad6', 0.6); text('Camphor Base', x + 40 * F, y, ing, '#1d1f21', 0.78);
    y += 20 * F;

    para('For Children, dilute 1 to 2 drops of MLB in 5 ML of coconut oil and apply on chest and back to get rid of phlegm *Before applying MLB we recommend to do a patch test',
      fnt('400', 42, SANS), '#2b2e31', 0.8, 50 * F);
    y += 14 * F;

    const ids = fnt('500', 62, SANS);
    y += 70 * F; text('FSSAI:22421537000103', M, y, ids, '#1d1f21', 0.8);
    y += 70 * F; text('MSME:TN03A0164872', M, y, ids, '#1d1f21', 0.8);
    y += 22 * F;

    // QR-style mark + manufacturer
    const q = 150 * F;
    if (draw) qrMark(g, M, y, q);
    text('Manufactured by :', M + q + 24 * F, y + 52 * F, fnt('700', 50, SANS), '#1d1f21', 0.82);
    text('ANKALINKS', M + q + 24 * F, y + 135 * F, fnt('800', 84, SANS), '#8cc63f', 0.82);
    y += q + 8 * F;

    const addr = fnt('700', 64, SANS);
    for (const s of ['134/116, Kamarajapuram', '4th Street, Nungambakkam,', 'Chennai -600034, TN.']) {
      y += 74 * F; text(s, M, y, addr, '#1d1f21', Math.min(0.74, MAXW / width(s, addr, 1)));
    }
    y += 96 * F;
    text('MRP. ₹:225/-', LW - M, y, fnt('800', 88, SANS), '#1d1f21', 0.8, 'right');
    y += 54 * F;
    const bb = 'BEST BEFORE 36 MONTHS FROM MANUFACTURE', bbf = fnt('800', 40, SANS);
    text(bb, M, y, bbf, '#1d1f21', Math.min(0.8, MAXW / width(bb, bbf, 1)));
    return y + M;
  };

  let lo = 0.6, hi = 1.8;
  for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (layout(mid, false) > LH) hi = mid; else lo = mid; }
  layout(lo, true);
  return c;
}

// Decorative QR-style block (not a scannable code)
function qrMark(g, x, y, size) {
  const n = 25, s = size / n, rnd = mulberry32(5);
  g.fillStyle = '#fff'; g.fillRect(x, y, size, size);
  g.fillStyle = '#1d1f21';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (rnd() < 0.45) g.fillRect(x + i * s, y + j * s, s + .5, s + .5);
  for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    g.fillStyle = '#fff'; g.fillRect(x + fx * s - s, y + fy * s - s, 9 * s, 9 * s);
    g.fillStyle = '#1d1f21'; g.fillRect(x + fx * s, y + fy * s, 7 * s, 7 * s);
    g.fillStyle = '#fff'; g.fillRect(x + (fx + 1) * s, y + (fy + 1) * s, 5 * s, 5 * s);
    g.fillStyle = '#1d1f21'; g.fillRect(x + (fx + 2) * s, y + (fy + 2) * s, 3 * s, 3 * s);
  }
}

function starPath(g, x, y, R, inner) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * inner : R;
    g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.closePath();
}

function downscale(src, w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = Math.round(src.height * w / src.width);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Start last, once every constant and helper above is defined
if (stage && photo) init().catch(err => {
  console.warn('3D bottle unavailable, using photo:', err);
  stage.classList.remove('wants-3d');
});
