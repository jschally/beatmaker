
// CODECHANGERS HOSTED STYLESHEET LOADER
// Order goal:
// 1. codepen-css.css loads first
// 2. arcade.css loads second when addArcadeCSS() is called
// 3. Student CSS in CodePen should still override both
const BEAT_ARCADE_BASE_CSS_URL = "https://beat-arcade.tiiny.site/codepen-css.css";
const BEAT_ARCADE_ARCADE_CSS_URL = "https://beat-arcade.tiiny.site/arcade.css";

function findStudentCssInsertionPoint() {
  const headItems = [...document.head.children];

  return headItems.find(el => {
    const tag = el.tagName ? el.tagName.toLowerCase() : "";
    const href = el.getAttribute ? el.getAttribute("href") || "" : "";
    const isBeatArcadeStyle = el.dataset && el.dataset.beatArcadeStyle === "true";
    const isToneScript = tag === "script" && (el.getAttribute("src") || "").includes("tone");
    const isEngineScript = tag === "script" && (el.getAttribute("src") || "").includes("engine.js");

    if (isBeatArcadeStyle || isToneScript || isEngineScript) return false;

    // CodePen usually places the CSS panel in a style tag.
    if (tag === "style") return true;

    // If the student adds another stylesheet in CodePen settings, let that stay after ours too.
    if (tag === "link" && el.rel === "stylesheet" && !href.includes("beat-arcade.tiiny.site")) return true;

    return false;
  });
}

function loadBeatArcadeStylesheet(id, href) {
  const existing = document.getElementById("beat-arcade-css-" + id);
  if (existing) return existing;

  const link = document.createElement("link");
  link.id = "beat-arcade-css-" + id;
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.beatArcadeStyle = "true";

  const studentCss = findStudentCssInsertionPoint();
  if (studentCss) {
    document.head.insertBefore(link, studentCss);
  } else {
    document.head.appendChild(link);
  }

  return link;
}

function removeBeatArcadeStylesheet(id) {
  const existing = document.getElementById("beat-arcade-css-" + id);
  if (existing) existing.remove();
}

function addBaseCSS() {
  loadBeatArcadeStylesheet("base", BEAT_ARCADE_BASE_CSS_URL);
}

function addArcadeCSS() {
  loadBeatArcadeStylesheet("base", BEAT_ARCADE_BASE_CSS_URL);
  loadBeatArcadeStylesheet("arcade", BEAT_ARCADE_ARCADE_CSS_URL);
}

function removeArcadeCSS() {
  removeBeatArcadeStylesheet("arcade");
}

// Load the base CodePen CSS automatically.
// Students can leave the CodePen CSS panel blank.
addBaseCSS();


const sounds = ["Kick", "Snare", "HiHat", "Clap", "Bass", "Melody"];
const rowClasses = ["kick", "snare", "hihat", "clap", "bass", "melody"];
const steps = 32;

let effectsEnabled = true;
let pianoRollEnabled = true;
let visualizerEnabled = true;
let mixerEnabled = true;
let playing = false;
let currentStep = 0;
let buttons = [];

function repeat16(pattern16) {
  return [...pattern16, ...pattern16];
}

let patterns = [
  repeat16([true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false]),
  repeat16([false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false]),
  repeat16([true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false]),
  repeat16([false, false, false, false, false, false, true, false, false, false, false, false, false, false, true, false]),
  repeat16([true, false, false, false, false, false, false, false, true, false, false, false, false, false, false, false]),
  repeat16([false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false])
];

const defaultBassNotes = repeat16(["C2", "C2", "G1", "G1", "A1", "A1", "F1", "F1", "C2", "C2", "G1", "G1", "A1", "A1", "F1", "F1"]);
const defaultMelodyNotes = repeat16(["C4", "D4", "E4", "G4", "A4", "G4", "E4", "D4", "C4", "D4", "E4", "G4", "A4", "G4", "E4", "D4"]);
let bassNotes = [...defaultBassNotes];
let melodyNotes = [...defaultMelodyNotes];
const noteOptions = ["C", "D", "E", "F", "G", "A", "B"];

