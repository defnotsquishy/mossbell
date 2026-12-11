/* Mossbell • The Lime Oak theme. All voices are synthesized locally. */
(() => {
  'use strict';

  let ctx, score, fx, master, strings, harp, rustle;
  let musicVolume = .65, effectsVolume = .8;
  let place = 'menu', beat = 0, next = 0, phrase, attemptFailed = false;
  const last = Object.create(null);
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const clamp = n => Math.max(0, Math.min(1, Number(n) || 0));
  const chance = n => (Math.random() - .5) * n;

  // Each row spans six eighths. Chord voicings (bass first), then bell notes.
  // A dot is a rest. A quieter second statement leaves room for the forest.
  const chords = {
    d: [38, 53, 57, 64], b: [34, 53, 57, 62], f: [41, 53, 57, 60],
    c: [36, 52, 55, 62], g: [31, 50, 58, 65], a: [33, 52, 57, 60],
    s: [33, 52, 55, 62], e: [31, 50, 57, 60], h: [34, 50, 57, 64],
    i: [36, 52, 58, 62], j: [38, 50, 55, 58], k: [41, 52, 57, 60]
  };
  const suites = {
    menu: [.386, [
      'd 81 . 76 74 . .', 'b . 77 76 74 . .', 'f 72 . 69 . . 72', 'c 67 . . . . .',
      'g 70 . 74 77 . .', 'a 76 . 72 69 . .', 'b . . 65 69 72 .', 's 74 . . . . .',
      'k 81 . 76 77 . 79', 'h 81 . . 76 . .', 'g 77 . 74 . 70 .', 'c 72 . . . . 76',
      'd 77 . 81 84 . .', 'b 81 . . 77 . .', 'e . 74 72 67 . .', 's 69 . . . . .'
    ]],
    forest: [.337, [
      'f . 72 77 81 . .', 'c . . 79 76 74 .', 'd 69 . 72 74 . .', 'b . . . . . .',
      'g 70 . 74 69 . .', 'c 67 . . 72 . 76', 'k 77 . . . . .', 'a . . . . . .',
      'b . . 74 77 . 81', 'f 84 . . 81 . .', 'c 79 . 76 74 . .', 'd . . . 69 . .',
      'g 70 . 67 . 65 .', 'a 69 . 72 76 . .', 'b 74 . . . 77 .', 'c 72 . . . . .'
    ]],
    cavern: [.455, [
      'j 74 . . 69 . .', 'h . . . . . 64', 'a 65 . . 64 . .', 'd 62 . . . . .',
      'g . . 69 70 . .', 'i . 74 . 76 . .', 'b 69 . . . . .', 's . . . . . .'
    ]],
    boss: [.223, [
      'j 74 . 69 70 . 69', 'd 65 . . 64 65 .', 'b 62 . 65 69 . .', 's . 67 64 69 . .',
      'j 74 . 76 77 . 81', 'i 82 . . 79 . .', 'h 81 . 77 76 . .', 's 74 . 72 69 . .'
    ]],
    end: [.416, [
      'k 81 . 76 77 . .', 'b . . 81 84 . .', 'g 82 . . 81 79 .', 'c 76 . . . . .',
      'd 77 . 74 69 . .', 'b 70 . 74 77 . .', 'c 79 . 76 72 . .', 'f 77 . . . . .'
    ]]
  };
  for (const suite of Object.values(suites)) {
    suite[1] = suite[1].map(row => {
      const [name, ...notes] = row.split(' ');
      return [chords[name], notes.map(Number)];
    });
  }

  function gain(out, level) {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(out);
    return g;
  }

  // A pair of distant, dark reflections instead of a long convolution.
  function channel(level, width) {
    const volume = gain(master, level), dry = gain(volume, 1);
    for (const side of [-1, 1]) {
      const delay = ctx.createDelay(1), low = ctx.createBiquadFilter();
      delay.delayTime.value = side === 1 ? .431 : .287;
      low.type = 'lowpass';
      low.frequency.value = 2350;
      dry.connect(delay);
      delay.connect(low);
      low.connect(gain(delay, .27));
      const send = gain(volume, width);
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = side * .74;
        low.connect(pan);
        pan.connect(send);
      } else low.connect(send);
    }
    return { dry, volume };
  }

  function note(out, wave, freq, time, amp, attack, length, endFreq, hold = 0) {
    const osc = ctx.createOscillator(), envelope = gain(out, 0);
    if (typeof wave === 'string') osc.type = wave;
    else osc.setPeriodicWave(wave);
    osc.frequency.setValueAtTime(freq, time);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, time + length * .82);
    const env = envelope.gain;
    env.setValueAtTime(0, time);
    env.linearRampToValueAtTime(amp, time + attack);
    if (hold) {
      env.linearRampToValueAtTime(amp * .77, time + hold);
      env.linearRampToValueAtTime(0, time + length);
    } else env.exponentialRampToValueAtTime(.00003, time + length);
    osc.connect(envelope);
    osc.start(time);
    osc.stop(time + length + .01);
  }

  function bell(out, pitch, t, strength, duration) {
    const f = hz(pitch);
    note(out, 'sine', f, t, strength, .012, duration);
    note(out, 'sine', f * 2.007, t, strength * .29, .006, duration * .68);
    note(out, 'sine', f * 3.98, t, strength * .105, .004, duration * .27);
  }

  function air(out, t, amp, startFreq, endFreq, length, attack = .009) {
    const src = ctx.createBufferSource(), band = ctx.createBiquadFilter();
    const env = gain(out, 0);
    src.buffer = rustle;
    src.loop = true;
    band.type = 'bandpass';
    band.Q.value = .65;
    band.frequency.setValueAtTime(startFreq, t);
    band.frequency.exponentialRampToValueAtTime(endFreq, t + length);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(amp, t + attack);
    env.gain.exponentialRampToValueAtTime(.00003, t + length);
    src.connect(band);
    band.connect(env);
    src.start(t, Math.random());
    src.stop(t + length + .01);
  }

  function scoreBeat(t) {
    const [eighth, lines] = suites[place], index = Math.floor(beat / 6);
    const i = beat % 6, repeat = Math.floor(index / lines.length) % 2;
    const [chord, melody] = lines[index % lines.length];
    const rush = place === 'boss', deep = place === 'cavern';
    if (i === 0) {
      const bar = 6 * eighth;
      chord.forEach((n, j) => {
        const f = hz(n), amp = j === 0 ? .062 : .029;
        note(phrase, strings, f * .998, t, amp, bar * .31, bar * 1.35, f, bar * .87);
        if (j) note(phrase, 'sine', f * 1.005, t, amp * .58, bar * .39, bar * 1.28, f * 1.002, bar * .8);
      });
      if (!rush && !(index % 2)) {
        air(phrase, t, deep ? .034 : .044, 660, 220, bar * 3.8, bar * 1.5);
      }
      if (!rush && !deep && index % 5 === 3) {
        const f = 1880 + chance(540), start = t + bar * .36;
        note(phrase, 'sine', f, start, .013, .054, .22, f * 1.38);
        note(phrase, 'sine', f * 1.17, start + .21, .009, .04, .17, f * .81);
      }
    }
    const pattern = rush ? [0, 1, 2, 0, 3, 2] : repeat ? [0, 2, 3, 1, -1, 2] : [0, -1, 2, 3, 1, -1];
    let k = pattern[i];
    if (k >= 0 && (!deep || !(i % 3))) {
      const f = hz(chord[k] + (k === 0 ? 12 : 0));
      note(phrase, harp, f, t + .014 + chance(.015), (k ? .039 : .057) + chance(.007), .007, rush ? .63 : 1.65);
    }
    if (rush && i % 3 === 0) {
      note(phrase, 'sine', 135, t, .127, .008, .4, 42);
      air(phrase, t, .104, 730, 128, .16);
    }
    if (melody[i] && !(repeat && index % 4 === 2)) {
      const pitch = melody[i] - (repeat && index % 4 < 2 ? 12 : 0);
      bell(phrase, pitch, t + .008 + chance(.012), (repeat ? .056 : .076) + chance(.007), rush ? 1.1 : deep ? 3.7 : 2.2);
    }
    beat++;
    next += eighth;
  }

  function schedule() {
    if (ctx.state !== 'running' || !musicVolume || document.hidden) return;
    const t = ctx.currentTime;
    if (next < t) next = t + .015;
    while (next < t + .24) scoreBeat(next);
  }

  function startPhrase() {
    const t = ctx.currentTime;
    if (phrase) {
      const old = phrase;
      old.gain.setTargetAtTime(0, t, .22);
      setTimeout(() => old.disconnect(), 1700);
    }
    phrase = gain(score.dry, 1);
    beat = 0;
    next = t + .08;
    schedule();
  }

  function unlock() {
    if (attemptFailed) return;
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        master = gain(ctx.destination, .96);
        score = channel(musicVolume, .185);
        fx = channel(effectsVolume, .086);
        const wave = harmonics => ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
        strings = wave([0, 1, .32, .19, .074, .045, .01]);
        harp = wave([0, 1, .58, .19, .065, .08, .031, .02]);
        rustle = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = rustle.getChannelData(0);
        for (let j = 0; j < data.length; j++) data[j] = chance(2);
        startPhrase();
        setInterval(schedule, 110);
        document.addEventListener('visibilitychange', () => {
          master.gain.setTargetAtTime(document.hidden ? 0 : .96, ctx.currentTime, .055);
          if (!document.hidden) schedule();
        });
      }
      if (ctx.state !== 'running') ctx.resume().then(schedule).catch(() => {});
    } catch {
      // Browsers with audio disabled must still allow play.
      attemptFailed = true;
    }
  }

  function set(music, effects) {
    musicVolume = clamp(music);
    effectsVolume = clamp(effects);
    if (!score || !fx) return;
    score.volume.gain.setTargetAtTime(musicVolume, ctx.currentTime, .025);
    fx.volume.gain.setTargetAtTime(effectsVolume, ctx.currentTime, .025);
  }

  function scene(name) {
    if (name === place || !Object.prototype.hasOwnProperty.call(suites, name)) return;
    place = name;
    if (score && !attemptFailed) startPhrase();
  }

  function play(name) {
    if (!fx || !effectsVolume || attemptFailed) return;
    const t = ctx.currentTime + .006, dest = fx.dry;
    if (t - last[name] < (name === 'move' ? .055 : .039)) return;
    last[name] = t;
    const ring = (pitch, delay, volume, length) => bell(dest, pitch, t + delay, volume, length);
    const run = (pitches, gap, volume, tail) => pitches.forEach((p, i) => ring(p, i * gap, volume, tail));
    switch (name) {
      case 'move':
        ring(81, 0, .065, .34);
        note(dest, harp, 441, t, .055, .005, .128);
        break;
      case 'select':
        ring(74, 0, .103, .88);
        ring(81, .076, .087, 1.14);
        break;
      case 'back':
        run([76, 69], .06, .076, .56);
        break;
      case 'dialog':
        note(dest, harp, 484 + chance(46), t, .065, .014, .26, 612);
        break;
      case 'save':
        run([62, 69, 74, 77, 81], .113, .105, 2.57);
        break;
      case 'win':
        run([65, 72, 77, 81, 84, 89], .152, .099, 3.02);
        break;
      case 'chime':
        run([81, 86], .066, .102, 1.31);
        break;
      case 'gate':
        air(dest, t, .31, 148, 412, 1.29, .25);
        note(dest, strings, 73.4, t, .126, .23, 1.35, 146.8);
        ring(62, .34, .13, 2.12);
        ring(69, .5, .091, 1.67);
        break;
      case 'jump':
        air(dest, t, .128, 440, 2240, .24);
        note(dest, 'sine', 245, t, .079, .013, .24, 572);
        break;
      case 'land':
      case 'step': {
        const heavy = name === 'land', pitch = 144 + chance(35);
        air(dest, t, heavy ? .216 : .077, 1190 + chance(520), 340, heavy ? .22 : .106);
        note(dest, 'sine', pitch, t, heavy ? .145 : .053, .007, heavy ? .23 : .118, 72);
        break;
      }
      case 'dash':
        air(dest, t, .235, 2900, 317, .44, .037);
        note(dest, 'sine', 770, t, .061, .038, .35, 224);
        break;
      case 'swing':
        air(dest, t, .208, 632, 3230, .204, .062);
        note(dest, 'sine', 953, t, .047, .028, .187, 354);
        break;
      case 'hit':
        air(dest, t, .308, 2112, 292, .173);
        note(dest, harp, 224, t, .155, .003, .201, 64);
        ring(86, .009, .045, .36);
        break;
      case 'hurt':
        air(dest, t, .204, 1082, 188, .44);
        note(dest, strings, 326, t, .143, .009, .432, 76);
        note(dest, strings, 255, t + .05, .108, .011, .52, 80);
        break;
    }
  }

  window.Music = { unlock, set, scene, play };
})();
