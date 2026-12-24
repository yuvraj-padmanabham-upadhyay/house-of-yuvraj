const $ = (i) => document.getElementById(i);

function initButlerLauncher() {
  const button = $("butler-toggle"),
    close = $("butler-close"),
    panel = $("butler");
  if (!button || !panel) return;

  button.addEventListener("click", () => {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) $("butler-input")?.focus();
  });
  close?.addEventListener("click", () => panel.classList.remove("open"));
}

if (document.readyState === "loading")
  addEventListener("DOMContentLoaded", initButlerLauncher, { once: true });
else
  initButlerLauncher();
const key = (d) =>
  d.getFullYear() +
  "-" +
  String(d.getMonth() + 1).padStart(2, "0") +
  "-" +
  String(d.getDate()).padStart(2, "0");
const at = (k) => new Date(k + "T12:00:00"),
  shift = (k, n) => {
    const d = at(k);
    d.setDate(d.getDate() + n);
    return key(d);
  };
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
let S = {},
  col = null,
  today = key(new Date());
try {
  S = JSON.parse(localStorage.getItem("house") || "{}");
} catch (e) {}
const day = (k) => S["d-" + (k || today)] || {},
  P = () => S.profile || {};
const timers = {};
function saveLocal() {
  try {
    localStorage.setItem("house", JSON.stringify(S));
  } catch (e) {}
}
function sync(id) {
  if (!col) return;
  clearTimeout(timers[id]);
  timers[id] = setTimeout(
    () =>
      col
        .doc(id)
        .set(S[id])
        .then(() => ($("sync").textContent = "Saved to your private ledger."))
        .catch(
          () =>
            ($("sync").textContent =
              "Could not save online. Kept on this device."),
        ),
    500,
  );
}
function put(id, p) {
  const before = done(today);
  S[id] = { ...S[id], ...p, at: Date.now() };
  saveLocal();
  sync(id);
  render();
  const after = done(today);
  QUESTS.forEach((q) => {
    if (after[q[0]] && !before[q[0]]) {
      win(q[1] + " conquered. 100 crowns.");
      const quest = document.querySelector(`.quest[href="#${q[0]}"]`);
      if (quest) {
        quest.classList.remove("pop");
        void quest.offsetWidth;
        quest.classList.add("pop");
        setTimeout(() => quest.classList.remove("pop"), 700);
      }
    }
  });
}
const set = (p, k) => put("d-" + (k || today), p);

const QUESTS = [
  [
    "dawn",
    "The Dawn Road",
    "Wake and run",
    '<circle cx="32" cy="38" r="14" fill="#f6e3a6"/><path d="M4 46H60V60H4Z" fill="#12302a"/><path d="M28 46L14 62H50L36 46Z" fill="#c5a862"/>',
  ],
  [
    "study",
    "The Library",
    "Study 5 hours or more",
    '<g fill="#c5a862"><rect x="12" y="14" width="10" height="38"/><rect x="25" y="20" width="10" height="32" fill="#7a2e38"/><rect x="38" y="10" width="10" height="42" fill="#eee8d8"/></g><path d="M8 54H56" stroke="#f6e3a6" stroke-width="4"/>',
  ],
  [
    "teach",
    "The Schoolroom",
    "Teach your student",
    '<rect x="8" y="12" width="48" height="32" fill="#0a1f1b" stroke="#c5a862" stroke-width="3"/><path d="M16 24H40M16 33H32" stroke="#eee8d8" stroke-width="3"/><path d="M20 44L14 58M44 44L50 58" stroke="#c5a862" stroke-width="3"/>',
  ],
  [
    "gym",
    "The Arena",
    "Train, push and pull",
    '<path d="M14 32H50" stroke="#eee8d8" stroke-width="5"/><g fill="#c5a862"><rect x="6" y="18" width="9" height="28" rx="3"/><rect x="49" y="18" width="9" height="28" rx="3"/></g>',
  ],
  [
    "sleep",
    "The Night Chamber",
    "Bed by 10, up by 6",
    '<circle cx="32" cy="32" r="20" fill="#f6e3a6"/><circle cx="42" cy="25" r="17" fill="#1a3f37"/>',
  ],
];