const master = new Tone.Gain(0.8).toDestination();
const analyser = new Tone.Analyser("waveform", 256);
master.connect(analyser);

const reverb = new Tone.Reverb({ decay: 2, wet: 0.2 }).connect(master);
const delay = new Tone.FeedbackDelay("8n", 0.15).connect(reverb);
const distortion = new Tone.Distortion(0).connect(delay);

const kick = new Tone.MembraneSynth().connect(distortion);
const deepKick = new Tone.MembraneSynth({ pitchDecay: 0.08, octaves: 6 }).connect(distortion);
const boom = new Tone.MembraneSynth({ pitchDecay: 0.1, octaves: 8 }).connect(distortion);
const snare = new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.2, sustain: 0 } }).connect(distortion);
const clap = new Tone.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 0.001, decay: 0.15, sustain: 0 } }).connect(distortion);
const hihat = new Tone.MetalSynth({ frequency: 250, envelope: { attack: 0.001, decay: 0.05, release: 0.01 }, harmonicity: 5.1, modulationIndex: 32, resonance: 4000, octaves: 1.5 }).connect(distortion);
const bass = new Tone.MonoSynth({ oscillator: { type: "square" }, envelope: { attack: 0.01, decay: 0.1, sustain: 0.3, release: 0.5 } }).connect(distortion);
const melody = new Tone.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.4, release: 0.5 } }).connect(distortion);
const pluck = new Tone.PluckSynth().connect(distortion);
const bell = new Tone.FMSynth({ harmonicity: 3, modulationIndex: 10 }).connect(distortion);
const laser = new Tone.Synth({ oscillator: { type: "sawtooth" }, envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.05 } }).connect(distortion);
const arcade = new Tone.Synth({ oscillator: { type: "square" }, envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.03 } }).connect(distortion);
const chipLead = new Tone.Synth({ oscillator: { type: "pulse" }, envelope: { attack: 0.001, decay: 0.12, sustain: 0.1, release: 0.08 } }).connect(distortion);

const allSources = [kick, deepKick, boom, snare, clap, hihat, bass, melody, pluck, bell, laser, arcade, chipLead];

const instrumentOptions = [
  { id: "kick", name: "Kick Synth" },
  { id: "deepKick", name: "Deep Kick" },
  { id: "snare", name: "Snare Noise" },
  { id: "clap", name: "Clap Noise" },
  { id: "hihat", name: "Hi-Hat Metal" },
  { id: "bass", name: "Bass Synth" },
  { id: "melody", name: "Lead Synth" },
  { id: "pluck", name: "Pluck Guitar" },
  { id: "bell", name: "Arcade Bell" },
  { id: "laser", name: "Laser Zap" },
  { id: "arcade", name: "8-Bit Blip" },
  { id: "chipLead", name: "Chip Lead" },
  { id: "boom", name: "Boom Drop" }
];

const trackSettings = [
  { instrument: "kick", volume: 1.0 },
  { instrument: "snare", volume: 0.85 },
  { instrument: "hihat", volume: 0.65 },
  { instrument: "clap", volume: 0.75 },
  { instrument: "bass", volume: 0.9 },
  { instrument: "melody", volume: 0.8 }
];

const kitPresets = {
  classic: ["kick", "snare", "hihat", "clap", "bass", "melody"],
  arcade: ["boom", "arcade", "chipLead", "laser", "bass", "bell"],
  synthwave: ["deepKick", "clap", "hihat", "snare", "bass", "chipLead"],
  weird: ["laser", "boom", "bell", "arcade", "pluck", "laser"]
};

const grid = document.getElementById("grid");
const noteGrid = document.getElementById("noteGrid");
const trackMixer = document.getElementById("trackMixer");

