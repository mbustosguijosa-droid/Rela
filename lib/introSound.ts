// Sonido de la entrada, sintetizado en el navegador (Web Audio): no descarga ningún archivo.
// - Solo suena después de que la persona toque algo (los navegadores bloquean el audio antes).
// - "Saltar" no lo activa; el botón de silencio se recuerda entre visitas.
// - Al subir el fader, la música entra poco a poco y el filtro se abre ("como si sonara en la sala de al lado").
// - Si hay canción (tu top 4, lo último que escuchaste o algo en tendencia) suena esa; si no carga, un ritmo lo-fi sintetizado.

const KEY = "rela:sound";
const BPM = 92, SIXTEENTH = 60 / BPM / 4;
// Progresión de lo-fi en La menor: Am9 · Fmaj7 · Cmaj7 · G6 (una por compás)
const CHORDS = [[220, 261.63, 329.63, 392, 493.88], [174.61, 220, 261.63, 329.63], [261.63, 329.63, 392, 493.88], [196, 246.94, 293.66, 329.63]];
const BASS = [55, 43.65, 65.41, 49];

type AC = AudioContext;
export type IntroTrack = { src: string; title: string; artist: string; cover: string; kind: "top4" | "recent" | "trend" };
// 0,05 s de silencio: "desbloquea" el reproductor en iOS dentro del gesto aunque la canción aún no haya llegado
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

class IntroSound {
  muted: boolean;
  private ctx: AC | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private crinkle: AudioBuffer | null = null;
  private crackle: AudioBufferSourceNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private next = 0;
  private step = 0;
  private level = 0;
  private lastPop = 0;
  private closed = false;
  private track: IntroTrack | null = null;
  private audio: HTMLAudioElement | null = null;
  /** La canción está sonando de verdad (si no, el ritmo sintetizado la sustituye). */
  private live = false;
  private failed = false;

  constructor() {
    let m = false;
    try { m = localStorage.getItem(KEY) === "0"; } catch { /* sin almacenamiento: con sonido */ }
    this.muted = m;
  }

  /** Llamar desde un gesto (toque, clic, tecla). Crea el audio si hace falta. */
  unlock() {
    if (this.muted || this.closed) return;
    if (!this.ctx) this.build();
    this.ctx?.resume().catch(() => {});
    this.prime();
  }

  /** La canción de la entrada. Puede llegar antes o después del primer toque. */
  setTrack(t: IntroTrack) {
    if (this.closed || this.track?.src === t.src) return;
    this.track = t; this.failed = false;
    if (this.audio) this.play();
  }

  get playing() { return this.live ? this.track : null; }

  /** Dentro del gesto: crea el reproductor y lo conecta al filtro del fader. */
  private prime() {
    if (this.audio || !this.ctx || !this.music) return;
    try {
      const a = new Audio(); a.crossOrigin = "anonymous"; a.loop = true; a.preload = "auto";
      this.ctx.createMediaElementSource(a).connect(this.music);
      a.addEventListener("playing", () => { if (a.src !== SILENT) { this.live = true; this.stopSynth(); } });
      a.addEventListener("error", () => { if (a.src && a.src !== SILENT) this.fail(); });
      this.audio = a;
      if (this.track) this.play();
      else { a.src = SILENT; a.play().then(() => a.pause()).catch(() => {}); }
    } catch { this.audio = null; }
  }

  private play() {
    const a = this.audio; if (!a || !this.track || this.closed) return;
    a.src = this.track.src;
    a.play().catch(() => this.fail());
    // Si en 5 s no suena (red lenta), sigue el ritmo sintetizado
    setTimeout(() => { if (!this.live && !this.closed) this.fail(); }, 5000);
  }

  private fail() {
    if (this.failed) return; this.failed = true; this.live = false;
    try { this.audio?.pause(); } catch { /* nada */ }
    if (this.level > 0.01) this.setLevel(this.level);
  }