function sleptOk(d) {
  return !!(
    d.bed &&
    d.wake &&
    d.bed >= "18:00" &&
    d.bed <= "22:00" &&
    d.wake <= "06:00"
  );
}
function done(k) {
  const d = day(k),
    sun = at(k).getDay() == 0,
    h = d.h || {};
  return {
    dawn: sun || (d.rmin || 0) >= 10 || !!h.run,
    study: (d.hours || 0) >= 5,
    teach: !!d.taught,
    gym: sun || !!d.gym,
    sleep: sleptOk(d),
  };
}
function stats() {
  const s = {
    crowns: 0,
    streak: 0,
    best: 0,
    hours: 0,
    run: 0,
    push: 0,
    pull: 0,
    classes: 0,
    nights: 0,
    vow: 0,
    wt: 0,
  };
  const ks = Object.keys(S)
    .filter((k) => k.startsWith("d-"))
    .map((k) => k.slice(2))
    .sort();
  if (!ks.length) return s;
  let run = 0;
  for (let k = ks[0]; k <= today; k = shift(k, 1)) {
    const d = day(k),
      x = done(k),
      real = !!S["d-" + k];
    let n = 0;
    if (real) {
      n = Object.values(x).filter(Boolean).length;
      s.crowns += n * 100;
    }
    s.hours += d.hours || 0;
    s.run += d.rmin || 0;
    if (d.taught) s.classes++;
    if (x.sleep) s.nights++;
    if ((d.h || {}).vow) {
      s.vow++;
      s.crowns += 100;
    }
    s.push = Math.max(s.push, d.push || 0);
    s.pull = Math.max(s.pull, d.pull || 0);
    if (d.weight) s.wt = d.weight;
    if (real && n >= 4 && x.study) run++;
    else if (k < today) run = 0;
    s.best = Math.max(s.best, run);
  }
  s.streak = run;
  return s;
}

let houseAudio, masterGain, jazzTimer, audioMuted = false;
let soundtrack = null,
  activeTheme = "",
  activePlaylist = [],
  activeTrack = 0;

const HOUSE_MUSIC = {
  jazz: ["audio/jazz.mp3"],
  dawn: ["audio/loser.mp3"],
  gym: [
    "audio/back-in-black.mp3",
    "audio/hells-bells.mp3",
    "audio/highway-to-hell.mp3",
    "audio/tnt.mp3",
    "audio/thunderstruck.mp3",
  ],
  sleep: ["audio/vivaldi-presto.mp3"],
  base: ["audio/base.mp3"],
};

function playHouseTheme(theme) {
  if (audioMuted) {
    activeTheme = theme;
    return;
  }
  ensureHouseAudio();
  activeTheme = theme;

  let names;
  if (theme === "hall") names = HOUSE_MUSIC.jazz;
  else if (theme === "dawn") names = HOUSE_MUSIC.dawn;
  else if (theme === "gym") names = HOUSE_MUSIC.gym;
  else if (theme === "sleep") names = HOUSE_MUSIC.sleep;
  else names = HOUSE_MUSIC.base;

  if (activePlaylist.join("|") === names.join("|")) {
    if (soundtrack && soundtrack.paused) soundtrack.play().catch(() => {});
    return;
  }

  activePlaylist = names;
  activeTrack = 0;
  playActiveTrack();
}

function playActiveTrack() {
  if (!activePlaylist.length || audioMuted) return;
  if (soundtrack) {
    soundtrack.pause();
    soundtrack.currentTime = 0;
  }

  soundtrack = new Audio(activePlaylist[activeTrack]);
  soundtrack.preload = "auto";
  soundtrack.loop = activePlaylist.length === 1;
  soundtrack.volume = 0;
  soundtrack.play().then(() => {
    const fade = setInterval(() => {
      if (soundtrack.volume >= 0.42) {
        clearInterval(fade);
      } else {
        soundtrack.volume = Math.min(0.42, soundtrack.volume + 0.035);
      }
    }, 90);
  }).catch(() => {
    if (activeTheme === "hall") startJazz();
  });

  soundtrack.onended = () => {
    if (activePlaylist.length > 1) {
      activeTrack = (activeTrack + 1) % activePlaylist.length;
      playActiveTrack();
    }
  };
}

function setTrackMuted(muted) {
  if (soundtrack) soundtrack.volume = muted ? 0 : 0.42;
}

function ensureHouseAudio() {
  if (calm) return null;
  if (!houseAudio) {
    houseAudio = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = houseAudio.createGain();
    masterGain.gain.value = 0.06;
    masterGain.connect(houseAudio.destination);
  }
  if (houseAudio.state === "suspended") houseAudio.resume();
  return houseAudio;
}

function tone(frequency, duration, type = "sine", volume = 0.08, delay = 0) {
  const ctx = ensureHouseAudio();
  if (!ctx || audioMuted) return;
  const oscillator = ctx.createOscillator(),
    gain = ctx.createGain(),
    at = ctx.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  oscillator.connect(gain).connect(masterGain);
  oscillator.start(at);
  oscillator.stop(at + duration + 0.05);
}