const sectionMap = {
  sequencer: "sequencerSection",
  visualizer: "visualizerPanel",
  mixer: "mixerPanel",
  effects: "effectsPanel",
  piano: "pianoPanel",
  pads: "padsSection",
  saveTools: "saveBtn"
};

function showSection(name) {
  const id = sectionMap[name];
  if (!id) return;
  const el = document.getElementById(id);
  if (el) el.classList.remove("hiddenSection");
}

function hideSection(name) {
  const id = sectionMap[name];
  if (!id) return;
  const el = document.getElementById(id);
  if (el) el.classList.add("hiddenSection");
}

function setStudioName(name) {
  document.getElementById("studioTitle").textContent = name;
  document.title = name;
}

function setSubtitle(text) {
  document.getElementById("subtitle").textContent = text;
}

function setMission(text) {
  document.querySelector("#missionBox p").textContent = text;
}

function setBPM(number) {
  document.getElementById("bpm").value = number;
  updateBpmFromSlider();
}

function loadGenre(name) {
  document.getElementById("genrePreset").value = name;
  applyGenrePreset();
}

function setKit(name) {
  applyKit(name);
}

function setTrackSound(trackName, soundId) {
  const index = sounds.findIndex(s => s.toLowerCase() === trackName.toLowerCase());
  if (index === -1) return;
  trackSettings[index].instrument = soundId;
  buildSoundMixer();
}

function setPattern(trackName, patternText) {
  const index = sounds.findIndex(s => s.toLowerCase() === trackName.toLowerCase());
  if (index === -1) return;

  let text = patternText.trim();
  if (text.length === 16) text = text + text;
  if (text.length !== 32) {
    alert("Pattern must be 16 or 32 characters long using only 1 and 0.");
    return;
  }

  patterns[index] = text.split("").map(char => char === "1");
  buildGrid();
}


function connectAudioRoute() {
  allSources.forEach(source => source.disconnect());
  if (effectsEnabled) allSources.forEach(source => source.connect(distortion));
  else allSources.forEach(source => source.connect(master));
  applyEffectValues();
}

function applyEffectValues() {
  if (effectsEnabled) {
    reverb.wet.value = Number(document.getElementById("reverb").value);
    delay.wet.value = Number(document.getElementById("delay").value);
    distortion.distortion = Number(document.getElementById("distortion").value);
  } else {
    reverb.wet.value = 0;
    delay.wet.value = 0;
    distortion.distortion = 0;
  }
}

function buildGrid() {
  grid.innerHTML = "";
  buttons = [];
  sounds.forEach((sound, row) => {
    const div = document.createElement("div");
    div.className = "row";
    const label = document.createElement("span");
    label.className = "label";
    label.textContent = sound;
    div.appendChild(label);
    buttons[row] = [];
    for (let col = 0; col < steps; col++) {
      const btn = document.createElement("button");
      btn.className = "step";
      if (col % 8 === 0) btn.classList.add("barStart");
      btn.textContent = col + 1;
      if (patterns[row][col]) btn.classList.add("on", rowClasses[row]);
      btn.onclick = () => {
        patterns[row][col] = !patterns[row][col];
        btn.classList.toggle("on");
        btn.classList.toggle(rowClasses[row]);
      };
      buttons[row][col] = btn;
      div.appendChild(btn);
    }
    grid.appendChild(div);
  });
}

function buildSoundMixer() {
  trackMixer.innerHTML = "";
  sounds.forEach((sound, row) => {
    const card = document.createElement("div");
    card.className = "trackCard";
    const title = document.createElement("strong");
    title.textContent = sound;
    card.appendChild(title);

    const select = document.createElement("select");
    instrumentOptions.forEach(option => {
      const opt = document.createElement("option");
      opt.value = option.id;
      opt.textContent = option.name;
      select.appendChild(opt);
    });
    select.value = trackSettings[row].instrument;
    select.onchange = () => trackSettings[row].instrument = select.value;
    card.appendChild(select);

    const volLabel = document.createElement("label");
    volLabel.textContent = "Volume";
    card.appendChild(volLabel);

    const volume = document.createElement("input");
    volume.type = "range";
    volume.min = "0";
    volume.max = "1";
    volume.step = "0.01";
    volume.value = trackSettings[row].volume;
    volume.oninput = () => trackSettings[row].volume = Number(volume.value);
    card.appendChild(volume);

    trackMixer.appendChild(card);
  });
}

