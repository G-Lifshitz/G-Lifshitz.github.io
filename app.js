const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const room = document.querySelector(".room");
const hello = document.querySelector(".hello");
const picture = $("picture"), osd = $("osd"), snow = $("snow"), caption = $("caption");

// Channel 1 is the hello. The rest are read from the guide, so adding a project
// to the list in index.html also puts it on the TV.
const shows = [...document.querySelectorAll(".guide li")];
const welcome = caption.innerHTML;
const total = shows.length + 1;
let channel = 1, turns = 0, tuning, fading;

shows.forEach((li, i) => {
  const name = li.querySelector("h3").textContent;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "no";
  b.textContent = i + 2;
  b.setAttribute("aria-label", `Watch ${name} on channel ${i + 2}`);
  b.onclick = () => go(i + 2);
  li.prepend(b);
});

function static_(on) {
  snow.hidden = !on;
  if (!on) return;
  const g = snow.getContext("2d"), frame = g.createImageData(snow.width, snow.height);
  const draw = () => {
    if (snow.hidden) return;
    for (let i = 0; i < frame.data.length; i += 4) {
      const v = Math.random() * 235;
      frame.data.set([v, v + 12, v + 6, 255], i);
    }
    g.putImageData(frame, 0, 0);
    if (!calm.matches) requestAnimationFrame(draw);
  };
  draw();
}

function power(on) {
  room.classList.toggle("off", !on);
  $("power").setAttribute("aria-pressed", on);
}

async function tune(n) {
  channel = ((n - 1 + total) % total) + 1;
  const mine = (tuning = Symbol());
  const li = shows[channel - 2];
  power(true);
  shows.forEach((s) => s.classList.toggle("now", s === li));
  clearTimeout(fading);
  osd.className = "osd" + (li ? " on" : "");
  osd.textContent = li ? `${channel} ${li.querySelector("h3").textContent}` : "1";

  if (li) {
    for (const box of [caption, $("lower")]) {
      box.replaceChildren(...["h3", ".line", ".links"].map((s) => li.querySelector(s).cloneNode(true)));
      const h = document.createElement("h2");
      h.textContent = box.firstChild.textContent;
      box.firstChild.replaceWith(h);
    }
  } else caption.innerHTML = welcome;

  static_(!calm.matches || !!li);
  const wait = new Promise((r) => setTimeout(r, calm.matches ? 0 : 260));
  if (li) {
    const d = li.dataset, next = new Image();
    next.src = calm.matches && d.still ? d.still : d.src;
    try {
      await next.decode();
    } catch {
      if (mine === tuning) await wait; // no picture: leave the static on
      return;
    }
    await wait;
    if (mine !== tuning) return;
    picture.src = next.src;
    picture.alt = d.alt;
    picture.style.objectFit = d.fit || "";
    picture.style.objectPosition = d.pos || "";
    fading = setTimeout(() => osd.classList.add("fade"), 2600);
  } else await wait;
  if (mine !== tuning) return;
  picture.hidden = !li;
  hello.hidden = !!li;
  static_(false);
}

const flip = (by) => {
  turns += by;
  $("next").firstChild.style.transform = `rotate(${(turns * 360) / total}deg)`;
  if (!close) tune(channel + by);
  else if (channel + by > total) $("guide").scrollIntoView();
  else go(channel + by);
};
$("next").onclick = $("nextkey").onclick = () => flip(1);
$("prev").onclick = () => flip(-1);
$("power").onclick = () => power(room.classList.contains("off"));
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "ArrowRight") flip(1);
  else if (e.key === "ArrowLeft") flip(-1);
  else if (e.key >= "1" && e.key <= String(total)) close ? go(+e.key) : tune(+e.key);
});

// Four sips to the bottom, then a refill.
let sips = 0;
$("tea").onclick = () => {
  sips = (sips + 1) % 5;
  $("level").style.transform = `translateY(${sips * 21}px)`;
  $("tea").classList.toggle("empty", sips === 4);
  $("tea").setAttribute("aria-label", sips === 4 ? "Refill the tea" : "Take a sip of tea");
};

