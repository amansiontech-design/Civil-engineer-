// Add Gmail here
const GMAIL = '';
const PHONE = '';

const $ = (s) => document.querySelector(s);
const clamp = (v) => Math.min(1, Math.max(0, v));
const span = (p, a, b) => clamp((p - a) / (b - a));

function drawHouse(canvas, p, yaw, type = 'villa') {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const cos = Math.cos(yaw), sin = Math.sin(yaw), tilt = 0.45;
  const scale = Math.min(w / 17, h / 15);
  const rotate = ([x, y, z]) => {
    const rz = x * sin + z * cos;
    return [x * cos - z * sin, y * Math.cos(tilt) - rz * Math.sin(tilt), rz * Math.cos(tilt) + y * Math.sin(tilt)];
  };
  const project = (point) => {
    const [x, y, depth] = rotate(point);
    const k = scale * 45 / (45 - depth);
    return [w / 2 + x * k, h * 0.6 - y * k];
  };
  const path = (points) => {
    ctx.beginPath();
    points.map(project).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  const paint = (points, fill, stroke = 'rgba(201,164,99,.7)') => {
    path(points);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.stroke();
  };

  ctx.strokeStyle = 'rgba(169,184,200,.18)';
  for (let i = -7; i <= 7; i++) {
    path([[i, 0, -7], [i, 0, 7]]); ctx.stroke();
    path([[-7, 0, i], [7, 0, i]]); ctx.stroke();
  }

  const solids = [];
  // level keeps stacked parts in bottom-to-top paint order
  const box = (level, x, y, z, bw, bh, bd, tone, windows = 0) => {
    if (bh <= 0.01) return;
    const x2 = x + bw, y2 = y + bh, z2 = z + bd;
    solids.push({ level, depth: rotate([x + bw / 2, y, z + bd / 2])[2], draw() {
      paint([[x, y, z2], [x2, y, z2], [x2, y2, z2], [x, y2, z2]], tone[0]);
      paint([[x2, y, z2], [x2, y, z], [x2, y2, z], [x2, y2, z2]], tone[1]);
      paint([[x, y2, z2], [x2, y2, z2], [x2, y2, z], [x, y2, z]], tone[2]);
      if (!windows) return;
      ctx.globalAlpha = windows;
      for (let wx = x + 0.6; wx + 1.2 < x2; wx += 2) {
        paint([[wx, y + 0.6, z2], [wx + 1.2, y + 0.6, z2], [wx + 1.2, y2 - 0.5, z2], [wx, y2 - 0.5, z2]], '#ffd98a', '#3a2c12');
      }
      for (let wz = z + 0.6; wz + 1 < z2; wz += 2) {
        paint([[x2, y + 0.6, wz], [x2, y + 0.6, wz + 1], [x2, y2 - 0.5, wz + 1], [x2, y2 - 0.5, wz]], '#e8b96a', '#3a2c12');
      }
      ctx.globalAlpha = 1;
    } });
  };

  const concrete = ['#7c8794', '#626d7a', '#99a3ae'];
  const plaster = ['#e9e4da', '#c3bcae', '#f6f3ec'];
  const timber = ['#a97c4f', '#855f3a', '#c4976a'];
  const glow = span(p, 0.86, 1);

  box(0, -4.5, 0, -3, 9, 0.5 * span(p, 0.02, 0.16), 6, concrete);

  const columns = (level, y, height, width) => {
    for (const x of [-4.2, -4.2 + width / 2, -4.5 + width - 0.6]) {
      for (const z of [-2.7, 2.4]) box(level, x, y, z, 0.3, height, 0.3, concrete);
    }
  };

  const upperWidth = type === 'villa' ? 6 : 9;
  const ground = span(p, 0.36, 0.52);
  if (ground === 0) columns(1, 0.5, 2.6 * span(p, 0.16, 0.34), 9);
  box(1, -4.3, 0.5, -2.8, 8.6, 2.6 * ground, 5.6, plaster, glow);
  box(2, -4.6, 3.1, -3.1, 9.2, 0.3 * span(p, 0.52, 0.56), 6.2, concrete);

  const upper = span(p, 0.64, 0.74);
  if (upper === 0) columns(3, 3.4, 2.4 * span(p, 0.56, 0.64), upperWidth);
  box(3, -4.3, 3.4, -2.8, upperWidth - 0.4, 2.4 * upper, type === 'villa' ? 5.6 : 4.4, type === 'villa' ? plaster : timber, glow);

  const roof = span(p, 0.74, 0.86);
  if (type === 'villa' && roof > 0) {
    const top = 5.8, ridge = top + 2 * roof;
    solids.push({ level: 4, depth: 0, draw() {
      paint([[-4.6, top, -3.1], [2, top, -3.1], [2, ridge, 0], [-4.6, ridge, 0]], '#6e3f30');
      paint([[1.7, top, 2.8], [1.7, top, -2.8], [1.7, ridge - 0.2, 0]], '#c3bcae');
      paint([[-4.6, top, 3.1], [2, top, 3.1], [2, ridge, 0], [-4.6, ridge, 0]], '#94553f');
    } });
  } else {
    box(4, -4.6, 5.8, -3.1, 9.2, 0.35 * roof, 5.2, concrete);
  }
  box(5, -1, 0, 3, 2.2, 0.25 * glow, 1.2, concrete);
  box(6, -0.5, 0.5, 2.8, 1.1, 2 * glow, 0.08, timber);

  solids.sort((a, b) => a.level - b.level || a.depth - b.depth).forEach((s) => s.draw());
}

const STEPS = [
  [0, 'Survey and layout', 'The plot is measured and marked.'],
  [0.05, 'Foundation', 'Footings and plinth carry the whole load.'],
  [0.18, 'RCC frame', 'Columns are set out and cast.'],
  [0.38, 'Masonry and slab', 'Walls close the ground floor.'],
  [0.56, 'First floor', 'The second level takes shape.'],
  [0.74, 'Roofing', 'The structure is sealed against weather.'],
  [0.88, 'Finishing and handover', 'Glazing, doors and lights. Ready to move in.']
];
const buildCanvas = $('#house');
const buildSection = $('#build');
const scrollLine = $('.scroll-line');
let queued = false;

function update() {
  queued = false;
  const rect = buildSection.getBoundingClientRect();
  const p = clamp(-rect.top / (rect.height - window.innerHeight));
  const [, title, text] = STEPS.filter(([from]) => p >= from).pop();
  $('#stepTitle').textContent = title;
  $('#stepText').textContent = text;
  $('#progress').style.transform = `scaleX(${p})`;
  scrollLine.style.transform = `scaleX(${clamp(scrollY / (document.documentElement.scrollHeight - innerHeight))})`;
  drawHouse(buildCanvas, p, 0.35 + p * 0.6);
}
const requestUpdate = () => {
  if (!queued) { queued = true; requestAnimationFrame(update); }
};

const models = document.querySelectorAll('.model');
function drawModels() {
  models.forEach((c) => drawHouse(c, 1, 0.6, c.dataset.type));
}
models.forEach((c) => {
  c.addEventListener('pointermove', (e) => {
    const x = e.offsetX / c.clientWidth;
    drawHouse(c, 1, 0.2 + x * 0.9, c.dataset.type);
  });
});

const heroSection = $('.hero');
const heroHouse = $('.hero-house');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const onScreen = (el) => {
  const r = el.getBoundingClientRect();
  return el.clientWidth > 0 && r.bottom > 0 && r.top < innerHeight;
};

function spin(time) {
  const yaw = calm ? 0.65 : 0.65 + Math.sin(time / 2600) * 0.35;
  if (onScreen(heroHouse)) drawHouse(heroHouse, 1, yaw);
  models.forEach((c) => {
    if (onScreen(c) && !c.matches(':hover')) drawHouse(c, 1, yaw, c.dataset.type);
  });
  requestAnimationFrame(spin);
}

heroSection.addEventListener('pointermove', (e) => {
  const rect = heroSection.getBoundingClientRect();
  heroSection.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  heroSection.style.setProperty('--my', `${e.clientY - rect.top}px`);
});

addEventListener('scroll', requestUpdate, { passive: true });
addEventListener('resize', () => { requestUpdate(); drawModels(); });
update();
drawModels();
requestAnimationFrame(spin);

const menu = $('.menu');
const nav = $('.nav nav');
const toggle = (open) => {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
};
menu.addEventListener('click', () => toggle(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.tagName === 'A') toggle(false); });

$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const status = $('#status');
  const button = form.querySelector('button');

  if (!GMAIL) {
    status.textContent = 'Enquiry not sent. Online booking is not set up yet.';
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  button.disabled = true;
  status.textContent = 'Sending…';

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${GMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: 'New booking from website',
        Name: data.name,
        Phone: data.phone,
        Project: data.type,
        Details: data.msg
      })
    });
    const result = await response.json();
    if (!response.ok || String(result.success) !== 'true') throw new Error(result.message);
    status.textContent = 'Enquiry sent. We will contact you soon.';
    form.reset();
  } catch (error) {
    console.error(error);
    status.textContent = 'Enquiry not sent. Please try again later.';
  } finally {
    button.disabled = false;
  }
});

if (PHONE) Object.assign($('#fPhone'), { href: `tel:${PHONE}`, textContent: PHONE });
if (GMAIL) Object.assign($('#fMail'), { href: `mailto:${GMAIL}`, textContent: GMAIL });
$('#year').textContent = new Date().getFullYear();