function effect(kind = "chime") {
  if (kind === "win") {
    tone(392, 0.45, "triangle", 0.11);
    tone(523.25, 0.55, "triangle", 0.09, 0.08);
    tone(659.25, 0.65, "triangle", 0.08, 0.16);
  } else if (kind === "open") {
    tone(261.63, 0.55, "sine", 0.08);
    tone(329.63, 0.7, "sine", 0.06, 0.12);
  } else {
    tone(523.25, 0.2, "sine", 0.05);
  }
}

function startJazz() {
  const ctx = ensureHouseAudio();
  if (!ctx || jazzTimer || audioMuted) return;
  const chords = [
    [261.63, 329.63, 392, 493.88],
    [293.66, 369.99, 440, 493.88],
    [220, 261.63, 329.63, 440],
    [174.61, 220, 261.63, 349.23],
  ];
  let step = 0;
  jazzTimer = setInterval(() => {
    if (audioMuted) return;
    const chord = chords[step++ % chords.length];
    chord.forEach((frequency, index) => tone(frequency / 2, 2.4, "triangle", 0.045, index * 0.04));
  }, 1800);
}

function setMuted(muted) {
  audioMuted = muted;
  setTrackMuted(muted);
  if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : 0.06, houseAudio.currentTime, 0.04);
  const button = $("sound-toggle");
  if (button) {
    button.textContent = muted ? "×" : "♪";
    button.setAttribute("aria-pressed", String(muted));
    button.setAttribute("aria-label", muted ? "Enable sound" : "Mute sound");
  }
}

function toast(t) {
  const e = $("toast");
  e.textContent = t;
  e.classList.add("show");
  clearTimeout(e.t);
  e.t = setTimeout(() => e.classList.remove("show"), 2600);
}
function burst(n) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i");
    c.className = "coin";
    c.style.left = Math.random() * 100 + "vw";
    c.style.top = "-20px";
    document.body.append(c);
    c.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${Math.random() * 80 - 40}px,105vh) rotateY(1080deg)`,
        },
      ],
      {
        duration: 1400 + Math.random() * 1200,
        delay: Math.random() * 400,
        easing: "cubic-bezier(.4,0,.8,1)",
      },
    ).onfinish = () => c.remove();
  }
}
function win(t) {
  effect("win");
  toast(t);
  burst(36);
}

function map(x) {
  for (const k in x) {
    const e = $("pin-" + k);
    if (e) e.classList.toggle("done", x[k]);
  }
}
function road(on) {
  document
    .querySelector("[data-page=dawn] .hero")
    .classList.toggle("running", on);
}
function lib(h, lit) {
  let o = '<rect width="360" height="200" fill="#2a1d17"/>';
  let n = Math.min(40, Math.round(h * 4));
  for (let r = 0; r < 2; r++) {
    const y = 82 + r * 90;
    o += `<rect x="14" y="${y}" width="260" height="8" fill="#8a6a3a"/>`;
    for (let i = 0; i < 20; i++) {
      const has = r * 20 + i < n,
        bh = 44 + ((i * 13 + r * 7) % 20);
      o += `<rect x="${18 + i * 12.6}" y="${y - bh}" width="11" height="${bh}" fill="${has ? ["#7a2e38", "#c5a862", "#2f6b58", "#eee8d8", "#355070"][(i + r) % 5] : "none"}" stroke="#8a6a3a" stroke-opacity="${has ? 1 : 0.35}"/>`;
    }
  }
  o +=
    '<rect x="290" y="150" width="54" height="8" fill="#c5a862"/><rect x="308" y="96" width="18" height="54" fill="#eee8d8"/>';
  if (lit)
    o +=
      '<circle cx="317" cy="80" r="40" fill="#f6b94a" opacity=".18" class="glow"/><path class="flame" d="M317 96q-14-14 0-34q14 20 0 34Z" fill="#ffc75a"/>';
  $("lib").innerHTML = o;
}
function boardArt(n) {
  $("classno").textContent = "Class number " + (n + 1);
}
let mode = "push",
  reps = 0;