function applyKit(kitName) {
  const preset = kitPresets[kitName];
  if (!preset) return;
  preset.forEach((instrumentId, index) => trackSettings[index].instrument = instrumentId);
  document.getElementById("soundPack").value = kitName;
  buildSoundMixer();
}

function buildNoteGrid() {
  noteGrid.innerHTML = "";
  createNoteRow("Bass", bassNotes, "2");
  createNoteRow("Melody", melodyNotes, "4");
}

function createNoteRow(labelText, noteArray, octave) {
  const div = document.createElement("div");
  div.className = "row";
  const label = document.createElement("span");
  label.className = "label";
  label.textContent = labelText;
  div.appendChild(label);
  for (let i = 0; i < steps; i++) {
    const select = document.createElement("select");
    select.className = "noteSelect";
    noteOptions.forEach(n => {
      const opt = document.createElement("option");
      opt.value = n + octave;
      opt.textContent = n;
      select.appendChild(opt);
    });
    select.value = noteArray[i];
    select.onchange = () => noteArray[i] = select.value;
    div.appendChild(select);
  }
  noteGrid.appendChild(div);
}

function updateEnvelope() {
  const attack = Number(document.getElementById("attack").value);
  const decay = Number(document.getElementById("decay").value);
  const sustain = Number(document.getElementById("sustain").value);
  const release = Number(document.getElementById("release").value);
  [bass, melody, chipLead].forEach(synth => {
    synth.envelope.attack = attack;
    synth.envelope.decay = decay;
    synth.envelope.sustain = sustain;
    synth.envelope.release = release;
  });
}

function updateBpmFromSlider() {
  const bpm = Number(document.getElementById("bpm").value);
  Tone.Transport.bpm.value = bpm;
  document.getElementById("bpmText").textContent = bpm;
}

function applyGenrePreset() {
  const genre = document.getElementById("genrePreset").value;

  if (genre === "hiphop") {
    setBPM(90);
    patterns[0] = repeat16([true,false,false,false,true,false,false,false,true,false,false,false,true,false,false,false]);
    patterns[1] = repeat16([false,false,false,false,true,false,false,false,false,false,false,false,true,false,false,false]);
    patterns[2] = repeat16([true,false,true,false,true,false,true,false,true,false,true,false,true,false,true,false]);
    patterns[3] = repeat16([false,false,false,false,false,false,true,false,false,false,false,false,false,false,true,false]);
    applyKit("classic");
  }

  if (genre === "edm") {
    setBPM(128);
    patterns[0] = repeat16([true,false,false,false,true,false,false,false,true,false,false,false,true,false,false,false]);
    patterns[1] = repeat16([false,false,false,false,true,false,false,false,false,false,false,false,true,false,false,false]);
    patterns[2] = repeat16([true,true,true,true,true,true,true,true,true,true,true,true,true,true,true,true]);
    patterns[3] = repeat16([false,false,true,false,false,false,true,false,false,false,true,false,false,false,true,false]);
    applyKit("synthwave");
  }

  if (genre === "chiptune") {
    setBPM(140);
    patterns[4] = repeat16([true,false,false,true,false,false,true,false,true,false,false,true,false,false,true,false]);
    patterns[5] = repeat16([true,false,true,false,false,true,false,true,true,false,true,false,false,true,false,true]);
    applyKit("arcade");
  }

  if (genre === "rock") {
    setBPM(110);
    patterns[0] = repeat16([true,false,false,false,true,false,true,false,true,false,false,false,true,false,true,false]);
    patterns[1] = repeat16([false,false,false,false,true,false,false,false,false,false,false,false,true,false,false,false]);
    patterns[3] = repeat16([false,false,false,false,false,false,true,false,false,false,false,false,false,false,true,false]);
    applyKit("classic");
  }

  if (genre === "arcadeBoss") {
    setBPM(150);
    patterns[0] = repeat16([true,false,true,false,true,false,false,true,true,false,true,false,true,false,false,true]);
    patterns[1] = repeat16([false,false,false,true,false,false,false,true,false,false,false,true,false,false,false,true]);
    patterns[2] = repeat16([true,true,false,true,true,true,false,true,true,true,false,true,true,true,false,true]);
    patterns[5] = repeat16([true,false,true,true,false,true,false,true,true,false,true,true,false,true,false,true]);
    applyKit("arcade");
  }

  buildGrid();
}

