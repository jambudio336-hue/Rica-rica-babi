import { DISCLAIMERS, BOOT_LINES } from "./config.js";
import { read, write, LS } from "./store.js";
import * as dev from "./device.js";

let ac = null, nodes = [], timers = [], running = false;

const el = id => document.getElementById(id);

function flashTick() {
  const f = el("flash");
  f.style.transition = "opacity 60ms";
  f.style.opacity = "0.9";
  setTimeout(() => { f.style.opacity = "0"; }, 55);
  dev.vib([40, 30, 40]);
}

function audio() {
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const master = ac.createGain(); master.gain.value = 0.16; master.connect(ac.destination);

    // sirine
    const osc = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain();
    osc.type = "sawtooth"; osc.frequency.value = 640;
    lfo.frequency.value = 0.32; lg.gain.value = 320;
    lfo.connect(lg); lg.connect(osc.frequency);
    const og = ac.createGain(); og.gain.value = 0.28;
    osc.connect(og); og.connect(master);
    osc.start(); lfo.start();

    // drone horor
    const dr = ac.createOscillator(), dg = ac.createGain();
    dr.type = "sine"; dr.frequency.value = 46; dg.gain.value = 0.5;
    dr.connect(dg); dg.connect(master); dr.start();

    // noise angin
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate);
    const dat = buf.getChannelData(0);
    for (let i = 0; i < len; i++) dat[i] = (Math.random() * 2 - 1) * 0.4;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.7;
    const ng = ac.createGain(); ng.gain.value = 0.12;
    src.connect(bp); bp.connect(ng); ng.connect(master); src.start();

    nodes = [osc, lfo, dr, src];

    // jeritan berkala
    const scream = () => {
      if (!ac) return;
      const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
      o.type = "sawtooth"; f.type = "bandpass"; f.frequency.value = 1500; f.Q.value = 4;
      o.frequency.setValueAtTime(880, ac.currentTime);
      o.frequency.exponentialRampToValueAtTime(230, ac.currentTime + 1.1);
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.3, ac.currentTime + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.3);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(); o.stop(ac.currentTime + 1.4);
    };
    scream();
    timers.push(setInterval(scream, 5200));
  } catch {}
}

export function startSensors() {
  if (running) return;
  running = true;
  audio();
  timers.push(setInterval(flashTick, 720));
  flashTick();
  dev.torch(true);
}

export function stopSensors() {
  running = false;
  timers.forEach(t => clearInterval(t)); timers = [];
  nodes.forEach(n => { try { n.stop(); } catch {} }); nodes = [];
  try { ac?.close(); } catch {} ac = null;
  speechSynthesis.cancel();
  dev.torch(false);
  el("flash").style.opacity = "0";
}

export function init(onEnter) {
  let i = 0;
  const line = el("gLine");
  const txt = DISCLAIMERS.slice().sort(() => Math.random() - 0.5);

  const cycle = () => { line.textContent = txt[i++ % txt.length]; };
  cycle();
  const rot = setInterval(cycle, 3400);
  el("gWarn").textContent = txt[(i + 3) % txt.length];

  el("gSensor").addEventListener("click", () => {
    startSensors();
    el("gSensor").textContent = "⚡ SENSOR AKTIF";
  });

  el("gAgree").addEventListener("change", e => {
    el("gEnter").disabled = !e.target.checked;
  });

  el("gEnter").addEventListener("click", () => {
    clearInterval(rot);
    stopSensors();
    write(LS.agree, true);
    onEnter();
  });

  if (read(LS.agree, false)) el("gAgree").checked = false;
}

export function bootLines() {
  const box = el("bootLog");
  box.innerHTML = "";
  BOOT_LINES.forEach((l, i) => setTimeout(() => { box.innerHTML += l + "\n"; }, i * 105));
  return BOOT_LINES.length * 105 + 320;
}