function ring() {
  $("ring").style.setProperty(
    "--f",
    Math.min(100, (reps / (mode == "push" ? 51 : 10)) * 100) + "%",
  );
}
function marks() {
  const t = [...(P().tests || [])].sort((a, b) => a.date.localeCompare(b.date)),
    m = $("marks");
  let o = "";
  for (const v of [0, 50, 100])
    o += `<path d="M28 ${140 - v * 1.3}H315" stroke="#4d6b60"/><text x="0" y="${144 - v * 1.3}" font-size="11" fill="#b9c2b3">${v}%</text>`;
  const l = t.slice(-10),
    pc = (x) => Math.round((x.got / x.max) * 100),
    X = (i) => (l.length < 2 ? 170 : 40 + (i * 265) / (l.length - 1));
  o +=
    `<polyline fill="none" stroke="#f6e3a6" stroke-width="3" points="${l.map((x, i) => X(i) + "," + (140 - pc(x) * 1.3)).join(" ")}"/>` +
    l
      .map(
        (x, i) =>
          `<circle cx="${X(i)}" cy="${140 - pc(x) * 1.3}" r="5" fill="#f6e3a6"/>`,
      )
      .join("");
  m.innerHTML = o;
  $("trend").textContent = !l.length
    ? "Add his first test to start the chart."
    : l.length < 2
      ? `Latest score: ${pc(l[0])}%.`
      : `Latest score: ${pc(l.at(-1))}%, ${pc(l.at(-1)) >= pc(l.at(-2)) ? "up" : "down"} from ${pc(l.at(-2))}% last time.`;
  list(
    "tests",
    t.slice().reverse(),
    (x) => `${x.date}, ${x.sub}: ${x.got} of ${x.max}`,
    (x) =>
      put("profile", { tests: (P().tests || []).filter((y) => y.id != x.id) }),
  );
}
function list(id, items, text, remove) {
  const u = $(id);
  u.textContent = "";
  for (const x of items) {
    const li = document.createElement("li"),
      a = document.createElement("span");
    a.textContent = text(x);
    li.append(a);
    if (remove) {
      const b = document.createElement("button");
      b.textContent = "×";
      b.setAttribute("aria-label", "Remove");
      b.onclick = () => remove(x);
      li.append(b);
    }
    u.append(li);
  }
}
function fill(id, v) {
  const e = $(id);
  if (document.activeElement !== e) e.value = v ?? "";
}
const bar = (id, f) =>
  ($(id).style.width = Math.max(0, Math.min(1, f)) * 100 + "%");
const ASK = [
  "What was the best moment of today?",
  "What wasted your time today, and how will you block it tomorrow?",
  "What did you learn that surprised you?",
  "What did you do for your family today?",
  "What are you proud of today?",
  "What felt hard, and what would make it easier?",
  "Who did you talk to that made your day better?",
];
const RANKS = [
  ["Apprentice", 0],
  ["Clerk", 1000],
  ["Gentleman", 3000],
  ["Baron", 7000],
  ["Earl", 15000],
  ["Magnate", 30000],
];