function triggerInstrument(instrumentId, row, time) {
  const volume = trackSettings[row].volume;
  const bassNote = pianoRollEnabled ? bassNotes[currentStep] : defaultBassNotes[currentStep];
  const melodyNote = pianoRollEnabled ? melodyNotes[currentStep] : defaultMelodyNotes[currentStep];

  if (instrumentId === "kick") kick.triggerAttackRelease("C2", "8n", time, volume);
  if (instrumentId === "deepKick") deepKick.triggerAttackRelease("A1", "8n", time, volume);
  if (instrumentId === "boom") boom.triggerAttackRelease("C1", "4n", time, volume);
  if (instrumentId === "snare") snare.triggerAttackRelease("8n", time, volume);
  if (instrumentId === "clap") clap.triggerAttackRelease("8n", time, volume);
  if (instrumentId === "hihat") hihat.triggerAttackRelease("C4", "16n", time, volume);
  if (instrumentId === "bass") bass.triggerAttackRelease(bassNote, "8n", time, volume);
  if (instrumentId === "melody") melody.triggerAttackRelease(melodyNote, "8n", time, volume);
  if (instrumentId === "pluck") pluck.triggerAttackRelease(melodyNote, time, volume);
  if (instrumentId === "bell") bell.triggerAttackRelease(melodyNote, "8n", time, volume);
  if (instrumentId === "laser") laser.triggerAttackRelease("C6", "16n", time, volume);
  if (instrumentId === "arcade") arcade.triggerAttackRelease(melodyNote, "16n", time, volume);
  if (instrumentId === "chipLead") chipLead.triggerAttackRelease(melodyNote, "8n", time, volume);
}

function triggerRow(row, time) {
  triggerInstrument(trackSettings[row].instrument, row, time);
}

Tone.Transport.bpm.value = 100;
Tone.Transport.scheduleRepeat((time) => {
  if (buttons.length) buttons.flat().forEach(btn => btn.classList.remove("playing"));
  for (let row = 0; row < sounds.length; row++) {
    if (buttons[row]) buttons[row][currentStep].classList.add("playing");
    if (patterns[row][currentStep]) triggerRow(row, time);
  }
  currentStep = (currentStep + 1) % steps;
}, "16n");

document.getElementById("playBtn").onclick = async () => {
  await Tone.start();
  if (!playing) {
    Tone.Transport.start();
    document.getElementById("playBtn").textContent = "■ Stop";
    playing = true;
  } else {
    Tone.Transport.stop();
    document.getElementById("playBtn").textContent = "▶ Play";
    playing = false;
    currentStep = 0;
  }
};

document.getElementById("randomBtn").onclick = () => {
  for (let row = 0; row < patterns.length; row++) {
    for (let col = 0; col < steps; col++) {
      const chance = row === 2 ? 0.45 : 0.25;
      patterns[row][col] = Math.random() < chance;
    }
  }
  buildGrid();
};

