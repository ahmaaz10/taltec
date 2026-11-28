/* Taltec — Three.js scenes: animated hero backdrop, 3D card, currency globe.

   Any element with data-scene="aurora|card|globe" gets a scene. Three.js is
   loaded from the CDN through the import map in each page's <head>, with a
   dynamic import() so this file stays a classic script and the site keeps
   working when index.html is opened straight from disk.

   Every scene has a CSS fallback already on the page. If WebGL or the CDN is
   unavailable the fallback simply stays. Scenes render only while they are on
   screen and the tab is visible, and stop animating on their own when the
   visitor asks for reduced motion. */
(function () {
  'use strict';

  var hosts = document.querySelectorAll('[data-scene]');
  if (!hosts.length) return;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isPhone = window.matchMedia('(max-width: 767.98px)').matches;

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) {
      return false;
    }
  }

  if (!hasWebGL() || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;

  function token(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  /* ---- Shared stage: renderer, sizing, and an on-demand render loop ---- */

  function makeStage(THREE, host, opts) {
    opts = opts || {};
    var renderer = new THREE.WebGLRenderer({
      antialias: opts.antialias !== false,
      alpha: true,
      powerPreference: 'low-power'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr || (isPhone ? 1.5 : 2)));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    var stage = {
      renderer: renderer,
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(opts.fov || 30, 1, 0.1, 100),
      visible: false,
      update: null,   // function (dt, time) -> return false when nothing is moving
      onResize: null
    };

    var raf = 0;
    var last = 0;

    function active() {
      return stage.visible && !document.hidden;
    }

    function frame(now) {
      raf = 0;
      if (!last) last = now;
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      var keepGoing = stage.update ? stage.update(dt, now / 1000) : false;
      renderer.render(stage.scene, stage.camera);
      if (keepGoing !== false && active()) request();
    }

    function request() {
      if (!raf) raf = window.requestAnimationFrame(frame);
    }

    stage.invalidate = function () {
      if (active()) request();
    };

    function resize() {
      var w = host.clientWidth;
      var h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      stage.camera.aspect = w / h;
      if (stage.onResize) stage.onResize(w, h);
      stage.camera.updateProjectionMatrix();
      stage.invalidate();
    }

    new ResizeObserver(resize).observe(host);
    new IntersectionObserver(function (entries) {
      stage.visible = entries[0].isIntersecting;
      if (stage.visible) { last = 0; request(); }
    }, { rootMargin: '80px' }).observe(host);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { last = 0; stage.invalidate(); }
    });
    document.addEventListener('taltec:themechange', function () {
      if (stage.onTheme) stage.onTheme();
      stage.invalidate();
    });

    stage.resize = resize;
    return stage;
  }

  // Spring: can be re-targeted at any moment because it always continues from
  // the live value and velocity. Damping 1 (the default) settles without
  // overshoot; lower values add follow-through.
  function Spring(value, stiffness, damping) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.k = stiffness;
    this.c = 2 * Math.sqrt(stiffness) * (damping === undefined ? 1 : damping);
  }
  Spring.prototype.step = function (dt) {
    var a = (this.target - this.value) * this.k - this.velocity * this.c;
    this.velocity += a * dt;
    this.value += this.velocity * dt;
  };
  Spring.prototype.resting = function () {
    return Math.abs(this.target - this.value) < 0.0005 && Math.abs(this.velocity) < 0.0005;
  };

  var builders = {};

  /* ---- Aurora: slow blue-violet light behind the page header ----------- */

  builders.aurora = function (THREE, host) {
    var stage = makeStage(THREE, host, { antialias: false, maxDpr: 1 });
    var uniforms = {
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uGain: { value: 0.6 },
      uA: { value: new THREE.Color(0x3f5bff) },
      uB: { value: new THREE.Color(0xa05cff) }
    };

    var material = new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = vec4(position.xy, 0.0, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'precision highp float;',
        'varying vec2 vUv;',
        'uniform float uTime;',
        'uniform float uAspect;',
        'uniform float uGain;',
        'uniform vec3 uA;',
        'uniform vec3 uB;',
        'void main() {',
        '  vec2 p = vec2(vUv.x * uAspect, vUv.y);',
        '  float t = uTime * 0.07;',
        '  vec2 q = p;',
        '  q += 0.34 * vec2(sin(q.y * 1.7 + t * 3.0), cos(q.x * 1.3 - t * 2.0));',
        '  q += 0.21 * vec2(sin(q.y * 3.1 - t * 4.0), cos(q.x * 2.7 + t * 3.0));',
        '  float a = 0.5 + 0.5 * sin(q.x * 2.1 + q.y * 1.4 + t * 5.0);',
        '  float b = 0.5 + 0.5 * cos(q.x * 1.1 - q.y * 2.5 - t * 4.0);',
        '  float glow = smoothstep(0.1, 0.95, a * b + 0.3 * b);',
        '  float fade = smoothstep(0.0, 0.8, vUv.y);',
        '  gl_FragColor = vec4(mix(uA, uB, a), glow * fade * uGain);',
        '}'
      ].join('\n')
    });

    var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    stage.scene.add(quad);

    stage.onResize = function (w, h) { uniforms.uAspect.value = w / h; };
    stage.onTheme = function () {
      uniforms.uGain.value = parseFloat(token('--aurora-gain')) || 0.5;
    };
    stage.update = function (dt) {
      uniforms.uTime.value += dt;
      return !reduceMotion;
    };

    uniforms.uTime.value = 40; // start mid-flow rather than from a flat frame
    stage.onTheme();
    stage.resize();
    var hero = host.closest('.page-hero');
    if (hero) hero.classList.add('is-live');
  };

  /* ---- Card: tilt, drag to spin, flip, reveal, freeze, colours ---------- */

  var CARD_SKINS = {
    violet: { front: ['#3653ff', '#6a58ff', '#a558ff'], back: ['#2a2f6e', '#4a3a9c'], edge: 0xc9cdf5 },
    midnight: { front: ['#0c0d18', '#1a1c36', '#3a3190'], back: ['#0a0b14', '#1c1d38'], edge: 0x6f76b8 },
    graphite: { front: ['#2a2d38', '#454959', '#6c7189'], back: ['#22252e', '#3a3e4c'], edge: 0xd7dae6 }
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function paintFrost(ctx, W, H) {
    ctx.fillStyle = 'rgba(214, 226, 246, 0.58)';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    for (var n = -4; n < 14; n++) {
      ctx.beginPath();
      ctx.moveTo(n * 96, H);
      ctx.lineTo(n * 96 + 300, 0);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    roundRect(ctx, W / 2 - 150, H / 2 - 44, 300, 88, 44);
    ctx.fill();
    ctx.fillStyle = '#1d2540';
    ctx.font = '600 38px Onest, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Card frozen', W / 2, H / 2 + 14);
    ctx.textAlign = 'left';
  }

  function paintCardFront(ctx, W, H, data) {
    var skin = CARD_SKINS[data.skin] || CARD_SKINS.violet;
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, skin.front[0]);
    g.addColorStop(0.5, skin.front[1]);
    g.addColorStop(1, skin.front[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Soft light in one corner and three fine rings, like a printed foil pattern
    var glow = ctx.createRadialGradient(W * 0.85, H * 0.1, 0, W * 0.85, H * 0.1, W * 0.6);
    glow.addColorStop(0, 'rgba(255,255,255,0.26)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    [0.42, 0.62, 0.82].forEach(function (r) {
      ctx.beginPath();
      ctx.arc(W * 1.02, H * 1.1, W * r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    // Brand mark (the same hooked "t" as images/taltec-mark.svg) and wordmark
    ctx.save();
    ctx.translate(68 - 8.5 * 3, 76 - 11 * 3);
    ctx.scale(3, 3);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D('M8.5 11h15M16 11v8.2a4.3 4.3 0 0 0 4.3 4.3h2.2'));
    ctx.restore();
    ctx.font = '700 54px Onest, system-ui, sans-serif';
    ctx.fillText('Taltec', 136, 116);

    // Contactless mark
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    [18, 34, 50].forEach(function (r) {
      ctx.beginPath();
      ctx.arc(W - 128, 98, r, -Math.PI / 3.4, Math.PI / 3.4);
      ctx.stroke();
    });

    // Chip
    var chip = ctx.createLinearGradient(68, 220, 180, 300);
    chip.addColorStop(0, '#f4f5ff');
    chip.addColorStop(1, '#b9bfe6');
    ctx.fillStyle = chip;
    roundRect(ctx, 68, 222, 112, 84, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,48,120,0.35)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(68, 252); ctx.lineTo(108, 252);
    ctx.moveTo(68, 278); ctx.lineTo(108, 278);
    ctx.moveTo(140, 252); ctx.lineTo(180, 252);
    ctx.moveTo(140, 278); ctx.lineTo(180, 278);
    ctx.moveTo(108, 222); ctx.lineTo(108, 306);
    ctx.moveTo(140, 222); ctx.lineTo(140, 306);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '500 50px Onest, system-ui, sans-serif';
    var number = data.details ? data.number.replace(/ /g, '   ') : '••••   ••••   ••••   ' + data.last4;
    ctx.fillText(number, 68, 432);

    ctx.font = '400 24px Onest, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Card holder', 68, 512);
    ctx.textAlign = 'right';
    ctx.fillText('Valid thru', W - 68, 512);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = '600 34px Onest, system-ui, sans-serif';
    ctx.fillText(data.holder, 68, 562);
    ctx.textAlign = 'right';
    ctx.fillText(data.expiry, W - 68, 562);
    ctx.textAlign = 'left';

    if (data.frozen) paintFrost(ctx, W, H);
  }

  function paintCardBack(ctx, W, H, data) {
    var skin = CARD_SKINS[data.skin] || CARD_SKINS.violet;
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, skin.back[0]);
    g.addColorStop(1, skin.back[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#05060c';
    ctx.fillRect(0, 78, W, 112);

    ctx.fillStyle = '#eef0fb';
    roundRect(ctx, 68, 250, W - 320, 76, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    roundRect(ctx, W - 232, 250, 164, 76, 10);
    ctx.fill();
    ctx.fillStyle = '#1b1e3a';
    ctx.font = '600 34px Onest, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(data.details ? data.cvv : '•••', W - 150, 300);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '400 24px Onest, system-ui, sans-serif';
    ctx.fillText('Security code', W - 232, 366);
    ctx.fillText('Demo card ending ' + data.last4 + '. It cannot be used for payments.', 68, 470);
    ctx.fillStyle = '#fff';
    ctx.font = '700 44px Onest, system-ui, sans-serif';
    ctx.fillText('Taltec', 68, 566);

    if (data.frozen) paintFrost(ctx, W, H);
  }

  builders.card = function (THREE, host) {
    var stage = makeStage(THREE, host, { fov: 28 });

    function readData() {
      return {
        holder: host.getAttribute('data-holder') || 'Card holder',
        last4: host.getAttribute('data-last4') || '0000',
        expiry: host.getAttribute('data-expiry') || '01/30',
        number: host.getAttribute('data-number') || '0000 0000 0000 0000',
        cvv: host.getAttribute('data-cvv') || '000',
        skin: host.getAttribute('data-skin') || 'violet',
        details: host.getAttribute('data-details') === 'true',
        frozen: host.getAttribute('data-frozen') === 'true'
      };
    }
    var data = readData();

    var W = 3.37, H = 2.125, R = 0.17, D = 0.035;
    var shape = new THREE.Shape();
    var x = -W / 2, y = -H / 2;
    shape.moveTo(x + R, y);
    shape.lineTo(x + W - R, y);
    shape.quadraticCurveTo(x + W, y, x + W, y + R);
    shape.lineTo(x + W, y + H - R);
    shape.quadraticCurveTo(x + W, y + H, x + W - R, y + H);
    shape.lineTo(x + R, y + H);
    shape.quadraticCurveTo(x, y + H, x, y + H - R);
    shape.lineTo(x, y + R);
    shape.quadraticCurveTo(x, y, x + R, y);

    function faceTexture(painter) {
      var canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 646;
      var tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = stage.renderer.capabilities.getMaxAnisotropy();
      tex.paint = function () {
        painter(canvas.getContext('2d'), canvas.width, canvas.height, data);
        tex.needsUpdate = true;
      };
      tex.paint();
      return tex;
    }

    var frontTex = faceTexture(paintCardFront);
    var backTex = faceTexture(paintCardBack);

    var faceGeo = new THREE.ShapeGeometry(shape, 12);
    var uv = faceGeo.attributes.uv;
    for (var i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) / W + 0.5, uv.getY(i) / H + 0.5);
    }

    function faceMaterial(map) {
      return new THREE.MeshPhysicalMaterial({
        map: map,
        roughness: 0.42,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.28
      });
    }

    var card = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: CARD_SKINS[data.skin].edge, roughness: 0.35, metalness: 0.4 });
    var body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, curveSegments: 12 }),
      bodyMat
    );
    body.position.z = -D / 2;
    var front = new THREE.Mesh(faceGeo, faceMaterial(frontTex));
    front.position.z = D / 2 + 0.002;
    var back = new THREE.Mesh(faceGeo, faceMaterial(backTex));
    back.rotation.y = Math.PI;
    back.position.z = -D / 2 - 0.002;

    // Glare: a soft band of light that slides across the face as the card turns
    var glareCanvas = document.createElement('canvas');
    glareCanvas.width = 256;
    glareCanvas.height = 256;
    var gctx = glareCanvas.getContext('2d');
    var band = gctx.createLinearGradient(0, 0, 256, 256);
    band.addColorStop(0.3, 'rgba(255,255,255,0)');
    band.addColorStop(0.47, 'rgba(190,205,255,0.55)');
    band.addColorStop(0.5, 'rgba(255,255,255,0.95)');
    band.addColorStop(0.53, 'rgba(225,190,255,0.55)');
    band.addColorStop(0.7, 'rgba(255,255,255,0)');
    gctx.fillStyle = band;
    gctx.fillRect(0, 0, 256, 256);
    var glareTex = new THREE.CanvasTexture(glareCanvas);
    glareTex.colorSpace = THREE.SRGBColorSpace;
    function glareMesh(z, flipY) {
      var mat = new THREE.MeshBasicMaterial({
        map: glareTex.clone(),
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      mat.map.needsUpdate = true;
      var mesh = new THREE.Mesh(faceGeo, mat);
      mesh.position.z = z;
      if (flipY) mesh.rotation.y = Math.PI;
      return mesh;
    }
    var glareFront = glareMesh(D / 2 + 0.004, false);
    var glareBack = glareMesh(-D / 2 - 0.004, true);

    card.add(body, front, back, glareFront, glareBack);
    stage.scene.add(card);

    stage.scene.add(new THREE.AmbientLight(0xffffff, 2.1));
    var key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-2, 3, 5);
    stage.scene.add(key);
    var sheen = new THREE.DirectionalLight(0xbfc8ff, 1.2);
    sheen.position.set(3, -1, 4);
    stage.scene.add(sheen);

    stage.onResize = function (w, h) {
      var k = 2 * Math.tan((stage.camera.fov * Math.PI / 180) / 2);
      var forHeight = (H * 1.62) / k;
      var forWidth = (W * 1.26) / (k * (w / h));
      stage.camera.position.set(0, 0, Math.max(forHeight, forWidth));
    };

    var tiltX = new Spring(0, 140);
    var tiltY = new Spring(0, 140);
    var spin = new Spring(0, 48, 0.62);  // flips with a little follow-through
    var hovering = false;
    var drag = null;
    var suppressClick = false;
    var lastLift = -1;

    function settle(target) {
      spin.target = target;
      var flipped = Math.abs(Math.round(target / Math.PI)) % 2 === 1;
      host.setAttribute('aria-pressed', flipped ? 'true' : 'false');
      stage.invalidate();
    }

    function turnRate() {
      return Math.PI / (host.clientWidth * 0.62);
    }

    host.addEventListener('pointerdown', function (e) {
      drag = { startX: e.clientX, x: e.clientX, moved: false, samples: [] };
    });

    host.addEventListener('pointermove', function (e) {
      var rect = host.getBoundingClientRect();
      var px = (e.clientX - rect.left) / rect.width - 0.5;
      var py = (e.clientY - rect.top) / rect.height - 0.5;
      sheen.position.set(px * 8, -py * 6, 4);

      if (drag && !drag.moved && Math.abs(e.clientX - drag.startX) > 8) {
        // Past the threshold this is a spin, not a tap: follow the pointer 1:1
        drag.moved = true;
        drag.x = e.clientX;
        try { host.setPointerCapture(e.pointerId); } catch (err) {}
        host.classList.add('is-dragging');
      }

      if (drag && drag.moved) {
        spin.value += (e.clientX - drag.x) * turnRate();
        spin.target = spin.value;
        spin.velocity = 0;
        drag.x = e.clientX;
        drag.samples.push({ x: e.clientX, t: e.timeStamp });
        if (drag.samples.length > 6) drag.samples.shift();
        tiltY.target = 0;
        tiltX.target = py * 0.3;
      } else if (e.pointerType !== 'touch') {
        hovering = true;
        tiltY.target = px * 0.75;
        tiltX.target = py * 0.5;
      }
      stage.invalidate();
    });

    function endDrag(e) {
      if (!drag) return;
      if (drag.moved) {
        // Hand the release velocity to the spring and land on the face the
        // throw is heading for, not simply the nearest one
        var s = drag.samples;
        var velocity = 0;
        if (s.length > 1 && e.timeStamp - s[s.length - 1].t < 90) {
          var elapsed = (s[s.length - 1].t - s[0].t) / 1000;
          if (elapsed > 0.01) velocity = (s[s.length - 1].x - s[0].x) * turnRate() / elapsed;
        }
        velocity = Math.max(-18, Math.min(18, velocity));
        spin.velocity = velocity;
        settle(Math.round((spin.value + velocity * 0.22) / Math.PI) * Math.PI);
        suppressClick = true;
        window.setTimeout(function () { suppressClick = false; }, 0);
        host.classList.remove('is-dragging');
      }
      drag = null;
    }
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', endDrag);

    host.addEventListener('pointerleave', function () {
      hovering = false;
      if (!drag || !drag.moved) {
        tiltX.target = 0;
        tiltY.target = 0;
      }
      stage.invalidate();
    });

    host.addEventListener('click', function () {
      if (suppressClick) return;
      settle(Math.round(spin.target / Math.PI) * Math.PI + Math.PI);
    });

    // Details, freeze and colour are set as data attributes by scripts/app.js
    host.addEventListener('taltec:card', function () {
      data = readData();
      bodyMat.color.set((CARD_SKINS[data.skin] || CARD_SKINS.violet).edge);
      frontTex.paint();
      backTex.paint();
      // A short nudge so the change reads as something happening to the card
      spin.velocity += 2.2;
      stage.invalidate();
    });

    stage.update = function (dt, time) {
      tiltX.step(dt);
      tiltY.step(dt);
      spin.step(dt);

      // 0 when a face is square to the viewer, 1 when the card is edge-on
      var lift = Math.abs(Math.sin(spin.value));
      var floatY = 0, swayY = 0, swayX = 0;
      if (!reduceMotion && !hovering && !drag) {
        swayY = Math.sin(time * 0.9) * 0.11;
        swayX = Math.sin(time * 0.7 + 1.2) * 0.04;
        floatY = Math.sin(time * 1.1) * 0.035;
      }

      // Mid-flip the card comes toward the viewer and leans back, then settles
      card.rotation.set(
        tiltX.value + swayX + 0.06 - lift * 0.22,
        tiltY.value + swayY + spin.value - 0.14,
        -0.035 + lift * 0.07
      );
      card.position.set(0, floatY + lift * 0.1, lift * 0.75);

      var glide = Math.sin(spin.value) * 0.9 + (tiltY.value + swayY) * 1.4;
      glareFront.material.map.offset.set(glide, 0);
      glareBack.material.map.offset.set(-glide, 0);
      var glow = 0.14 + lift * 0.5 + (hovering ? 0.12 : 0);
      glareFront.material.opacity = glow;
      glareBack.material.opacity = glow;

      if (Math.abs(lift - lastLift) > 0.01) {
        lastLift = lift;
        host.style.setProperty('--card-lift', lift.toFixed(2));
      }

      if (reduceMotion) return !(tiltX.resting() && tiltY.resting() && spin.resting());
      return true;
    };

    // The page font may arrive after the first paint: redraw the faces with it
    if (document.fonts && document.fonts.load) {
      Promise.all([
        document.fonts.load('700 58px Onest'),
        document.fonts.load('500 50px Onest'),
        document.fonts.load('400 24px Onest')
      ]).then(function () {
        frontTex.paint();
        backTex.paint();
        stage.invalidate();
      }).catch(function () {});
    }

    stage.resize();
    host.classList.add('is-live');
  };

  /* ---- Globe: dotted continents with payment routes from Tallinn -------- */

  var LAND_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json';
  var HUB = { lat: 59.44, lon: 24.75 }; // Tallinn
  var CITIES = {
    USD: { name: 'New York', lat: 40.71, lon: -74.0 },
    SGD: { name: 'Singapore', lat: 1.35, lon: 103.82 },
    GBP: { name: 'London', lat: 51.51, lon: -0.13 },
    AUD: { name: 'Sydney', lat: -33.87, lon: 151.21 },
    EUR: { name: 'Frankfurt', lat: 50.11, lon: 8.68 }
  };
  // A globe with data-globe-mode="pair" (the exchange page) shows one route
  // between the two currencies chosen in the converter instead of the hub routes.

  // Decode the TopoJSON land outline and rasterise it to a 720x360 mask
  function buildLandMask(topo) {
    var s = topo.transform.scale, t = topo.transform.translate;
    var arcs = topo.arcs.map(function (arc) {
      var ax = 0, ay = 0;
      return arc.map(function (p) {
        ax += p[0];
        ay += p[1];
        return [ax * s[0] + t[0], ay * s[1] + t[1]];
      });
    });

    function ring(indexes) {
      var pts = [];
      indexes.forEach(function (index) {
        var arc = index < 0 ? arcs[~index].slice().reverse() : arcs[index];
        for (var k = pts.length ? 1 : 0; k < arc.length; k++) pts.push(arc[k]);
      });
      return pts;
    }

    var polygons = [];
    (function collect(geometry) {
      if (!geometry) return;
      if (geometry.type === 'GeometryCollection') geometry.geometries.forEach(collect);
      else if (geometry.type === 'Polygon') polygons.push(geometry.arcs);
      else if (geometry.type === 'MultiPolygon') geometry.arcs.forEach(function (p) { polygons.push(p); });
    })(topo.objects.land);

    var canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 360;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    polygons.forEach(function (rings) {
      ctx.beginPath();
      rings.forEach(function (indexes) {
        ring(indexes).forEach(function (p, n) {
          var px = (p[0] + 180) * 2, py = (90 - p[1]) * 2;
          if (n) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        });
        ctx.closePath();
      });
      ctx.fill('evenodd');
    });

    var pixels = ctx.getImageData(0, 0, 720, 360).data;
    return function isLand(lat, lon) {
      var px = Math.min(719, Math.max(0, Math.floor((lon + 180) * 2)));
      var py = Math.min(359, Math.max(0, Math.floor((90 - lat) * 2)));
      return pixels[(py * 720 + px) * 4 + 3] > 127;
    };
  }

  builders.globe = function (THREE, host) {
    var stage = makeStage(THREE, host, { fov: 30 });
    var RADIUS = 1;
    var SEGMENTS = 64;

    function toVector(lat, lon, r) {
      var phi = (90 - lat) * Math.PI / 180;
      var theta = (lon + 180) * Math.PI / 180;
      return new THREE.Vector3(
        -r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
    }

    var globe = new THREE.Group();
    stage.scene.add(globe);

    // Invisible sphere that only writes depth, so dots and routes on the far
    // side are hidden. The shaded sphere itself is drawn in CSS (.globe::before).
    globe.add(new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 0.985, 48, 32),
      new THREE.MeshBasicMaterial({ colorWrite: false })
    ));

    // Dots on an even grid; `test` decides which positions are kept
    function dotPositions(step, test) {
      var out = [];
      for (var lat = -84; lat <= 84; lat += step) {
        var count = Math.max(1, Math.round(360 / step * Math.cos(lat * Math.PI / 180)));
        for (var n = 0; n < count; n++) {
          var lon = -180 + (n + 0.5) * 360 / count;
          if (test && !test(lat, lon)) continue;
          var v = toVector(lat, lon, RADIUS);
          out.push(v.x, v.y, v.z);
        }
      }
      return new THREE.Float32BufferAttribute(out, 3);
    }

    var dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', dotPositions(6));
    var dotMat = new THREE.PointsMaterial({ color: 0x5d6480, size: 0.06, sizeAttenuation: true });
    globe.add(new THREE.Points(dotGeo, dotMat));

    fetch(LAND_URL)
      .then(function (res) { return res.ok ? res.json() : Promise.reject(); })
      .then(function (topo) {
        var isLand = buildLandMask(topo);
        dotGeo.setAttribute('position', dotPositions(isPhone ? 2.6 : 2.1, isLand));
        dotMat.size = 0.045;
        stage.invalidate();
      })
      .catch(function () { /* offline: the even dot grid stays */ });

    // Routes and city markers
    var accent = new THREE.Color(0x6c84ff);
    var markerMat = new THREE.MeshBasicMaterial({ color: accent });
    var pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var markerGeo = new THREE.SphereGeometry(0.022, 12, 12);
    var hubVector = toVector(HUB.lat, HUB.lon, RADIUS);
    var routes = [];

    var hubMarker = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 16), pulseMat);
    hubMarker.position.copy(hubVector);
    globe.add(hubMarker);

    // Points along a raised arc between two places on the surface
    function arc(start, end) {
      var angle = start.angleTo(end);
      var points = [];
      for (var n = 0; n <= SEGMENTS; n++) {
        var k = n / SEGMENTS;
        var p = start.clone().lerp(end, k).normalize();
        p.multiplyScalar(RADIUS * (1.005 + Math.sin(Math.PI * k) * angle * 0.16));
        points.push(p);
      }
      return points;
    }

    var pairMode = host.getAttribute('data-globe-mode') === 'pair';
    hubMarker.visible = !pairMode;

    Object.keys(CITIES).forEach(function (code, index) {
      var city = CITIES[code];
      var end = toVector(city.lat, city.lon, RADIUS);
      var points = arc(hubVector, end);
      var lineMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.55 });
      var geometry = new THREE.BufferGeometry().setFromPoints(points);
      globe.add(new THREE.Line(geometry, lineMat));

      var marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.copy(end);
      globe.add(marker);

      var pulse = new THREE.Mesh(markerGeo, pulseMat);
      pulse.scale.setScalar(0.7);
      globe.add(pulse);

      routes.push({
        code: code, city: city, points: points, geometry: geometry, lineMat: lineMat,
        marker: marker, pulse: pulse, offset: index * 0.21,
        drawn: 1, glow: 0.55, size: 1
      });
    });

    // The single route used in pair mode
    var pair = {
      points: null, drawn: 1, burst: 0,
      geometry: new THREE.BufferGeometry().setFromPoints(arc(hubVector, hubVector.clone())),
      lineMat: new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 1 }),
      pulses: []
    };
    pair.line = new THREE.Line(pair.geometry, pair.lineMat);
    pair.line.visible = false;
    globe.add(pair.line);
    for (var pn = 0; pn < 3; pn++) {
      var dot = new THREE.Mesh(markerGeo, pulseMat);
      dot.visible = false;
      globe.add(dot);
      pair.pulses.push(dot);
    }

    stage.onResize = function (w, h) {
      var d = (RADIUS * 1.2) / Math.sin((stage.camera.fov * Math.PI / 180) / 2);
      stage.camera.position.set(0, 0, w < h ? d / (w / h) : d);
    };

    stage.onTheme = function () {
      dotMat.color.set(token('--globe-dot') || '#5d6480');
      accent.set(token('--accent') || '#6c84ff');
      markerMat.color.copy(accent);
      pulseMat.color.set(token('--ink') || '#ffffff');
      routes.forEach(function (route) { route.lineMat.color.copy(accent); });
      pair.lineMat.color.copy(accent);
    };

    // Rotation that turns a point on the globe to face the camera
    function facing(lat, lon) {
      var v = toVector(lat, lon, 1);
      return { y: -Math.atan2(v.x, v.z), x: lat * Math.PI / 180 * 0.55 };
    }

    function nearestAngle(from, to) {
      var d = (to - from) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return from + d;
    }

    // One pair of springs drives every rotation: idle drift, focusing on a
    // city, and the throw after a drag. Moving from one currency to the next
    // only changes the target, so the globe glides on with its current speed.
    var home = facing(38, 18);
    var spinY = new Spring(home.y, 14);
    var spinX = new Spring(home.x, 14);
    var active = null;
    var dragging = false;
    var samples = [];
    var clearTimer = 0;

    var caption = document.querySelector('[data-globe-caption]');
    var captionIdle = caption ? caption.textContent : '';
    function setCaption(text) {
      if (!caption || caption.textContent === text) return;
      caption.classList.add('is-swapping');
      window.setTimeout(function () {
        caption.textContent = text;
        caption.classList.remove('is-swapping');
      }, 140);
    }

    function setActive(code) {
      if (active === code) return;
      active = code;
      routes.forEach(function (route) {
        if (route.code === code) route.drawn = 0; // redraw the route from Tallinn
      });
      if (code) {
        var target = facing(
          (CITIES[code].lat + HUB.lat) / 2 * 0.9,
          CITIES[code].lon
        );
        // Turn the short way round, and keep Tallinn in view for nearby cities
        var cityY = nearestAngle(spinY.value, facing(CITIES[code].lat, CITIES[code].lon).y);
        var hubY = nearestAngle(cityY, facing(HUB.lat, HUB.lon).y);
        spinY.target = Math.abs(hubY - cityY) < 1.2 ? (cityY + hubY) / 2 : cityY + (hubY - cityY) * 0.22;
        spinX.target = target.x;
        setCaption('Tallinn to ' + CITIES[code].name);
      } else {
        spinX.target = home.x;
        setCaption(captionIdle);
      }
      stage.invalidate();
    }

    function setPair(detail) {
      if (!pairMode || !detail || !CITIES[detail.from] || !CITIES[detail.to]) return;
      var a = toVector(CITIES[detail.from].lat, CITIES[detail.from].lon, RADIUS);
      var b = toVector(CITIES[detail.to].lat, CITIES[detail.to].lon, RADIUS);
      pair.points = arc(a, b);
      pair.geometry.setFromPoints(pair.points);
      pair.line.visible = true;
      pair.drawn = 0;
      pair.from = detail.from;
      pair.to = detail.to;

      // Turn so the middle of the route faces the viewer
      var mid = a.clone().add(b).normalize();
      spinY.target = nearestAngle(spinY.value, -Math.atan2(mid.x, mid.z));
      spinX.target = Math.asin(Math.max(-1, Math.min(1, mid.y))) * 0.55;
      home.x = spinX.target;
      setCaption(CITIES[detail.from].name + ' to ' + CITIES[detail.to].name);
      stage.invalidate();
    }

    document.addEventListener('taltec:pair', function (e) { setPair(e.detail); });
    document.addEventListener('taltec:exchange', function () {
      pair.burst = 1.6; // seconds of fast pulses along the route
      stage.invalidate();
    });

    host.addEventListener('pointerdown', function (e) {
      dragging = true;
      window.clearTimeout(clearTimer);
      setActive(null);
      spinY.velocity = spinX.velocity = 0;
      samples = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
      host.classList.add('is-dragging');
      try { host.setPointerCapture(e.pointerId); } catch (err) {}
      stage.invalidate();
    });

    host.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var prev = samples[samples.length - 1];
      var scale = 3.2 / host.clientWidth;
      spinY.value += (e.clientX - prev.x) * scale;
      spinX.value = Math.max(-0.9, Math.min(0.9, spinX.value + (e.clientY - prev.y) * scale));
      spinY.target = spinY.value;
      spinX.target = spinX.value;
      spinY.velocity = spinX.velocity = 0;
      samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (samples.length > 6) samples.shift();
      stage.invalidate();
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('is-dragging');
      // Carry the pointer's velocity into the spring and let it coast to where
      // the throw was heading
      var first = samples[0], lastSample = samples[samples.length - 1];
      var elapsed = (lastSample.t - first.t) / 1000;
      if (elapsed > 0.01 && e.timeStamp - lastSample.t < 90) {
        var scale = 3.2 / host.clientWidth;
        var vy = Math.max(-9, Math.min(9, (lastSample.x - first.x) * scale / elapsed));
        spinY.velocity = vy;
        spinY.target = spinY.value + vy * 0.45;
      }
      spinX.target = home.x;
      stage.invalidate();
    }
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', endDrag);

    // Highlighting a currency row turns the globe to that city. The highlight
    // is only dropped after the pointer has left the whole list, so crossing
    // from one row to the next never sends the globe back and forth.
    var rows = document.querySelectorAll('[data-geo]');
    Array.prototype.forEach.call(rows, function (row) {
      var code = row.getAttribute('data-geo');
      if (!CITIES[code]) return;
      function on() {
        window.clearTimeout(clearTimer);
        if (!dragging) setActive(code);
      }
      function off() {
        window.clearTimeout(clearTimer);
        clearTimer = window.setTimeout(function () { setActive(null); }, 420);
      }
      row.addEventListener('pointerenter', on);
      row.addEventListener('pointerleave', off);
      row.addEventListener('focus', on);
      row.addEventListener('blur', off);
    });

    stage.update = function (dt, time) {
      if (!dragging) {
        if (!active && !pairMode && !reduceMotion) spinY.target += 0.085 * dt;
        spinY.step(dt);
        spinX.step(dt);
      }
      globe.rotation.set(spinX.value, spinY.value, 0);

      var blend = 1 - Math.exp(-dt * 9);
      var changing = false;
      routes.forEach(function (route) {
        var isActive = route.code === active;
        var onPair = pairMode && (route.code === pair.from || route.code === pair.to);
        var glow = pairMode ? 0 : (active ? (isActive ? 1 : 0.12) : 0.55);
        var size = (isActive || onPair) ? 2.1 : 1;
        route.glow += (glow - route.glow) * blend;
        route.size += (size - route.size) * blend;
        route.drawn = Math.min(1, route.drawn + dt * 1.9);
        if (Math.abs(glow - route.glow) > 0.01 || route.drawn < 1) changing = true;

        route.lineMat.opacity = route.glow;
        route.marker.scale.setScalar(route.size);
        // Ease-out so the line shoots off and slows as it arrives
        var eased = 1 - Math.pow(1 - route.drawn, 3);
        route.geometry.setDrawRange(0, Math.max(2, Math.round(eased * SEGMENTS) + 1));

        var k = reduceMotion ? 1 : (time * (isActive ? 0.5 : 0.2) + route.offset) % 1;
        var at = Math.min(k, eased) * SEGMENTS;
        var lo = Math.floor(at);
        var hi = Math.min(SEGMENTS, lo + 1);
        route.pulse.position.copy(route.points[lo]).lerp(route.points[hi], at - lo);
        route.pulse.visible = !pairMode && (!active || isActive);
      });

      if (pairMode && pair.points) {
        pair.drawn = Math.min(1, pair.drawn + dt * 1.5);
        if (pair.drawn < 1) changing = true;
        var reach = 1 - Math.pow(1 - pair.drawn, 3);
        pair.geometry.setDrawRange(0, Math.max(2, Math.round(reach * SEGMENTS) + 1));

        if (pair.burst > 0) {
          pair.burst = Math.max(0, pair.burst - dt);
          changing = true;
        }
        var speed = pair.burst > 0 ? 1.5 : 0.32;
        pair.pulses.forEach(function (dot, n) {
          // One pulse normally; two more join while an exchange is confirmed
          dot.visible = n === 0 ? true : pair.burst > 0;
          var k = reduceMotion && pair.burst === 0 ? 1 : (time * speed + n / 3) % 1;
          var at = Math.min(k, reach) * SEGMENTS;
          var lo = Math.floor(at);
          var hi = Math.min(SEGMENTS, lo + 1);
          dot.position.copy(pair.points[lo]).lerp(pair.points[hi], at - lo);
          dot.scale.setScalar(pair.burst > 0 ? 1.5 : 0.9);
        });
      }

      if (reduceMotion) return dragging || changing || !(spinY.resting() && spinX.resting());
      return true;
    };

    if (window.TaltecPair) setPair(window.TaltecPair);
    stage.onTheme();
    stage.resize();
    host.classList.add('is-live');
  };

  /* ---- Start: after the page is usable, never blocking it --------------- */

  function start() {
    import('three').then(function (THREE) {
      Array.prototype.forEach.call(hosts, function (host) {
        var build = builders[host.getAttribute('data-scene')];
        if (!build) return;
        try {
          build(THREE, host);
        } catch (err) {
          if (window.console) console.warn('Taltec scene failed, keeping the static version:', err);
        }
      });
    }).catch(function () { /* CDN unreachable: static versions stay */ });
  }

  function whenIdle() {
    if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 1200 });
    else window.setTimeout(start, 200);
  }

  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle);
})();