function render() {
  const s = stats(),
    d = day(),
    x = done(today);
  let i = 0;
  while (i < 5 && s.crowns >= RANKS[i + 1][1]) i++;
  $("rank").textContent = RANKS[i][0];
  $("worth").textContent = s.crowns;
  $("streak").textContent = s.streak;
  bar(
    "rankbar",
    i < 5 ? (s.crowns - RANKS[i][1]) / (RANKS[i + 1][1] - RANKS[i][1]) : 1,
  );
  $("next").textContent =
    i < 5
      ? `${RANKS[i + 1][1] - s.crowns} crowns to ${RANKS[i + 1][0]}. A streak day needs study plus 3 more quests.`
      : "Highest rank held.";
  map(x);
  $("quests").innerHTML = QUESTS.map(
    (q) =>
      `<a class="quest${x[q[0]] ? " done" : ""}" href="#${q[0]}" style="--p:url(img/${{ dawn: "path", study: "desk", teach: "hall", gym: "arena", sleep: "stars" }[q[0]]}.webp)"><div><h3>${q[1]}</h3><span class="mu">${q[2]}</span></div><span>${x[q[0]] ? "✦ Won" : "Play"}</span></a>`,
  ).join("");
  const v = (d.h || {}).vow;
  $("vow").className = v ? "gold" : "";
  $("vow").textContent = v ? "❖ Vow sealed" : "❖ Seal the Vow";
  $("vow").setAttribute("aria-pressed", !!v);
  $("ask").textContent = ASK[at(today).getDay()];
  fill("answer", d.answer);
  fill("rmin", d.rmin);
  fill("rkm", d.rkm);
  $("rtot").textContent =
    `${Math.round(s.run)} of 1000 running minutes banked.`;
  bar("rbar", s.run / 1000);
  $("hrs").textContent = d.hours || 0;
  bar("hbar", (d.hours || 0) / 5);
  lib(d.hours || 0, !!candle);
  list(
    "slots",
    d.slots || [],
    (z) => `${z.sub}, ${z.hr} h: ${z.from || "?"} to ${z.to || "?"}`,
    (z) =>
      set({
        slots: d.slots.filter((y) => y.id != z.id),
        hours: Math.max(0, (d.hours || 0) - z.hr),
      }),
  );
  boardArt(s.classes - (d.taught ? 1 : 0));
  fill("ttopic", d.ttopic);
  fill("tnote", d.tnote);
  fill("thw", d.thw);
  $("tdone").textContent = d.taught
    ? "Class recorded ✦"
    : "Ring the bell: class done";
  const p = P();
  fill("kname", p.kname);
  fill("kclass", p.kclass);
  fill("kweak", p.kweak);
  $("kidh").textContent = (p.kname || "My student") + "'s report card";
  marks();
  list(
    "sets",
    d.sets || [],
    (z) => `${z.m == "push" ? "Push-ups" : "Pull-ups"}: ${z.n} reps`,
  );
  $("reps").textContent = reps;
  ring();
  $("mpush").className = mode == "push" ? "gold" : "";
  $("mpull").className = mode == "pull" ? "gold" : "";
  $("ptxt").textContent = `Push-ups: best set ${Math.max(5, s.push)} of 51`;
  bar("pbar", (s.push - 5) / 46);
  $("utxt").textContent = `Pull-ups: best set ${s.pull} of 10`;
  bar("ubar", s.pull / 10);
  $("gdone").textContent = d.gym
    ? "Session recorded ✦"
    : "Gym session complete";
  fill("bed", d.bed);
  fill("wake", d.wake);
  $("sres").textContent = sleptOk(d)
    ? "✦ A perfect night."
    : d.bed && d.wake
      ? "Not quite this time. Aim for 10 and 6 tonight."
      : "Log both times to score last night.";
  let n = "";
  for (let j = 6; j >= 0; j--) {
    const k = shift(today, -j),
      ok = sleptOk(day(k));
    n += `<div class="c"><div class="big">${ok ? "🌕" : "🌑"}</div><span class="mu">${at(k).getDate()}</span></div>`;
  }
  $("nights").innerHTML = n;
  fill("weight", d.weight);
  const w = s.wt || 89;
  $("wtxt").textContent = `${w} kg now, goal 75 kg`;
  bar("wbar", (89 - w) / 14);
  fill("nda", p.nda || "2027-04-11");
  fill("cuet", p.cuet);
  const left = (v, n) =>
    v
      ? `${Math.max(0, Math.round((at(v) - at(today)) / 864e5))} days to ${n}`
      : "";
  $("count").textContent = [
    left(p.nda || "2027-04-11", "NDA"),
    left(p.cuet, "CUET"),
  ]
    .filter(Boolean)
    .join(" and ");
  let wh = 0,
    wq = 0;
  for (let j = 0; j < 7; j++) {
    const k = shift(today, -j);
    wh += day(k).hours || 0;
    if (S["d-" + k]) wq += Object.values(done(k)).filter(Boolean).length;
  }
  $("week").textContent = `Last 7 days: ${wh} study hours, ${wq} quests won.`;
  fill("priority", p.priority);
  list(
    "dist",
    [
      ["First quest", s.crowns > 0],
      ["Seven day streak", s.best >= 7],
      ["Thirty day streak", s.best >= 30],
      ["Hundred study hours", s.hours >= 100],
      ["Ten classes taught", s.classes >= 10],
      ["Seven perfect nights", s.nights >= 7],
      ["Twenty-five push-ups", s.push >= 25],
      ["Fifty-one push-ups", s.push >= 51],
      ["First pull-up", s.pull >= 1],
      ["Iron word, 21 days", s.vow >= 21],
    ],
    (z) => (z[1] ? "✦ " : "🔒 ") + z[0],
  );
}

const load = (k) => {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch (e) {
      return null;
    }
  },
  keep = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
let running = load("house-run"),
  candle = load("house-candle");