document.getElementById("clearBtn").onclick = () => {
  for (let row = 0; row < patterns.length; row++) {
    for (let col = 0; col < steps; col++) patterns[row][col] = false;
  }
  buildGrid();
};

document.getElementById("fasterBtn").onclick = () => {
  setBPM(Math.min(Number(document.getElementById("bpm").value) + 10, 200));
};

document.getElementById("slowerBtn").onclick = () => {
  setBPM(Math.max(Number(document.getElementById("bpm").value) - 10, 60));
};

document.getElementById("effectsToggle").onclick = () => {
  effectsEnabled = !effectsEnabled;
  const btn = document.getElementById("effectsToggle");
  btn.textContent = effectsEnabled ? "Effects: ON" : "Effects: OFF";
  btn.className = effectsEnabled ? "good" : "off";
  document.getElementById("effectsPanel").classList.toggle("hiddenSection", !effectsEnabled);
  connectAudioRoute();
};

document.getElementById("pianoToggle").onclick = () => {
  pianoRollEnabled = !pianoRollEnabled;
  const btn = document.getElementById("pianoToggle");
  btn.textContent = pianoRollEnabled ? "Piano Roll: ON" : "Piano Roll: OFF";
  btn.className = pianoRollEnabled ? "good" : "off";
  document.getElementById("pianoPanel").classList.toggle("hiddenSection", !pianoRollEnabled);
};

document.getElementById("visualizerToggle").onclick = () => {
  visualizerEnabled = !visualizerEnabled;
  const btn = document.getElementById("visualizerToggle");
  btn.textContent = visualizerEnabled ? "Visualizer: ON" : "Visualizer: OFF";
  btn.className = visualizerEnabled ? "good" : "off";
  document.getElementById("visualizerPanel").classList.toggle("hiddenSection", !visualizerEnabled);
};

document.getElementById("mixerToggle").onclick = () => {
  mixerEnabled = !mixerEnabled;
  const btn = document.getElementById("mixerToggle");
  btn.textContent = mixerEnabled ? "Sound Mixer: ON" : "Sound Mixer: OFF";
  btn.className = mixerEnabled ? "good" : "off";
  document.getElementById("mixerPanel").classList.toggle("hiddenSection", !mixerEnabled);
};

document.getElementById("bpm").oninput = updateBpmFromSlider;
document.getElementById("songName").oninput = e => document.getElementById("displayName").textContent = e.target.value || "Untitled Beat";
document.getElementById("genrePreset").onchange = applyGenrePreset;
document.getElementById("soundPack").onchange = e => applyKit(e.target.value);

document.getElementById("classicKitBtn").onclick = () => applyKit("classic");
document.getElementById("arcadeKitBtn").onclick = () => applyKit("arcade");
document.getElementById("synthKitBtn").onclick = () => applyKit("synthwave");
document.getElementById("randomSoundsBtn").onclick = () => {
  trackSettings.forEach(setting => {
    const random = instrumentOptions[Math.floor(Math.random() * instrumentOptions.length)];
    setting.instrument = random.id;
  });
  buildSoundMixer();
};

["attack", "decay", "sustain", "release"].forEach(id => document.getElementById(id).oninput = updateEnvelope);
document.getElementById("reverb").oninput = applyEffectValues;
document.getElementById("delay").oninput = applyEffectValues;
document.getElementById("distortion").oninput = applyEffectValues;

document.getElementById("padKick").onclick = () => kick.triggerAttackRelease("C2", "8n");
document.getElementById("padSnare").onclick = () => snare.triggerAttackRelease("8n");
document.getElementById("padHat").onclick = () => hihat.triggerAttackRelease("C4", "16n");
document.getElementById("padClap").onclick = () => clap.triggerAttackRelease("8n");
document.getElementById("padBass").onclick = () => bass.triggerAttackRelease("C2", "8n");
document.getElementById("padMelody").onclick = () => melody.triggerAttackRelease("C4", "8n");
document.getElementById("padLaser").onclick = () => laser.triggerAttackRelease("C6", "16n");
document.getElementById("padBoom").onclick = () => boom.triggerAttackRelease("C1", "4n");

