const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const room = document.querySelector(".room");
const hello = document.querySelector(".hello");
const picture = $("picture"), osd = $("osd"), snow = $("snow"), caption = $("caption");

// Channel 0 is the hello, shown without a number. The projects, from 1, are read from the guide, so adding a project
// to the list in index.html also puts it on the TV.
const shows = [...document.querySelectorAll(".guide li")];
const welcome = caption.innerHTML;
const total = shows.length + 1;
let channel = 0, turns = 0, tuning, fading;

shows.forEach((li, i) => {
  const name = li.querySelector("h3").textContent;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "no";
  b.textContent = i + 1;
  b.setAttribute("aria-label", `Watch ${name} on channel ${i + 1}`);
  b.onclick = () => go(i + 1);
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
  // Turn the dial the short way round to the new channel.
  const step = (((n - channel) % total) + total) % total;
  turns += step > total / 2 ? step - total : step;
  $("next").firstChild.style.transform = `rotate(${(turns * 360) / total}deg)`;
  channel = ((n % total) + total) % total;
  const mine = (tuning = Symbol());
  const li = shows[channel - 1];
  power(true);
  shows.forEach((s) => s.classList.toggle("now", s === li));
  clearTimeout(fading);
  osd.className = "osd" + (li ? " on" : "");
  osd.textContent = li ? `${channel} ${li.querySelector("h3").textContent}` : "";

  if (li) {
    caption.replaceChildren(...["h3", ".line", ".links"].map((s) => li.querySelector(s).cloneNode(true)));
    const h = document.createElement("h2");
    h.textContent = caption.firstChild.textContent;
    caption.firstChild.replaceWith(h);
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

const flip = (by) => tune(channel + by);
$("next").onclick = $("nextkey").onclick = () => flip(1);
$("prev").onclick = () => flip(-1);
$("power").onclick = () => power(room.classList.contains("off"));
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "ArrowRight") flip(1);
  else if (e.key === "ArrowLeft") flip(-1);
  else if (e.key >= "0" && e.key < String(total)) tune(+e.key);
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
// First the TV comes closer. Then every channel gets a stretch of scrolling of
// its own, and the guide follows. The dial works at any point.
const run = $("run"), set = $("set");
let far, scrolled = 0;

const near = () => room.clientHeight * 0.7;
const start = () => near() * 1.15;
const stretch = () => room.clientHeight * 0.75;

function go(n) {
  if (!calm.matches) scrollTo(0, run.offsetTop + start() + (n - 1 + 0.3) * stretch());
  else scrollTo(0, 0);
  tune(n);
}

function frame() {
  const y = -run.getBoundingClientRect().top;
  const p = calm.matches ? 0 : Math.min(1, Math.max(0, y / near()));
  room.style.setProperty("--p", p);
  room.style.setProperty("--z", set.offsetWidth / far);
  if (calm.matches) return;
  const n = y < start() ? 0 : Math.min(shows.length, 1 + Math.floor((y - start()) / stretch()));
  if (n !== scrolled) tune((scrolled = n));
}

function measure() {
  room.style.setProperty("--p", 0);
  far = set.offsetWidth;
  run.style.height = calm.matches ? "" : `${start() + shows.length * stretch() + room.clientHeight}px`;
  frame();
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
new ResizeObserver(measure).observe(room);
calm.addEventListener("change", measure);
