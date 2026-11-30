'use strict';
/* =========================================================
   Motor 3D Arquitectónico WebGL (Three.js local con Z-Buffer real,
   sombras suaves optimizadas para iPad, texturas y raycasting)
   ========================================================= */

var Plan3D = window.Plan3D = (() => {
  let glRenderer = null;
  const texCache = new Map();
  const canvasStates = new WeakMap();
  const isTouchDevice = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  function ensureRenderer(w, h) {
    if (!window.THREE) return null;
    if (!glRenderer) {
      glRenderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      glRenderer.shadowMap.enabled = true;
      glRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if ('outputColorSpace' in glRenderer && THREE.SRGBColorSpace) {
        glRenderer.outputColorSpace = THREE.SRGBColorSpace;
      }
      glRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      glRenderer.toneMappingExposure = 1.05;
    }
    const maxDpr = isTouchDevice() ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const tw = Math.max(64, Math.round(w * dpr)), th = Math.max(64, Math.round(h * dpr));
    if (glRenderer.domElement.width !== tw || glRenderer.domElement.height !== th) {
      glRenderer.setSize(w, h, false);
      glRenderer.setPixelRatio(dpr);
    }
    return glRenderer;
  }

  /* ---------- Texturas procedurales cacheadas en GPU ---------- */
  function getProceduralTexture(kind, baseHex = '#ffffff', repX = 1, repY = 1) {
    const rkx = Math.max(0.25, Math.round(repX * 4) / 4);
    const rky = Math.max(0.25, Math.round(repY * 4) / 4);
    const key = `${kind || 'liso'}:${baseHex}:${rkx}:${rky}`;
    if (texCache.has(key)) return texCache.get(key);

    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = baseHex;
    g.fillRect(0, 0, 256, 256);

    if (kind === 'madera') {
      for (let y = 0; y < 256; y += 32) {
        g.fillStyle = (y / 32) % 2 ? 'rgba(120,68,25,0.08)' : 'rgba(255,255,255,0.05)';
        g.fillRect(0, y, 256, 31);
        g.strokeStyle = 'rgba(70,38,12,0.24)';
        g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
        const jx = ((y * 3.7) % 220) + 18;
        g.beginPath(); g.moveTo(jx, y); g.lineTo(jx, y + 32); g.stroke();
      }
      g.strokeStyle = 'rgba(95,52,18,0.09)';
      g.lineWidth = 1;
      for (let i = 0; i < 40; i++) {
        const yy = (i * 6.4) % 256;
        g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(85, yy + 3, 170, yy - 3, 256, yy + 1); g.stroke();
      }
    } else if (kind === 'azulejo') {
      g.strokeStyle = 'rgba(15,23,42,0.22)';
      g.lineWidth = 3;
      for (let p = 0; p <= 256; p += 64) {
        g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.stroke();
        g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.08)';
      for (let x = 2; x < 256; x += 64) for (let y = 2; y < 256; y += 64) g.fillRect(x, y, 58, 8);
    } else if (kind === 'metro') {
      g.strokeStyle = 'rgba(15,23,42,0.24)';
      g.lineWidth = 2.5;
      for (let row = 0; row < 8; row++) {
        const y = row * 32, off = (row % 2) * 32;
        g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
        for (let x = off; x < 256; x += 64) {
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
        }
      }
    } else if (kind === 'marmol') {
      g.strokeStyle = 'rgba(100,116,139,0.22)';
      for (let i = 0; i < 9; i++) {
        g.lineWidth = i % 3 === 0 ? 2.2 : 1;
        g.beginPath();
        g.moveTo((i * 37) % 256, 0);
        g.bezierCurveTo(60 + i * 15, 90, 190 - i * 12, 165, ((i * 37) + 90) % 256, 256);
        g.stroke();
      }
    } else if (kind === 'microcemento') {
      for (let i = 0; i < 70; i++) {
        g.fillStyle = i % 2 ? 'rgba(15,23,42,0.03)' : 'rgba(255,255,255,0.04)';
        g.beginPath(); g.arc((i * 73) % 256, (i * 41) % 256, 18 + (i % 16), 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 'piedra') {
      g.strokeStyle = 'rgba(30,41,59,0.28)';
      g.lineWidth = 3;
      for (let row = 0; row < 6; row++) {
        const y = row * 42.6, off = (row % 2) * 44;
        g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
        for (let x = off; x < 256; x += 86) {
          g.fillStyle = ((x + row) % 3 === 0) ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
          g.fillRect(x + 2, y + 2, 82, 38);
          g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 42.6); g.stroke();
        }
      }
    } else if (kind === 'cesped') {
      g.fillStyle = '#4ade80';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 320; i++) {
        g.strokeStyle = i % 2 ? 'rgba(21,128,61,0.45)' : 'rgba(134,239,172,0.45)';
        const x = (i * 53) % 256, y = (i * 97) % 256;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 6); g.stroke();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rkx, rky);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, tex);
    return tex;
  }

  let glowTex = null;
  function getGlowTexture() {
    if (glowTex || typeof document === 'undefined') return glowTex;
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
    grd.addColorStop(0.28, 'rgba(255, 224, 130, 0.55)');
    grd.addColorStop(0.65, 'rgba(251, 191, 36, 0.16)');
    grd.addColorStop(1, 'rgba(251, 191, 36, 0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(c);
    if ('colorSpace' in glowTex && THREE.SRGBColorSpace) glowTex.colorSpace = THREE.SRGBColorSpace;
    return glowTex;
  }

  function makeGlowSprite(scaleW, scaleH, hex = 0xffe49e, opacity = 0.85) {
    const map = getGlowTexture();
    const mat = new THREE.SpriteMaterial({
      map: map || null,
      color: hex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(scaleW, scaleH, 1);
    return sp;
  }

  function makeMat(hex, texKind = 'liso', opts = {}) {
    const roughness = opts.roughness ?? (texKind === 'marmol' || texKind === 'azulejo' || texKind === 'metro' ? 0.25 : texKind === 'madera' ? 0.55 : 0.72);
    const metalness = opts.metalness ?? 0.04;
    const hasTex = texKind && texKind !== 'liso' && typeof document !== 'undefined';
    const params = {
      color: hasTex ? 0xffffff : new THREE.Color(hex || '#e2e8f0'),
      roughness,
      metalness,
    };
    if (hasTex) {
      params.map = getProceduralTexture(texKind, hex || '#e2e8f0', (opts.repX || 120) / 120, (opts.repY || 120) / 120);
    }
    if (opts.transparent) {
      params.transparent = true;
      params.opacity = opts.opacity ?? 0.4;
      params.depthWrite = opts.depthWrite ?? false;
    }
    if (opts.polygonOffset) {
      params.polygonOffset = true;
      params.polygonOffsetFactor = opts.polygonOffsetFactor ?? 1;
      params.polygonOffsetUnits = opts.polygonOffsetUnits ?? 1;
    }
    if (opts.side) params.side = opts.side;
    return new THREE.MeshStandardMaterial(params);
  }

  function addMesh(parent, geom, mat, x, y, z, cast = true, receive = true, pickId = null, pickPrio = 1) {
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    if (pickId) { m.userData.pickId = pickId; m.userData.pickPrio = pickPrio; }
    parent.add(m);
    return m;
  }

  function boxMesh(parent, w, h, d, mat, x, y, z, opts = {}) {
    if (w <= 0.1 || h <= 0.1 || d <= 0.1) return null;
    const geom = new THREE.BoxGeometry(w, h, d);
    return addMesh(parent, geom, mat, x, y, z, opts.cast ?? true, opts.receive ?? true, opts.pickId || null, opts.pickPrio || 1);
  }

  /* ---------- Construcción de Mobiliario Detallado en 3D ---------- */
  const DEF_LIGHT_TEMPS = {
    '2700': { hex: '#ffd88a', num: 0xffd88a },
    '3000': { hex: '#ffe9b8', num: 0xffe9b8 },
    '4000': { hex: '#fff9eb', num: 0xfff9eb },
    '6000': { hex: '#dbeafe', num: 0xdbeafe },
  };
  const DEF_MECH_COLORS = {
    blanco: { hex: '#f8fafc' },
    arena: { hex: '#e2dcd3' },
    aluminio: { hex: '#94a3b8' },
    antracita: { hex: '#334155' },
    negro: { hex: '#18181b' },
    champagne: { hex: '#d4af37' },
    cristal: { hex: '#0f172a' },
  };
  const WOOD_HEX_SET = new Set(['#c49060', '#7c4a24', '#7c2d12', '#b98b56', '#a67c52', '#c8a97e', '#c9a67d']);

  function buildFurniture3D(f, helpers, animTargets, night = false, planList = null) {
    const { furn3DStyle, num, Obra, LIGHT_TEMPS } = helpers;
    const lTemps = LIGHT_TEMPS || DEF_LIGHT_TEMPS;
    const st = furn3DStyle(f.kind);
    const fH = f.h3d || st.h || 75;
    const fZ0 = f.z0 ?? st.z0 ?? 0;
    const W = Math.max(6, f.w || 60), D = Math.max(4, f.h || 60);
    const hw = W / 2, hd = D / 2;
    const mainHex = f.frontColor || st.c || '#e5e0d8';
    const tex = f.texture || 'liso';

    const root = new THREE.Group();
    root.position.set(f.x, fZ0, f.y);
    root.rotation.y = -((f.angle || 0) * Math.PI) / 180;
    root.userData.elId = f.id;

    const tagPick = (obj) => {
      obj.traverse((ch) => { if (ch.isMesh) { ch.userData.pickId = f.id; ch.userData.pickPrio = 1; } });
    };
    const isElemLive = () => !Obra || (Obra.isElementLive ? Obra.isElementLive(f, planList) : Obra.isCircuitLive(Obra.inferCircuitId(f)));
    const tempInfo = lTemps[String(f.lightTemp || '2700')] || lTemps['2700'] || DEF_LIGHT_TEMPS['2700'];

    const matMain = makeMat(mainHex, tex, { repX: W, repY: fH });
    const matDark = makeMat('#334155', 'liso', { roughness: 0.4, metalness: 0.35 });
    const matBlack = makeMat('#18181b', 'liso', { roughness: 0.32, metalness: 0.55 });
    const matChrome = makeMat('#cbd5e1', 'liso', { roughness: 0.18, metalness: 0.82 });
    const matWhite = makeMat('#f8fafc', 'liso', { roughness: 0.25 });
    const matWood = makeMat('#c8a97e', 'madera', { repX: 80, repY: 80 });
    const matGlass = makeMat('#bae6fd', 'liso', { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.34 });

    const buildTvScreen3D = (parent, scrW, scrH, yCenter, zCenter, screenMode = 'ambiente', ambilightOn = false) => {
      const bezelMat = makeMat('#0b1120', 'liso', { roughness: 0.25, metalness: 0.5 });
      boxMesh(parent, scrW, scrH, 2.2, bezelMat, 0, yCenter, zCenter);
      const inW = Math.max(8, scrW - 2.6), inH = Math.max(6, scrH - 2.6);
      const zFace = zCenter + 1.15;
      if (screenMode === 'apagada') {
        boxMesh(parent, inW, inH, 0.4, makeMat('#090d16', 'liso', { roughness: 0.08, metalness: 0.62 }), 0, yCenter, zFace);
      } else if (screenMode === 'cine') {
        const cineMat = night
          ? new THREE.MeshBasicMaterial({ color: 0x1d4ed8 })
          : makeMat('#1e3a8a', 'liso', { roughness: 0.15, metalness: 0.2 });
        const glowSubMat = night
          ? new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
          : makeMat('#38bdf8', 'liso', { roughness: 0.15 });
        boxMesh(parent, inW, inH, 0.4, cineMat, 0, yCenter, zFace, { cast: false });
        boxMesh(parent, inW, inH * 0.11, 0.55, bezelMat, 0, yCenter + inH * 0.445, zFace + 0.05, { cast: false });
        boxMesh(parent, inW, inH * 0.11, 0.55, bezelMat, 0, yCenter - inH * 0.445, zFace + 0.05, { cast: false });
        boxMesh(parent, inW * 0.46, inH * 0.42, 0.55, glowSubMat, -inW * 0.1, yCenter + inH * 0.02, zFace + 0.06, { cast: false });
        boxMesh(parent, inW * 0.22, inH * 0.26, 0.6, night ? new THREE.MeshBasicMaterial({ color: 0xfbbf24 }) : makeMat('#f59e0b', 'liso'), inW * 0.2, yCenter - inH * 0.06, zFace + 0.08, { cast: false });
      } else {
        // Modo Arte / The Frame con paspartú cálido y composición minimalista
        boxMesh(parent, scrW + 0.8, scrH + 0.8, 2.5, matWood, 0, yCenter, zCenter - 0.1);
        const matCanvas = night
          ? new THREE.MeshBasicMaterial({ color: 0xe7e2d8 })
          : makeMat('#f5f2eb', 'liso', { roughness: 0.82 });
        boxMesh(parent, inW, inH, 0.45, matCanvas, 0, yCenter, zFace, { cast: false });
        boxMesh(parent, inW * 0.34, inH * 0.52, 0.55, makeMat('#c2785c', 'liso', { roughness: 0.75 }), -inW * 0.12, yCenter, zFace + 0.06, { cast: false });
        boxMesh(parent, inW * 0.24, inH * 0.36, 0.58, makeMat('#1e293b', 'liso', { roughness: 0.7 }), inW * 0.15, yCenter - inH * 0.07, zFace + 0.08, { cast: false });
      }
      if (ambilightOn && night && isElemLive()) {
        const ambCol = screenMode === 'cine' ? 0x60a5fa : tempInfo.num;
        const halo = makeGlowSprite(Math.max(110, scrW * 1.65), Math.max(90, scrH * 1.75), ambCol, 0.7);
        halo.position.set(0, yCenter, zCenter - 1.8);
        parent.add(halo);
      }
    };

    if (f.kind === 'escalera') {
      const steps = Math.max(6, Math.min(18, Math.round(W / 26)));
      const maxH = 250;
      const sw = W / steps, sh = maxH / steps;
      for (let i = 0; i < steps; i++) {
        const sx = -hw + (i + 0.5) * sw, curH = (i + 1) * sh;
        boxMesh(root, sw - 0.3, Math.max(3, sh * 0.95), D, makeMat('#e2e8f0', 'liso'), sx, curH - sh * 0.5, 0);
        boxMesh(root, sw + 1.5, 3.2, D + 1, f.frontColor ? matMain : matWood, sx, curH, 0);
      }
      for (let p = 0; p <= 3; p++) {
        const u = p / 3;
        boxMesh(root, 2.5, 90, 2.5, matDark, -hw + 6 + u * (W - 12), u * maxH + 45, hd - 2);
      }
      tagPick(root);
      return { group: root };
    }

    if (st.glass) {
      boxMesh(root, 2.8, fH, D, matDark, -hw + 1.4, fH / 2, 0);
      if (f.kind === 'mampara') {
        boxMesh(root, W - 3, fH - 2, Math.min(2, D * 0.4), matGlass, 1.5, fH / 2, 0, { cast: false });
        boxMesh(root, 2.2, 2.2, 45, matChrome, hw - 8, fH - 4, -22);
      } else if (f.kind === 'mamparaCorredera') {
        boxMesh(root, 2.8, fH, D, matDark, hw - 1.4, fH / 2, 0);
        boxMesh(root, W - 4, 3.5, D, matDark, 0, fH - 1.8, 0);
        boxMesh(root, hw + 2, fH - 5, 1.4, matGlass, -hw / 2 + 1, (fH - 3) / 2, -1.4, { cast: false });
        const leaf = new THREE.Group();
        boxMesh(leaf, hw + 2, fH - 5, 1.4, matGlass, hw / 2 - 1, (fH - 3) / 2, 1.4, { cast: false });
        boxMesh(leaf, 1.8, 22, 2.8, matDark, 4, fH * 0.48, 2.5);
        root.add(leaf);
        animTargets.push((s) => { leaf.position.x = -(s.animDoors || 0) * (hw - 8); });
      } else if (f.kind === 'mamparaAbatible') {
        const piv = new THREE.Group();
        piv.position.set(-hw + 2.8, 0, 0);
        boxMesh(piv, W - 4, fH - 2, 1.5, matGlass, (W - 4) / 2, fH / 2, 0, { cast: false });
        boxMesh(piv, 1.8, 20, 3, matDark, W - 10, fH * 0.48, 1.8);
        root.add(piv);
        animTargets.push((s) => { piv.rotation.y = -(s.animDoors || 0) * 1.25; });
      }
      tagPick(root);
      return { group: root };
    }

    if (Array.isArray(f.sections) && f.sections.length) {
      const plinth = f.plinth ?? (fZ0 > 0 ? 0 : 10);
      const bodyH = Math.max(12, fH - plinth);
      const bt = 1.8;
      const matCarcass = makeMat('#e2e8f0', 'liso', { roughness: 0.65 });
      if (plinth > 1) boxMesh(root, W - 3, plinth, Math.max(4, D - 6), matDark, 0, plinth / 2, -2);
      boxMesh(root, bt, bodyH, D - 2, matCarcass, -hw + bt / 2, plinth + bodyH / 2, -1);
      boxMesh(root, bt, bodyH, D - 2, matCarcass, hw - bt / 2, plinth + bodyH / 2, -1);
      boxMesh(root, W - bt * 2, bodyH, bt, matCarcass, 0, plinth + bodyH / 2, -hd + bt / 2);
      boxMesh(root, W - bt * 2, bt, D - 2, matCarcass, 0, plinth + bt / 2, -1);
      boxMesh(root, W - bt * 2, bt, D - 2, matCarcass, 0, plinth + bodyH - bt / 2, -1);
      if (fZ0 === 0 && f.kind !== 'despensa' && f.kind !== 'muebleAlto' && fH <= 105) {
        const topMat = f.kind === 'muebleBano' ? matWhite : makeMat('#f8fafc', 'marmol', { roughness: 0.22, repX: W, repY: D });
        boxMesh(root, W + 1.5, 2.8, D + 2, topMat, 0, fH + 1.4, 1);
      }

      let curY = plinth;
      const maxPull = Math.min(40, D * 0.72);
      f.sections.forEach((s) => {
        const sh = Math.max(5, num(s.h, 20));
        const yA = curY, yB = Math.min(fH, curY + sh);
        curY = yB;
        const secH = yB - yA - 0.8;
        if (secH < 2.5) return;
        const midY = (yA + yB) / 2;

        if (s.kind === 'hueco') {
          boxMesh(root, W - bt * 2, 1.6, D - 4, matCarcass, 0, yA + 1, -1);
        } else if (s.kind === 'horno') {
          boxMesh(root, W - 2, secH, 2.2, matDark, 0, midY, hd - 1.1);
          boxMesh(root, W - 12, Math.max(6, secH - 12), 0.8, makeMat('#0f172a', 'liso', { roughness: 0.1, metalness: 0.5 }), 0, midY - 2, hd + 0.2);
          boxMesh(root, W - 14, 1.6, 2.5, matChrome, 0, yB - 5, hd + 1.4);
        } else if (['cajon', 'cacerolero', 'cubertero', 'cajonInt'].includes(s.kind)) {
          const dGrp = new THREE.Group();
          const boxD = Math.max(10, D - 8), boxH = Math.min(secH - 3, 14);
          boxMesh(dGrp, W - 7, 1.4, boxD, matWood, 0, yA + 2, hd - 2 - boxD / 2);
          boxMesh(dGrp, 1.4, boxH, boxD, matCarcass, -hw + 4.2, yA + 2 + boxH / 2, hd - 2 - boxD / 2);
          boxMesh(dGrp, 1.4, boxH, boxD, matCarcass, hw - 4.2, yA + 2 + boxH / 2, hd - 2 - boxD / 2);
          boxMesh(dGrp, W - 7, boxH, 1.4, matCarcass, 0, yA + 2 + boxH / 2, hd - 2 - boxD);
          if (s.cutlery || s.kind === 'cubertero') {
            const cols = Math.max(3, Math.round(W / 15));
            for (let k = 1; k < cols; k++) {
              const cx = -hw + 5 + k * ((W - 10) / cols);
              boxMesh(dGrp, 1, Math.min(6, boxH - 1), boxD - 4, matChrome, cx, yA + 4.5, hd - 2 - boxD / 2);
            }
          }
          const fHgt = (f.handleType === 'gola' || f.handleType === 'unero') ? secH - 2.2 : secH;
          boxMesh(dGrp, W - 0.8, fHgt, 2, matMain, 0, yA + fHgt / 2 + 0.4, hd);
          if (f.handleType === 'gola' || f.handleType === 'unero') {
            boxMesh(root, W - 2, 2.2, 2.2, matChrome, 0, yB - 1.2, hd - 1.2);
          } else if (f.handleType === 'tirador') {
            boxMesh(dGrp, Math.min(20, W * 0.35), 1.4, 2.2, matDark, 0, yB - 4.5, hd + 1.8);
          }
          root.add(dGrp);
          if (s.anim !== false) animTargets.push((st3) => { dGrp.position.z = (st3.animKitchen || 0) * maxPull; });
        } else if (s.kind === 'elevable') {
          const piv = new THREE.Group();
          piv.position.set(0, yB, hd);
          boxMesh(piv, W - 0.8, secH, 2, matMain, 0, -secH / 2, 0);
          root.add(piv);
          if (s.anim !== false) animTargets.push((st3) => { piv.rotation.x = -(st3.animKitchen || 0) * 1.15; });
        } else if (s.kind === 'puerta2') {
          const pL = new THREE.Group(), pR = new THREE.Group();
          pL.position.set(-hw + 0.4, midY, hd);
          pR.position.set(hw - 0.4, midY, hd);
          boxMesh(pL, hw - 0.8, secH, 2, matMain, (hw - 0.8) / 2, 0, 0);
          boxMesh(pR, hw - 0.8, secH, 2, matMain, -(hw - 0.8) / 2, 0, 0);
          root.add(pL); root.add(pR);
          if (s.anim !== false) animTargets.push((st3) => {
            const ang = (st3.animKitchen || 0) * 1.25;
            pL.rotation.y = ang; pR.rotation.y = -ang;
          });
        } else {
          const piv = new THREE.Group();
          piv.position.set(-hw + 0.4, midY, hd);
          boxMesh(piv, W - 0.8, secH, 2, matMain, (W - 0.8) / 2, 0, 0);
          if (f.handleType === 'tirador') boxMesh(piv, 1.4, Math.min(16, secH * 0.35), 2.2, matDark, W - 5, 0, 1.8);
          root.add(piv);
          if (s.anim !== false) animTargets.push((st3) => { piv.rotation.y = (st3.animKitchen || 0) * 1.25; });
        }
      });
      tagPick(root);
      return { group: root };
    }

    // Armarios, vestidores, vitrinas, aparadores y muebles bajos con puertas configurables
    if (['armario', 'armarioCorredera', 'armarioVitrina', 'vestidor', 'zapatero', 'aparador', 'muebleTvBajo'].includes(f.kind)) {
      const dType = f.doorType || (f.kind === 'armarioCorredera' ? 'corredera' : f.kind === 'vestidor' ? 'abierto' : 'abatible');
      const dFinish = f.doorFinish || (f.kind === 'armarioCorredera' ? 'espejo' : f.kind === 'armarioVitrina' ? 'cristalAhumado' : (f.kind === 'aparador' || f.kind === 'muebleTvBajo') ? 'alistonado' : 'liso');
      const hMat = makeMat(f.handleColor || '#18181b', 'liso', { roughness: 0.26, metalness: 0.7 });
      const matInt = makeMat('#e6dfd3', 'madera', { repX: 90, repY: 90 });
      const pl = fZ0 > 0 ? 0 : (f.kind === 'aparador' ? 14 : fH > 120 ? 7 : 6);
      const bodyH = Math.max(16, fH - pl);
      const bt = 2;

      if (pl > 1) {
        if (f.kind === 'aparador') {
          [[-hw + 8, -hd + 7], [hw - 8, -hd + 7], [-hw + 8, hd - 7], [hw - 8, hd - 7]].forEach(([lx, lz]) => boxMesh(root, 3.2, pl, 3.2, hMat, lx, pl / 2, lz));
        } else {
          boxMesh(root, W - 2, pl, Math.max(4, D - 5), matDark, 0, pl / 2, -1.5);
        }
      }
      // Casco perimetral e interior
      boxMesh(root, bt, bodyH, D - 2, matMain, -hw + bt / 2, pl + bodyH / 2, -1);
      boxMesh(root, bt, bodyH, D - 2, matMain, hw - bt / 2, pl + bodyH / 2, -1);
      boxMesh(root, W - bt * 2, bodyH, bt, matInt, 0, pl + bodyH / 2, -hd + bt / 2);
      boxMesh(root, W - bt * 2, bt, D - 2, matMain, 0, pl + bt / 2, -1);
      boxMesh(root, W - bt * 2, bt, D - 2, matMain, 0, fH - bt / 2, -1);

      // Distribución interior (baldas, barra de colgar y cajonera)
      if (fH >= 150) {
        const topShelfY = fH - 36;
        boxMesh(root, W - bt * 2, 1.8, D - 6, matInt, 0, topShelfY, -2);
        const rodGeom = new THREE.CylinderGeometry(1.1, 1.1, Math.max(10, W - bt * 2 - 2), 12);
        rodGeom.rotateZ(Math.PI / 2);
        addMesh(root, rodGeom, matChrome, 0, topShelfY - 7, -1);
        boxMesh(root, W - bt * 2, 1.8, D - 6, matInt, 0, pl + 38, -2);
        if (W >= 110) {
          boxMesh(root, 1.8, Math.max(10, topShelfY - (pl + 38)), D - 6, matInt, 0, (topShelfY + pl + 38) / 2, -2);
          [0.33, 0.66].forEach((u) => boxMesh(root, hw - bt - 1, 1.6, D - 7, matInt, hw / 2, pl + 38 + (topShelfY - pl - 38) * u, -2));
        }
      } else {
        boxMesh(root, W - bt * 2, 1.6, D - 6, matInt, 0, pl + bodyH * 0.5, -2);
      }

      // Tira LED interior en vitrinas / vestidores
      const innerLedOn = (f.innerLed || f.kind === 'armarioVitrina') && night && isElemLive();
      if (innerLedOn) {
        const stripMat = new THREE.MeshBasicMaterial({ color: tempInfo.num });
        boxMesh(root, Math.max(8, W - 8), 1.4, 1.8, stripMat, 0, fH - bt - 1.2, hd - 7, { cast: false });
        const halo = makeGlowSprite(Math.max(90, W * 1.15), Math.max(80, bodyH * 1.1), tempInfo.num, 0.58);
        halo.position.set(0, pl + bodyH * 0.54, 2);
        root.add(halo);
      }

      if (dType !== 'abierto') {
        const autoN = Math.max(2, Math.min(6, Math.round(W / (dType === 'corredera' ? 92 : 55))));
        const nDoors = num(f.doorCount, 0) > 0 ? Math.min(6, Math.max(1, Math.round(num(f.doorCount, 2)))) : autoN;
        const doorH = Math.max(10, bodyH - 1.6);
        const doorMidY = pl + bodyH / 2;
        const woodDoorMat = makeMat(f.frontColor || '#c8a97e', 'madera', { repX: W / nDoors, repY: doorH });
        const smokeGlassMat = makeMat('#0f172a', 'liso', { roughness: 0.07, metalness: 0.25, transparent: true, opacity: 0.42 });
        const mirrorMat = makeMat('#e2e8f0', 'liso', { roughness: 0.03, metalness: 0.92 });

        const buildWardrobeLeaf = (grp, lw, lh, cx, zOff, handleSide) => {
          if (dFinish === 'cristalAhumado') {
            const fr = 2.8;
            boxMesh(grp, fr, lh, 2.2, hMat, cx - lw / 2 + fr / 2, 0, zOff);
            boxMesh(grp, fr, lh, 2.2, hMat, cx + lw / 2 - fr / 2, 0, zOff);
            boxMesh(grp, Math.max(2, lw - fr * 2), fr, 2.2, hMat, cx, lh / 2 - fr / 2, zOff);
            boxMesh(grp, Math.max(2, lw - fr * 2), fr, 2.2, hMat, cx, -lh / 2 + fr / 2, zOff);
            boxMesh(grp, Math.max(2, lw - fr * 2), Math.max(4, lh - fr * 2), 1.0, smokeGlassMat, cx, 0, zOff, { cast: false });
          } else if (dFinish === 'espejo') {
            boxMesh(grp, lw, lh, 1.8, matMain, cx, 0, zOff);
            boxMesh(grp, Math.max(4, lw - 5), Math.max(6, lh - 5), 0.6, mirrorMat, cx, 0, zOff + 1.05, { cast: false });
          } else if (dFinish === 'alistonado') {
            boxMesh(grp, lw, lh, 1.4, matBlack, cx, 0, zOff - 0.3);
            const stepS = 4.4, sw = 2.5;
            const cnt = Math.max(2, Math.floor(lw / stepS));
            const slMat = f.frontColor ? matMain : matWood;
            for (let s = 0; s < cnt; s++) {
              const sx = cx - lw / 2 + (s + 0.5) * (lw / cnt);
              boxMesh(grp, sw, lh - 0.6, 1.2, slMat, sx, 0, zOff + 0.7);
            }
          } else if (dFinish === 'madera') {
            boxMesh(grp, lw, lh, 2.0, woodDoorMat, cx, 0, zOff);
          } else {
            boxMesh(grp, lw, lh, 2.0, matMain, cx, 0, zOff);
          }
          const hLen = Math.min(32, Math.max(10, lh * 0.22));
          boxMesh(grp, 1.3, hLen, 2.2, hMat, cx + handleSide * (lw / 2 - 4), 0, zOff + 1.6);
        };

        if (dType === 'corredera') {
          boxMesh(root, W - 2, 2.2, 4.2, hMat, 0, fH - 1.2, hd - 2);
          boxMesh(root, W - 2, 1.8, 4.2, hMat, 0, pl + 1.0, hd - 2);
          const lw = (W - 2) / nDoors + 1.5;
          for (let i = 0; i < nDoors; i++) {
            const baseX = -hw + 1 + ((W - 2) / nDoors) * (i + 0.5);
            const zPlane = hd - (i % 2 === 0 ? 0.9 : 2.9);
            const sGrp = new THREE.Group();
            sGrp.position.set(baseX, doorMidY, 0);
            buildWardrobeLeaf(sGrp, lw, doorH - 2, 0, zPlane, i % 2 === 0 ? -1 : 1);
            root.add(sGrp);
            if (i % 2 === 0) {
              const slideSpan = ((W - 2) / nDoors) * 0.82;
              animTargets.push((st3) => {
                const u = Math.max(st3.animDoors || 0, st3.animKitchen || 0);
                sGrp.position.x = baseX + (i < nDoors / 2 ? 1 : -1) * u * slideSpan;
              });
            }
          }
        } else {
          const slotW = (W - 1.6) / nDoors;
          const lw = Math.max(6, slotW - 0.5);
          for (let i = 0; i < nDoors; i++) {
            const hingeLeft = (nDoors === 1) ? true : (i % 2 === 0);
            const xLeft = -hw + 0.8 + i * slotW;
            const piv = new THREE.Group();
            piv.position.set(hingeLeft ? xLeft : xLeft + lw, doorMidY, hd);
            buildWardrobeLeaf(piv, lw, doorH, hingeLeft ? lw / 2 : -lw / 2, 0, hingeLeft ? 1 : -1);
            root.add(piv);
            const maxAng = dType === 'plegable' ? 1.45 : 1.22;
            animTargets.push((st3) => {
              const u = Math.max(st3.animDoors || 0, st3.animKitchen || 0);
              piv.rotation.y = (hingeLeft ? -1 : 1) * u * maxAng;
            });
          }
        }
      }
      tagPick(root);
      return { group: root };
    }

    // Mobiliario de iluminación decorativa en 3D (con luz real en modo Noche)
    if (['lamparaColgante', 'lamparaGlobo', 'lamparaArana', 'ventiladorTecho', 'carrilMagnetico', 'lamparaPie', 'lamparaArco', 'lamparaSobremesa', 'balizaSuelo'].includes(f.kind)) {
      const lampLive = night && isElemLive();
      const bodyHex = f.frontColor || st.c || '#18181b';
      const bodyMat = WOOD_HEX_SET.has(bodyHex.toLowerCase())
        ? makeMat(bodyHex, 'madera', { repX: 60, repY: 60 })
        : makeMat(bodyHex, 'liso', { roughness: 0.28, metalness: 0.62 });
      const bulbMat = lampLive
        ? new THREE.MeshBasicMaterial({ color: tempInfo.num })
        : makeMat('#fefce8', 'liso', { roughness: 0.22, transparent: true, opacity: 0.9 });

      if (f.kind === 'lamparaColgante') {
        const canW = Math.min(38, W * 0.42);
        boxMesh(root, canW, 2.8, Math.min(7, D * 0.6), bodyMat, 0, fH - 1.4, 0, { cast: false });
        const wireH = Math.max(10, fH - 7);
        [-W * 0.32, W * 0.32].forEach((wx) => addMesh(root, new THREE.CylinderGeometry(0.35, 0.35, wireH, 8), matDark, wx, 4.5 + wireH / 2, 0, false, false));
        const barD = Math.min(7.5, D * 0.55);
        boxMesh(root, W, 3.8, barD, bodyMat, 0, 4.8, 0);
        boxMesh(root, W - 2, 1.8, Math.max(2, barD - 1.2), bulbMat, 0, 2.2, 0, { cast: false });
        if (lampLive) {
          const halo = makeGlowSprite(Math.max(130, W * 1.5), 95, tempInfo.num, 0.84);
          halo.position.set(0, 1.5, 0);
          root.add(halo);
        }
      } else if (f.kind === 'lamparaGlobo') {
        addMesh(root, new THREE.CylinderGeometry(Math.min(14, hw * 0.6), Math.min(14, hw * 0.6), 2.6, 20), bodyMat, 0, fH - 1.3, 0, false, false);
        const globes = [
          { x: -hw * 0.42, z: -hd * 0.25, y: fH * 0.22, r: Math.min(11, hw * 0.36) },
          { x: hw * 0.42, z: -hd * 0.18, y: fH * 0.42, r: Math.min(9.5, hw * 0.31) },
          { x: 0, z: hd * 0.34, y: fH * 0.58, r: Math.min(8.5, hw * 0.28) },
        ];
        globes.forEach((g) => {
          const cLen = Math.max(6, fH - 2 - g.y);
          addMesh(root, new THREE.CylinderGeometry(0.35, 0.35, cLen, 8), matDark, g.x, g.y + cLen / 2, g.z, false, false);
          addMesh(root, new THREE.CylinderGeometry(2.2, 2.8, 3, 12), bodyMat, g.x, g.y + g.r + 0.5, g.z, false, false);
          addMesh(root, new THREE.SphereGeometry(g.r, 18, 18), bulbMat, g.x, g.y, g.z, false, false);
        });
        if (lampLive) {
          const halo = makeGlowSprite(120, 120, tempInfo.num, 0.84);
          halo.position.set(0, fH * 0.35, 0);
          root.add(halo);
        }
      } else if (f.kind === 'lamparaArana') {
        addMesh(root, new THREE.CylinderGeometry(11, 11, 2.8, 20), bodyMat, 0, fH - 1.4, 0, false, false);
        [
          { r: Math.max(12, hw * 0.88), y: fH * 0.24, tilt: 0.12 },
          { r: Math.max(8, hw * 0.55), y: fH * 0.52, tilt: -0.14 },
        ].forEach((rg) => {
          const ringGrp = new THREE.Group();
          ringGrp.position.set(0, rg.y, 0);
          ringGrp.rotation.z = rg.tilt;
          const outerT = new THREE.TorusGeometry(rg.r, 1.5, 10, 36);
          outerT.rotateX(Math.PI / 2);
          addMesh(ringGrp, outerT, bodyMat, 0, 0, 0, false, false);
          const innerT = new THREE.TorusGeometry(rg.r - 1.3, 0.9, 8, 36);
          innerT.rotateX(Math.PI / 2);
          addMesh(ringGrp, innerT, bulbMat, 0, -0.5, 0, false, false);
          root.add(ringGrp);
          [-rg.r * 0.7, rg.r * 0.7].forEach((cx) => addMesh(root, new THREE.CylinderGeometry(0.28, 0.28, fH - rg.y, 6), matDark, cx, rg.y + (fH - rg.y) / 2, 0, false, false));
        });
        if (lampLive) {
          const halo = makeGlowSprite(Math.max(125, W * 1.6), 110, tempInfo.num, 0.85);
          halo.position.set(0, fH * 0.3, 0);
          root.add(halo);
        }
      } else if (f.kind === 'ventiladorTecho') {
        addMesh(root, new THREE.CylinderGeometry(8, 8, 3, 18), matWhite, 0, fH - 1.5, 0, false, false);
        const rodH = Math.max(8, fH * 0.48);
        addMesh(root, new THREE.CylinderGeometry(1.4, 1.4, rodH, 12), matDark, 0, fH - rodH / 2, 0, false, false);
        const hubY = fH - rodH - 3;
        addMesh(root, new THREE.CylinderGeometry(12, 12, 6.5, 22), matDark, 0, hubY, 0);
        const bladeLen = Math.max(20, hw - 10);
        for (let b = 0; b < 4; b++) {
          const bGrp = new THREE.Group();
          bGrp.position.set(0, hubY + 0.5, 0);
          bGrp.rotation.y = (b * Math.PI) / 2 + 0.35;
          boxMesh(bGrp, bladeLen, 1.1, 10.5, bodyMat, 10 + bladeLen / 2, 0, 0);
          root.add(bGrp);
        }
        addMesh(root, new THREE.CylinderGeometry(10.5, 9, 3.2, 22), bulbMat, 0, hubY - 4.2, 0, false, false);
        if (lampLive) {
          const halo = makeGlowSprite(130, 110, tempInfo.num, 0.82);
          halo.position.set(0, hubY - 7, 0);
          root.add(halo);
        }
      } else if (f.kind === 'carrilMagnetico') {
        boxMesh(root, W, 3.8, Math.min(7, D), bodyMat, 0, fH - 1.9, 0, { cast: false });
        const nSpots = Math.max(2, Math.min(5, Math.round(W / 44)));
        for (let i = 0; i < nSpots; i++) {
          const sx = -hw + (W / nSpots) * (i + 0.5);
          addMesh(root, new THREE.CylinderGeometry(2.8, 2.8, 6.5, 14), bodyMat, sx, fH - 5.2, 0, false, false);
          addMesh(root, new THREE.CylinderGeometry(2.3, 2.3, 1.2, 14), bulbMat, sx, fH - 8.6, 0, false, false);
        }
        if (lampLive) {
          const halo = makeGlowSprite(Math.max(140, W * 1.25), 85, tempInfo.num, 0.8);
          halo.position.set(0, fH - 12, 0);
          root.add(halo);
        }
      } else if (f.kind === 'lamparaPie') {
        const rBase = Math.min(16, hw * 0.8);
        addMesh(root, new THREE.CylinderGeometry(rBase, rBase + 1, 2.4, 22), bodyMat, 0, 1.2, 0);
        const stemH = Math.max(40, fH - 30);
        addMesh(root, new THREE.CylinderGeometry(1.2, 1.5, stemH, 12), bodyMat, 0, 2.4 + stemH / 2, 0);
        const shadeMat = lampLive ? bulbMat : makeMat('#f8fafc', 'liso', { roughness: 0.65 });
        addMesh(root, new THREE.CylinderGeometry(Math.min(15, hw * 0.75), Math.min(19, hw * 0.92), 28, 24), shadeMat, 0, fH - 15, 0, !lampLive, true);
        if (lampLive) {
          const halo = makeGlowSprite(125, 125, tempInfo.num, 0.84);
          halo.position.set(0, fH - 16, 0);
          root.add(halo);
        }
      } else if (f.kind === 'lamparaArco') {
        const bx = -hw + 16, headX = hw - 16;
        addMesh(root, new THREE.CylinderGeometry(14, 14, 15, 20), makeMat('#f8fafc', 'marmol'), bx, 7.5, 0);
        const riseH = fH * 0.72;
        addMesh(root, new THREE.CylinderGeometry(1.3, 1.6, riseH, 12), matChrome, bx, 15 + riseH / 2, 0);
        const archGrp = new THREE.Group();
        const dx = headX - bx, dy = (fH - 14) - (15 + riseH);
        const archLen = Math.hypot(dx, dy);
        archGrp.position.set((bx + headX) / 2, 15 + riseH + dy / 2, 0);
        archGrp.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
        addMesh(archGrp, new THREE.CylinderGeometry(1.1, 1.3, archLen, 12), matChrome, 0, 0, 0);
        root.add(archGrp);
        const dome = new THREE.SphereGeometry(14.5, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
        addMesh(root, dome, bodyMat, headX, fH - 22, 0);
        addMesh(root, new THREE.SphereGeometry(6.5, 14, 14), bulbMat, headX, fH - 21, 0, false, false);
        if (lampLive) {
          const halo = makeGlowSprite(130, 130, tempInfo.num, 0.84);
          halo.position.set(headX, fH - 24, 0);
          root.add(halo);
        }
      } else if (f.kind === 'lamparaSobremesa') {
        const rB = Math.min(8.5, hw * 0.62);
        addMesh(root, new THREE.CylinderGeometry(rB * 0.78, rB, fH * 0.48, 18), bodyMat, 0, fH * 0.24, 0);
        const shMat = lampLive ? bulbMat : makeMat('#fefce8', 'liso', { roughness: 0.62 });
        addMesh(root, new THREE.CylinderGeometry(Math.min(9.5, hw * 0.68), Math.min(13.5, hw * 0.94), fH * 0.46, 20), shMat, 0, fH * 0.74, 0, !lampLive, true);
        if (lampLive) {
          const halo = makeGlowSprite(82, 82, tempInfo.num, 0.8);
          halo.position.set(0, fH * 0.72, 0);
          root.add(halo);
        }
      } else if (f.kind === 'balizaSuelo') {
        const bw = Math.min(11, W * 0.55);
        boxMesh(root, bw, Math.max(10, fH - 11), bw, bodyMat, 0, (fH - 11) / 2, 0);
        boxMesh(root, bw - 1.2, 9, bw - 1.2, bulbMat, 0, fH - 6.5, 0, { cast: false });
        boxMesh(root, bw + 1, 2.2, bw + 1, bodyMat, 0, fH - 1.1, 0);
        if (lampLive) {
          const halo = makeGlowSprite(88, 88, tempInfo.num, 0.82);
          halo.position.set(0, fH - 7, 0);
          root.add(halo);
        }
      }
      tagPick(root);
      return { group: root };
    }

    switch (f.kind) {
      case 'sofa': case 'sofaL': {
        const seatH = fH * 0.46;
        boxMesh(root, W, seatH - 5, D, matMain, 0, 5 + (seatH - 5) / 2, 0);
        boxMesh(root, W - 14, fH - seatH, 18, matMain, 0, seatH + (fH - seatH) / 2, -hd + 9);
        boxMesh(root, 12, fH * 0.78, D, matMain, -hw + 6, (fH * 0.78) / 2 + 3, 0);
        boxMesh(root, 12, fH * 0.78, f.kind === 'sofaL' ? D * 0.55 : D, matMain, hw - 6, (fH * 0.78) / 2 + 3, f.kind === 'sofaL' ? -hd + D * 0.275 : 0);
        [[-hw + 8, -hd + 8], [hw - 8, -hd + 8], [-hw + 8, hd - 8], [hw - 8, hd - 8]].forEach(([lx, lz]) => boxMesh(root, 4, 5, 4, matWood, lx, 2.5, lz));
        break;
      }
      case 'sillonRelax': {
        const seatH = fH * 0.44;
        boxMesh(root, W - 12, seatH - 8, D - 6, matMain, 0, 8 + (seatH - 8) / 2, 2);
        boxMesh(root, W - 14, fH - seatH, 16, matMain, 0, seatH + (fH - seatH) / 2, -hd + 9);
        boxMesh(root, 10, fH * 0.68, D - 6, matMain, -hw + 5, 8 + (fH * 0.68) / 2, 0);
        boxMesh(root, 10, fH * 0.68, D - 6, matMain, hw - 5, 8 + (fH * 0.68) / 2, 0);
        [[-hw + 8, -hd + 8], [hw - 8, -hd + 8], [-hw + 8, hd - 8], [hw - 8, hd - 8]].forEach(([lx, lz]) => boxMesh(root, 3.5, 8, 3.5, matWood, lx, 4, lz));
        break;
      }
      case 'puff': {
        const rP = Math.min(hw, hd) * 0.94;
        addMesh(root, new THREE.CylinderGeometry(rP, rP * 0.94, Math.max(10, fH - 3), 24), matMain, 0, 3 + (fH - 3) / 2, 0);
        addMesh(root, new THREE.CylinderGeometry(rP * 0.78, rP * 0.78, 3, 18), matWood, 0, 1.5, 0);
        break;
      }
      case 'cama': case 'cuna': {
        boxMesh(root, W, 22, D, matWood, 0, 14, 0);
        boxMesh(root, W + 4, 98, 8, matWood, 0, 49, -hd + 4);
        boxMesh(root, W - 6, 18, D - 12, matWhite, 0, 32, 4);
        boxMesh(root, W - 4, 8, D * 0.62, matMain, 0, 38, hd * 0.28);
        const pillows = W > 115 ? [-W * 0.23, W * 0.23] : [0];
        pillows.forEach((px) => boxMesh(root, Math.min(52, W * 0.4), 9, 30, matWhite, px, 43, -hd + 26));
        break;
      }
      case 'cabecero': {
        boxMesh(root, W, fH, Math.max(3.5, D * 0.55), matWood, 0, fH / 2, -hd + Math.max(1.8, D * 0.28));
        const panels = Math.max(3, Math.round(W / 32));
        const pw = (W - 6) / panels - 1.4;
        for (let i = 0; i < panels; i++) {
          const px = -hw + 3 + (i + 0.5) * ((W - 6) / panels);
          boxMesh(root, pw, fH - 10, Math.max(3, D * 0.48), matMain, px, fH / 2 + 2, hd - Math.max(1.6, D * 0.24));
        }
        break;
      }
      case 'alistonado': {
        boxMesh(root, W, fH, 1.4, matBlack, 0, fH / 2, -hd + 0.7);
        const slatMat = f.frontColor ? matMain : matWood;
        const stepS = 5.2, sw = 3.0, sDepth = Math.max(2, D - 1.4);
        const cnt = Math.max(3, Math.floor(W / stepS));
        for (let i = 0; i < cnt; i++) {
          const sx = -hw + (i + 0.5) * (W / cnt);
          boxMesh(root, sw, fH, sDepth, slatMat, sx, fH / 2, -hd + 1.4 + sDepth / 2);
        }
        break;
      }
      case 'tocador': {
        const topMat = f.frontColor ? matMain : matWood;
        boxMesh(root, W, 13, D, topMat, 0, fH - 6.5, 0);
        boxMesh(root, W / 2 - 2, 10, 1.8, topMat, -W * 0.25, fH - 6.5, hd + 0.6);
        boxMesh(root, W / 2 - 2, 10, 1.8, topMat, W * 0.25, fH - 6.5, hd + 0.6);
        [[-hw + 5, -hd + 5], [hw - 5, -hd + 5], [-hw + 5, hd - 5], [hw - 5, hd - 5]].forEach(([lx, lz]) => boxMesh(root, 3.2, fH - 13, 3.2, matDark, lx, (fH - 13) / 2, lz));
        const mirR = Math.min(23, W * 0.24);
        const mirRim = new THREE.CylinderGeometry(mirR + 1.4, mirR + 1.4, 2.2, 24);
        mirRim.rotateX(Math.PI / 2);
        addMesh(root, mirRim, makeMat('#d4af37', 'liso', { roughness: 0.25, metalness: 0.78 }), 0, fH + mirR + 2, -hd + 6);
        const mirGlass = new THREE.CylinderGeometry(mirR, mirR, 2.5, 24);
        mirGlass.rotateX(Math.PI / 2);
        addMesh(root, mirGlass, makeMat('#e2e8f0', 'liso', { roughness: 0.04, metalness: 0.92 }), 0, fH + mirR + 2, -hd + 6.2, false, false);
        break;
      }
      case 'mesa': case 'escritorio': case 'mesaCentro': {
        boxMesh(root, W, 3.6, D, f.frontColor ? matMain : matWood, 0, fH - 1.8, 0);
        const inset = 5;
        [[-hw + inset, -hd + inset], [hw - inset, -hd + inset], [-hw + inset, hd - inset], [hw - inset, hd - inset]].forEach(([lx, lz]) => {
          boxMesh(root, 4.2, fH - 3.6, 4.2, matDark, lx, (fH - 3.6) / 2, lz);
        });
        break;
      }
      case 'mesaRedonda': {
        addMesh(root, new THREE.CylinderGeometry(hw, hw, 3.8, 28), f.frontColor ? matMain : matWood, 0, fH - 1.9, 0);
        addMesh(root, new THREE.CylinderGeometry(6, 18, fH - 3.8, 20), matDark, 0, (fH - 3.8) / 2, 0);
        break;
      }
      case 'silla': {
        // Asiento calibrado a <= 45 cm para entrar limpiamente bajo mesas de 75-76 cm
        const sh = Math.min(45, fH * 0.55);
        boxMesh(root, W - 2, 3.8, D - 2, matMain, 0, sh, 1);
        [[-hw + 4, -hd + 4], [hw - 4, -hd + 4], [-hw + 4, hd - 4], [hw - 4, hd - 4]].forEach(([lx, lz]) => boxMesh(root, 2.8, sh - 1.5, 2.8, matDark, lx, (sh - 1.5) / 2, lz));
        boxMesh(root, 2.8, fH - sh, 2.8, matDark, -hw + 4, sh + (fH - sh) / 2, -hd + 3.5);
        boxMesh(root, 2.8, fH - sh, 2.8, matDark, hw - 4, sh + (fH - sh) / 2, -hd + 3.5);
        boxMesh(root, W - 2, (fH - sh) * 0.58, 3.6, matMain, 0, fH - (fH - sh) * 0.29, -hd + 3.5);
        break;
      }
      case 'sillaOficina': {
        const sh = Math.min(47, fH * 0.5);
        for (let b = 0; b < 5; b++) {
          const arm = new THREE.Group();
          arm.position.set(0, 4.5, 0);
          arm.rotation.y = (b * Math.PI * 2) / 5;
          boxMesh(arm, hw * 0.85, 2.4, 3.2, matBlack, hw * 0.42, 0, 0);
          addMesh(arm, new THREE.CylinderGeometry(2.2, 2.2, 3, 10), matBlack, hw * 0.82, -2, 0);
          root.add(arm);
        }
        addMesh(root, new THREE.CylinderGeometry(2.6, 3.2, sh - 6, 12), matBlack, 0, 5 + (sh - 6) / 2, 0);
        boxMesh(root, W - 8, 5, D - 8, matMain, 0, sh, 2);
        boxMesh(root, W - 10, fH - sh - 2, 4, matMain, 0, sh + 2 + (fH - sh - 2) / 2, -hd + 6);
        [-hw + 3.5, hw - 3.5].forEach((ax) => {
          boxMesh(root, 2.5, 16, 2.5, matBlack, ax, sh + 8, 2);
          boxMesh(root, 4.5, 2.2, 20, matBlack, ax, sh + 16, 4);
        });
        break;
      }
      case 'taburete': {
        const rT = Math.min(hw, hd) * 0.84;
        addMesh(root, new THREE.CylinderGeometry(rT, rT * 0.95, 4.5, 22), matMain, 0, fH - 2.25, 0);
        [[-hw + 5, -hd + 5], [hw - 5, -hd + 5], [-hw + 5, hd - 5], [hw - 5, hd - 5]].forEach(([lx, lz]) => boxMesh(root, 2.6, fH - 4, 2.6, matDark, lx, (fH - 4) / 2, lz));
        const ring = new THREE.TorusGeometry(rT * 0.72, 0.9, 8, 22);
        ring.rotateX(Math.PI / 2);
        addMesh(root, ring, matChrome, 0, fH * 0.34, 0);
        break;
      }
      case 'tv': {
        const cabMat = f.frontColor ? matMain : matWood;
        boxMesh(root, W - 8, 6, D - 6, matDark, 0, 3, -1);
        boxMesh(root, W, Math.max(12, fH - 6), D, cabMat, 0, 6 + (fH - 6) / 2, 0);
        // Frente dividido en 3 puertas minimalistas + barra de sonido
        [-W / 3, 0, W / 3].forEach((cx) => boxMesh(root, W / 3 - 2, Math.max(8, fH - 10), 1.2, cabMat, cx, 6 + (fH - 6) / 2, hd + 0.5));
        boxMesh(root, Math.min(76, W * 0.44), 5, 7.5, matBlack, 0, fH + 2.5, hd - 7);
        const inches = num(f.tvInches, 65);
        if (inches > 0) {
          const scrW = Math.min(W * 0.98, Math.max(70, inches * 2.22));
          const scrH = scrW * 0.565;
          boxMesh(root, Math.min(34, scrW * 0.25), 1.8, 16, matDark, 0, fH + 0.9, -3);
          boxMesh(root, 6, 7, 4, matDark, 0, fH + 4.5, -5);
          buildTvScreen3D(root, scrW, scrH, fH + 7 + scrH / 2, -4, f.tvScreen || 'ambiente', !!f.ambilight);
        }
        break;
      }
      case 'tvPared': {
        boxMesh(root, Math.min(44, W * 0.34), Math.min(22, fH * 0.3), 2.2, matDark, 0, fH / 2, -hd + 1.1);
        buildTvScreen3D(root, W, fH, fH / 2, 0.5, f.tvScreen || 'ambiente', !!f.ambilight);
        break;
      }
      case 'tvPeana': {
        boxMesh(root, Math.min(42, W * 0.36), 2.2, Math.min(22, D * 0.9), matDark, 0, 1.1, 0);
        boxMesh(root, 6, 6.5, 3.8, matDark, 0, 4.2, -1);
        const scrH = Math.max(20, fH - 7);
        buildTvScreen3D(root, W, scrH, 7 + scrH / 2, 0, f.tvScreen || 'cine', !!f.ambilight);
        break;
      }
      case 'proyectorPantalla': {
        boxMesh(root, W + 8, 9, 9, matWhite, 0, fH - 4.5, 0);
        boxMesh(root, W, Math.max(20, fH - 9), 1.2, matBlack, 0, (fH - 9) / 2, 0);
        const scrMat = (f.tvScreen || 'cine') === 'cine'
          ? (night ? new THREE.MeshBasicMaterial({ color: 0x60a5fa }) : makeMat('#dbeafe', 'liso', { roughness: 0.3 }))
          : matWhite;
        boxMesh(root, W - 8, Math.max(14, fH - 17), 1.6, scrMat, 0, (fH - 9) / 2, 0.3, { cast: false });
        break;
      }
      case 'isla': case 'peninsula': {
        // Voladizo real de 20 cm en el frente (+z) para meter los taburetes debajo
        const overhang = Math.min(22, D * 0.28);
        const cabD = Math.max(24, D - overhang);
        boxMesh(root, W, fH - 3.5, cabD, matMain, 0, (fH - 3.5) / 2, -overhang / 2);
        boxMesh(root, W + 3, 3.5, D + 3, makeMat('#f8fafc', 'marmol', { roughness: 0.2, repX: W, repY: D }), 0, fH - 1.75, 0);
        break;
      }
      case 'inodoro': case 'bide': {
        if (f.kind === 'inodoro') boxMesh(root, W * 0.92, fH, 18, matWhite, 0, fH / 2, -hd + 9);
        const bowlH = 42;
        addMesh(root, new THREE.CylinderGeometry(hw * 0.88, hw * 0.7, bowlH, 20), matWhite, 0, bowlH / 2, f.kind === 'inodoro' ? 8 : 0);
        boxMesh(root, W * 0.82, bowlH, D * 0.5, matWhite, 0, bowlH / 2, -hd * 0.25);
        if (f.kind === 'bide') boxMesh(root, 3, 10, 8, matChrome, 0, bowlH + 5, -hd + 8);
        break;
      }
      case 'ducha': case 'duchaExt': {
        boxMesh(root, W, 4.5, D, f.frontColor ? matMain : matWhite, 0, 2.25, 0);
        boxMesh(root, Math.min(50, W * 0.5), 0.6, 5, matChrome, 0, 4.6, -hd + 14);
        break;
      }
      case 'columnaDucha': {
        boxMesh(root, 2.5, fH * 0.85, 2.5, matChrome, 0, fH * 0.5, -hd + 3);
        boxMesh(root, 22, 4, 8, matChrome, 0, fH * 0.52, -hd + 6);
        addMesh(root, new THREE.CylinderGeometry(13, 13, 2, 20), matChrome, 0, fH - 4, 2);
        boxMesh(root, 2.5, 2.5, D * 0.75, matChrome, 0, fH - 2, -hd * 0.2);
        break;
      }
      case 'lavabo': case 'lavabo2': {
        boxMesh(root, W, 14, D, matWhite, 0, fH - 7, 0);
        const taps = f.kind === 'lavabo2' ? [-W * 0.25, W * 0.25] : [0];
        taps.forEach((tx) => {
          boxMesh(root, 3, 12, 3, matChrome, tx, fH + 6, -hd + 8);
          boxMesh(root, 3, 2.5, 10, matChrome, tx, fH + 11, -hd + 12);
        });
        break;
      }
      case 'banera': case 'baneraExenta': {
        boxMesh(root, W, fH, D, matWhite, 0, fH / 2, 0);
        boxMesh(root, W - 14, 3, D - 14, makeMat('#bae6fd', 'liso', { roughness: 0.1 }), 0, fH - 6, 0);
        boxMesh(root, 3.5, 16, 10, matChrome, 0, fH + 7, -hd + 7);
        break;
      }
      case 'espejoLed': {
        const ledLive = night && isElemLive();
        const ledFrameMat = ledLive
          ? new THREE.MeshBasicMaterial({ color: tempInfo.num })
          : makeMat('#fef9c3', 'liso', { roughness: 0.25 });
        boxMesh(root, W + 4, fH + 4, 1.4, ledFrameMat, 0, fH / 2, -1.2, { cast: false });
        boxMesh(root, W - 2, fH - 2, 2.2, makeMat(ledLive ? '#f1f5f9' : '#e2e8f0', 'liso', { roughness: 0.04, metalness: 0.9 }), 0, fH / 2, 0.4, { cast: false });
        if (ledLive) {
          const stripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
          boxMesh(root, W - 5, 1.8, 0.5, stripMat, 0, fH - 3.5, 1.65, { cast: false });
          boxMesh(root, W - 5, 1.8, 0.5, stripMat, 0, 3.5, 1.65, { cast: false });
          boxMesh(root, 1.8, fH - 7, 0.5, stripMat, -hw + 3.5, fH / 2, 1.65, { cast: false });
          boxMesh(root, 1.8, fH - 7, 0.5, stripMat, hw - 3.5, fH / 2, 1.65, { cast: false });
          const halo = makeGlowSprite(Math.max(110, W * 2.1), Math.max(110, fH * 2.1), tempInfo.num, 0.74);
          halo.position.set(0, fH / 2, 3);
          root.add(halo);
        }
        break;
      }
      case 'fregadero': {
        boxMesh(root, W, fH - 3, D - 2, matMain, 0, (fH - 3) / 2, -1);
        boxMesh(root, W + 1, 3, D + 2, makeMat('#f8fafc', 'marmol'), 0, fH - 1.5, 1);
        boxMesh(root, W * 0.68, 2, D * 0.62, matChrome, 0, fH + 0.3, 2);
        boxMesh(root, 2.5, 24, 2.5, matChrome, 0, fH + 12, -hd + 10);
        boxMesh(root, 2.5, 2.5, 15, matChrome, 0, fH + 23, -hd + 16);
        break;
      }
      case 'placa': {
        boxMesh(root, W, fH - 3, D - 2, matMain, 0, (fH - 3) / 2, -1);
        boxMesh(root, W + 1, 3, D + 2, makeMat('#f8fafc', 'marmol'), 0, fH - 1.5, 1);
        boxMesh(root, W * 0.86, 1.2, D * 0.8, makeMat('#0f172a', 'liso', { roughness: 0.12, metalness: 0.35 }), 0, fH + 0.4, 1);
        break;
      }
      case 'nevera': {
        boxMesh(root, W, fH, D - 2, matChrome, 0, fH / 2, -1);
        const topPiv = new THREE.Group(), botPiv = new THREE.Group();
        topPiv.position.set(-hw + 1, fH * 0.68, hd);
        botPiv.position.set(-hw + 1, fH * 0.2, hd);
        boxMesh(topPiv, W - 2, fH * 0.58, 2.5, f.frontColor ? matMain : matChrome, (W - 2) / 2, 0, 0);
        boxMesh(botPiv, W - 2, fH * 0.36, 2.5, f.frontColor ? matMain : matChrome, (W - 2) / 2, 0, 0);
        root.add(topPiv); root.add(botPiv);
        animTargets.push((st3) => { const a = (st3.animKitchen || 0) * 1.2; topPiv.rotation.y = a; botPiv.rotation.y = a * 0.7; });
        break;
      }
      case 'alfombra': {
        boxMesh(root, W, 1.2, D, matMain, 0, 0.8, 0, { cast: false });
        break;
      }
      case 'piscina': {
        boxMesh(root, W + 24, 6, D + 24, makeMat('#e2e8f0', 'piedra'), 0, 3, 0);
        boxMesh(root, W, 5, D, makeMat('#38bdf8', 'liso', { roughness: 0.08, metalness: 0.15 }), 0, 3.8, 0);
        break;
      }
      default: {
        boxMesh(root, W, fH, D, matMain, 0, fH / 2, 0);
        if (['encimera', 'muebleBajo', 'muebleCajon'].includes(f.kind)) {
          boxMesh(root, W + 2, 3, D + 2, makeMat('#f8fafc', 'marmol', { roughness: 0.22 }), 0, fH + 1.5, 0);
        }
        if (['muebleBajo', 'muebleAlto', 'horno', 'microondas', 'despensa', 'lavavajillas'].includes(f.kind)) {
          const piv = new THREE.Group();
          piv.position.set(-hw + 1, fH / 2, hd + 0.2);
          boxMesh(piv, Math.min(W - 2, 60), fH - 4, 2, matMain, Math.min(W - 2, 60) / 2, 0, 0);
          boxMesh(piv, 1.5, 18, 2.2, matDark, Math.min(W - 2, 60) - 5, 0, 1.8);
          root.add(piv);
          animTargets.push((st3) => { piv.rotation.y = (st3.animKitchen || 0) * 1.2; });
        }
      }
    }

    tagPick(root);
    return { group: root };
  }

  /* ---------- Construcción completa de la escena 3D (sin reconstruir al animar wallCut) ---------- */
  function buildScene(list, state3d, helpers) {
    const { wlen, clamp: clp, polyArea, SYMBOLS, SYM_GROUPS, DUCT_KINDS, Obra } = helpers;
    const night = !!state3d.nightMode;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(night ? '#090f1d' : '#eaf0f8');

    const animTargets = [];
    const scalableRoot = new THREE.Group(); // escala en Y según wallCut en modo Maqueta (0 ms por fotograma)
    scene.add(scalableRoot);

    const hemi = new THREE.HemisphereLight(night ? 0x3b4d6b : 0xffffff, night ? 0x090f1d : 0xcbd5e1, night ? 0.24 : 0.96);
    hemi.position.set(0, 800, 0);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(night ? 0x93c5fd : 0xfffaf0, night ? 0.10 : 1.12);
    sun.position.set(520, 980, 640);
    sun.castShadow = true;
    const smap = isTouchDevice() ? 1024 : 1536;
    sun.shadow.mapSize.set(smap, smap);
    sun.shadow.camera.near = 100;
    sun.shadow.camera.far = 3500;
    const dCam = 1400;
    sun.shadow.camera.left = -dCam; sun.shadow.camera.right = dCam;
    sun.shadow.camera.top = dCam; sun.shadow.camera.bottom = -dCam;
    sun.shadow.bias = -0.0006;
    scene.add(sun);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, night ? 0.06 : 0.38);
    fillLight.position.set(-600, 500, -450);
    scene.add(fillLight);

    if (!state3d._noBaseEnv) {
      const groundMat = new THREE.MeshStandardMaterial({ color: night ? 0x1e293b : 0xdde5ef, roughness: 0.95, metalness: 0 });
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.6;
      ground.receiveShadow = true;
      scene.add(ground);

      const gridHelper = new THREE.GridHelper(4000, 40, night ? 0x334155 : 0xc5d1e0, night ? 0x1e293b : 0xd5dfec);
      gridHelper.position.y = -0.3;
      scene.add(gridHelper);
    }

    // 1. Suelos de habitaciones (con limpieza de vértices consecutivos duplicados)
    const rooms = list.filter((e) => e.type === 'room' && Array.isArray(e.points) && e.points.length >= 3)
      .slice()
      .sort((a, b) => polyArea(b.points) - polyArea(a.points));
    rooms.forEach((r, idx) => {
      try {
        const cleanPts = r.points.filter((p, i, arr) => {
          const prev = arr[(i + arr.length - 1) % arr.length];
          return Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.5;
        });
        if (cleanPts.length < 3) return;
        const sh = new THREE.Shape();
        cleanPts.forEach(([x, y], i) => { if (i === 0) sh.moveTo(x, -y); else sh.lineTo(x, -y); });
        sh.closePath();
        const geom = new THREE.ShapeGeometry(sh);
        const uv = geom.attributes.uv;
        if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 120, uv.getY(i) / 120);
        const rMat = makeMat(r.color || '#f3ead8', r.floorTexture || 'liso', {
          repX: 120, repY: 120,
          polygonOffset: true, polygonOffsetFactor: -1 - idx, polygonOffsetUnits: -1,
        });
        const rMesh = new THREE.Mesh(geom, rMat);
        rMesh.rotation.x = -Math.PI / 2;
        rMesh.position.y = 0.2 + idx * 0.15;
        rMesh.receiveShadow = true;
        scene.add(rMesh);
      } catch (_) {}
    });

    // 2. Muros y carpinterías en 3D
    const opsByWall = new Map();
    list.filter((e) => e.type === 'door' || e.type === 'window').forEach((o) => {
      if (!opsByWall.has(o.wallId)) opsByWall.set(o.wallId, []);
      opsByWall.get(o.wallId).push(o);
    });

    const matCapTop = makeMat('#475569', 'liso', { roughness: 0.85 });
    const matSkirt = makeMat('#f8fafc', 'liso', { roughness: 0.4 });
    const matFrameWood = makeMat('#7c583c', 'madera', { roughness: 0.45 });
    const matDoorWood = makeMat('#c49060', 'madera', { roughness: 0.42 });
    const matDoorSec = makeMat('#7c2d12', 'madera', { roughness: 0.38 });
    const matAlum = makeMat('#334155', 'liso', { roughness: 0.32, metalness: 0.55 });
    const matChrome = makeMat('#cbd5e1', 'liso', { roughness: 0.18, metalness: 0.82 });
    const matWinGlass = makeMat('#7dd3fc', 'liso', { roughness: 0.06, metalness: 0.18, transparent: true, opacity: 0.32 });

    const selBoxTarget = { box: null };
    const wallCapMeshes = [];

    list.filter((e) => e.type === 'wall').forEach((w) => {
      if (w.status === 'demoler' && state3d.hideDemo) return;
      const L = wlen(w); if (L < 1) return;
      const wh = w.height || 250;
      const thick = w.thick || 15;
      const angleY = -Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
      const isDemo = w.status === 'demoler';
      const baseWallCol = w.status === 'nuevo' ? '#fed7aa' : isDemo ? '#fef08a' : (w.wallColor || '#f1f5f9');
      const wMat = makeMat(baseWallCol, w.wallTexture || 'liso', {
        repX: 140, repY: 140,
        transparent: isDemo, opacity: isDemo ? 0.45 : 1,
      });

      const wGrp = new THREE.Group();
      wGrp.position.set(w.x1, 0, w.y1);
      wGrp.rotation.y = angleY;
      scalableRoot.add(wGrp);

      if (!isDemo) {
        boxMesh(wGrp, thick - 0.2, wh - 0.2, thick - 0.2, wMat, 0, (wh - 0.2) / 2, 0, { pickId: w.id, pickPrio: 2 });
        boxMesh(wGrp, thick - 0.2, wh - 0.2, thick - 0.2, wMat, L, (wh - 0.2) / 2, 0, { pickId: w.id, pickPrio: 2 });
      }

      const addWallChunk = (s0, s1, y0, y1, withSkirt = false) => {
        const segL = s1 - s0, segH = y1 - y0;
        if (segL <= 0.5 || segH <= 0.5) return;
        const cx = (s0 + s1) / 2, cy = (y0 + y1) / 2;
        boxMesh(wGrp, segL, segH, thick, wMat, cx, cy, 0, { pickId: w.id, pickPrio: 2 });
        if (Math.abs(y1 - wh) < 0.5 && !isDemo) {
          const cap = boxMesh(wGrp, segL + 0.1, 1.2, thick + 0.2, matCapTop, cx, wh + 0.4, 0, { cast: false, pickId: w.id, pickPrio: 2 });
          if (cap) wallCapMeshes.push(cap);
        }
        if (withSkirt && !isDemo && wh > 18) {
          boxMesh(wGrp, segL, 7.5, thick + 1.4, matSkirt, cx, 3.8, 0, { cast: false, pickId: w.id, pickPrio: 2 });
        }
      };

      const ops = (opsByWall.get(w.id) || []).map((o) => {
        const a = clp(o.t * L - o.width / 2, 0, L);
        const b = clp(o.t * L + o.width / 2, a, L);
        return { o, a, b };
      }).sort((x, y) => x.a - y.a);

      let cur = 0;
      ops.forEach(({ o, a, b }) => {
        if (a - cur > 0.5) addWallChunk(cur, a, 0, wh, true);
        const isWin = o.type === 'window';
        const sill = isWin ? Math.min(wh, o.sill || 90) : 0;
        const zTop = Math.min(wh, isWin ? (o.sill || 90) + (o.height || 120) : (o.height || 210));
        if (sill > 0.5) {
          addWallChunk(a, b, 0, sill, true);
          boxMesh(wGrp, b - a + 2, 2.2, thick + 3, matSkirt, (a + b) / 2, sill, 0, { pickId: o.id, pickPrio: 1 });
        }
        if (wh - zTop > 0.5) addWallChunk(a, b, zTop, wh, false);

        const opW = b - a, opH = zTop - sill;
        if (opW > 3 && opH > 3 && o.kind !== 'hueco') {
          const midS = (a + b) / 2, side = o.side || 1;
          if (o.kind === 'garaje') {
            const gFrameMat = o.frameColor ? makeMat(o.frameColor, 'liso', { roughness: 0.35, metalness: 0.45 }) : matAlum;
            boxMesh(wGrp, 4, opH, thick * 0.9, gFrameMat, a + 2, sill + opH / 2, 0, { pickId: o.id });
            boxMesh(wGrp, 4, opH, thick * 0.9, gFrameMat, b - 2, sill + opH / 2, 0, { pickId: o.id });
            const slats = 5, sh = (opH - 2) / slats;
            const slatMeshes = [];
            for (let k = 0; k < slats; k++) {
              const slatHex = o.doorColor || (k % 2 ? '#64748b' : '#475569');
              const sm = boxMesh(wGrp, opW - 8, sh - 1.2, 4.5, makeMat(slatHex, 'liso', { metalness: 0.38, roughness: 0.35 }), midS, sill + (k + 0.5) * sh, 0, { pickId: o.id });
              slatMeshes.push({ sm, k });
            }
            animTargets.push((st3) => {
              const lift = clp(st3.animGarage || 0, 0, 1);
              slatMeshes.forEach(({ sm, k }) => {
                const baseY = sill + (k + 0.5) * sh;
                const travel = lift * opH * 0.95;
                if (baseY + travel <= zTop - 4) {
                  sm.position.set(midS, baseY + travel, 0);
                  sm.rotation.x = 0;
                } else {
                  const over = (baseY + travel) - (zTop - 4);
                  sm.position.set(midS, zTop - 3, -side * over);
                  sm.rotation.x = Math.PI / 2;
                }
              });
            });
          } else if (isWin || o.kind === 'balconera' || o.kind === 'correderaDoble') {
            const fD = Math.min(8, thick * 0.65);
            const winFHex = o.frameColor || o.doorColor || '';
            const winFMat = winFHex
              ? makeMat(winFHex, WOOD_HEX_SET.has(winFHex.toLowerCase()) ? 'madera' : 'liso', { roughness: 0.32, metalness: 0.38 })
              : matAlum;
            boxMesh(wGrp, 3.5, opH, fD, winFMat, a + 1.8, sill + opH / 2, 0, { pickId: o.id });
            boxMesh(wGrp, 3.5, opH, fD, winFMat, b - 1.8, sill + opH / 2, 0, { pickId: o.id });
            boxMesh(wGrp, opW, 3.5, fD, winFMat, midS, sill + 1.8, 0, { pickId: o.id });
            boxMesh(wGrp, opW, 3.5, fD, winFMat, midS, zTop - 1.8, 0, { pickId: o.id });
            const inW = opW - 7, inH = opH - 7;
            const addSash = (parent, sw, sh2, cx, cy, cz) => {
              const sf = 2.2;
              boxMesh(parent, sf, sh2, 2.6, winFMat, cx - sw / 2 + sf / 2, cy, cz, { pickId: o.id });
              boxMesh(parent, sf, sh2, 2.6, winFMat, cx + sw / 2 - sf / 2, cy, cz, { pickId: o.id });
              boxMesh(parent, Math.max(2, sw - sf * 2), sf, 2.6, winFMat, cx, cy + sh2 / 2 - sf / 2, cz, { pickId: o.id });
              boxMesh(parent, Math.max(2, sw - sf * 2), sf, 2.6, winFMat, cx, cy - sh2 / 2 + sf / 2, cz, { pickId: o.id });
              boxMesh(parent, Math.max(2, sw - sf * 2), Math.max(2, sh2 - sf * 2), 1.6, matWinGlass, cx, cy, cz, { cast: false, pickId: o.id });
            };
            if (o.kind === 'abatible' || o.kind === 'oscilobatiente') {
              const piv = new THREE.Group();
              piv.position.set(a + 3.5, sill + opH / 2, 0);
              addSash(piv, inW, inH, inW / 2, 0, 0);
              wGrp.add(piv);
              animTargets.push((st3) => { piv.rotation.y = -(isWin ? (st3.animWindows || 0) : (st3.animDoors || 0)) * side * 1.1; });
            } else if (o.kind === 'abatible2' || o.kind === 'balconera') {
              const pL = new THREE.Group(), pR = new THREE.Group();
              pL.position.set(a + 3.5, sill + opH / 2, 0);
              pR.position.set(b - 3.5, sill + opH / 2, 0);
              addSash(pL, inW / 2, inH, inW / 4, 0, 0);
              addSash(pR, inW / 2, inH, -inW / 4, 0, 0);
              wGrp.add(pL); wGrp.add(pR);
              animTargets.push((st3) => {
                const ang = (isWin ? (st3.animWindows || 0) : (st3.animDoors || 0)) * side * 1.1;
                pL.rotation.y = -ang; pR.rotation.y = ang;
              });
            } else {
              addSash(wGrp, inW / 2 + 2, inH, midS - inW / 4, sill + opH / 2, -1.2);
              const slGrp = new THREE.Group();
              slGrp.position.set(midS + inW / 4, sill + opH / 2, 1.2);
              addSash(slGrp, inW / 2 + 2, inH, 0, 0, 0);
              wGrp.add(slGrp);
              animTargets.push((st3) => { slGrp.position.x = midS + inW / 4 - (isWin ? (st3.animWindows || 0) : (st3.animDoors || 0)) * (inW * 0.42); });
            }
            if (o.shutter === 'manual' || o.shutter === 'electric') {
              const boxH = Math.min(18, opH * 0.22);
              boxMesh(wGrp, opW, boxH, thick + 1.5, o.shutter === 'electric' ? makeMat('#475569', 'liso') : winFMat, midS, zTop - boxH / 2, 0, { pickId: o.id });
              const curtain = boxMesh(wGrp, opW - 4, opH - boxH, 2, makeMat('#94a3b8', 'madera'), midS, zTop - boxH - 1, -side * (fD / 2 + 1.2), { pickId: o.id });
              if (curtain) {
                curtain.scale.y = 0.01;
                animTargets.push((st3) => {
                  const u = Math.max(0.01, st3.animShutters || 0);
                  curtain.scale.y = u;
                  curtain.position.y = (zTop - boxH) - ((opH - boxH) * u) / 2;
                });
              }
            }
          } else {
            const rawDoorHex = o.doorColor || (o.kind === 'blindada' ? '#7c2d12' : '#c49060');
            const rawFrameHex = o.frameColor || (o.doorColor ? o.doorColor : '#7c583c');
            const dMat = o.doorColor
              ? makeMat(rawDoorHex, WOOD_HEX_SET.has(rawDoorHex.toLowerCase()) ? 'madera' : 'liso', { roughness: 0.34 })
              : (o.kind === 'blindada' ? matDoorSec : matDoorWood);
            const fMat = (o.frameColor || o.doorColor)
              ? makeMat(rawFrameHex, WOOD_HEX_SET.has(rawFrameHex.toLowerCase()) ? 'madera' : 'liso', { roughness: 0.38 })
              : matFrameWood;
            const hMat = makeMat(o.handleColor || '#18181b', 'liso', { roughness: 0.24, metalness: 0.72 });
            const dStyle = o.doorStyle || 'lisa';

            // Cerco y tapajuntas en ambas caras del muro
            boxMesh(wGrp, 3.8, opH, thick + 2.6, fMat, a + 1.9, sill + opH / 2, 0, { pickId: o.id });
            boxMesh(wGrp, 3.8, opH, thick + 2.6, fMat, b - 1.9, sill + opH / 2, 0, { pickId: o.id });
            boxMesh(wGrp, opW + 3, 3.8, thick + 2.6, fMat, midS, zTop - 1.9, 0, { pickId: o.id });

            const populateDoorLeaf3D = (parent, lw, lh, cx, handleDir) => {
              if (dStyle === 'cristal') {
                boxMesh(parent, lw, lh, 1.8, matWinGlass, cx, 0, 0, { cast: false, pickId: o.id });
                boxMesh(parent, Math.min(10, lw * 0.2), 4, 3.2, hMat, cx - handleDir * (lw / 2 - 6), lh / 2 - 4, 0, { pickId: o.id });
                boxMesh(parent, Math.min(10, lw * 0.2), 4, 3.2, hMat, cx - handleDir * (lw / 2 - 6), -lh / 2 + 4, 0, { pickId: o.id });
              } else if (dStyle === 'vidriera') {
                const stW = Math.min(11, lw * 0.22), rlH = Math.min(18, lh * 0.12);
                boxMesh(parent, stW, lh, 4.2, dMat, cx - lw / 2 + stW / 2, 0, 0, { pickId: o.id });
                boxMesh(parent, stW, lh, 4.2, dMat, cx + lw / 2 - stW / 2, 0, 0, { pickId: o.id });
                boxMesh(parent, Math.max(4, lw - stW * 2), rlH, 4.2, dMat, cx, lh / 2 - rlH / 2, 0, { pickId: o.id });
                boxMesh(parent, Math.max(4, lw - stW * 2), rlH + 4, 4.2, dMat, cx, -lh / 2 + (rlH + 4) / 2, 0, { pickId: o.id });
                const gw = Math.max(4, lw - stW * 2), gh = Math.max(8, lh - rlH * 2 - 4);
                boxMesh(parent, gw, gh, 1.6, matWinGlass, cx, 2, 0, { cast: false, pickId: o.id });
                [-gh * 0.18, gh * 0.22].forEach((gy) => boxMesh(parent, gw, 2.0, 2.8, dMat, cx, gy, 0, { pickId: o.id }));
              } else if (dStyle === 'ranurada') {
                boxMesh(parent, lw, lh, 4.2, dMat, cx, 0, 0, { pickId: o.id });
                const grvMat = makeMat('#334155', 'liso', { roughness: 0.55 });
                [-0.32, -0.11, 0.11, 0.32].forEach((u) => boxMesh(parent, Math.max(4, lw - 3), 1.1, 4.6, grvMat, cx, lh * u, 0, { pickId: o.id }));
              } else if (dStyle === 'plafones') {
                boxMesh(parent, lw, lh, 3.8, dMat, cx, 0, 0, { pickId: o.id });
                const pw = Math.max(8, lw - 18);
                boxMesh(parent, pw, lh * 0.36, 4.9, dMat, cx, lh * 0.21, 0, { pickId: o.id });
                boxMesh(parent, pw, lh * 0.32, 4.9, dMat, cx, -lh * 0.23, 0, { pickId: o.id });
              } else {
                boxMesh(parent, lw, lh, 4.2, dMat, cx, 0, 0, { pickId: o.id });
              }
              // Roseta y manilla en ambas caras de la hoja
              const hx = cx + handleDir * Math.max(2, lw / 2 - 7.5);
              const hy = -lh * 0.03;
              boxMesh(parent, 3.6, 3.6, 6.2, hMat, hx, hy, 0, { pickId: o.id });
              [-3.4, 3.4].forEach((hz) => boxMesh(parent, 10.5, 1.6, 1.6, hMat, hx - handleDir * 4.2, hy, hz, { pickId: o.id }));
            };

            const leafW = Math.max(6, opW - 7.6), leafH = Math.max(10, opH - 3.8);
            if (o.kind === 'corredera') {
              const slGrp = new THREE.Group();
              slGrp.position.set(midS, sill + leafH / 2, 0);
              populateDoorLeaf3D(slGrp, leafW, leafH, 0, o.hinge === 'right' ? -1 : 1);
              wGrp.add(slGrp);
              animTargets.push((st3) => { slGrp.position.x = midS + (o.hinge === 'right' ? 1 : -1) * (st3.animDoors || 0) * (leafW * 0.86); });
            } else if (o.kind === 'doble') {
              const pL = new THREE.Group(), pR = new THREE.Group();
              pL.position.set(a + 3.8, sill + leafH / 2, 0);
              pR.position.set(b - 3.8, sill + leafH / 2, 0);
              populateDoorLeaf3D(pL, leafW / 2, leafH, leafW / 4, 1);
              populateDoorLeaf3D(pR, leafW / 2, leafH, -leafW / 4, -1);
              wGrp.add(pL); wGrp.add(pR);
              animTargets.push((st3) => { const ang = (st3.animDoors || 0) * side * 1.32; pL.rotation.y = -ang; pR.rotation.y = ang; });
            } else {
              const isRight = o.hinge === 'right';
              const piv = new THREE.Group();
              piv.position.set(isRight ? b - 3.8 : a + 3.8, sill + leafH / 2, 0);
              const dir = isRight ? -1 : 1;
              populateDoorLeaf3D(piv, leafW, leafH, (leafW / 2) * dir, dir);
              wGrp.add(piv);
              animTargets.push((st3) => { piv.rotation.y = -(st3.animDoors || 0) * side * dir * 1.35; });
            }
          }
        }
        cur = Math.max(cur, b);
      });
      if (L - cur > 0.5) addWallChunk(cur, L, 0, wh, true);

      if (state3d.editable && state3d.sel3dId === w.id) selBoxTarget.box = wGrp;
    });

    // 3. Mobiliario detallado en 3D
    const furnRoot = new THREE.Group();
    scene.add(furnRoot);
    if (state3d.showFurn !== false) {
      list.filter((e) => e.type === 'furn' && e.kind !== 'norte').forEach((f) => {
        const { group } = buildFurniture3D(f, helpers, animTargets, night, list);
        furnRoot.add(group);
        if (state3d.editable && state3d.sel3dId === f.id) selBoxTarget.box = group;
      });
    }

    // 4. Instalaciones, tuberías/cables (techo o suelo, vistos o empotrados), bajantes verticales y empalmes 3D automáticos
    const grpVisible3d = (g) => (g === 'clima' && state3d.showClima) || (g === 'elec' && state3d.showElec) || (g === 'fonta' && state3d.showFonta) || (g === 'domo' && state3d.showDomo);
    const renderedDuctNodes = [];
    list.filter((e) => e.type === 'duct').forEach((d) => {
      if (d.installVis === 'oculto') return;
      const dk = DUCT_KINDS[d.kind] || DUCT_KINDS.impulsion;
      const isVisto = d.installVis === 'visto';
      if (!isVisto && (!grpVisible3d(dk.group) || state3d.showEmpotrado === false)) return;
      if (isVisto && !grpVisible3d(dk.group) && !state3d.showFurn) return;
      const rt = d.route || ((d.height ?? dk.h) <= 35 ? 'suelo' : (d.height ?? dk.h) >= 195 ? 'techo' : 'pared');
      if (rt === 'techo' && state3d.showTecho === false) return;
      if (rt !== 'techo' && state3d.showSuelo === false) return;
      const L = wlen(d); if (L < 1) return;
      const w = Math.max(3.5, d.width || dk.w);
      const zCenter = rt === 'suelo' ? Math.max(w / 2 + 0.8, d.height ?? 5) : rt === 'techo' ? Math.max(195, d.height ?? 242) : (d.height ?? 110);
      const grp = new THREE.Group();
      grp.position.set(d.x1, zCenter, d.y1);
      grp.rotation.y = -Math.atan2(d.y2 - d.y1, d.x2 - d.x1);
      const dMat = makeMat(dk.color, 'liso', {
        roughness: isVisto ? 0.3 : 0.45,
        metalness: isVisto ? 0.35 : 0.15,
        transparent: !isVisto,
        opacity: isVisto ? 1 : 0.65,
      });
      if (w <= 12) {
        const rPipe = Math.max(1.8, w / 2);
        const cyl = new THREE.CylinderGeometry(rPipe, rPipe, L, 14);
        cyl.rotateZ(Math.PI / 2);
        addMesh(grp, cyl, dMat, L / 2, 0, 0, isVisto, true, d.id, 1);
        const joint = new THREE.SphereGeometry(rPipe * 1.15, 10, 10);
        addMesh(grp, joint, dMat, 0, 0, 0, false, false, d.id, 1);
        addMesh(grp, joint, dMat, L, 0, 0, false, false, d.id, 1);
      } else {
        const hD = Math.min(24, Math.max(12, w * 0.58));
        boxMesh(grp, L, hD, w, dMat, L / 2, 0, 0, { cast: isVisto, pickId: d.id, pickPrio: 1 });
      }
      if (rt === 'suelo') scene.add(grp);
      else scalableRoot.add(grp);
      renderedDuctNodes.push({ x: d.x1, y: d.y1, z: zCenter, w, color: dk.color, isVisto, id: d.id });
      renderedDuctNodes.push({ x: d.x2, y: d.y2, z: zCenter, w, color: dk.color, isVisto, id: d.id });
      if (state3d.editable && state3d.sel3dId === d.id) selBoxTarget.box = grp;
    });

    // Tramos verticales automáticos cuando dos conductos/tuberías coinciden en (X, Y) a distinta altura (ej. suelo -> techo)
    for (let i = 0; i < renderedDuctNodes.length; i++) {
      for (let j = i + 1; j < renderedDuctNodes.length; j++) {
        const a = renderedDuctNodes[i], b = renderedDuctNodes[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < 6 && Math.abs(a.z - b.z) > 20) {
          const zMin = Math.min(a.z, b.z), zMax = Math.max(a.z, b.z), vH = zMax - zMin;
          const rV = Math.max(2, Math.min(a.w, b.w, 12) / 2);
          const vMat = makeMat(a.color, 'liso', { roughness: 0.35, metalness: 0.25, transparent: !(a.isVisto || b.isVisto), opacity: (a.isVisto || b.isVisto) ? 1 : 0.7 });
          addMesh(scalableRoot, new THREE.CylinderGeometry(rV, rV, vH, 14), vMat, (a.x + b.x) / 2, zMin + vH / 2, (a.y + b.y) / 2, false, true, a.id, 1);
        }
      }
    }

    const mechColors = helpers.MECH_COLORS || DEF_MECH_COLORS;
    const lTemps = helpers.LIGHT_TEMPS || DEF_LIGHT_TEMPS;
    const activeWalls = list.filter((e) => e.type === 'wall' && !(e.status === 'demoler' && state3d.hideDemo));

    // Proyección exacta a la cara real del muro más cercano (para enrasar interruptores, enchufes y apliques al milímetro)
    const mountOnNearestWall = (x, y, fallbackDeg = 0, surfOffset = 0.2) => {
      let best = null, bestD = Infinity;
      for (let i = 0; i < activeWalls.length; i++) {
        const w = activeWalls[i], Lw = wlen(w);
        if (Lw < 1) continue;
        const t = clp(((x - w.x1) * (w.x2 - w.x1) + (y - w.y1) * (w.y2 - w.y1)) / (Lw * Lw), 0, 1);
        const qx = w.x1 + (w.x2 - w.x1) * t, qy = w.y1 + (w.y2 - w.y1) * t;
        const dAxis = Math.hypot(x - qx, y - qy);
        const halfT = (w.thick || 15) / 2;
        if (dAxis < halfT + 26 && dAxis < bestD) {
          const nx = -(w.y2 - w.y1) / Lw, ny = (w.x2 - w.x1) / Lw;
          const sd = ((x - qx) * nx + (y - qy) * ny) >= 0 ? 1 : -1;
          const outX = nx * sd, outY = ny * sd;
          bestD = dAxis;
          best = {
            px: qx + outX * (halfT + surfOffset),
            py: qy + outY * (halfT + surfOffset),
            rotY: Math.PI / 2 - Math.atan2(outY, outX),
          };
        }
      }
      if (best) return best;
      const rad = ((fallbackDeg || 0) * Math.PI) / 180;
      return { px: x, py: y, rotY: Math.PI / 2 - rad };
    };

    list.filter((e) => e.type === 'sym').forEach((y) => {
      if (y.installVis === 'oculto') return;
      const d = SYMBOLS[y.kind] || SYMBOLS.enchufe;
      const col = SYM_GROUPS[d.group].color;
      const isVisto = y.installVis === 'visto';
      // Bajantes verticales (suelo a techo 0..250 cm con abrazaderas e injertos) y arquetas de suelo
      if (d.riser) {
        if (!isVisto && !grpVisible3d(d.group) && !state3d.editable) return;
        const rRad = y.kind.startsWith('bajante') ? 5.8 : y.kind === 'montanteClima' ? 9 : 4.2;
        const rH = 252;
        const rMat = makeMat(col, 'liso', { roughness: 0.32, metalness: 0.28, transparent: !isVisto && !grpVisible3d(d.group), opacity: (!isVisto && !grpVisible3d(d.group)) ? 0.45 : 0.92 });
        const grp = new THREE.Group();
        grp.position.set(y.x, 0, y.y);
        addMesh(grp, new THREE.CylinderGeometry(rRad, rRad, rH, 18), rMat, 0, rH / 2, 0, true, true, y.id, 1);
        const clampMat = makeMat('#334155', 'liso', { roughness: 0.4, metalness: 0.6 });
        [6, 125, 242].forEach((cy) => addMesh(grp, new THREE.CylinderGeometry(rRad + 1.2, rRad + 1.2, 3, 16), clampMat, 0, cy, 0, false, false, y.id, 1));
        scalableRoot.add(grp);
        if (state3d.editable && state3d.sel3dId === y.id) selBoxTarget.box = grp;
        return;
      }
      if (d.manhole) {
        if (!isVisto && !grpVisible3d(d.group) && !state3d.editable) return;
        const grp = new THREE.Group();
        grp.position.set(y.x, 0, y.y);
        boxMesh(grp, 28, 5, 28, makeMat('#475569', 'liso', { metalness: 0.45, roughness: 0.35 }), 0, 2.5, 0, { pickId: y.id });
        boxMesh(grp, 22, 5.4, 22, makeMat(col, 'liso', { roughness: 0.4 }), 0, 2.6, 0, { pickId: y.id });
        scene.add(grp);
        if (state3d.editable && state3d.sel3dId === y.id) selBoxTarget.box = grp;
        return;
      }

      const isLightSym = ['luz', 'foco', 'tiraLed', 'aplique'].includes(y.kind);
      const isSwMech = ['interruptor', 'conmutador', 'persiana'].includes(y.kind);
      const isSockMech = ['enchufe', 'enchufe2', 'enchufeEnc', 'enchufeUsb', 'tv', 'red'].includes(y.kind);
      const isPanelMech = ['timbre', 'termostato', 'termostatoZona', 'videoportero', 'mandoCentral', 'domotica'].includes(y.kind);
      const isWallMech3D = isSwMech || isSockMech || isPanelMech;
      const rt = y.route || ((y.height ?? d.h ?? 110) >= 195 ? 'techo' : 'suelo');
      const routeOk = (rt === 'techo' ? state3d.showTecho !== false : state3d.showSuelo !== false);
      const visOk = y.installVis === 'empotrado' ? state3d.showEmpotrado !== false : true;
      const showArchDetail = state3d.showFurn !== false || state3d.camMode === 'fp' || night;

      if (isWallMech3D && ((showArchDetail && y.installVis !== 'empotrado') || (grpVisible3d(d.group) && routeOk && visOk))) {
        const zMech = Math.max(18, y.height ?? d.h ?? (isSockMech ? 30 : 110));
        const wp = mountOnNearestWall(y.x, y.y, y.angle || 0, 0.18);
        const mechGrp = new THREE.Group();
        mechGrp.position.set(wp.px, zMech, wp.py);
        mechGrp.rotation.y = wp.rotY;

        const mKey = y.mechColor || 'blanco';
        const mHex = y.mechCustomHex || mechColors[mKey]?.hex || '#f8fafc';
        const isGlass = mKey === 'cristal' || y.mechMode === 'tactil';
        const isMetal = mKey === 'aluminio' || mKey === 'champagne';
        const frameMat = makeMat(mHex, 'liso', { roughness: isGlass ? 0.08 : isMetal ? 0.25 : 0.34, metalness: isMetal ? 0.72 : isGlass ? 0.32 : 0.06 });
        const keyMat = makeMat(mHex, 'liso', { roughness: isGlass ? 0.1 : 0.26, metalness: isMetal ? 0.65 : 0.08 });
        const pinMat = makeMat('#0f172a', 'liso', { roughness: 0.38, metalness: 0.45 });

        if (isPanelMech) {
          if (y.kind === 'videoportero' || y.kind === 'domotica') {
            boxMesh(mechGrp, 18, 12, 1.4, frameMat, 0, 0, 0.7, { cast: false, pickId: y.id });
            boxMesh(mechGrp, 14, 9, 0.5, makeMat('#090d16', 'liso', { roughness: 0.1, metalness: 0.4 }), 0, 0.3, 1.45, { cast: false, pickId: y.id });
            boxMesh(mechGrp, 6, 0.7, 0.6, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0, -4.6, 1.48, { cast: false, pickId: y.id });
          } else if (y.kind === 'timbre') {
            boxMesh(mechGrp, 8.4, 8.4, 1.0, frameMat, 0, 0, 0.5, { cast: false, pickId: y.id });
            boxMesh(mechGrp, 3.2, 5.2, 0.7, keyMat, 0, 0, 1.05, { cast: false, pickId: y.id });
          } else {
            boxMesh(mechGrp, 10.2, 10.2, 1.3, frameMat, 0, 0, 0.65, { cast: false, pickId: y.id });
            boxMesh(mechGrp, 7.0, 7.0, 0.5, makeMat('#0f172a', 'liso', { roughness: 0.12 }), 0, 0, 1.32, { cast: false, pickId: y.id });
            boxMesh(mechGrp, 3.6, 1.2, 0.55, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), 0, 0.4, 1.36, { cast: false, pickId: y.id });
          }
        } else {
          const rawGangs = helpers.num ? helpers.num(y.gangs, y.kind === 'enchufe2' ? 2 : 1) : (y.gangs || (y.kind === 'enchufe2' ? 2 : 1));
          const gangs = clp(Math.round(rawGangs || 1), 1, 4);
          const pitch = 7.1;
          const totW = gangs * pitch + 1.5;
          // Marco exterior biselado multi-elemento
          boxMesh(mechGrp, totW, 8.6, 0.85, frameMat, 0, 0, 0.42, { cast: false, pickId: y.id });
          boxMesh(mechGrp, totW - 1.2, 7.4, 0.95, pinMat, 0, 0, 0.48, { cast: false, pickId: y.id });

          for (let g = 0; g < gangs; g++) {
            const gx = -((gangs - 1) * pitch) / 2 + g * pitch;
            if (isSwMech) {
              const mode = y.mechMode || (y.kind === 'persiana' ? 'tecla2' : 'tecla1');
              const swOn = y.switchOn !== false;
              if (mode === 'regulable') {
                boxMesh(mechGrp, 5.6, 5.6, 0.55, keyMat, gx, 0, 0.9, { cast: false, pickId: y.id });
                const knob = new THREE.CylinderGeometry(2.05, 2.2, 1.45, 22);
                knob.rotateX(Math.PI / 2);
                addMesh(mechGrp, knob, frameMat, gx, 0, 1.45, false, false, y.id, 1);
                boxMesh(mechGrp, 0.45, 1.2, 0.4, new THREE.MeshBasicMaterial({ color: swOn ? 0xfbbf24 : 0x64748b }), gx, 1.1, 2.1, { cast: false, pickId: y.id });
              } else if (mode === 'tactil') {
                boxMesh(mechGrp, 5.8, 5.8, 0.55, makeMat('#0f172a', 'liso', { roughness: 0.06, metalness: 0.45 }), gx, 0, 0.95, { cast: false, pickId: y.id });
                const ring = new THREE.TorusGeometry(1.35, 0.24, 8, 22);
                addMesh(mechGrp, ring, new THREE.MeshBasicMaterial({ color: swOn ? 0x38bdf8 : 0xf59e0b }), gx, 0, 1.26, false, false, y.id, 1);
              } else if (mode === 'palanca') {
                boxMesh(mechGrp, 5.6, 5.6, 0.55, keyMat, gx, 0, 0.9, { cast: false, pickId: y.id });
                const nut = new THREE.CylinderGeometry(0.85, 0.95, 0.6, 14);
                nut.rotateX(Math.PI / 2);
                addMesh(mechGrp, nut, matChrome, gx, 0, 1.2, false, false, y.id, 1);
                const levGrp = new THREE.Group();
                levGrp.position.set(gx, 0, 1.25);
                levGrp.rotation.x = swOn ? -0.45 : 0.45;
                const lev = new THREE.CylinderGeometry(0.32, 0.48, 2.3, 10);
                lev.rotateX(Math.PI / 2);
                addMesh(levGrp, lev, matChrome, 0, 0, 1.0, false, false, y.id, 1);
                mechGrp.add(levGrp);
              } else {
                const nKeys = mode === 'tecla3' ? 3 : mode === 'tecla2' ? 2 : 1;
                const gap = 0.3;
                const kw = (5.6 - (nKeys - 1) * gap) / nKeys;
                for (let k = 0; k < nKeys; k++) {
                  const kx = gx - 2.8 + kw / 2 + k * (kw + gap);
                  const rkGrp = new THREE.Group();
                  rkGrp.position.set(kx, 0, 0.95);
                  rkGrp.rotation.x = swOn ? -0.09 : 0.09;
                  boxMesh(rkGrp, kw, 5.6, 0.75, keyMat, 0, 0, 0.2, { cast: false, pickId: y.id });
                  mechGrp.add(rkGrp);
                }
                if (night || y.kind === 'persiana') {
                  boxMesh(mechGrp, 1.5, 0.45, 0.35, new THREE.MeshBasicMaterial({ color: swOn ? 0x10b981 : 0xf59e0b }), gx, -2.1, 1.52, { cast: false, pickId: y.id });
                }
              }
            } else {
              // Enchufes Schuko, USB-C, Multimedia TV+RJ45 y Estancos IP44
              const sType = y.socketType || (y.kind === 'enchufeUsb' ? 'usb' : (y.kind === 'tv' || y.kind === 'red') ? 'multimedia' : 'schuko');
              boxMesh(mechGrp, 5.6, 5.6, 0.55, keyMat, gx, 0, 0.92, { cast: false, pickId: y.id });
              if (sType === 'estanco') {
                boxMesh(mechGrp, 5.8, 5.9, 0.85, frameMat, gx, -0.1, 1.38, { cast: false, pickId: y.id });
                boxMesh(mechGrp, 5.9, 0.8, 1.0, pinMat, gx, 2.6, 1.38, { cast: false, pickId: y.id });
              } else if (sType === 'multimedia' && (y.kind === 'tv' || (g === 1 && gangs >= 2))) {
                const coax = new THREE.CylinderGeometry(0.85, 0.85, 0.75, 16);
                coax.rotateX(Math.PI / 2);
                addMesh(mechGrp, coax, matChrome, gx, 0, 1.25, false, false, y.id, 1);
                const coaxHole = new THREE.CylinderGeometry(0.28, 0.28, 0.85, 10);
                coaxHole.rotateX(Math.PI / 2);
                addMesh(mechGrp, coaxHole, pinMat, gx, 0, 1.28, false, false, y.id, 1);
              } else if (sType === 'multimedia' && (y.kind === 'red' || g >= 2)) {
                [-1.1, 1.1].forEach((rx) => boxMesh(mechGrp, 1.45, 1.35, 0.45, pinMat, gx + rx, -0.3, 1.15, { cast: false, pickId: y.id }));
              } else {
                const wy = sType === 'usb' ? 0.55 : 0;
                const wRad = sType === 'usb' ? 1.82 : 2.1;
                const rim = new THREE.CylinderGeometry(wRad, wRad, 0.45, 22);
                rim.rotateX(Math.PI / 2);
                addMesh(mechGrp, rim, pinMat, gx, wy, 1.05, false, false, y.id, 1);
                const well = new THREE.CylinderGeometry(wRad - 0.22, wRad - 0.22, 0.52, 22);
                well.rotateX(Math.PI / 2);
                addMesh(mechGrp, well, keyMat, gx, wy, 1.08, false, false, y.id, 1);
                [-0.85, 0.85].forEach((px2) => {
                  const ph = new THREE.CylinderGeometry(0.28, 0.28, 0.62, 10);
                  ph.rotateX(Math.PI / 2);
                  addMesh(mechGrp, ph, pinMat, gx + px2, wy, 1.12, false, false, y.id, 1);
                });
                [-wRad + 0.25, wRad - 0.25].forEach((gy) => boxMesh(mechGrp, 0.45, 0.3, 0.65, matChrome, gx, wy + gy, 1.15, { cast: false, pickId: y.id }));
                if (sType === 'usb') {
                  [-0.9, 0.9].forEach((ux) => boxMesh(mechGrp, 0.95, 0.34, 0.55, pinMat, gx + ux, -1.9, 1.12, { cast: false, pickId: y.id }));
                }
              }
            }
          }
        }
        scalableRoot.add(mechGrp);
        if (state3d.editable && state3d.sel3dId === y.id) selBoxTarget.box = mechGrp;
      } else if (!isLightSym && !isWallMech3D && grpVisible3d(d.group) && routeOk && visOk) {
        const sz = y.kind === 'maqInt' ? [80, 26, 50] : y.kind === 'maqExt' ? [85, 65, 35] : y.kind === 'aire' ? [86, 28, 22] : y.kind === 'radiador' ? [80, 58, 10] : y.kind === 'cuadro' ? [42, 28, 9] : (y.kind === 'rejImp' || y.kind === 'rejRet') ? [45, 14, 16] : [14, 14, 14];
        const zTop = Math.max(sz[1], y.height ?? d.h);
        const grp = new THREE.Group();
        if (d.wall) {
          const wp = mountOnNearestWall(y.x, y.y, y.angle || 0, sz[2] / 2 + 0.2);
          grp.position.set(wp.px, zTop - sz[1] / 2, wp.py);
          grp.rotation.y = wp.rotY;
        } else {
          grp.position.set(y.x, zTop - sz[1] / 2, y.y);
          grp.rotation.y = -((y.angle || 0) * Math.PI) / 180;
        }
        boxMesh(grp, sz[0], sz[1], sz[2], makeMat(y.kind === 'aire' || y.kind === 'radiador' || y.kind === 'cuadro' ? '#f8fafc' : col, 'liso', { roughness: 0.32 }), 0, 0, 0, { pickId: y.id });
        if (rt === 'suelo' && zTop <= 40) scene.add(grp);
        else scalableRoot.add(grp);
        if (state3d.editable && state3d.sel3dId === y.id) selBoxTarget.box = grp;
      }

      if (isLightSym && (showArchDetail || (grpVisible3d(d.group) && routeOk && visOk))) {
        const checkLv = Obra && (Obra.isElementLive ? Obra.isElementLive(y, list) : Obra.isCircuitLive(Obra.inferCircuitId(y)));
        const live = night && (!Obra || checkLv);
        const ltInfo = lTemps[String(y.lightTemp || (y.kind === 'tiraLed' ? '2700' : '3000'))] || lTemps['3000'] || DEF_LIGHT_TEMPS['3000'];
        const housingHex = y.mechCustomHex || mechColors[y.mechColor || 'blanco']?.hex || '#f8fafc';
        const bodyMat = makeMat(housingHex, 'liso', { roughness: 0.28, metalness: 0.45 });
        const emitMat = live
          ? new THREE.MeshBasicMaterial({ color: ltInfo.num })
          : makeMat(night ? '#475569' : '#fefce8', 'liso', { roughness: 0.3 });
        const fStyle = (!y.lightStyle || y.lightStyle === 'auto')
          ? (y.kind === 'foco' ? 'downlight' : y.kind === 'tiraLed' ? 'lineal' : y.kind === 'aplique' ? 'updown' : 'plafon')
          : y.lightStyle;

        const lGrp = new THREE.Group();
        if (y.kind === 'aplique' || fStyle === 'updown') {
          const zA = Math.max(40, y.height ?? d.h ?? 180);
          const wp = mountOnNearestWall(y.x, y.y, y.angle || 0, 0.2);
          lGrp.position.set(wp.px, zA, wp.py);
          lGrp.rotation.y = wp.rotY;
          if (fStyle === 'esfera') {
            boxMesh(lGrp, 8, 8, 1.5, bodyMat, 0, 0, 0.75, { cast: false, pickId: y.id });
            addMesh(lGrp, new THREE.SphereGeometry(8.5, 18, 18), emitMat, 0, 0, 9.5, false, false, y.id, 1);
          } else {
            boxMesh(lGrp, 16, 10.5, 7.5, bodyMat, 0, 0, 3.8, { cast: false, pickId: y.id });
            boxMesh(lGrp, 13.5, 1.2, 5.5, emitMat, 0, 5.1, 4.0, { cast: false, pickId: y.id });
            boxMesh(lGrp, 13.5, 1.2, 5.5, emitMat, 0, -5.1, 4.0, { cast: false, pickId: y.id });
          }
          if (live) {
            const halo = makeGlowSprite(96, 115, ltInfo.num, 0.82);
            halo.position.set(0, 0, 7);
            lGrp.add(halo);
          }
        } else {
          const zL = Math.max(40, Math.min(249, (y.height ?? d.h ?? 248) - 2));
          lGrp.position.set(y.x, zL, y.y);
          lGrp.rotation.y = -((y.angle || 0) * Math.PI) / 180;

          if (fStyle === 'lineal') {
            boxMesh(lGrp, 92, 2.4, 4.2, bodyMat, 0, 0.8, 0, { cast: false, pickId: y.id });
            boxMesh(lGrp, 90, 1.8, 3.2, emitMat, 0, -0.6, 0, { cast: false, pickId: y.id });
            if (live) {
              const halo = makeGlowSprite(155, 85, ltInfo.num, 0.8);
              halo.position.set(0, -4, 0);
              lGrp.add(halo);
            }
          } else if (fStyle === 'downlight') {
            addMesh(lGrp, new THREE.CylinderGeometry(6.8, 6.8, 1.8, 20), bodyMat, 0, 0.8, 0, false, false, y.id, 1);
            addMesh(lGrp, new THREE.CylinderGeometry(4.8, 4.8, 1.5, 20), emitMat, 0, -0.2, 0, false, false, y.id, 1);
            if (live) {
              const halo = makeGlowSprite(78, 78, ltInfo.num, 0.82);
              halo.position.set(0, -4, 0);
              lGrp.add(halo);
            }
          } else if (fStyle === 'cilindro') {
            addMesh(lGrp, new THREE.CylinderGeometry(5.5, 5.5, 13, 20), bodyMat, 0, -4.5, 0, true, false, y.id, 1);
            addMesh(lGrp, new THREE.CylinderGeometry(4.6, 4.6, 1.4, 20), emitMat, 0, -11.1, 0, false, false, y.id, 1);
            if (live) {
              const halo = makeGlowSprite(86, 86, ltInfo.num, 0.84);
              halo.position.set(0, -14, 0);
              lGrp.add(halo);
            }
          } else if (fStyle === 'dobleFoco') {
            boxMesh(lGrp, 22, 3.2, 12, bodyMat, 0, 0.4, 0, { cast: false, pickId: y.id });
            [-5.2, 5.2].forEach((fx) => {
              addMesh(lGrp, new THREE.CylinderGeometry(3.8, 3.8, 1.6, 16), emitMat, fx, -0.9, 0, false, false, y.id, 1);
            });
            if (live) {
              const halo = makeGlowSprite(96, 82, ltInfo.num, 0.84);
              halo.position.set(0, -4.5, 0);
              lGrp.add(halo);
            }
          } else if (fStyle === 'colgante') {
            addMesh(lGrp, new THREE.CylinderGeometry(5.5, 5.5, 2.2, 16), bodyMat, 0, 0.8, 0, false, false, y.id, 1);
            addMesh(lGrp, new THREE.CylinderGeometry(0.4, 0.4, 42, 8), makeMat('#18181b', 'liso'), 0, -20, 0, false, false, y.id, 1);
            addMesh(lGrp, new THREE.CylinderGeometry(4.5, 10.5, 16, 20), bodyMat, 0, -48, 0, true, false, y.id, 1);
            addMesh(lGrp, new THREE.CylinderGeometry(9.6, 9.6, 1.6, 20), emitMat, 0, -56, 0, false, false, y.id, 1);
            if (live) {
              const halo = makeGlowSprite(105, 105, ltInfo.num, 0.85);
              halo.position.set(0, -59, 0);
              lGrp.add(halo);
            }
          } else if (fStyle === 'esfera') {
            addMesh(lGrp, new THREE.CylinderGeometry(6, 6, 2.4, 18), bodyMat, 0, 0.8, 0, false, false, y.id, 1);
            addMesh(lGrp, new THREE.SphereGeometry(10, 20, 20), emitMat, 0, -9, 0, false, false, y.id, 1);
            if (live) {
              const halo = makeGlowSprite(115, 115, ltInfo.num, 0.85);
              halo.position.set(0, -10, 0);
              lGrp.add(halo);
            }
          } else {
            addMesh(lGrp, new THREE.CylinderGeometry(14.5, 14.5, 3.4, 24), bodyMat, 0, 1.2, 0, false, false, y.id, 1);
            addMesh(lGrp, new THREE.CylinderGeometry(13, 12, 2.6, 24), emitMat, 0, -0.9, 0, false, false, y.id, 1);
            if (live) {
              const halo = makeGlowSprite(125, 125, ltInfo.num, 0.85);
              halo.position.set(0, -5, 0);
              lGrp.add(halo);
            }
          }
        }
        scalableRoot.add(lGrp);
        if (state3d.editable && state3d.sel3dId === y.id) selBoxTarget.box = lGrp;
      }
    });

    // Chinchetas 3D de fotos de obra / rozas (clicables al pasear en 3D)
    list.filter((e) => e.type === 'pin' && (e.photo || e.diaryId)).forEach((p) => {
      const pGrp = new THREE.Group();
      pGrp.position.set(p.x, 135, p.y);
      const pinMat = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
      addMesh(pGrp, new THREE.SphereGeometry(7.5, 14, 14), pinMat, 0, 0, 0, false, false, p.id, 2);
      addMesh(pGrp, new THREE.CylinderGeometry(1.4, 1.4, 24, 8), makeMat('#e2e8f0', 'liso'), 0, -14, 0, false, false, p.id, 2);
      scalableRoot.add(pGrp);
    });

    // Luces puntuales reales en modo noche (incluye puntos de luz Y lámparas decorativas / espejos LED / vitrinas, agrupadas <=16 para 60fps en iPad)
    if (night) {
      const rawLights = [];
      list.filter((e) => e.type === 'sym' && e.installVis !== 'oculto' && ['luz', 'foco', 'tiraLed', 'aplique'].includes(e.kind)).forEach((y) => {
        const checkLv = Obra && (Obra.isElementLive ? Obra.isElementLive(y, list) : Obra.isCircuitLive(Obra.inferCircuitId(y)));
        if (Obra && !checkLv) return;
        const d = SYMBOLS[y.kind] || SYMBOLS.luz;
        const ltInfo = lTemps[String(y.lightTemp || (y.kind === 'tiraLed' ? '2700' : '3000'))] || lTemps['3000'] || DEF_LIGHT_TEMPS['3000'];
        const zL = Math.max(40, (y.height ?? d.h ?? 245) - (y.lightStyle === 'colgante' ? 58 : 12));
        const power = y.kind === 'foco' ? 12 : y.kind === 'aplique' ? 13 : y.kind === 'tiraLed' ? 15 : 18;
        rawLights.push({ x: y.x, y: y.y, z: zL, power, color: ltInfo.num });
      });
      if (state3d.showFurn !== false) {
        const lightFurnKinds = helpers.LIGHT_FURN_SET || new Set(['espejoLed', 'lamparaColgante', 'lamparaGlobo', 'lamparaArana', 'ventiladorTecho', 'carrilMagnetico', 'lamparaPie', 'lamparaArco', 'lamparaSobremesa', 'balizaSuelo', 'armarioVitrina']);
        list.filter((e) => e.type === 'furn' && lightFurnKinds.has(e.kind)).forEach((f) => {
          if (f.kind === 'armarioVitrina' && f.innerLed === false) return;
          const checkLv = Obra && (Obra.isElementLive ? Obra.isElementLive(f, list) : Obra.isCircuitLive(Obra.inferCircuitId(f)));
          if (Obra && !checkLv) return;
          const stf = helpers.furn3DStyle ? helpers.furn3DStyle(f.kind) : { h: 75, z0: 0 };
          const fH = f.h3d || stf.h || 75;
          const fZ0 = f.z0 ?? stf.z0 ?? 0;
          const ltInfo = lTemps[String(f.lightTemp || '2700')] || lTemps['2700'] || DEF_LIGHT_TEMPS['2700'];
          const zEmit = Math.max(25, fZ0 + (['lamparaColgante', 'lamparaGlobo', 'lamparaArana', 'ventiladorTecho', 'carrilMagnetico'].includes(f.kind) ? fH * 0.25 : fH * 0.72));
          const power = ['lamparaSobremesa', 'balizaSuelo', 'armarioVitrina'].includes(f.kind) ? 10 : 15;
          rawLights.push({ x: f.x, y: f.y, z: zEmit, power, color: ltInfo.num });
        });
      }
      // Si hay más de 14 emisores en una misma planta, agrupar los muy cercanos (< 85 cm) para no superar el límite de uniformes WebGL en iPad
      const emitters = [];
      rawLights.forEach((lt) => {
        const near = rawLights.length > 14 ? emitters.find((e) => Math.hypot(e.x - lt.x, e.y - lt.y) < 85 && Math.abs(e.z - lt.z) < 50) : null;
        if (near) {
          near.x = (near.x * near.n + lt.x) / (near.n + 1);
          near.y = (near.y * near.n + lt.y) / (near.n + 1);
          near.power = Math.min(30, near.power + lt.power * 0.55);
          near.n++;
        } else emitters.push(Object.assign({ n: 1 }, lt));
      });
      emitters.slice(0, 16).forEach((em) => {
        const pl = new THREE.PointLight(em.color, em.power, 580, 0.35);
        pl.position.set(em.x, em.z, em.y);
        scalableRoot.add(pl);
      });
    }

    // Aplicar wallCut dinámicamente en cada fotograma sin reconstruir mallas (60 FPS garantizados)
    animTargets.push((st3) => {
      const fp = st3.camMode === 'fp';
      const hf = fp ? 1 : clp(st3.wallCut ?? 0.85, 0.05, 1);
      scalableRoot.scale.y = hf;
      furnRoot.scale.y = fp ? 1 : Math.max(0.45, hf);
      const showCaps = !fp && hf < 0.98;
      for (let i = 0; i < wallCapMeshes.length; i++) wallCapMeshes[i].visible = showCaps;
    });

    let boxHelper = null;
    if (selBoxTarget.box) {
      boxHelper = new THREE.BoxHelper(selBoxTarget.box, 0xf97316);
      scene.add(boxHelper);
      animTargets.push(() => { if (boxHelper) boxHelper.update(); });
    }

    return { scene, animTargets };
  }

  function disposeScene(scene) {
    if (!scene) return;
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }

  function buildMultiFloorScene(plans, state3d, helpers) {
    const night = !!state3d.nightMode;
    const stepY = state3d.multiFloor === 'exploded' ? 430 : 265;
    const masterScene = new THREE.Scene();
    masterScene.background = new THREE.Color(night ? '#090f1d' : '#eaf0f8');
    const animTargets = [];
    const floorLabels = [];

    const hemi = new THREE.HemisphereLight(night ? 0x3b4d6b : 0xffffff, night ? 0x090f1d : 0xcbd5e1, night ? 0.26 : 0.96);
    hemi.position.set(0, 1400, 0);
    masterScene.add(hemi);

    const sun = new THREE.DirectionalLight(night ? 0x93c5fd : 0xfffaf0, night ? 0.12 : 1.12);
    sun.position.set(620, 1500, 760);
    sun.castShadow = true;
    const smap = isTouchDevice() ? 1024 : 1536;
    sun.shadow.mapSize.set(smap, smap);
    sun.shadow.camera.near = 100; sun.shadow.camera.far = 5000;
    const dCam = 1800;
    sun.shadow.camera.left = -dCam; sun.shadow.camera.right = dCam;
    sun.shadow.camera.top = dCam; sun.shadow.camera.bottom = -dCam;
    sun.shadow.bias = -0.0006;
    masterScene.add(sun);

    const groundMat = new THREE.MeshStandardMaterial({ color: night ? 0x1e293b : 0xdde5ef, roughness: 0.95, metalness: 0 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.8;
    ground.receiveShadow = true;
    masterScene.add(ground);

    const gridHelper = new THREE.GridHelper(4000, 40, night ? 0x334155 : 0xc5d1e0, night ? 0x1e293b : 0xd5dfec);
    gridHelper.position.y = -0.4;
    masterScene.add(gridHelper);

    const riserByFloor = [];
    plans.forEach((p, idx) => {
      const yOff = idx * stepY;
      const subState = Object.assign({}, state3d, { _noBaseEnv: true });
      const sub = buildScene(p.elements || [], subState, helpers);
      const grp = new THREE.Group();
      grp.position.set(0, yOff, 0);
      // Mover solo geometría y luces puntuales de cada planta (evitar duplicar soles direccionales)
      [...sub.scene.children].forEach((ch) => {
        if (ch.isDirectionalLight || ch.isHemisphereLight) return;
        sub.scene.remove(ch);
        grp.add(ch);
      });
      // Forjado fino semitransparente bajo plantas superiores (dejando libre el hueco de escalera)
      const fb = helpers.bbox(p.elements || []);
      if (idx > 0 && fb) {
        const slabMat = makeMat(night ? '#334155' : '#cbd5e1', 'liso', { roughness: 0.85, transparent: true, opacity: state3d.multiFloor === 'exploded' ? 0.55 : 0.88 });
        boxMesh(grp, Math.max(80, fb.x2 - fb.x1 + 20), 12, Math.max(80, fb.y2 - fb.y1 + 20), slabMat, (fb.x1 + fb.x2) / 2, -6.5, (fb.y1 + fb.y2) / 2, { cast: false, receive: true });
      }
      if (fb) floorLabels.push({ name: p.name, x: fb.x1 - 25, y: (fb.y1 + fb.y2) / 2, z: yOff + 40 });
      masterScene.add(grp);
      sub.animTargets.forEach((fn) => animTargets.push(fn));

      const risers = [];
      (p.elements || []).forEach((e) => {
        if (e.type === 'sym' && helpers.SYMBOLS[e.kind]?.riser) risers.push({ x: e.x, y: e.y, color: helpers.SYM_GROUPS[helpers.SYMBOLS[e.kind].group].color });
        else if (e.type === 'furn' && e.kind === 'bajante') risers.push({ x: e.x, y: e.y, color: '#0284c7' });
      });
      riserByFloor.push({ yOff, risers });
    });

    // Conectar visualmente en vertical las bajantes/montantes que coinciden entre plantas en modo desplegado o apilado
    for (let i = 0; i < riserByFloor.length - 1; i++) {
      const low = riserByFloor[i], high = riserByFloor[i + 1];
      low.risers.forEach((r1) => {
        const match = high.risers.find((r2) => Math.hypot(r1.x - r2.x, r1.y - r2.y) < 35);
        if (match) {
          const hSpan = (high.yOff - low.yOff);
          const pMat = makeMat(r1.color, 'liso', { roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.72 });
          addMesh(masterScene, new THREE.CylinderGeometry(5, 5, hSpan, 14), pMat, (r1.x + match.x) / 2, low.yOff + hSpan / 2, (r1.y + match.y) / 2, false, false);
        }
      });
    }

    return { scene: masterScene, animTargets, floorLabels, floorCount: plans.length, stepY };
  }

  function makeSceneKey(list, state3d, helpers) {
    const mf = state3d.multiFloor && state3d.multiFloor !== 'single' && state3d.camMode !== 'fp' ? state3d.multiFloor : 'single';
    const plansSig = mf !== 'single'
      ? (helpers?.S?.()?.plans || []).filter((p) => p.scope !== 'exterior' && (p.elements || []).length > 0).map((p) => [p.id, p.name, p.elements])
      : list;
    const cirKey = state3d.nightMode ? JSON.stringify(helpers?.S?.()?.electrical || {}) : '';
    return JSON.stringify([
      mf,
      plansSig,
      state3d.camMode === 'fp' ? 'fp' : 'orb',
      !!state3d.hideDemo, !!state3d.showFurn, !!state3d.showClima, !!state3d.showElec, !!state3d.showFonta, !!state3d.showDomo,
      state3d.showTecho !== false, state3d.showSuelo !== false, state3d.showEmpotrado !== false,
      !!state3d.nightMode, state3d.editable ? (state3d.sel3dId || '') : '', cirKey,
    ]);
  }

  /* ---------- Render principal hacia cualquier <canvas> 2D + Overlays nítidos ---------- */
  function render(canvas, state3d, targetPlan, helpers) {
    if (!canvas) return false;
    const W = canvas.width, H = canvas.height;
    if (!W || !H) return false;
    const ctx = canvas.getContext('2d');
    if (!window.THREE) {
      if (ctx) {
        ctx.fillStyle = '#eaf0f8'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#334155'; ctx.font = '600 14px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Cargando motor 3D…', W / 2, H / 2);
      }
      return false;
    }

    let renderer;
    try { renderer = ensureRenderer(W, H); } catch (err) {
      if (ctx) {
        ctx.fillStyle = '#eaf0f8'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#dc2626'; ctx.font = '600 14px Inter, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('WebGL no disponible en este navegador', W / 2, H / 2);
      }
      return false;
    }

    const list = targetPlan.elements || [];
    const { bbox, centroid, clamp: clp, S } = helpers;
    const isFP = state3d.camMode === 'fp';
    const mfMode = !isFP && state3d.multiFloor && state3d.multiFloor !== 'single' ? state3d.multiFloor : 'single';
    const mfPlans = mfMode !== 'single' && S
      ? (S().plans || []).filter((p) => p.scope !== 'exterior' && (p.elements || []).length > 0)
      : [];
    const allElemsForBbox = mfPlans.length > 1 ? mfPlans.flatMap((p) => p.elements || []) : list;
    const b = bbox(allElemsForBbox) || { x1: 0, y1: 0, x2: 800, y2: 600 };
    const cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2;
    const totalH = mfPlans.length > 1 ? (mfPlans.length - 1) * (mfMode === 'exploded' ? 430 : 265) + 250 : 250;
    const span = Math.max(b.x2 - b.x1, b.y2 - b.y1, totalH * 1.15, 260);

    let st = canvasStates.get(canvas);
    if (!st) {
      st = { key: '', scene: null, animTargets: [], floorLabels: [], camera: new THREE.PerspectiveCamera(58, W / H, 6, 14000) };
      canvasStates.set(canvas, st);
    }
    const newKey = makeSceneKey(list, state3d, helpers);
    if (st.key !== newKey || !st.scene) {
      disposeScene(st.scene);
      const built = mfPlans.length > 1 ? buildMultiFloorScene(mfPlans, state3d, helpers) : buildScene(list, state3d, helpers);
      st.scene = built.scene;
      st.animTargets = built.animTargets;
      st.floorLabels = built.floorLabels || [];
      st.key = newKey;
    }

    st.animTargets.forEach((fn) => fn(state3d));

    const cam = st.camera;
    cam.aspect = W / H;
    if (isFP) {
      cam.fov = clp(68 / clp(state3d.zoom || 1, 0.7, 1.5), 45, 82);
      cam.near = 6; cam.far = 6500;
      const fx = state3d.fpX ?? cx, fy = state3d.fpY ?? cy, fz = state3d.eyeZ ?? 170;
      const yr = ((state3d.fpYaw ?? 0) * Math.PI) / 180;
      const pr = ((state3d.fpPitch ?? -3) * Math.PI) / 180;
      cam.position.set(fx, fz, fy);
      cam.up.set(0, 1, 0);
      cam.lookAt(
        fx + Math.cos(yr) * Math.cos(pr) * 200,
        fz + Math.sin(pr) * 200,
        fy + Math.sin(yr) * Math.cos(pr) * 200
      );
    } else {
      cam.fov = 42;
      cam.near = 15; cam.far = 16000;
      const yaw = ((state3d.yaw ?? -35) * Math.PI) / 180;
      const pitch = (clp(state3d.pitch ?? 42, 12, 88) * Math.PI) / 180;
      const dist = (span * 1.38) / clp(state3d.zoom || 1, 0.45, 2.6);
      const targetY = mfPlans.length > 1 ? (totalH * 0.42) : (55 * (state3d.wallCut ?? 0.85));
      const horiz = Math.cos(pitch) * dist;
      cam.position.set(
        cx - Math.sin(yaw) * horiz,
        targetY + Math.sin(pitch) * dist,
        cy + Math.cos(yaw) * horiz
      );
      cam.up.set(0, 1, 0);
      cam.lookAt(cx, mfPlans.length > 1 ? targetY * 0.85 : targetY * 0.6, cy);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    renderer.toneMappingExposure = state3d.nightMode ? 1.18 : 1.05;
    renderer.render(st.scene, cam);

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(renderer.domElement, 0, 0, W, H);

    const proj2D = (wx, wy, wz) => {
      const v = new THREE.Vector3(wx, wz, wy).project(cam);
      if (v.z > 1 || v.z < -1) return null;
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
    };

    if (!isFP && st.floorLabels && st.floorLabels.length > 1) {
      ctx.font = '800 12.5px Inter, sans-serif';
      ctx.textAlign = 'center';
      st.floorLabels.forEach((fl) => {
        const p = proj2D(fl.x, fl.y, fl.z);
        if (!p) return;
        const w = ctx.measureText(fl.name).width + 18;
        ctx.fillStyle = 'rgba(15,23,42,0.86)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(p.x - w / 2, p.y - 12, w, 23, 6) : ctx.rect(p.x - w / 2, p.y - 12, w, 23);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(fl.name, p.x, p.y + 3.5);
      });
    } else if (!isFP) {
      ctx.font = '700 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      list.filter((e) => e.type === 'room' && e.points.length >= 3 && e.name).forEach((r) => {
        const c = centroid(r.points);
        const p = proj2D(c.x, c.y, 12);
        if (!p) return;
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.strokeText(r.name, p.x, p.y);
        ctx.fillStyle = '#0f172a';
        ctx.fillText(r.name, p.x, p.y);
      });
    }

    if (state3d.showNotes) {
      ctx.font = '600 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      const hFactor = isFP ? 1 : (state3d.wallCut ?? 0.85);
      list.filter((e) => e.type === 'text' || e.type === 'pin').forEach((e) => {
        const txt = e.type === 'text' ? e.text : (e.label || (e.taskId ? (S().tasks.find((t) => t.id === e.taskId)?.title || 'Pin') : 'Incidencia'));
        if (!txt) return;
        const p = proj2D(e.x, e.y, e.type === 'pin' ? 140 * hFactor : 20);
        if (!p) return;
        const w = ctx.measureText(txt).width + 16;
        ctx.fillStyle = e.type === 'pin' ? 'rgba(239,68,68,0.92)' : 'rgba(15,23,42,0.84)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(p.x - w / 2, p.y - 12, w, 22, 6) : ctx.rect(p.x - w / 2, p.y - 12, w, 22);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(txt, p.x, p.y + 3);
      });
    }

    if (isFP) {
      const mw = 124, mh = 94, mx0 = 12, my0 = 12, pad = 9;
      const bw = Math.max(100, b.x2 - b.x1), bh = Math.max(100, b.y2 - b.y1);
      const ms = Math.min((mw - pad * 2) / bw, (mh - pad * 2) / bh);
      const ox = mx0 + (mw - bw * ms) / 2 - b.x1 * ms, oy = my0 + (mh - bh * ms) / 2 - b.y1 * ms;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeStyle = 'rgba(15,23,42,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(mx0, my0, mw, mh, 10) : ctx.rect(mx0, my0, mw, mh);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
      list.filter((e) => e.type === 'wall' && !(e.status === 'demoler' && state3d.hideDemo)).forEach((w) => {
        ctx.beginPath(); ctx.moveTo(ox + w.x1 * ms, oy + w.y1 * ms); ctx.lineTo(ox + w.x2 * ms, oy + w.y2 * ms); ctx.stroke();
      });
      const fpX = state3d.fpX ?? cx, fpY = state3d.fpY ?? cy, fpYr = ((state3d.fpYaw ?? 0) * Math.PI) / 180;
      const px0 = ox + fpX * ms, py0 = oy + fpY * ms;
      ctx.fillStyle = 'rgba(249,115,22,0.24)';
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.arc(px0, py0, 19, fpYr - 0.55, fpYr + 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath(); ctx.arc(px0, py0, 4, 0, Math.PI * 2); ctx.fill();
    }

    if (state3d.showLegend) {
      const items = [
        ['#f1f5f9', 'Muro existente'],
        ['#fed7aa', 'Muro nuevo'],
        ['#7dd3fc', 'Ventanas / cristal'],
        ['#c49060', 'Puertas'],
        ['#64748b', 'Puerta garaje'],
      ];
      if (!state3d.hideDemo) items.push(['#fef08a', 'A demoler']);
      if (state3d.showClima) items.push(['#06b6d4', 'AA / Conductos']);
      if (state3d.showElec) items.push(['#f59e0b', 'Iluminación / Elec.']);
      if (state3d.showFonta) items.push(['#0284c7', 'Fontanería / Agua']);
      if (state3d.showDomo) items.push(['#8b5cf6', 'Domótica']);
      const lh = 20, pad = 12, bw = 185, bh = items.length * lh + pad * 2 + 16;
      const x0 = isFP ? (W - bw - 14) : 14, y0 = isFP ? 14 : (H - bh - 14);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = 'rgba(15,23,42,0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x0, y0, bw, bh, 10) : ctx.rect(x0, y0, bw, bh);
      ctx.fill(); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.font = '800 11px Inter, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText('LEYENDA', x0 + pad, y0 + pad + 9);
      ctx.font = '600 11.5px Inter, sans-serif';
      items.forEach(([col, lbl], i) => {
        const yy = y0 + pad + 26 + i * lh;
        ctx.fillStyle = col;
        ctx.fillRect(x0 + pad, yy - 9, 12, 12);
        ctx.strokeStyle = 'rgba(15,23,42,0.25)';
        ctx.strokeRect(x0 + pad, yy - 9, 12, 12);
        ctx.fillStyle = '#334155';
        ctx.fillText(lbl, x0 + pad + 18, yy + 1);
      });
    }

    return true;
  }

  function pick(canvas, clientX, clientY) {
    const st = canvasStates.get(canvas);
    if (!st || !st.scene || !st.camera || !window.THREE) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ndc, st.camera);
    const hits = rc.intersectObjects(st.scene.children, true);
    for (const h of hits) {
      if (h.object?.visible && h.object?.userData?.pickId) {
        return { id: h.object.userData.pickId, point: { x: h.point.x, y: h.point.z, z: h.point.y }, dist: h.distance };
      }
    }
    return null;
  }

  function screenToFloor(canvas, clientX, clientY, elevationY = 0) {
    const st = canvasStates.get(canvas);
    if (!st || !st.camera || !window.THREE) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ndc, st.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -elevationY);
    const target = new THREE.Vector3();
    if (!rc.ray.intersectPlane(plane, target)) return null;
    return { x: target.x, y: target.z };
  }

  return { render, pick, screenToFloor, _buildScene: buildScene };
})();