const mmss = (t) => {
  const s = Math.floor((Date.now() - t) / 1000);
  return (
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0")
  );
};
function clocks() {
  if (running) $("rclock").textContent = mmss(running);
  $("rbtn").textContent = running ? "Stop running" : "Start running";
  $("sbtn").textContent = candle ? "Snuff the candle" : "Light the candle";
  if (candle) $("sclock").textContent = mmss(candle) + " of focus";
}
$("rbtn").onclick = () => {
  if (running) {
    const m = Math.floor((Date.now() - running) / 6e4);
    running = null;
    keep("house-run", null);
    road(false);
    if (m) set({ rmin: (day().rmin || 0) + Math.min(m, 180) });
    else toast("Under a minute, not recorded.");
  } else {
    running = Date.now();
    keep("house-run", running);
    road(true);
  }
  clocks();
};
$("sbtn").onclick = () => {
  if (candle) {
    const q = Math.min(4, Math.round((Date.now() - candle) / 9e5) / 4);
    candle = null;
    keep("house-candle", null);
    $("sclock").textContent = q
      ? q + " hours added"
      : "Under 8 minutes, not added";
    if (q) set({ hours: (day().hours || 0) + q });
    else render();
  } else {
    candle = Date.now();
    keep("house-candle", candle);
    render();
  }
  clocks();
};
$("sadd").onclick = () => {
  const hr = +$("shr").value;
  if (!(hr > 0 && hr <= 12)) return toast("Enter hours between 0.25 and 12.");
  const d = day();
  const z = {
    id: Date.now(),
    sub: $("sub").value,
    hr,
    from: $("sfrom").value.trim(),
    to: $("sto").value.trim(),
  };
  $("sfrom").value = $("sto").value = "";
  set({ slots: [...(d.slots || []), z], hours: (d.hours || 0) + hr });
  toast("Shelved. Add timed hours only once.");
};
const num = (e) =>
  e.target.value === "" ? null : Math.max(0, +e.target.value);
for (const id of ["rmin", "rkm", "weight"])
  $(id).onchange = (e) => set({ [id]: num(e) });
for (const id of ["ttopic", "tnote", "thw", "answer", "bed", "wake"])
  $(id).onchange = (e) => set({ [id]: e.target.value });
for (const id of ["kname", "kclass", "kweak", "nda", "cuet", "priority"])
  $(id).onchange = (e) => put("profile", { [id]: e.target.value });
$("tdone").onclick = () =>
  set({
    taught: !day().taught,
    ttopic: $("ttopic").value,
    tnote: $("tnote").value,
    thw: $("thw").value,
  });
$("gdone").onclick = () => set({ gym: !day().gym });
$("vow").onclick = () => set({ h: { ...day().h, vow: !(day().h || {}).vow } });
$("madd").onclick = () => {
  const got = $("mgot").value,
    max = +$("mmax").value,
    sub = $("msub").value.trim(),
    date = $("mdate").value || today;
  if (!sub || got === "" || !(max > 0) || +got > max || +got < 0) {
    $("merr").textContent =
      "Enter a subject, marks, and a total no smaller than the marks.";
    return;
  }
  $("merr").textContent = "";
  $("mgot").value = "";
  put("profile", {
    tests: [
      ...(P().tests || []),
      { id: Date.now(), sub, date, got: +got, max },
    ],
  });
};
for (const m of ["push", "pull"])
  $("m" + m).onclick = () => {
    if (m != mode) {
      mode = m;
      reps = 0;
      render();
    }
  };
$("tap").onclick = () => {
  reps++;
  $("reps").textContent = reps;
  ring();
  const a = document.querySelector("[data-page=gym] .hero");
  a.classList.remove("hit");
  void a.offsetWidth;
  a.classList.add("hit");
};
$("undo").onclick = () => {
  reps = Math.max(0, reps - 1);
  $("reps").textContent = reps;
  ring();
};
let restT;
$("endset").onclick = () => {
  if (!reps) return;
  const d = day(),
    n = reps,
    record = n > Math.max(mode == "push" ? 5 : 0, stats()[mode]);
  reps = 0;
  set({
    sets: [...(d.sets || []), { m: mode, n }],
    [mode]: Math.max(d[mode] || 0, n),
  });
  if (record) win("New record: " + n + " reps.");
  let t = 60;
  clearInterval(restT);
  restT = setInterval(() => {
    $("rest").textContent = t ? `Rest ${t--} seconds` : "Next set.";
    if ($("rest").textContent == "Next set.") clearInterval(restT);
  }, 1000);
};
const hm = () => new Date().toTimeString().slice(0, 5);
$("bednow").onclick = () => {
  const t = hm();
  if (t >= "12:00") {
    set({ bed: t }, shift(today, 1));
    toast("Bedtime saved at " + t + ". Sleep well.");
  } else {
    set({ bed: t });
    toast("Saved. It is past midnight, so aim earlier tonight.");
  }
};
$("wakenow").onclick = () => {
  set({ wake: hm() });
  toast("Good morning. Wake time saved.");
};