  private stopSynth() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }

  get on() { return !!this.ctx && !this.muted && !this.closed; }

  setMuted(m: boolean) {
    this.muted = m;
    try { localStorage.setItem(KEY, m ? "0" : "1"); } catch { /* nada */ }
    if (!m) this.unlock();
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  private build() {
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;
      this.master = ctx.createGain(); this.master.gain.value = 1;
      // Un compresor suave evita picos al juntar bombo, choque y acordes
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
      this.master.connect(comp).connect(ctx.destination);
      this.filter = ctx.createBiquadFilter(); this.filter.type = "lowpass"; this.filter.frequency.value = 220; this.filter.Q.value = 0.7;
      this.music = ctx.createGain(); this.music.gain.value = 0;
      this.music.connect(this.filter).connect(this.master);
      // Ruido blanco (para platos, caja y papel) y un "arrugado" de papel: chasquidos cortos y desiguales
      const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = n;
      const c = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate), cd = c.getChannelData(0);
      let env = 0;
      for (let i = 0; i < cd.length; i++) { if (Math.random() < 0.0016) env = 0.4 + Math.random() * 0.6; env *= 0.9985; cd[i] = (Math.random() * 2 - 1) * env; }
      this.crinkle = c;
      this.needle();
      this.startCrackle();
      if (this.level > 0) this.setLevel(this.level);
    } catch { this.ctx = null; }
  }

  /** Aguja cayendo en el disco: golpe sordo y chasquido. */
  private needle() {
    const ctx = this.ctx!, t = ctx.currentTime + 0.02;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(this.master!); o.start(t); o.stop(t + 0.2);
    this.noiseHit(t, 0.03, 0.25, "highpass", 3000);
  }

  /** Crepitar de vinilo de fondo, muy bajo. */
  private startCrackle() {
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : 0) + (Math.random() * 2 - 1) * 0.012;
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.value = 0.22;
    s.connect(f).connect(g).connect(this.master!); s.start();
    this.crackle = s;
  }

  private noiseHit(t: number, dur: number, gain: number, type: BiquadFilterType, freq: number, dest?: AudioNode, q = 0.8) {
    const ctx = this.ctx!; if (!this.noise) return;
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(dest ?? this.master!); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }

  private kick(t: number, gain = 0.9, dest?: AudioNode) {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g).connect(dest ?? this.music!); o.start(t); o.stop(t + 0.45);
  }

  private tone(t: number, f: number, dur: number, gain: number, type: OscillatorType, detune = 0) {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.06); g.gain.setTargetAtTime(0.0001, t + dur - 0.1, 0.12);
    o.connect(g).connect(this.music!); o.start(t); o.stop(t + dur + 0.5);
  }

  /** Programa las notas un poco por delante del reloj de audio (no depende de los fotogramas). */
  private schedule = () => {
    const ctx = this.ctx; if (!ctx) return;
    while (this.next < ctx.currentTime + 0.25) {
      const s = this.step % 16, bar = Math.floor(this.step / 16) % 4, t = this.next + (s % 2 ? 0.028 : 0); // un poco de swing
      if (s === 0 || s === 10) this.kick(t);
      if (s === 7 && bar % 2) this.kick(t, 0.5);
      if (s === 4 || s === 12) { this.noiseHit(t, 0.16, 0.32, "bandpass", 1800, this.music!, 0.9); this.noiseHit(t, 0.05, 0.2, "highpass", 5000, this.music!); }
      if (s % 2 === 0) this.noiseHit(t, 0.035, s % 4 ? 0.06 : 0.1, "highpass", 8000, this.music!);
      if (s === 0) {
        const bars = 16 * SIXTEENTH;
        CHORDS[bar].forEach((f, i) => { this.tone(t, f, bars, 0.045, "triangle", i % 2 ? 7 : -7); });
        this.tone(t, BASS[bar], bars * 0.5, 0.22, "sine");
        this.tone(t + bars * 0.5, BASS[bar], bars * 0.45, 0.18, "sine");
      }
      this.next += SIXTEENTH; this.step++;
    }
  };

  /** 0 = silencio, 1 = a tope. El ritmo entra y el filtro se abre a la vez. */
  setLevel(x: number) {
    this.level = Math.max(0, Math.min(1, x));
    const ctx = this.ctx; if (!ctx || !this.music || !this.filter) return;
    // Mientras la canción carga suena el ritmo sintetizado; al llegar, entra la canción y el ritmo se retira
    if (this.level > 0.01 && !this.timer && !this.live) { this.next = ctx.currentTime + 0.05; this.timer = setInterval(this.schedule, 60); this.schedule(); }
    const now = ctx.currentTime;
    // Una canción masterizada suena más fuerte que el ritmo sintetizado: algo menos de ganancia
    this.music.gain.setTargetAtTime((this.live ? 0.7 : 0.85) * Math.pow(this.level, 1.25), now, 0.05);
    this.filter.frequency.setTargetAtTime(220 * Math.pow(2, this.level * 5.4), now, 0.06);
  }

  /** Cada objeto que se despliega: un roce de papel corto (con un mínimo de separación). */
  pop() {
    if (!this.on) return;
    const ctx = this.ctx!; if (ctx.currentTime - this.lastPop < 0.055) return; this.lastPop = ctx.currentTime;
    this.noiseHit(ctx.currentTime, 0.09, 0.09, "bandpass", 2200 + Math.random() * 1600, undefined, 1.1);
  }

  /** El flexo se enciende: clic del interruptor. */
  click() {
    if (!this.on) return;
    const t = this.ctx!.currentTime;
    this.noiseHit(t, 0.025, 0.3, "highpass", 4500); this.noiseHit(t + 0.045, 0.02, 0.18, "highpass", 6000);
  }

  /** La hoja se despega: papel arrugándose. */
  peel() {
    if (!this.on || !this.crinkle) return;
    const ctx = this.ctx!, t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = this.crinkle;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 3200; f.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.linearRampToValueAtTime(0, t + 0.6);
    s.connect(f).connect(g).connect(this.master!); s.start(t);
    // y un "fsss" de aire al pasar la hoja
    this.noiseHit(t + 0.15, 0.45, 0.12, "bandpass", 900, undefined, 0.5);
  }

  /** Fader a tope: el tema entra entero con bombo y platillo. */
  drop() {
    if (!this.on) return;
    const ctx = this.ctx!, t = ctx.currentTime;
    this.setLevel(1);
    this.filter!.frequency.cancelScheduledValues(t); this.filter!.frequency.setValueAtTime(14000, t);
    // Con canción, un golpe grave más suave (un bombo encima podría caer a destiempo)
    this.kick(t, this.live ? 0.45 : 1, this.master!);
    this.noiseHit(t, 1.4, this.live ? 0.22 : 0.32, "highpass", 5200);
  }

  /** Se apaga suave y libera el audio (la canción sigue un momento mientras aparece la página). */
  close(after = this.live ? 1.4 : 0.9) {
    if (this.closed) return; this.closed = true;
    const ctx = this.ctx, a = this.audio;
    if (!ctx || !this.master) { try { a?.pause(); } catch { /* nada */ } return; }
    const t = ctx.currentTime, fade = this.live ? 1.8 : 1.1;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t + after);
    this.master.gain.linearRampToValueAtTime(0, t + after + fade);
    setTimeout(() => {
      this.stopSynth();
      try { this.crackle?.stop(); } catch { /* ya parado */ }
      try { a?.pause(); if (a) { a.removeAttribute("src"); a.load(); } } catch { /* nada */ }
      ctx.close().catch(() => {});
    }, (after + fade + 0.2) * 1000);
  }
}

let inst: IntroSound | null = null;
/** El sonido de la entrada actual (uno nuevo cada vez que se vuelve a ver). */
export function introSound(fresh = false) {
  if (typeof window === "undefined") return null;
  if (fresh && inst) inst.close(0);
  if (!inst || fresh) inst = new IntroSound();
  return inst;
}
export type { IntroSound };
