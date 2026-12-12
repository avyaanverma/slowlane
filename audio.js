(() => {
  "use strict";

  const soundscapes = [
    {
      name: "Salt & Sun",
      description: "Ocean wash and warm, slow chords",
      nature: "coast",
      phrase: 9.6,
      harmony: [[43, 55, 59, 62, 69], [40, 55, 59, 62, 66], [36, 52, 55, 59, 62], [38, 54, 57, 60, 64]],
      motifs: [[2, 3, 1], [3, 2], [1, 2, 3], [2, 1]],
      timing: [1.5, 4.3, 7.1],
      tone: "soft",
    },
    {
      name: "Pine Chorus",
      description: "Woodland birds and soft keys",
      nature: "forest",
      phrase: 8.0,
      harmony: [[45, 57, 60, 64, 67], [41, 57, 60, 64, 67], [36, 55, 59, 64, 67], [43, 55, 57, 62, 65]],
      motifs: [[1, 3, 2], [2, 1], [1, 2, 3], [2, 0, 1]],
      timing: [0.8, 2.65, 5.65],
      tone: "felt",
    },
    {
      name: "Rain Glass",
      description: "Steady rain and nocturnal piano",
      nature: "rain",
      phrase: 10.6,
      harmony: [[38, 53, 57, 60, 64], [34, 53, 57, 60, 65], [41, 53, 55, 57, 60], [36, 52, 55, 58, 62]],
      motifs: [[2, 1, 0], [3, 1], [2, 0], [1, 2, 0]],
      timing: [2.1, 4.85, 8.15],
      tone: "felt",
    },
    {
      name: "High Country",
      description: "Alpine wind and airy tones",
      nature: "mountain",
      phrase: 11.8,
      harmony: [[45, 57, 61, 64, 71], [42, 57, 61, 64, 69], [38, 54, 57, 61, 64], [40, 56, 59, 64, 66]],
      motifs: [[3, 2], [1, 3], [2, 3, 1], [2, 1]],
      timing: [2.8, 6.05, 9.25],
      tone: "air",
    },
  ];

  const ambienceLayers = {
    coast: [
      { noise: "brown", type: "lowpass", frequency: 930, volume: 0.23, swell: 0.13, rate: 0.14 },
      { noise: "pink", type: "bandpass", frequency: 1450, volume: 0.095, swell: 0.08, rate: 0.17 },
    ],
    forest: [
      { noise: "pink", type: "lowpass", frequency: 1250, volume: 0.078, swell: 0.042, rate: 0.11 },
      { noise: "white", type: "bandpass", frequency: 5200, volume: 0.017, swell: 0.01, rate: 0.26 },
    ],
    rain: [
      { noise: "pink", type: "highpass", frequency: 610, volume: 0.165, swell: 0.018, rate: 0.055 },
      { noise: "white", type: "bandpass", frequency: 3300, volume: 0.058, swell: 0.015, rate: 0.13 },
    ],
    mountain: [
      { noise: "brown", type: "bandpass", frequency: 460, volume: 0.17, swell: 0.1, rate: 0.085 },
      { noise: "pink", type: "bandpass", frequency: 870, volume: 0.085, swell: 0.06, rate: 0.13 },
    ],
  };

  let context;
  let main;
  let noiseBuffers;
  let room;
  let vehicle;
  let active;
  let selected = 0;
  let muted = false;
  let suspendTimer;
  let available = true;

  const pitch = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const between = (min, max) => min + Math.random() * (max - min);

  function nodeGain(value, destination) {
    const gain = context.createGain();
    gain.gain.value = value;
    gain.connect(destination);
    return gain;
  }

  function filter(type, frequency, q, destination) {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(destination);
    return node;
  }

  function pan(value, destination) {
    if (typeof context.createStereoPanner !== "function") return destination;
    const node = context.createStereoPanner();
    node.pan.value = value;
    node.connect(destination);
    return node;
  }

  function noiseBuffer(color) {
    if (noiseBuffers[color]) return noiseBuffers[color];

    const sampleRate = context.sampleRate;
    const length = sampleRate * 7;
    const overlap = Math.round(sampleRate * 0.28);
    const buffer = context.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel += 1) {
      const samples = new Float32Array(length + overlap);
      let low = 0;
      let middle = 0;
      let high = 0;

      for (let index = 0; index < samples.length; index += 1) {
        const white = between(-1, 1);
        low = 0.998 * low + 0.002 * white;
        middle = 0.984 * middle + 0.016 * white;
        high = 0.825 * high + 0.175 * white;
        if (color === "brown") samples[index] = low * 4 + middle;
        else if (color === "pink") samples[index] = low * 2.6 + middle * 1.35 + high * 0.5 + white * 0.12;
        else samples[index] = white * 0.65;
      }

      const output = buffer.getChannelData(channel);
      output.set(samples.subarray(0, length));
      for (let index = 0; index < overlap; index += 1) {
        const ratio = (index + 1) / overlap;
        output[index] = Math.cos(ratio * Math.PI / 2) * samples[length + index]
          + Math.sin(ratio * Math.PI / 2) * samples[index];
      }
    }

    noiseBuffers[color] = buffer;
    return buffer;
  }

  function makeRoom() {
    const sampleRate = context.sampleRate;
    const length = Math.round(sampleRate * 2.8);
    const impulse = context.createBuffer(2, length, sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const output = impulse.getChannelData(channel);
      let previous = 0;
      for (let index = 0; index < length; index += 1) {
        const position = index / length;
        previous = previous * 0.36 + between(-0.64, 0.64);
        const onset = Math.min(index / (sampleRate * 0.06), 1);
        output[index] = previous * onset * Math.pow(1 - position, 4.2);
      }
    }
    return impulse;
  }

  function loopNoise(color, destination) {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(color);
    source.loop = true;
    source.connect(destination);
    source.start(0, between(0, source.buffer.duration));
    return source;
  }

  function makeVehicle() {
    const engineLevel = nodeGain(0, main);
    const engineFilter = filter("lowpass", 270, 0.28, engineLevel);
    const engine = context.createOscillator();
    engine.type = "triangle";
    engine.frequency.value = 36;
    engine.connect(engineFilter);
    engine.start();

    const exhaustLevel = nodeGain(0, engineLevel);
    const exhaust = context.createOscillator();
    exhaust.type = "sine";
    exhaust.frequency.value = 18;
    exhaust.connect(exhaustLevel);
    exhaust.start();

    const wheelsLevel = nodeGain(0, main);
    const wheelsFilter = filter("lowpass", 430, 0.4, wheelsLevel);
    const wheels = loopNoise("pink", wheelsFilter);
    return { engine, exhaust, exhaustLevel, engineFilter, engineLevel, wheels, wheelsFilter, wheelsLevel, updatedAt: -1, moving: false };
  }

  function prepare() {
    if (context) return true;
    if (!available) return false;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      available = false;
      return false;
    }

    try {
      context = new AudioContext();
    } catch {
      available = false;
      return false;
    }

    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -17;
    compressor.knee.value = 14;
    compressor.ratio.value = 2.4;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.28;
    compressor.connect(context.destination);

    main = nodeGain(0, compressor);
    noiseBuffers = Object.create(null);
    room = makeRoom();
    vehicle = makeVehicle();
    return true;
  }

  function startNature(layer, destination, sources) {
    const level = nodeGain(layer.volume, destination);
    const toneFilter = filter(layer.type, layer.frequency, 0.45, level);
    const source = loopNoise(layer.noise, toneFilter);
    const modulator = context.createOscillator();
    modulator.frequency.value = layer.rate;
    const depth = nodeGain(layer.swell, level.gain);
    modulator.connect(depth);
    modulator.start();
    sources.push(source, modulator);
  }

  function voice(destination, options) {
    const { time, attack, hold, release, volume, frequency, endFrequency, position, type } = options;
    const end = time + attack + hold + release;
    const stereo = pan(position, destination);
    const envelope = nodeGain(0, stereo);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + attack);
    envelope.gain.setValueAtTime(volume, time + attack + hold);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);

    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, end);
    oscillator.connect(envelope);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      if (stereo !== destination) stereo.disconnect();
    };

    oscillator.start(time);
    oscillator.stop(end + 0.02);
  }

  function playChord(session, phraseStart, phraseNumber) {
    const settings = session.settings;
    const phase = phraseNumber % settings.harmony.length;
    const chord = settings.harmony[phase];
    const positions = [0, -0.36, 0.34, -0.18, 0.20];
    chord.forEach((note, index) => {
      const frequency = pitch(note);
      voice(session.music, {
        time: phraseStart + index * 0.19,
        attack: 2.2 + index * 0.2,
        hold: settings.phrase - 4.6,
        release: 4.8,
        frequency,
        endFrequency: frequency * between(0.999, 1.001),
        position: positions[index],
        type: index === 2 ? "triangle" : "sine",
        volume: index === 0 ? 0.047 : 0.026,
      });
    });

    settings.motifs[phase].forEach((interval, index) => {
      const frequency = pitch(chord[interval + 1] + (index === 0 && phase % 2 === 0 ? 12 : 0));
      const time = phraseStart + settings.timing[index];
      const position = [-0.27, 0.29, -0.11][index];
      const felt = settings.tone === "felt";
      const airy = settings.tone === "air";
      voice(session.music, {
        time,
        attack: felt ? 0.045 : airy ? 0.6 : 0.23,
        hold: 0.12,
        release: airy ? 4.2 : 3.1,
        frequency,
        endFrequency: frequency * 0.999,
        position,
        type: felt ? "triangle" : "sine",
        volume: 0.064 - index * 0.006,
      });
      voice(session.music, {
        time,
        attack: felt ? 0.05 : 0.32,
        hold: 0.05,
        release: 1.15,
        frequency: frequency * (airy ? 3 : 2),
        position: -position,
        type: "sine",
        volume: felt ? 0.015 : 0.010,
      });
    });
  }

  function birdCall(session, time) {
    const position = between(-0.62, 0.62);
    const base = between(1400, 2050);
    for (let note = 0; note < 3; note += 1) {
      const frequency = base * (1 + note * 0.06);
      voice(session.birds, {
        time: time + note * 0.19,
        attack: 0.04,
        hold: 0.035,
        release: 0.16,
        frequency,
        endFrequency: frequency * (note === 1 ? 0.80 : 1.29),
        position,
        type: "sine",
        volume: 0.014 - note * 0.002,
      });
    }
  }

  function schedule(session) {
    const now = context.currentTime;
    if (session.nextPhrase < now - 1) session.nextPhrase = now + 0.12;
    if (session.nextBird < now - 1) session.nextBird = now + 0.8;

    if (session.nextPhrase < now + 0.42) {
      playChord(session, session.nextPhrase, session.phraseNumber);
      session.nextPhrase += session.settings.phrase;
      session.phraseNumber += 1;
    }

    if (session.settings.nature === "forest" && session.nextBird < now + 0.42) {
      birdCall(session, session.nextBird);
      session.nextBird += between(7, 15);
    }
  }

  function makeSession(index) {
    const settings = soundscapes[index];
    const output = nodeGain(0, main);
    const reverb = context.createConvolver();
    reverb.buffer = room;
    const wet = nodeGain(0.27, output);
    reverb.connect(wet);

    const music = filter("lowpass", settings.tone === "felt" ? 2850 : 3280, 0.35, output);
    music.connect(reverb);
    const birds = nodeGain(0.85, output);
    birds.connect(reverb);

    const sources = [];
    ambienceLayers[settings.nature].forEach((layer) => startNature(layer, output, sources));
    const now = context.currentTime;
    const session = {
      settings, output, music, birds, sources, index,
      phraseNumber: 0, nextPhrase: now + 0.14, nextBird: now + 1.9,
    };

    output.gain.setTargetAtTime(1, now, 0.35);
    schedule(session);
    session.timer = window.setInterval(() => schedule(session), 125);
    return session;
  }

  function retire(session) {
    window.clearInterval(session.timer);
    const now = context.currentTime;
    const gain = session.output.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, 0.19);
    window.setTimeout(() => {
      session.sources.forEach((source) => {
        source.stop();
        source.disconnect();
      });
      session.output.disconnect();
    }, 1120);
  }

  function writeMaster() {
    main.gain.setTargetAtTime(muted || !active ? 0 : 0.84, context.currentTime, 0.11);
  }

  function select(index) {
    if (!Number.isInteger(index) || !soundscapes[index]) return;
    selected = index;
    if (!active || active.index === index) return;
    retire(active);
    active = makeSession(index);
  }

  function start(index) {
    if (index !== undefined) select(index);
    if (!prepare()) return;
    window.clearTimeout(suspendTimer);
    context.resume().catch(() => {});
    if (!active) active = makeSession(selected);
    writeMaster();
  }

  function mute(value) {
    muted = Boolean(value);
    if (main) writeMaster();
  }

  function drive(speed01, isDriving, powertrain) {
    if (!active || !vehicle) return;
    const now = context.currentTime;
    const moving = Boolean(isDriving);
    if (moving === vehicle.moving && now - vehicle.updatedAt < 0.032) return;
    vehicle.moving = moving;
    vehicle.updatedAt = now;
    const speed = Math.min(1, Math.max(0, Number(speed01) || 0));
    const load = Math.min(1, Math.max(0, Number(powertrain?.throttle) || 0));
    const model = powertrain?.vehicle;
    const motorcycle = model >= 7;
    const muscle = model === 1 || model === 6;
    const rpm = Number(powertrain?.rpm);
    const revs = moving && Number.isFinite(rpm)
      ? Math.max(24, rpm * (motorcycle ? .025 : muscle ? .039 : .031))
      : 36 + 106 * Math.pow(speed, 0.77);
    const shifted = powertrain?.shift > 0;
    vehicle.engine.frequency.setTargetAtTime(revs, now, 0.067);
    vehicle.exhaust.frequency.setTargetAtTime(revs * .5, now, 0.084);
    vehicle.exhaustLevel.gain.setTargetAtTime(motorcycle ? .16 : muscle ? .65 : .31, now, 0.17);
    vehicle.engineFilter.frequency.setTargetAtTime(195 + revs * (1.1 + load * 1.45), now, 0.12);
    vehicle.engineLevel.gain.setTargetAtTime(moving ? .009 + .073 * load * (shifted ? .45 : 1) + .009 * speed : 0, now, 0.10);
    vehicle.wheelsFilter.frequency.setTargetAtTime(260 + 1200 * speed, now, 0.17);
    vehicle.wheelsLevel.gain.setTargetAtTime(moving ? 0.065 * Math.pow(speed, 1.45) : 0, now, 0.18);
  }

  function collect(streak = 1) {
    if (!active || muted || context.state !== "running") return;
    const harmony = active.settings.harmony;
    const chord = harmony[(active.phraseNumber + harmony.length - 1) % harmony.length];
    const count = Math.max(1, Math.floor(Number.isFinite(streak) ? streak : 1));
    const frequency = pitch(chord[2 + (count - 1) % 3] + 12);
    voice(main, {
      time: context.currentTime + .012, attack: .013, hold: .016, release: .25,
      volume: .077, frequency, position: 0, type: "sine",
    });
    voice(main, {
      time: context.currentTime + .033, attack: .016, hold: .010, release: .19,
      volume: .021, frequency: frequency * 2, position: .08, type: "sine",
    });
  }

  function hit() {
    if (!active || muted || context.state !== "running") return;
    voice(main, {
      time: context.currentTime + .009, attack: .011, hold: .015, release: .23,
      volume: .13, frequency: 117, endFrequency: 39, position: 0, type: "triangle",
    });
  }

  function stop() {
    if (!active) return;
    retire(active);
    active = null;
    writeMaster();
    const now = context.currentTime;
    vehicle.moving = false;
    vehicle.engineLevel.gain.setTargetAtTime(0, now, 0.10);
    vehicle.wheelsLevel.gain.setTargetAtTime(0, now, 0.10);
    suspendTimer = window.setTimeout(() => {
      if (!active && context.state === "running") context.suspend().catch(() => {});
    }, 1280);
  }

  window.SlowlaneAudio = {
    tracks: soundscapes.map(({ name, description }) => ({ name, description })),
    start,
    select,
    mute,
    drive,
    collect,
    hit,
    stop,
  };
})();