const PAGES = [
  "hall",
  "dawn",
  "study",
  "teach",
  "student",
  "gym",
  "sleep",
  "ledger",
];
function route() {
  const h = location.hash.slice(1),
    p = PAGES.includes(h) ? h : "hall";
  $("welcome").hidden = !!h;
  document.body.dataset.theme = p;
  document.querySelectorAll("[data-page]").forEach((e) => {
    const on = e.dataset.page == p;
    e.hidden = !on;
    e.classList.remove("page");
    if (on) {
      void e.offsetWidth;
      e.classList.add("page");
    }
  });
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.setAttribute(
        "aria-current",
        a.hash == "#" + p || (p == "student" && a.hash == "#teach")
          ? "page"
          : "false",
      ),
    );
  playHouseTheme(p);
  scrollTo(0, 0);
}
addEventListener("hashchange", route);
if (!calm)
  addEventListener(
    "scroll",
    () =>
      document.documentElement.style.setProperty(
        "--par",
        Math.min(scrollY * 0.35, 220) + "px",
      ),
    { passive: true },
  );
for (const [a, b] of [
  ["6:00", "Rise and run"],
  ["7:00", "Bath and puja"],
  ["7:45", "Study"],
  ["3:30", "Tuition"],
  ["5:45", "Gym"],
  ["8:30", "Revision"],
  ["10:00", "Lights out"],
]) {
  const r = $("table").insertRow();
  r.insertCell().textContent = a;
  r.insertCell().textContent = b;
}
const hr = new Date().getHours();
const greeting =
  hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : hr < 21 ? "Good evening" : "Good night";
$("greet").textContent = greeting;
$("arrival-greet").textContent = greeting + ", Master Yuvraj";
const arrivalLines =
  hr < 12
    ? ["A fresh page awaits.", "The morning is yours to command.", "Shall we begin with the hardest task?"]
    : hr < 17
      ? ["The house is ready for the next task.", "One disciplined afternoon builds tomorrow.", "Your chair in the Library is waiting."]
      : hr < 21
        ? ["Let us make tonight count.", "The last hours deserve clear purpose.", "Your house stands ready for the evening."]
        : ["Prepare for a proper rest.", "The house grows quiet.", "Tomorrow will be stronger for tonight's sleep."];
$("arrival-line").textContent = arrivalLines[Math.floor(Math.random() * arrivalLines.length)];

if (!location.hash && !calm) {
  setTimeout(() => $("arrival").classList.add("done"), 4200);
  setTimeout(() => $("arrival").hidden = true, 5300);
} else {
  $("arrival").hidden = true;
}
const R = {
  Unstoppable: "Spend it on your hardest subject first.",
  Calm: "A calm mind studies well. Open the Library.",
  Tired: "Do one half hour, then rest properly. Bed by 10.",
  Low: "Go gently today. One small win is enough, and talking to Mom or a friend can help.",
};
document.querySelectorAll("[data-mood]").forEach(
  (b) =>
    (b.onclick = () => {
      ensureHouseAudio();
      setMuted(false);
      playHouseTheme(location.hash.slice(1) || "hall");
      effect("open");
      set({ mood: b.dataset.mood });
      $("reply").textContent = R[b.dataset.mood];
      document
        .querySelectorAll("[data-mood]")
        .forEach((x) => (x.className = x == b ? "gold" : ""));
    }),
);
$("down").onclick = () => {
  ensureHouseAudio();
  setMuted(false);
  playHouseTheme(location.hash.slice(1) || "hall");
  effect("open");
  $("moodp").scrollIntoView({ behavior: "smooth" });
};

function butlerReply(text) {
  const q = text.toLowerCase();
  if (/stud(y|ying)|exam|class|subject|library/.test(q))
    return "Begin with one 25-minute study block. Choose the hardest subject and set a clear page or chapter to finish.";
  if (/gym|workout|push|pull|exercise|arena/.test(q))
    return "The Arena can wait no longer than one clean warm-up. Start with the rep range you can complete well, then record the set.";
  if (/sleep|bed|tired|wake/.test(q))
    return "Protect the night: put the phone away, keep the room dark, and aim for bed by 10 and rise by 6.";
  if (/tired|low|sad|stress|worried/.test(q))
    return "Keep the target small today. One honest win is enough; rest properly and speak to someone you trust.";
  if (/mood|feel|today|plan|start/.test(q))
    return "Choose today's smallest meaningful win, finish it, then move to the next. Momentum is built in units, not miracles.";
  if (/thank|thanks/.test(q))
    return "Always, Master Yuvraj. The house is better when you move with purpose.";
  if (/hello|hi|hey|good morning|good evening/.test(q))
    return "Welcome back. Your Library, Arena, and Ledger are all ready. Which shall we attend to first?";
  return "A sensible next step is to choose one quest, complete the smallest clear action, and record it before moving on.";
}

