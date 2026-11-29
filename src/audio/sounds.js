function noiseBuffer(context, seconds) {
  const rate = context.sampleRate || 44100;
  const length = Math.max(1, Math.floor(rate * seconds));
  const buffer = context.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }
  return buffer;
}

function sourceFromBuffer(context, buffer) {
  const source = context.createBufferSource();
  source.buffer = buffer;
  return source;
}

function playShapedNoise(context, destination, {
  seconds,
  fromFrequency,
  toFrequency,
  filterType,
  peak,
  q = 0.8,
}) {
  const now = context.currentTime || 0;
  const source = sourceFromBuffer(context, noiseBuffer(context, seconds));
  const filter = context.createBiquadFilter();
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(fromFrequency, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFrequency), now + seconds);
  const gain = context.createGain();
  gain.gain.setValueAtTime(peak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(now);
  source.stop(now + seconds + 0.02);
}

function playTone(context, destination, { frequency, seconds, peak, slideTo }) {
  const now = context.currentTime || 0;
  const oscillator = context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, now);
  if (slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  }
  const gain = context.createGain();
  gain.gain.setValueAtTime(peak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(now);
  oscillator.stop(now + seconds + 0.02);
}

export function playGunshot(context, destination) {
  playShapedNoise(context, destination, {
    seconds: 0.16,
    fromFrequency: 1800,
    toFrequency: 140,
    filterType: 'lowpass',
    peak: 0.85,
    q: 0.7,
  });
  playTone(context, destination, { frequency: 95, slideTo: 45, seconds: 0.12, peak: 0.45 });
}

export function playHit(context, destination) {
  playTone(context, destination, { frequency: 1680, slideTo: 920, seconds: 0.22, peak: 0.28 });
  playTone(context, destination, { frequency: 2460, slideTo: 1400, seconds: 0.14, peak: 0.08 });
}

export function playMiss(context, destination) {
  playShapedNoise(context, destination, {
    seconds: 0.18,
    fromFrequency: 3200,
    toFrequency: 500,
    filterType: 'bandpass',
    peak: 0.22,
    q: 1.4,
  });
  playTone(context, destination, { frequency: 110, slideTo: 60, seconds: 0.1, peak: 0.16 });
}

export function playClick(context, destination) {
  playTone(context, destination, { frequency: 2100, seconds: 0.035, peak: 0.12 });
}

export function playKlappziel(context, destination) {
  playShapedNoise(context, destination, {
    seconds: 0.2,
    fromFrequency: 420,
    toFrequency: 70,
    filterType: 'lowpass',
    peak: 0.4,
    q: 0.6,
  });
  playTone(context, destination, { frequency: 180, slideTo: 55, seconds: 0.16, peak: 0.32 });
}

export function playFigur(context, destination) {
  playShapedNoise(context, destination, {
    seconds: 0.09,
    fromFrequency: 500,
    toFrequency: 120,
    filterType: 'lowpass',
    peak: 0.2,
    q: 0.5,
  });
}

export function playSchritt(context, destination) {
  playShapedNoise(context, destination, {
    seconds: 0.045,
    fromFrequency: 900,
    toFrequency: 180,
    filterType: 'lowpass',
    peak: 0.07,
    q: 0.5,
  });
}

export function playEinstieg(context, destination) {
  playTone(context, destination, { frequency: 620, slideTo: 280, seconds: 0.08, peak: 0.16 });
  playTone(context, destination, { frequency: 140, seconds: 0.1, peak: 0.18 });
}

export function playAusstieg(context, destination) {
  playTone(context, destination, { frequency: 240, slideTo: 90, seconds: 0.12, peak: 0.16 });
}

/** Dauerschleife für Motor oder Rotor. Der Pegel 0 bleibt angeschlossen und ist still. */
export function createAntrieb(context, destination, { frequenz }) {
  let source = null;
  let osc = null;
  let filter = null;
  let gain = null;

  function starten() {
    if (source) return;
    source = sourceFromBuffer(context, noiseBuffer(context, 1));
    source.loop = true;
    filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.7;
    filter.frequency.value = frequenz;
    osc = context.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = frequenz;
    gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter);
    filter.connect(gain);
    osc.connect(gain);
    gain.connect(destination);
    source.start();
    osc.start();
  }

  return {
    setPegel(laut, rate) {
      const pegel = Math.max(0, Number(laut) || 0);
      if (pegel <= 0) {
        if (gain) gain.gain.value = 0;
        return;
      }
      starten();
      const faktor = Math.max(0.25, Number(rate) || 1);
      gain.gain.value = pegel;
      filter.frequency.value = frequenz * faktor;
      osc.frequency.value = frequenz * 0.5 * faktor;
    },
    stop() {
      if (!source) return;
      const now = context.currentTime || 0;
      try { source.stop(now); } catch { /* Quelle kann bereits gestoppt sein. */ }
      try { osc.stop(now); } catch { /* Oszillator kann bereits gestoppt sein. */ }
      source.disconnect?.();
      osc.disconnect?.();
      filter.disconnect?.();
      gain.disconnect?.();
      source = null;
      osc = null;
      filter = null;
      gain = null;
    },
  };
}

export function createWind(context, destination) {
  let source = null;
  let lfo = null;
  const nodes = [];

  return {
    start() {
      if (source) return;
      source = sourceFromBuffer(context, noiseBuffer(context, 2));
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 280;
      filter.Q.value = 0.55;
      const gain = context.createGain();
      gain.gain.value = 0.035;
      lfo = context.createOscillator();
      lfo.frequency.value = 0.07;
      const frequencyDepth = context.createGain();
      frequencyDepth.gain.value = 60;
      const amplitudeDepth = context.createGain();
      amplitudeDepth.gain.value = 0.01;
      lfo.connect(frequencyDepth);
      frequencyDepth.connect(filter.frequency);
      lfo.connect(amplitudeDepth);
      amplitudeDepth.connect(gain.gain);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      source.start();
      lfo.start();
      nodes.push(source, filter, gain, lfo, frequencyDepth, amplitudeDepth);
    },
    stop() {
      if (!source) return;
      const now = context.currentTime || 0;
      try { source.stop(now); } catch { /* Quelle kann bereits gestoppt sein. */ }
      try { lfo.stop(now); } catch { /* Oszillator kann bereits gestoppt sein. */ }
      while (nodes.length > 0) nodes.pop().disconnect?.();
      source = null;
      lfo = null;
    },
  };
}

export const proceduralSounds = {
  gunshot: playGunshot,
  hit: playHit,
  miss: playMiss,
  click: playClick,
  klappziel: playKlappziel,
  figur: playFigur,
  schritt: playSchritt,
  einstieg: playEinstieg,
  ausstieg: playAusstieg,
};