function getSongData() {
  return {
    app: "CodeChangers Beat Arcade",
    version: "student-starter-v1",
    savedAt: new Date().toISOString(),
    songName: document.getElementById("songName").value || "Untitled Beat",
    bpm: Number(document.getElementById("bpm").value),
    genrePreset: document.getElementById("genrePreset").value,
    soundPack: document.getElementById("soundPack").value,
    patterns: patterns,
    bassNotes: bassNotes,
    melodyNotes: melodyNotes,
    trackSettings: trackSettings
  };
}

function applySongData(song) {
  document.getElementById("songName").value = song.songName || "";
  document.getElementById("displayName").textContent = song.songName || "Untitled Beat";
  setBPM(song.bpm || 100);
  if (song.genrePreset) document.getElementById("genrePreset").value = song.genrePreset;
  if (song.soundPack) document.getElementById("soundPack").value = song.soundPack;
  if (song.patterns) patterns = song.patterns;
  if (song.bassNotes) bassNotes = song.bassNotes;
  if (song.melodyNotes) melodyNotes = song.melodyNotes;
  if (song.trackSettings) {
    song.trackSettings.forEach((setting, index) => {
      if (trackSettings[index]) {
        trackSettings[index].instrument = setting.instrument;
        trackSettings[index].volume = setting.volume;
      }
    });
  }
  buildGrid();
  buildNoteGrid();
  buildSoundMixer();
  document.getElementById("saveStatus").textContent = "Loaded: " + (song.songName || "Untitled Beat");
}

document.getElementById("saveBtn").onclick = () => {
  const song = getSongData();
  localStorage.setItem("codechangersBeatArcadeSong", JSON.stringify(song));
  document.getElementById("saveStatus").textContent = "Saved in this browser: " + song.songName;
};

document.getElementById("loadBtn").onclick = () => {
  const saved = localStorage.getItem("codechangersBeatArcadeSong");
  if (!saved) {
    document.getElementById("saveStatus").textContent = "No saved song found in this browser.";
    return;
  }
  applySongData(JSON.parse(saved));
};

document.getElementById("downloadBtn").onclick = () => {
  const song = getSongData();
  const fileText = JSON.stringify(song, null, 2);
  const blob = new Blob([fileText], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = (song.songName || "codechangers-beat").replaceAll(" ", "-").toLowerCase() + ".json";
  link.click();
  URL.revokeObjectURL(link.href);
  document.getElementById("saveStatus").textContent = "Exported song file: " + song.songName;
};

document.getElementById("importFile").onchange = (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => applySongData(JSON.parse(reader.result));
  reader.readAsText(file);
};

const importBtn = document.createElement("button");
importBtn.textContent = "⬆ Import File";
importBtn.onclick = () => document.getElementById("importFile").click();
document.querySelector(".topbar .controls").appendChild(importBtn);

const canvas = document.getElementById("visualizer");
const ctx = canvas.getContext("2d");

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);
  if (!visualizerEnabled) return;
  const values = analyser.getValue();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#00f5ff";
  ctx.shadowBlur = 12;
  ctx.shadowColor = "#ff2bd6";
  ctx.beginPath();
  for (let i = 0; i < values.length; i++) {
    const x = (i / (values.length - 1)) * canvas.width;
    const y = ((values[i] + 1) / 2) * canvas.height;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,225,77,.35)";
  ctx.beginPath();
  for (let x = 0; x < canvas.width; x += 45) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
  }
  for (let y = 0; y < canvas.height; y += 30) {
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
  }
  ctx.stroke();
}

buildGrid();
buildNoteGrid();
buildSoundMixer();
connectAudioRoute();
drawVisualizer();