// ---- scrolling in ----
// One window of scrolling grows the TV until its screen fills the window. After
// that every channel gets a stretch of its own, then the guide follows.
const run = $("run"), stage = document.querySelector(".room"), set = $("set"), slot = $("slot");
const screen_ = $("screen"), back = $("back"), table = $("table"), panel = $("panel");
let rest, close = false, scrolled = 1;

const zoom = () => stage.clientHeight;
const start = () => zoom() * 1.12;
const stretch = () => zoom() * 0.8;

// Jump to a channel: to its place in the strip, or just the dial if motion is reduced.
function go(n) {
  if (calm.matches) {
    tune(n);
    scrollTo(0, 0);
  } else scrollTo(0, n < 2 ? 0 : run.offsetTop + start() + (n - 2 + 0.3) * stretch());
}

function measure() {
  for (const el of [set, screen_, slot, back, table, run]) el.removeAttribute("style");
  stage.classList.remove("full", "tall", "close");
  if (calm.matches) {
    close = false;
    back.inert = table.inert = panel.inert = false;
    return;
  }
  const room = stage.getBoundingClientRect(), s = set.getBoundingClientRect(), g = screen_.getBoundingClientRect();
  const base = slot.getBoundingClientRect();
  rest = {
    w: s.width, sw: g.width, sh: g.height, bottom: s.bottom,
    cx: g.left + g.width / 2 - room.left, cy: g.top + g.height / 2 - room.top,
    x: base.left - room.left, y: base.top - room.top,
    top: (g.top - s.top) / s.width,
  };
  rest.bottom -= room.top;
  slot.style.height = `${s.height}px`;
  Object.assign(set.style, { position: "absolute", left: 0, top: 0 });
  run.style.height = `${start() + shows.length * stretch() + zoom()}px`;
  frame();
}

function frame() {
  if (calm.matches) return;
  const y = -run.getBoundingClientRect().top;
  const p = Math.min(1, Math.max(0, y / zoom()));
  const W = stage.clientWidth, H = stage.clientHeight;
  const mix = (a, b) => a * (b / a) ** p; // steady zoom, not steady pixels
  const sw = mix(rest.sw, W), sh = mix(rest.sh, H);
  const w = (sw / rest.sw) * rest.w;
  // Move the centre at the same pace as the size, so the zoom has one fixed point.
  const q = W === rest.sw ? p : (sw - rest.sw) / (W - rest.sw);
  const cx = rest.cx + (W / 2 - rest.cx) * q, cy = rest.cy + (H / 2 - rest.cy) * q;

  set.style.width = `${w}px`;
  set.style.transform = `translate(${cx - w / 2 - rest.x}px, ${cy - sh / 2 - rest.top * w - rest.y}px)`;
  screen_.style.aspectRatio = "auto";
  screen_.style.height = `${sh}px`;
  screen_.style.setProperty("--curve", 1 - p ** 3);
  back.style.transformOrigin = `${rest.cx}px ${rest.cy}px`;
  back.style.transform = `translate(${cx - rest.cx}px, ${cy - rest.cy}px) scale(${w / rest.w})`;
  const bottom = set.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
  table.style.transform = `translateY(${Math.max(0, bottom - rest.bottom)}px)`;

  close = p === 1;
  stage.classList.toggle("close", close);
  back.style.visibility = table.style.visibility = close ? "hidden" : "";
  table.inert = panel.inert = p > 0.5;
  stage.classList.toggle("tall", sw / sh < 1.15);

  const n = y < start() ? 1 : Math.min(total, 2 + Math.floor((y - start()) / stretch()));
  const full = close && n > 1;
  stage.classList.toggle("full", full);
  $("lower").inert = !full;
  if (n !== scrolled) {
    scrolled = n;
    tune(n);
  }
}

let queued = false;
addEventListener("scroll", () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    frame();
  });
}, { passive: true });
let size = "";
new ResizeObserver(() => {
  const now = `${stage.clientWidth}x${stage.clientHeight}`;
  if (now === size) return;
  size = now;
  measure();
}).observe(stage);
calm.addEventListener("change", measure);
