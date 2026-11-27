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

  // Critically damped spring: reaches the target without overshoot and can be
  // re-targeted at any moment because it always continues from the live value.
  function Spring(value, stiffness) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.k = stiffness;
    this.c = 2 * Math.sqrt(stiffness);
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

  /* ---- Card: tilts toward the pointer, flips on click ------------------ */

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function paintCardFront(ctx, W, H, data) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#3653ff');
    g.addColorStop(0.5, '#6a58ff');
    g.addColorStop(1, '#a558ff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Two large soft discs of light, like a printed foil pattern
    var glow = ctx.createRadialGradient(W * 0.85, H * 0.1, 0, W * 0.85, H * 0.1, W * 0.6);
    glow.addColorStop(0, 'rgba(255,255,255,0.28)');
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
    ctx.font = '700 58px Onest, system-ui, sans-serif';
    ctx.fillText('Taltec', 68, 118);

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
    ctx.fillText('••••   ••••   ••••   ' + data.last4, 68, 432);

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
  }

  function paintCardBack(ctx, W, H, data) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#2a2f6e');
    g.addColorStop(1, '#4a3a9c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0a0b14';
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
    ctx.fillText('•••', W - 150, 302);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '400 24px Onest, system-ui, sans-serif';
    ctx.fillText('Security code', W - 232, 366);
    ctx.fillText('Demo card ending ' + data.last4 + '. It cannot be used for payments.', 68, 470);
    ctx.fillStyle = '#fff';
    ctx.font = '700 44px Onest, system-ui, sans-serif';
    ctx.fillText('Taltec', 68, 566);
  }

  builders.card = function (THREE, host) {
    var stage = makeStage(THREE, host, { fov: 28 });
    var data = {
      holder: host.getAttribute('data-holder') || 'Card holder',
      last4: host.getAttribute('data-last4') || '0000',
      expiry: host.getAttribute('data-expiry') || '01/30'
    };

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
    var body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false, curveSegments: 12 }),
      new THREE.MeshStandardMaterial({ color: 0xc9cdf5, roughness: 0.35, metalness: 0.4 })
    );
    body.position.z = -D / 2;
    var front = new THREE.Mesh(faceGeo, faceMaterial(frontTex));
    front.position.z = D / 2 + 0.002;
    var back = new THREE.Mesh(faceGeo, faceMaterial(backTex));
    back.rotation.y = Math.PI;
    back.position.z = -D / 2 - 0.002;
    card.add(body, front, back);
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
      var forHeight = (H * 1.5) / k;
      var forWidth = (W * 1.22) / (k * (w / h));
      stage.camera.position.set(0, 0, Math.max(forHeight, forWidth));
    };

    var tiltX = new Spring(0, 140);
    var tiltY = new Spring(0, 140);
    var flip = new Spring(0, 70);
    var hovering = false;
    var flipped = false;

    function setFlip() {
      flipped = !flipped;
      flip.target = flipped ? Math.PI : 0;
      host.setAttribute('aria-pressed', flipped ? 'true' : 'false');
      stage.invalidate();
    }

    host.addEventListener('pointermove', function (e) {
      var rect = host.getBoundingClientRect();
      var px = (e.clientX - rect.left) / rect.width - 0.5;
      var py = (e.clientY - rect.top) / rect.height - 0.5;
      hovering = true;
      tiltY.target = px * 0.75;
      tiltX.target = py * 0.5;
      sheen.position.set(px * 8, -py * 6, 4);
      stage.invalidate();
    });

    function release() {
      hovering = false;
      tiltX.target = 0;
      tiltY.target = 0;
      stage.invalidate();
    }
    host.addEventListener('pointerleave', release);
    host.addEventListener('pointercancel', release);
    host.addEventListener('click', setFlip);
    host.addEventListener('keydown', function (e) {
      if (host.tagName !== 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setFlip();
      }
    });

    stage.update = function (dt, time) {
      tiltX.step(dt);
      tiltY.step(dt);
      flip.step(dt);

      var floatY = 0, swayY = 0, swayX = 0;
      if (!reduceMotion && !hovering) {
        swayY = Math.sin(time * 0.9) * 0.11;
        swayX = Math.sin(time * 0.7 + 1.2) * 0.04;
        floatY = Math.sin(time * 1.1) * 0.035;
      }
      card.rotation.set(tiltX.value + swayX + 0.06, tiltY.value + swayY + flip.value - 0.14, -0.035);
      card.position.y = floatY;

      if (reduceMotion) return !(tiltX.resting() && tiltY.resting() && flip.resting());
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
    USD: { lat: 40.71, lon: -74.0 },   // New York
    SGD: { lat: 1.35, lon: 103.82 },   // Singapore
    GBP: { lat: 51.51, lon: -0.13 },   // London
    AUD: { lat: -33.87, lon: 151.21 }, // Sydney
    EUR: { lat: 50.11, lon: 8.68 }     // Frankfurt
  };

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
    var baseMat = new THREE.MeshBasicMaterial({ colorWrite: false });
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(RADIUS * 0.985, 48, 32), baseMat));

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
    var lineMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.6 });
    var markerMat = new THREE.MeshBasicMaterial({ color: accent });
    var pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var markerGeo = new THREE.SphereGeometry(0.022, 12, 12);
    var hubVector = toVector(HUB.lat, HUB.lon, RADIUS);
    var routes = [];

    var hubMarker = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 16), pulseMat);
    hubMarker.position.copy(hubVector);
    globe.add(hubMarker);

    Object.keys(CITIES).forEach(function (code, index) {
      var city = CITIES[code];
      var end = toVector(city.lat, city.lon, RADIUS);
      var angle = hubVector.angleTo(end);
      var points = [];
      for (var n = 0; n <= 48; n++) {
        var k = n / 48;
        var p = hubVector.clone().lerp(end, k).normalize();
        p.multiplyScalar(RADIUS * (1.005 + Math.sin(Math.PI * k) * angle * 0.16));
        points.push(p);
      }
      globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMat));

      var marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.copy(end);
      globe.add(marker);

      var pulse = new THREE.Mesh(markerGeo, pulseMat);
      pulse.scale.setScalar(0.7);
      globe.add(pulse);

      routes.push({ code: code, city: city, end: end, points: points, pulse: pulse, marker: marker, offset: index * 0.21 });
    });

    stage.onResize = function (w, h) {
      var d = (RADIUS * 1.2) / Math.sin((stage.camera.fov * Math.PI / 180) / 2);
      stage.camera.position.set(0, 0, w < h ? d / (w / h) : d);
    };

    stage.onTheme = function () {
      dotMat.color.set(token('--globe-dot') || '#5d6480');
      accent.set(token('--accent') || '#6c84ff');
      lineMat.color.copy(accent);
      markerMat.color.copy(accent);
      pulseMat.color.set(token('--ink') || '#ffffff');
    };

    // Rotation that turns a point on the globe to face the camera
    function facing(lat, lon) {
      var v = toVector(lat, lon, 1);
      return { y: -Math.atan2(v.x, v.z), x: lat * Math.PI / 180 * 0.55 };
    }

    var home = facing(38, 18);
    var rotY = home.y, rotX = home.x;
    var velY = 0, velX = 0;
    var focus = null;      // { x, y } while a currency row is highlighted
    var dragging = false;
    var samples = [];

    function nearestAngle(from, to) {
      var d = (to - from) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return from + d;
    }

    host.addEventListener('pointerdown', function (e) {
      dragging = true;
      focus = null;
      velX = velY = 0;
      samples = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
      host.classList.add('is-dragging');
      try { host.setPointerCapture(e.pointerId); } catch (err) {}
      stage.invalidate();
    });

    host.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var prev = samples[samples.length - 1];
      var scale = 3.2 / host.clientWidth;
      rotY += (e.clientX - prev.x) * scale;
      rotX = Math.max(-0.9, Math.min(0.9, rotX + (e.clientY - prev.y) * scale));
      samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (samples.length > 5) samples.shift();
      stage.invalidate();
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      host.classList.remove('is-dragging');
      // Hand the pointer's velocity to the globe so the spin continues
      var first = samples[0], lastSample = samples[samples.length - 1];
      var elapsed = (lastSample.t - first.t) / 1000;
      if (elapsed > 0.01 && e.timeStamp - lastSample.t < 80) {
        var scale = 3.2 / host.clientWidth;
        velY = (lastSample.x - first.x) * scale / elapsed;
        velX = (lastSample.y - first.y) * scale / elapsed;
      }
      stage.invalidate();
    }
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', endDrag);

    // Highlighting a currency row turns the globe to that city
    var rows = document.querySelectorAll('[data-geo]');
    Array.prototype.forEach.call(rows, function (row) {
      var city = CITIES[row.getAttribute('data-geo')];
      if (!city) return;
      function on() {
        var target = facing(city.lat, city.lon);
        focus = { x: target.x, y: nearestAngle(rotY, target.y) };
        velX = velY = 0;
        row.classList.add('is-focus');
        setActive(row.getAttribute('data-geo'));
        stage.invalidate();
      }
      function off() {
        focus = null;
        row.classList.remove('is-focus');
        setActive(null);
        stage.invalidate();
      }
      row.addEventListener('mouseenter', on);
      row.addEventListener('mouseleave', off);
      row.addEventListener('focusin', on);
      row.addEventListener('focusout', off);
    });

    function setActive(code) {
      routes.forEach(function (route) {
        route.marker.scale.setScalar(route.code === code ? 2 : 1);
      });
    }

    stage.update = function (dt, time) {
      var moving = true;
      if (dragging) {
        // rotation already follows the pointer 1:1
      } else if (focus) {
        var ease = 1 - Math.exp(-dt * 7);
        rotY += (focus.y - rotY) * ease;
        rotX += (focus.x - rotX) * ease;
      } else {
        var decay = Math.exp(-dt * 2.4);
        velY *= decay;
        velX *= decay;
        rotY += velY * dt + (reduceMotion ? 0 : 0.09 * dt);
        rotX = Math.max(-0.9, Math.min(0.9, rotX + velX * dt));
        rotX += (home.x - rotX) * (1 - Math.exp(-dt * 0.8));
        if (reduceMotion) moving = Math.abs(velY) > 0.002 || Math.abs(velX) > 0.002;
      }
      globe.rotation.set(rotX, rotY, 0);

      routes.forEach(function (route) {
        var k = reduceMotion ? 1 : (time * 0.22 + route.offset) % 1;
        var at = k * (route.points.length - 1);
        var lo = Math.floor(at);
        var hi = Math.min(route.points.length - 1, lo + 1);
        route.pulse.position.copy(route.points[lo]).lerp(route.points[hi], at - lo);
      });
      return moving;
    };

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
