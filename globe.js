/* Orthographic dot globe. The packed masks use Natural Earth's public-domain
   1:50m land polygons sampled at approximately even surface density.
   Data from https://www.naturalearthdata.com/ via https://github.com/topojson/world-atlas.
   The orange point is Shenzhen. Only an explicit interaction runs a spin. */
(() => {
  const art = document.querySelector('.world');
  if (!art || !window.ResizeObserver || !window.Path2D) return;
  const button = art.querySelector('button');
  const surface = button.querySelector('canvas');
  const ctx = surface.getContext('2d');
  if (!ctx || !window.ResizeObserver || !window.Path2D) return;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI, rad = pi / 180;
  const tilt = 15 * rad, pole = 23 * rad;
  const cp = Math.cos(pole), sp = Math.sin(pole);
  const ca = Math.cos(tilt), sa = Math.sin(tilt);
  const center = 91, r = 192, cx = 320, cy = 221;
  const masks = {
    114: '/+/9x+P/4cf/HwDA/38AEAD/PwAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAgAAAAAAAAAACAAAAAAAAAAAAAYAAAAAAAABAAAwAAAAAAAAgAAAAPAAAAAAAAAGBAAAgA8AAAAAAMEBAAAAwAcAwAEAAP4HAAAAAD8AAB4AAPB/AAAAAOAPAMBHAAD8HwAAAADgPwDAjwAA8D8AAAAAAP8BAP4MAAD+AQQAAAD4PwDAPwEAAC8AAAAAAP4fAOAfAAAAFgAAAAAA/x8A8A8AAAAAAAAAAID/PwDwHwAABHAAAAAAAP4/AOB/AABsdQAAAAAA+A8AgP8DAJABAAAAAADgPwAA/h8AYAQAAAAAAIAfAPD+fwCAQAAAAAAAgB8A8P//AAEAAAAAAAAgAAD8/x+AgAEAAAAAAA8AAP7/O3BwAAAAAAAwIQDA/78PjgcAAAAAgEEAAP7///x+AAAAAMCHAAD8/179/wEAAADwIQAA/v/9/z8AAACA/wEA8Df//38AAACA/wMA8MH//x8DAAD4fwAAo77//wIAAPD/AACjt///AQAA/D8AwJ/9/18AAPj/AOD///8HAID/DwD///8fQOC/B7D///8JAP8MQPv/fwT2Rwi4//8X/28G/P//9z8c2P///NHB8v+gcABegDiAAegAAAcAAA==',
    218: '////7///8/f/H/7w/z/4n///f/B/8P//f+D/gf///wNA/AH///8/AAAxwP///38AAOAA5P/7/z8AAIABAICf//8AAAAAAAAAPP7/AAAAABAAAAACoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAcAAAAAAAABAAAAAAAAAAAAAAOAAAAAAAAAAAAAAAAAAAAAAAwAEAAAAAAAAAAAAAABgAAAAAAMADAAAAAAAAAAAAAACAAAAAAAAAcAAAAAAAAAAAAAAAIAABAAAAAADwAAAAAAAAAAAAAAAAAxAAAAAAAAB8AAAAAAAAAAAAAAAAAGAAAAAAAAD4BwAAAAAAAAAAAAAAHgAGAAAAAAAA/wAAAAAAAAAAAAAAAB8AAAAAAAAAAPwHAAAAgAAAAAAAgAD8AQgAAAAAAADA/wAAAADwAQAAAADgg/4AAAAAAAAAAMD/AAAAAPADAAAAAID//wMAAAAAAAAAAP4PAAAAgH8AAAAAAPj/fwAAAAAAAAAAgP8HAAAA4D8AAAAAAPz/fwAAAAAAAAAAAP8PAAAAgP8AAAAAAPD//wEAAAAAAAAAAPD/AQAAAPg/GAAAAAD+/38AAAAAAAAAAAD4/wEAAAD8PxwAAAAA/v8/AAAAAAAAAAAA8P8PAAAA+H9wAAAAAOD//wAAAAAAAAAAAAD//wEAAID/BwYAAAAA8P8PAAAAAAAAAAAA4P9/AAAA8P+HAwAAAADw/wEAAAAAAAAAAAD4/38AAADw/58DAAAAAOA/AwAgAAAAAAAAAPj//wEAAID/fxgAAAAAAHYYAAAAAAAAAAAAwP//DwAAAPj/BwAAAAAAAMcAAAAAAAAAAAAA/P//AwAAAP//AAAAAAAAIBAAAAAAAAAAAAAA////AQAAwP8/AAAAAABAAYAAAAAAAAAAAACA////AQAAwP8/AAAAAABWAUwQAAAAAAAAAADA////AQAAwP8/AAAAAMAAgPwQAAAAAAAAAACA////AQAAgP//AAAAAEAAAnwAAAAAAAAAAAAA////AQAAgP//AQAAAIBB5v4AAAAAAAAAAAAA/P//AAAAAP7/DwAAAADDWWkAAAAAAAAAAAAA8P8/AAAAAPj/fwAAAACODwQAAAAAAAAAAAAAgP//AQAAAOD//wMAAAA4fhAAAAAAAAAAAAAAAPz/AwAAAID//x8AAADQwAAAAAAAAAAAAAAAAPD/BwAAYML///8AAACQAQMAAAAAAAAAAAAAAOD/AQAA4P////8BABAAAUAAAAAAAAAAAAAAAOz/AAAA8P////8DABSAAIAAAAAAAAAAAAAAAMM+AAAA+P////8DAAZABCAAAAAAAAAAAAAAgAAAAAAA/////w8AgAGABxAAAAAAAAAAAAAAOAAAAADg/////wMAOAB+QAAAAAAAAAAAAADwAwAAAAD/////8wDAAfADAgAAAAAAAAAAAPgBAAAAAPj////nB4AP+AcEAAAAAAAAAAAA/gNNAAAA+P////cfwB/4AwQAAAAAAAAAAMCPAQAAAAD+/////AfwB38CAAAAAAAgAAAA+DAEAAAA4P///+f/wP/8FwAAAAAAAAAAAOADBAAAAID////P/8H///8BAAAAAAAAAADyAQAAAACA////+yfw////AgAAAAAAAABAf4AAAAAA8P//v3/8////DwAAAAAAAAAA/QECAAAAwP//f3//////PwAAAAAAAACA/wsBAAAAwP//79//////BwAAAAAAAAD4/x8AAAAA/H+e/v////8/AAAAAAAAAPD/fwAAAAD4PwD+/////x8GAAAAAAAA/v8/AAAAAP4DwP//////SAIAAAAAAPz//wEAAADAB1D//////xEGAAAAAAD8//8AAAAAD0T+x////x9DAAAAAADw//8HAAAAvKD9n////7+BAAAAAAD4//8HAAAAH+Sd4////38AAAAAAID//38AAAB86APn/////zIAAAAAwP//vwAAAPj98Pz///8/AAAAAAD///8DAADw/+X5////PwAAAADA//8/DgCA/////////wMAAACA//8/BAAA/v///////wEAAAD4//8fAADs////////AQAAAPj/7z8AgPf//////38IAgLA/79/AAAG/v////8PDAAA/P/DBwBAlP////8/MAAI+P/gAwAQxP////8HBsDw/4MLAACe/////18CeP//YGAA4P3/////PfD//0AwAHD//////w///z/jYMDv//////3//3EeAT7/////x/97mQ+An+///x9++xo+gAf9/39DwPX4AAD5/xcAmI8/AEj/AQAIwA8AwAMAwIAfAOEAAEB/GAAAANqHAAEA8AMFAJAAAAAAAAAAAAA='
  };
  let resolution, dots = [];
  function sample(count) {
    const mask = atob(masks[count]);
    resolution = count;
    dots = [];
    let bit = 0;
    for (let row = 0; row < count / 2; row++) {
      const lat = ((row + .5) * 360 / count - 90) * rad;
      const steps = Math.round(count * Math.cos(lat));
      const sl = Math.sin(lat), cl = Math.cos(lat);
      for (let k = 0; k < steps; k++, bit++) {
        const lon = (2 * (k + .5) / steps - 1) * pi;
        const land = (mask.charCodeAt(bit >> 3) >> (bit % 8)) & 1;
        if (count === 114 && !land) continue;
        dots.push({x:Math.sin(lon)*cl, y:sl, z:Math.cos(lon)*cl, land});
      }
    }
  }
  function point(lon, lat) {
    const cl = Math.cos(lat), sl = Math.sin(lat);
    const x = Math.sin(lon) * cl;
    const z = Math.cos(lon) * cl;
    const y = z * sp - sl * cp;
    return [x * ca + y * sa, y * ca - x * sa, z * cp + sl * sp];
  }
  function draw(turn) {
    const mid = (center - turn) * rad;
    const small = resolution === 114;
    const night = dark.matches;
    ctx.setTransform(surface.width / 640, 0, 0, surface.height / 440, 0, 0);
    ctx.clearRect(0, 0, 640, 440);
    ctx.translate(cx, cy);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2*pi);
    const light = ctx.createRadialGradient(-r*.36, -r*.46, 2, -r*.19, -r*.34, r*1.39);
    light.addColorStop(0, night ? '#163262' : '#fafcff');
    light.addColorStop(.46, night ? '#112649' : '#f1f7ff');
    light.addColorStop(.76, night ? '#142e59' : '#d2e6ff');
    light.addColorStop(.885, night ? '#244888' : '#a9caff');
    light.addColorStop(1, night ? '#122446' : '#e1edff');
    ctx.fillStyle = light;
    ctx.fill();
    ctx.clip();

    ctx.lineWidth = small ? 1.55 : .78;
    ctx.strokeStyle = night ? '#6a95ec40' : '#3368e238';
    ctx.beginPath();
    function grid(fixed, parallel) {
      let start = true;
      const end = parallel ? 180 : 90;
      for (let k = -end; k <= end; k += 3) {
        const [x, y, z] = parallel ? point(k*rad, fixed*rad) : point(fixed*rad - mid, k*rad);
        if (z < 0) { start = true; continue; }
        if (start) ctx.moveTo(x*r,y*r);
        else ctx.lineTo(x*r,y*r);
        start = false;
      }
    }
    for (let l = -75; l < 90; l += 15) grid(l, true);
    for (let l = 0; l < 360; l += 15) grid(l, false);
    ctx.stroke();

    const c = Math.cos(mid), s = Math.sin(mid);
    const land = new Path2D(), sea = new Path2D();
    for (const dot of dots) {
      const z1 = dot.z*c + dot.x*s;
      const z = z1*cp + dot.y*sp;
      if (z < 0) continue;
      const x1 = dot.x*c - dot.z*s;
      const y1 = z1*sp - dot.y*cp;
      const x = (x1*ca + y1*sa)*r;
      const y = (y1*ca - x1*sa)*r;
      const radius = (.42 + .58*Math.sqrt(z)) * r * (dot.land ? 2.32 : .52) / resolution;
      const path = dot.land ? land : sea;
      path.moveTo(x+radius, y);
      path.arc(x,y,radius,0,2*pi);
    }
    ctx.fillStyle = night ? '#689afa7d' : '#336ee466';
    ctx.fill(sea);
    const ink = ctx.createLinearGradient(-110,-185,115,185);
    ink.addColorStop(0, night ? '#aad6ff' : '#498aff');
    ink.addColorStop(.43, night ? '#6d9bff' : '#1455ff');
    ink.addColorStop(1, night ? '#2c6dff' : '#0023c4');
    ctx.fillStyle = ink;
    ctx.fill(land);
    ctx.restore();
    const [x,y,z] = point(114.06*rad - mid, 22.54*rad);
    if (z > 0) {
      ctx.translate(x*r,y*r);
      if (small) ctx.scale(1.54,1.54);
      ctx.beginPath();
      ctx.arc(0,0,7,0,2*pi);
      ctx.fillStyle='#ff562b';
      ctx.fill();
      ctx.lineWidth=3;
      ctx.strokeStyle='white';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0,0,13,0,2*pi);
      ctx.strokeStyle=night ? '#ff9565' : '#ff623ac4';
      ctx.lineWidth=1;
      ctx.stroke();
    }
  }


  let frame = 0, angle = 0, drag = null;
  function rest() {
    cancelAnimationFrame(frame);
    frame = angle = 0;
    drag = null;
    draw(0);
    art.classList.remove('turning');
  }
  function resize() {
    const width = art.clientWidth;
    if (!width) return;
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = angle = 0;
      drag = null;
      button.hidden = true;
      art.classList.remove('turning', 'interactive');
      return;
    }
    const desired = width < 310 ? 114 : 218;
    if (desired !== resolution) sample(desired);
    const pixels = Math.round(width * Math.min(Math.max(1.5, devicePixelRatio), 2.5));
    if (surface.width !== pixels) {
      surface.width = pixels;
      surface.height = Math.round(pixels * 440 / 640);
    }
    rest();
    button.hidden = false;
    art.classList.add('interactive');
  }
  function settle(target) {
    cancelAnimationFrame(frame);
    if (reduced.matches || document.hidden) return rest();
    const from = angle;
    const duration = Math.min(1750,480 + Math.abs(target - from) * 4.25);
    const start = performance.now();
    art.classList.add('turning');
    let previous = -1;
    function move(now) {
      const t = Math.max(0,(now-start) / duration);
      if (t >= 1) return rest();
      if (now - previous >= 1000/36 || previous < 0) {
        // Ease from rest for a full turn; release a drag without a hard stop.
        const eased = from ? 1-(1-t)**3 : .5 - Math.cos(pi*t)*.5;
        angle = from + (target - from)*eased;
        draw(angle);
        previous = now;
      }
      frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }
  let dragged = false;
  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame);
    dragged = false;
    drag = {id:e.pointerId, x:e.clientX, start:angle, span:button.clientWidth};
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const delta = e.clientX - drag.x;
    if (!dragged && Math.abs(delta) < 5) return;
    dragged = true;
    art.classList.add('turning');
    angle = drag.start + delta / drag.span * 160;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => draw(angle));
  });
  button.addEventListener('lostpointercapture', e => {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    if (dragged || angle) settle(Math.round(angle/360) * 360);
  });
  button.addEventListener('click', e => {
    if (!dragged || e.detail === 0) {
      if (frame) rest();
      else settle(360);
    }
    dragged = false;
  });
  new ResizeObserver(resize).observe(art);
  reduced.addEventListener('change', resize);
  dark.addEventListener('change', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && frame) rest();
  });
  resize();
})();