async function askButler(text, history) {
  const recent = (history || []).slice(-6).map((item) =>
    `${item.role === "assistant" ? "Alfred" : "Yuvraj"}: ${item.text}`,
  ).join("\n");
  const prompt = `You are Alfred, a warm, concise British household butler serving Master Yuvraj. Reply in under 90 words. Help practically with study, fitness, teaching, sleep, planning, and reflection. Never shame him.\n${recent ? `Recent conversation:\n${recent}\n` : ""}Yuvraj: ${text}`;

  try {
    const response = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`);
    if (response.ok) {
      const reply = (await response.text()).trim();
      if (reply) return reply;
    }
  } catch (error) {}

  const endpoint = document.querySelector('meta[name="butler-api"]')?.content?.trim();
  if (endpoint) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: history || [] }),
      });
      const data = await response.json();
      if (response.ok && data.reply) return data.reply;
    } catch (error) {}
  }

  return butlerReply(text);
}

$("chat-form").onsubmit = (event) => {
  event.preventDefault();
  const input = $("chat-input"),
    text = input.value.trim();
  if (!text) return;
  const log = $("chat-log"),
    user = document.createElement("div"),
    reply = document.createElement("div");
  user.className = "chat-message user";
  user.textContent = text;
  reply.className = "chat-message butler";
  reply.textContent = "…";
  log.append(user, reply);
  input.value = "";
  log.scrollTop = log.scrollHeight;
  setTimeout(async () => {
    reply.textContent = await askButler(text);
    log.scrollTop = log.scrollHeight;
  }, 480);
};

const butler = $("butler");
$("butler-toggle").addEventListener("click", () => {
  butler.classList.toggle("open");
  if (butler.classList.contains("open")) $("butler-input").focus();
});
$("butler-close").addEventListener("click", () => butler.classList.remove("open"));
let butlerHistory = [];
$("butler-form").onsubmit = async (event) => {
  event.preventDefault();
  const input = $("butler-input"),
    text = input.value.trim();
  if (!text) return;
  const log = $("butler-log"),
    user = document.createElement("div"),
    reply = document.createElement("div");
  user.className = "chat-message user";
  user.textContent = text;
  reply.className = "chat-message butler";
  reply.textContent = "…";
  log.append(user, reply);
  input.value = "";
  log.scrollTop = log.scrollHeight;
  butlerHistory.push({ role: "user", text });
  reply.textContent = await askButler(text, butlerHistory);
  butlerHistory.push({ role: "assistant", text: reply.textContent });
  butlerHistory = butlerHistory.slice(-20);
  log.scrollTop = log.scrollHeight;
};

if (!calm && window.IntersectionObserver) {
  const io = new IntersectionObserver((es) =>
    es.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.remove("pre");
        io.unobserve(e.target);
      }
    }),
  );
  document.querySelectorAll(".card").forEach((e) => {
    e.classList.add("rv", "pre");
    io.observe(e);
  });
}
setInterval(() => {
  clocks();
  const n = key(new Date());
  if (n != today) {
    today = n;
    reps = 0;
    render();
  }
}, 1000);
road(!!running);
render();
clocks();
route();
if (!location.hash && !calm) {
  addEventListener("pointerdown", () => playHouseTheme("hall"), { once: true });
  addEventListener("keydown", () => playHouseTheme("hall"), { once: true });
}
(async () => {
  const off = () => ($("sync").textContent = "Saved on this device only.");
  try {
    const db = await window.claude?.use("db"),
      u = await window.claude?.use("user"),
      id = u && (await u.id());
    if (!db || !id) return off();
    const c = db.collection("data/users/" + id);
    let first = true;
    c.onSnapshot((q) => {
      if (first && q.metadata?.fromCache && !q.docs.length) return;
      for (const x of q.docs) {
        const v = x.data();
        if (!S[x.id] || v.at >= S[x.id].at)
          S[x.id] = JSON.parse(JSON.stringify(v));
      }
      saveLocal();
      col = c;
      if (first) {
        first = false;
        for (const k in S) {
          const r = q.docs.find((x) => x.id == k);
          if (!r || r.data().at < S[k].at) sync(k);
        }
        $("sync").textContent = "Your private ledger is open.";
      }
      render();
    }, off);
  } catch (e) {
    off();
  }
})();
