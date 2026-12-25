class BroadcastAudio {
  private ac: AudioContext | null = null;
  public muted = false;

  public unlock(): void {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ac ??= new AudioCtx();
      if (this.ac.state !== 'running' && !this.muted) {
        void this.ac.resume();
      }
    } catch {
      // Audio unavailable
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.cancelSpeech();
    }
    this.unlock();
    if (this.ac) {
      if (m) {
        void this.ac.suspend();
      } else {
        void this.ac.resume();
      }
    }
  }

  private env(node: AudioScheduledSourceNode & AudioNode, vol: number, dur: number, at = 0, rise = 0.005): void {
    if (!this.ac) return;
    const g = this.ac.createGain();
    const t = this.ac.currentTime + at;
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + rise);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    node.connect(g).connect(this.ac.destination);
    node.start(t);
    node.stop(t + dur);
  }

  public tone(f: number, to: number, vol: number, dur: number, at = 0): void {
    if (!this.ac || this.muted) return;
    try {
      const o = this.ac.createOscillator();
      const t = this.ac.currentTime + at;
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(10, to), t + dur);
      this.env(o, vol, dur, at);
    } catch {
      // ignore
    }
  }

  public noise(f: number, to: number, q: number, vol: number, dur: number, rise: number): void {
    if (!this.ac || this.muted) return;
    try {
      const sr = this.ac.sampleRate;
      const buf = this.ac.createBuffer(1, Math.max(1, Math.floor(sr * dur)), sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const n = this.ac.createBufferSource();
      const filter = this.ac.createBiquadFilter();
      const t = this.ac.currentTime;
      n.buffer = buf;
      filter.type = 'bandpass';
      filter.Q.value = q;
      filter.frequency.setValueAtTime(f, t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
      n.connect(filter);

      const g = this.ac.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + rise);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      filter.connect(g).connect(this.ac.destination);
      n.start(t);
      n.stop(t + dur);
    } catch {
      // ignore
    }
  }

  public tap(): void {
    this.tone(580, 320, 0.08, 0.045);
  }

  public hit(): void {
    this.noise(1800, 900, 1, 0.75, 0.08, 0.002);
    this.tone(420, 150, 0.5, 0.12);
  }

  public bounce(): void {
    this.tone(200, 80, 0.45, 0.14);
  }

  public swoosh(): void {
    this.noise(300, 3500, 2, 0.75, 0.45, 0.2);
  }

  public roar(): void {
    this.noise(700, 1100, 0.6, 0.65, 3.2, 0.45);
    this.noise(1800, 1500, 1.5, 0.24, 2.8, 0.7);
    [0, 0.5, 1.1].forEach((a) => this.tone(1700, 2500, 0.06, 0.3, a));
  }

  public fanfare180(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone(freq, freq * 1.01, 0.16, 0.28, i * 0.09);
    });
  }

  public cancelSpeech(): void {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore
    }
  }

  public speak(text: string): void {
    if (this.muted) return;
    try {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.92;
      u.pitch = 0.88;
      synth.speak(u);
    } catch {
      // ignore
    }
  }
}

export const broadcastAudio = new BroadcastAudio();
