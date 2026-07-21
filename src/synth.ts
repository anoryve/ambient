/**
 * Web Audio API Procedural Sound Engine
 * Synthesizes unique music and environmental layers for the 5 family movements in real-time.
 */

class FamilySynthEngine {
  private ctx: AudioContext | null = null;
  private masterVolume: GainNode | null = null;
  private musicVolume: GainNode | null = null;
  private ambientVolume: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  // Active playing nodes tracker to prevent memory leaks and stop correctly
  private activeNodes: { node: AudioNode | OscillatorNode | BiquadFilterNode; stop?: () => void }[] = [];
  private ambientGains: { [key: string]: GainNode } = {};
  private schedulerInterval: number | null = null;

  // Track current playing state
  private isPlaying = false;
  private currentMovementId: number | null = null;
  private tempoMultiplier = 1.0;

  // Sequencer state
  private beatIndex = 0;
  private nextNoteTime = 0.0;
  private lookAhead = 25.0; // millisecond lookahead
  private scheduleAheadTime = 0.1; // schedule notes 100ms in advance

  constructor() {
    // Lazy initialized when user interacts
  }

  public init() {
    if (this.ctx) return;
    
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Create AnalyserNode for real-time audio analysis
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256; // 128 bins, fast and responsive
    
    // Create master gains
    this.masterVolume = this.ctx.createGain();
    this.masterVolume.gain.setValueAtTime(0.8, this.ctx.currentTime);
    
    // Route master volume -> analyser -> destination
    this.masterVolume.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    this.musicVolume = this.ctx.createGain();
    this.musicVolume.gain.setValueAtTime(0.6, this.ctx.currentTime);
    this.musicVolume.connect(this.masterVolume);

    this.ambientVolume = this.ctx.createGain();
    this.ambientVolume.gain.setValueAtTime(0.7, this.ctx.currentTime);
    this.ambientVolume.connect(this.masterVolume);
  }

  public getAnalyser(): AnalyserNode | null {
    this.init();
    return this.analyser;
  }

  public connectHTMLAudio(audio: HTMLAudioElement) {
    this.init();
    if (!this.ctx || !this.musicVolume) return;
    try {
      audio.crossOrigin = "anonymous";
      const source = this.ctx.createMediaElementSource(audio);
      source.connect(this.musicVolume);
    } catch (e) {
      console.warn("Could not connect HTML Audio element to Web Audio graph:", e);
    }
  }

  public start(movementId: number, speedMultiplier: number = 1.0) {
    this.init();
    
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    this.stop();
    
    this.isPlaying = true;
    this.currentMovementId = movementId;
    this.tempoMultiplier = speedMultiplier;
    this.beatIndex = 0;
    
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime;
    }

    // 1. Start synthesized ambient loops
    this.startAmbientLayers(movementId);

    // 2. Start music sequencer loop
    this.startMusicSequencer();
  }

  public stop() {
    this.isPlaying = false;
    this.currentMovementId = null;

    // Clear sequencer interval
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }

    // Stop and clear all active synthesizers
    this.activeNodes.forEach(item => {
      try {
        if (item.stop) {
          item.stop();
        } else if ((item.node as any).stop) {
          (item.node as any).stop();
        }
      } catch (e) {
        // Safe check
      }
    });
    this.activeNodes = [];
    this.ambientGains = {};
  }

  public setMasterVolume(vol: number) {
    this.init();
    if (this.masterVolume && this.ctx) {
      this.masterVolume.gain.setValueAtTime(vol, this.ctx.currentTime);
    }
  }

  public setMusicVolume(vol: number) {
    this.init();
    if (this.musicVolume && this.ctx) {
      this.musicVolume.gain.setValueAtTime(vol, this.ctx.currentTime);
    }
  }

  public setAmbientVolume(soundId: string, vol: number) {
    this.init();
    const gainNode = this.ambientGains[soundId];
    if (gainNode && this.ctx) {
      gainNode.gain.setValueAtTime(vol, this.ctx.currentTime);
    }
  }

  public setTempoMultiplier(speed: number) {
    this.tempoMultiplier = speed;
  }

  private getBPM(movementId: number): number {
    switch (movementId) {
      case 1: return 120;
      case 2: return 134;
      case 3: return 150;
      case 4: return 138;
      case 5: return 98;
      default: return 120;
    }
  }

  /* =========================================================================
     1. THE ENVIRONMENT SYNTHESIZERS (PROURAL AMBIENT SOUND GENERATORS)
     ========================================================================= */

  private startAmbientLayers(movementId: number) {
    if (!this.ctx || !this.ambientVolume) return;

    if (movementId === 1) {
      // 🐦 Morning Birds
      const birdGain = this.createAmbientGain("birds", 0.6);
      this.scheduleProceduralBirdChirps(birdGain);

      // ☕ Espresso Bubbles / dripping
      const coffeeGain = this.createAmbientGain("coffee", 0.4);
      this.scheduleProceduralCoffeeBubbles(coffeeGain);

    } else if (movementId === 2) {
      // 🔔 School Bell
      const bellGain = this.createAmbientGain("bell", 0.5);
      this.scheduleProceduralSchoolBell(bellGain);

      // 🍃 Wind in Trees
      const windGain = this.createAmbientGain("leaves", 0.4);
      this.startProceduralWindInTrees(windGain);

    } else if (movementId === 3) {
      // ⌨️ Keyboard Typing
      const keyboardGain = this.createAmbientGain("keyboard", 0.5);
      this.scheduleProceduralKeyboardTyping(keyboardGain);

      // ✏️ Chalk Writing
      const chalkGain = this.createAmbientGain("chalk", 0.3);
      this.scheduleProceduralChalkWriting(chalkGain);

    } else if (movementId === 4) {
      // 🚗 City Traffic
      const trafficGain = this.createAmbientGain("traffic", 0.4);
      this.startProceduralCityTraffic(trafficGain);

      // 🍳 Sizzling Kitchen
      const cookingGain = this.createAmbientGain("cooking", 0.5);
      this.startProceduralSizzlingKitchen(cookingGain);

    } else if (movementId === 5) {
      // 🦗 Night Crickets
      const cricketsGain = this.createAmbientGain("crickets", 0.6);
      this.startProceduralNightCrickets(cricketsGain);

      // 🌌 Midnight Breeze
      const breezeGain = this.createAmbientGain("breeze", 0.5);
      this.startProceduralMidnightBreeze(breezeGain);
    }
  }

  private createAmbientGain(id: string, defaultVol: number): GainNode {
    if (!this.ctx || !this.ambientVolume) throw new Error("AudioContext uninitialized");
    
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(defaultVol, this.ctx.currentTime);
    gain.connect(this.ambientVolume);
    this.ambientGains[id] = gain;
    return gain;
  }

  // Helper to generate white/pink noise buffer
  private createNoiseBuffer(): AudioBuffer {
    if (!this.ctx) throw new Error("No context");
    const bufferSize = this.ctx.sampleRate * 2; // 2 seconds of noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // 1. Birds chirping: periodic sweet, high pitch sliding sine wave chirps
  private scheduleProceduralBirdChirps(destination: AudioNode) {
    const playChirp = () => {
      if (!this.isPlaying || this.currentMovementId !== 1 || !this.ctx) return;

      const now = this.ctx.currentTime;
      // Generate a cluster of 3-5 little chirps
      const count = Math.floor(Math.random() * 3) + 2;
      let startTime = now;

      for (let i = 0; i < count; i++) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = "sine";
        osc.connect(gain);
        gain.connect(destination);

        const dur = 0.05 + Math.random() * 0.04;
        const startFreq = 2000 + Math.random() * 1500;
        const endFreq = startFreq + 1200 + Math.random() * 1000;

        osc.frequency.setValueAtTime(startFreq, startTime);
        osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + dur);

        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.12, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

        osc.start(startTime);
        osc.stop(startTime + dur);

        this.activeNodes.push({ node: osc });
        startTime += dur + 0.08 + Math.random() * 0.12;
      }

      // Schedule next chirp cluster in 3-7 seconds
      const nextDelay = 3000 + Math.random() * 4000;
      setTimeout(playChirp, nextDelay);
    };

    setTimeout(playChirp, 1500);
  }

  // 2. Coffee drips / bubbling: small soft pops using low frequency clicks filtered
  private scheduleProceduralCoffeeBubbles(destination: AudioNode) {
    const playBubble = () => {
      if (!this.isPlaying || this.currentMovementId !== 1 || !this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      filter.type = "bandpass";
      filter.Q.setValueAtTime(15, now);
      filter.frequency.setValueAtTime(250 + Math.random() * 350, now);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      // Pitch sweep down to mimic expanding bubble popping
      osc.frequency.setValueAtTime(400, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.start(now);
      osc.stop(now + 0.08);

      this.activeNodes.push({ node: osc });

      // Schedule next bubble drip (highly random, steady rhythm like drip-drip)
      const nextDelay = 200 + Math.random() * 800;
      setTimeout(playBubble, nextDelay);
    };

    setTimeout(playBubble, 500);
  }

  // 3. School bell: nostalgic pure ringing bells
  private scheduleProceduralSchoolBell(destination: AudioNode) {
    const playBell = () => {
      if (!this.isPlaying || this.currentMovementId !== 2 || !this.ctx) return;

      const now = this.ctx.currentTime;
      
      // Let's strike the bell twice! Ding, ding!
      for (let k = 0; k < 2; k++) {
        const timeOffset = k * 1.5;
        const strikeTime = now + timeOffset;

        // Frequencies for bell chime (FM-like additive harmony)
        const partials = [500, 755, 1000, 1180, 1560];
        const weights = [0.4, 0.3, 0.2, 0.15, 0.08];

        partials.forEach((freq, idx) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, strikeTime);
          
          osc.connect(gain);
          gain.connect(destination);

          gain.gain.setValueAtTime(0, strikeTime);
          gain.gain.linearRampToValueAtTime(weights[idx] * 0.4, strikeTime + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, strikeTime + 2.5);

          osc.start(strikeTime);
          osc.stop(strikeTime + 2.6);

          this.activeNodes.push({ node: osc });
        });
      }

      // Schedule next bell in 15 seconds
      setTimeout(playBell, 16000);
    };

    setTimeout(playBell, 4000);
  }

  // 4. Wind in trees: Pink noise filtered with sweep
  private startProceduralWindInTrees(destination: AudioNode) {
    if (!this.ctx) return;

    try {
      const buffer = this.createNoiseBuffer();
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(1.5, this.ctx.currentTime);
      filter.frequency.setValueAtTime(500, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      source.start();
      this.activeNodes.push({ node: source, stop: () => source.stop() });

      // LFO filter sweep (periodic swelling of the wind)
      const lfo = this.ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.15, this.ctx.currentTime); // very slow 0.15Hz
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(250, this.ctx.currentTime); // Sweep by +/-250Hz

      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      this.activeNodes.push({ node: lfo, stop: () => lfo.stop() });

    } catch (e) {
      console.error("Failed to start procedural wind:", e);
    }
  }

  // 5. Keyboards typing: brief typewriter-like tactile crackles
  private scheduleProceduralKeyboardTyping(destination: AudioNode) {
    const playKey = () => {
      if (!this.isPlaying || this.currentMovementId !== 3 || !this.ctx) return;

      const now = this.ctx.currentTime;
      // Typer bursts of 2-5 keystrokes
      const strokes = Math.floor(Math.random() * 4) + 2;
      let strokeTime = now;

      for (let i = 0; i < strokes; i++) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1800 + Math.random() * 1200, strokeTime);
        filter.Q.setValueAtTime(8, strokeTime);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, strokeTime);
        gain.gain.linearRampToValueAtTime(0.12, strokeTime + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.001, strokeTime + 0.03);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(destination);

        noise.start(strokeTime);
        noise.stop(strokeTime + 0.04);

        this.activeNodes.push({ node: noise, stop: () => { try { noise.stop(); } catch(e){} } });
        strokeTime += 0.08 + Math.random() * 0.12;
      }

      // Schedule next typing line
      const nextDelay = 800 + Math.random() * 1500;
      setTimeout(playKey, nextDelay);
    };

    setTimeout(playKey, 400);
  }

  // 6. Chalk on board: scraping chalk sounds
  private scheduleProceduralChalkWriting(destination: AudioNode) {
    const playChalk = () => {
      if (!this.isPlaying || this.currentMovementId !== 3 || !this.ctx) return;

      const now = this.ctx.currentTime;
      const drawDuration = 0.2 + Math.random() * 0.4; // 200-600ms swipe
      
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(3200, now);
      filter.Q.setValueAtTime(2.0, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + drawDuration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      // Pitch sweep slightly to mimic speed variation
      filter.frequency.setValueAtTime(3000 + Math.random() * 500, now);
      filter.frequency.linearRampToValueAtTime(2200 + Math.random() * 400, now + drawDuration);

      noise.start(now);
      noise.stop(now + drawDuration);

      this.activeNodes.push({ node: noise, stop: () => { try { noise.stop(); } catch(e){} } });

      // Schedule next math sketch
      const nextDelay = 2500 + Math.random() * 4000;
      setTimeout(playChalk, nextDelay);
    };

    setTimeout(playChalk, 2000);
  }

  // 7. City Traffic: continuous rumbling hum with distant car honks
  private startProceduralCityTraffic(destination: AudioNode) {
    if (!this.ctx) return;

    // Distant traffic rumbling (low-pass filtered white noise)
    try {
      const buffer = this.createNoiseBuffer();
      const rumble = this.ctx.createBufferSource();
      rumble.buffer = buffer;
      rumble.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(150, this.ctx.currentTime); // Muffled hum

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);

      rumble.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      rumble.start();
      this.activeNodes.push({ node: rumble, stop: () => rumble.stop() });

      // Periodically trigger distant car horn beep-beep
      const scheduleHonk = () => {
        if (!this.isPlaying || this.currentMovementId !== 4 || !this.ctx) return;

        const now = this.ctx.currentTime;
        const beepCount = Math.random() > 0.5 ? 2 : 1;
        let beepTime = now;

        for (let j = 0; j < beepCount; j++) {
          const osc1 = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const beepGain = this.ctx.createGain();

          osc1.type = "sine";
          osc1.frequency.setValueAtTime(340, beepTime); // Classic double horn
          
          osc2.type = "sine";
          osc2.frequency.setValueAtTime(450, beepTime);

          osc1.connect(beepGain);
          osc2.connect(beepGain);
          beepGain.connect(destination);

          beepGain.gain.setValueAtTime(0, beepTime);
          beepGain.gain.linearRampToValueAtTime(0.04, beepTime + 0.01);
          beepGain.gain.exponentialRampToValueAtTime(0.001, beepTime + 0.15);

          osc1.start(beepTime);
          osc1.stop(beepTime + 0.16);
          osc2.start(beepTime);
          osc2.stop(beepTime + 0.16);

          this.activeNodes.push({ node: osc1 });
          this.activeNodes.push({ node: osc2 });

          beepTime += 0.22;
        }

        setTimeout(scheduleHonk, 4000 + Math.random() * 6000);
      };

      setTimeout(scheduleHonk, 3000);

    } catch (e) {
      console.error(e);
    }
  }

  // 8. Sizzling Kitchen: cooking in pans using high pass filtered static sizzles
  private startProceduralSizzlingKitchen(destination: AudioNode) {
    if (!this.ctx) return;

    try {
      const buffer = this.createNoiseBuffer();
      const sizzle = this.ctx.createBufferSource();
      sizzle.buffer = buffer;
      sizzle.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(5500, this.ctx.currentTime); // High sparkle

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.05, this.ctx.currentTime); // Soft crackle

      sizzle.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      sizzle.start();
      this.activeNodes.push({ node: sizzle, stop: () => sizzle.stop() });

      // Volume LFO (to simulate liquid boiling or pan stirring)
      const stirrer = this.ctx.createOscillator();
      stirrer.frequency.setValueAtTime(0.4, this.ctx.currentTime); // 0.4Hz wave
      const stirrerGain = this.ctx.createGain();
      stirrerGain.gain.setValueAtTime(0.015, this.ctx.currentTime);

      stirrer.connect(stirrerGain);
      stirrerGain.connect(gain.gain);
      stirrer.start();

      this.activeNodes.push({ node: stirrer, stop: () => stirrer.stop() });

    } catch (e) {
      console.error(e);
    }
  }

  // 9. Crickets chirping: rhythmic high pitch pulsed grains
  private startProceduralNightCrickets(destination: AudioNode) {
    const playCricketsGroup = () => {
      if (!this.isPlaying || this.currentMovementId !== 5 || !this.ctx) return;

      const now = this.ctx.currentTime;
      
      // Schedule 3 rhythmic bursts of cricket chirrups (e.g., ch-ch-ch)
      for (let c = 0; c < 4; c++) {
        const time = now + c * 0.18;
        
        // Use a high-frequency sine modulated rapidly
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(4200, time);

        // Rapid modulation to mimic insect wing vibrating (e.g., 60Hz)
        const modulator = this.ctx.createOscillator();
        modulator.frequency.setValueAtTime(55, time);
        const modGain = this.ctx.createGain();
        modGain.gain.setValueAtTime(400, time);

        modulator.connect(modGain);
        modGain.connect(osc.frequency);

        osc.connect(gain);
        gain.connect(destination);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.06, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

        modulator.start(time);
        osc.start(time);

        modulator.stop(time + 0.13);
        osc.stop(time + 0.13);

        this.activeNodes.push({ node: osc });
        this.activeNodes.push({ node: modulator });
      }

      // Next cricket set
      setTimeout(playCricketsGroup, 2000 + Math.random() * 1500);
    };

    setTimeout(playCricketsGroup, 1000);
  }

  // 10. Midnight Breeze: slow deep pink noise sweeps
  private startProceduralMidnightBreeze(destination: AudioNode) {
    if (!this.ctx) return;

    try {
      const buffer = this.createNoiseBuffer();
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.setValueAtTime(0.8, this.ctx.currentTime);
      filter.frequency.setValueAtTime(300, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.06, this.ctx.currentTime); // Very soft sighing breeze

      source.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      source.start();
      this.activeNodes.push({ node: source, stop: () => source.stop() });

      // Very slow sweeping filter cutoff
      const sweep = this.ctx.createOscillator();
      sweep.frequency.setValueAtTime(0.08, this.ctx.currentTime); // 0.08Hz
      const sweepGain = this.ctx.createGain();
      sweepGain.gain.setValueAtTime(120, this.ctx.currentTime); // Sweep 180Hz - 420Hz

      sweep.connect(sweepGain);
      sweepGain.connect(filter.frequency);
      sweep.start();

      this.activeNodes.push({ node: sweep, stop: () => sweep.stop() });

    } catch (e) {
      console.error(e);
    }
  }


  /* =========================================================================
     2. THE MUSIC ENGINE (PROCEDURAL MOVEMENT-SPECIFIC HARMONIES AND BEATS)
     ========================================================================= */

  private startMusicSequencer() {
    if (this.schedulerInterval) clearInterval(this.schedulerInterval);

    this.schedulerInterval = setInterval(() => {
      this.schedulerLoop();
    }, this.lookAhead) as any;
  }

  private schedulerLoop() {
    if (!this.ctx || !this.isPlaying || !this.currentMovementId) return;

    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleNote(this.beatIndex, this.nextNoteTime);
      this.advanceNote();
    }
  }

  private advanceNote() {
    if (!this.ctx) return;
    
    // Calculate seconds per beat based on BPM and Tempo multiplier
    const bpm = this.getBPM(this.currentMovementId || 1);
    const secondsPerBeat = 60.0 / (bpm * this.tempoMultiplier);
    
    // We are running on a 16th-note grid (4 steps per beat)
    const stepDuration = secondsPerBeat / 4.0; 
    
    this.nextNoteTime += stepDuration;
    
    // Cycle grid index (0-15)
    this.beatIndex = (this.beatIndex + 1) % 16;
  }

  // Synthesize musical tones dynamically based on movement mood
  private scheduleNote(step: number, time: number) {
    if (!this.ctx || !this.musicVolume || !this.currentMovementId) return;

    const id = this.currentMovementId;

    // Movement-specific chord structures and pitch sets (Frequencies in Hz)
    // Mov 1: F Major / Pentatonic (Warm Lo-Fi)
    // Mov 2: C Major (Luminous Music Box)
    // Mov 3: A Minor / Pentatonic (Geometric, Analytical)
    // Mov 4: G Major / E Minor (Bouncy House Chords)
    // Mov 5: Bb Major / Dreamy (Warm Deep Pads)

    if (id === 1) {
      // 🌅 MORNING TOAST: 120 BPM Lo-Fi
      // Soft cozy electric piano chords (on step 0 & 8)
      if (step === 0) {
        this.playPluckChord([174.61, 220.00, 261.63, 329.63], time, 1.8, 0.2); // Fmaj7
      } else if (step === 8) {
        this.playPluckChord([196.00, 246.94, 293.66, 349.23], time, 1.8, 0.2); // G7
      }

      // Rhythmic Lo-Fi kick & snare
      if (step === 0 || step === 10) {
        this.playSynthesizedKick(time, 90, 45, 0.15, 0.4);
      }
      if (step === 4 || step === 12) {
        this.playSynthesizedSnare(time, 1500, 0.1, 0.15); // soft brush-like snare
      }

      // Minimal melody on 16th steps
      if (step === 2 || step === 6 || step === 11 || step === 14) {
        const melodies = [349.23, 392.00, 440.00, 523.25]; // F, G, A, C
        const freq = melodies[step % melodies.length];
        this.playEPianoNote(freq, time, 0.3, 0.15);
      }

    } else if (id === 2) {
      // 🎒 SCHOOL GATE GOODBYE: 134 BPM Music Box / Syncopated IDM
      // Low bass anchor chord
      if (step === 0) {
        this.playPluckChord([130.81, 164.81, 196.00], time, 2.5, 0.1); // C major
      } else if (step === 8) {
        this.playPluckChord([146.83, 174.61, 220.00], time, 2.5, 0.1); // D minor
      }

      // Music box melody (highly active glockenspiel-like triangle waves)
      // Playfully staggered
      const musicBoxPitches = [
        523.25, 587.33, 659.25, 783.99, 880.00, 987.77, 1046.50
      ]; // C5 to C6
      const pattern = [0, -1, 2, -1, 4, 3, -1, 5, 1, -1, 3, -1, 6, 2, 5, -1];
      const noteIdx = pattern[step];
      if (noteIdx !== -1) {
        this.playMusicBoxNote(musicBoxPitches[noteIdx], time, 0.8, 0.25);
      }

      // Staggered IDM click-beat
      if (step === 0 || step === 7 || step === 11) {
        this.playSynthesizedKick(time, 110, 50, 0.1, 0.3);
      }
      if (step === 4 || step === 12 || step === 14) {
        // High click sound
        this.playHighClick(time, 0.04, 0.15);
      }

    } else if (id === 3) {
      // 💻 OFFICE BEAT: 150 BPM Minimalist IDM
      // Constant arpeggiator clock (16th notes)
      const arpeggioNotes = [220.00, 261.63, 293.66, 329.63, 392.00, 440.00]; // Am scale
      const notesInStep = arpeggioNotes[step % arpeggioNotes.length];
      this.playIDMArpeggiator(notesInStep, time, 0.08, 0.12);

      // Fast syncopated digital click drum loop
      if (step === 0 || step === 3 || step === 8 || step === 11) {
        this.playSynthesizedKick(time, 100, 60, 0.08, 0.45);
      }
      if (step === 4 || step === 12) {
        this.playHighClick(time, 0.08, 0.35); // crisp key tap sound
      }
      // Geometric digital hat on odd steps
      if (step % 2 === 1) {
        this.playHighClick(time, 0.02, 0.1);
      }

    } else if (id === 4) {
      // 🌇 SUNSET REUNION: 138 BPM House
      // Four-on-the-floor House Kick!
      if (step % 4 === 0) {
        this.playSynthesizedKick(time, 120, 55, 0.15, 0.55);
      }
      // Offbeat Hi-Hat
      if (step % 4 === 2) {
        this.playHighClick(time, 0.06, 0.3);
      }
      // House Snare/Clap on 4 & 12
      if (step === 4 || step === 12) {
        this.playSynthesizedSnare(time, 1000, 0.12, 0.3);
      }

      // Warm house organ/rhodes stabbing chords (staccato)
      if (step === 0 || step === 3 || step === 6 || step === 8 || step === 11 || step === 14) {
        // G major (0, 3, 6) -> E minor (8, 11, 14)
        const chord = step < 8 ? [196.00, 246.94, 293.66, 392.00] : [164.81, 196.00, 246.94, 329.63];
        this.playPluckChord(chord, time, 0.25, 0.25);
      }

    } else if (id === 5) {
      // 🌌 STARRY NIGHT: 98 BPM Ambient Sleep
      // Extremely slow lush synth pad (changes on step 0 only, long envelope)
      if (step === 0) {
        this.playDeepWarmPad([116.54, 146.83, 174.61, 233.08], time, 4.5, 0.15); // Bb Major Lush Pad
      } else if (step === 8) {
        this.playDeepWarmPad([130.81, 164.81, 196.00, 261.63], time, 4.5, 0.15); // C Major Lush Pad
      }

      // Soft pillowy low bass pulse
      if (step === 0 || step === 8) {
        this.playSynthesizedKick(time, 70, 35, 0.3, 0.35); // Pillowy soft sub-bass
      }

      // Tiny glittering star bells at random intervals
      if (step === 3 || step === 7 || step === 11 || step === 15) {
        if (Math.random() > 0.4) {
          const stars = [880.00, 987.77, 1046.50, 1174.66, 1318.51];
          const starFreq = stars[Math.floor(Math.random() * stars.length)];
          this.playMusicBoxNote(starFreq, time, 1.5, 0.08); // pure stellar chime
        }
      }
    }
  }


  /* =========================================================================
     3. UNDERLYING ANALOG SYNTHESIZER VOICE BLOCKS
     ========================================================================= */

  // Cozy Lo-Fi Rhodes / Electric Piano
  private playEPianoNote(freq: number, time: number, duration: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    const osc = this.ctx.createOscillator();
    const subOsc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    // Sub-harmonic for warm round body
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(freq / 2, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1200, time);
    filter.frequency.exponentialRampToValueAtTime(300, time + duration);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicVolume);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.start(time);
    subOsc.start(time);

    osc.stop(time + duration + 0.1);
    subOsc.stop(time + duration + 0.1);

    this.activeNodes.push({ node: osc });
    this.activeNodes.push({ node: subOsc });
  }

  // Pure chime/music box sound (extremely resonant triangle waves with decay)
  private playMusicBoxNote(freq: number, time: number, duration: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "highpass";
    filter.frequency.setValueAtTime(350, time);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicVolume);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.start(time);
    osc.stop(time + duration + 0.1);

    this.activeNodes.push({ node: osc });
  }

  // Minimal arpeggiator clock tick synth
  private playIDMArpeggiator(freq: number, time: number, duration: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = "square";
    osc.frequency.setValueAtTime(freq, time);

    // Fast decay filter envelope
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1500, time);
    filter.frequency.exponentialRampToValueAtTime(200, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicVolume);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.start(time);
    osc.stop(time + duration + 0.05);

    this.activeNodes.push({ node: osc });
  }

  // Lush ambient slow filter sweeps (Deep Warm Pad)
  private playDeepWarmPad(frequencies: number[], time: number, duration: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type = "lowpass";
    // Muffled sweep: starts super low, swells up, then fades
    filter.frequency.setValueAtTime(150, time);
    filter.frequency.exponentialRampToValueAtTime(450, time + duration / 2.0);
    filter.frequency.exponentialRampToValueAtTime(200, time + duration);
    filter.Q.setValueAtTime(1.0, time);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 1.2); // long slow attack
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration); // slow release

    frequencies.forEach(freq => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);

      // Micro detune to give thickness/vibrancy
      osc.detune.setValueAtTime(Math.random() * 10 - 5, time);

      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.5);

      this.activeNodes.push({ node: osc });
    });

    filter.connect(gain);
    gain.connect(this.musicVolume);
    this.activeNodes.push({ node: filter });
  }

  // Plucky detuned synth chords for House and Lo-Fi hits
  private playPluckChord(frequencies: number[], time: number, duration: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1200, time);
    filter.frequency.exponentialRampToValueAtTime(320, time + duration);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    frequencies.forEach(freq => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);

      // detune
      osc.detune.setValueAtTime(Math.random() * 8 - 4, time);

      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration + 0.1);

      this.activeNodes.push({ node: osc });
    });

    filter.connect(gain);
    gain.connect(this.musicVolume);
    this.activeNodes.push({ node: filter });
  }

  // Synthesized analog-style Kick drum (Frequency sweep down)
  private playSynthesizedKick(time: number, startFreq: number, endFreq: number, dur: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur);

    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.musicVolume);

    osc.start(time);
    osc.stop(time + dur + 0.05);

    this.activeNodes.push({ node: osc });
  }

  // Synthesized analog-style Snare (filtered noise burst)
  private playSynthesizedSnare(time: number, bandpassFreq: number, dur: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    try {
      const buffer = this.createNoiseBuffer();
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(bandpassFreq, time);
      filter.Q.setValueAtTime(2, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      // Add a snappy tone helper
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, time);
      osc.connect(filter);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicVolume);

      noise.start(time);
      noise.stop(time + dur + 0.05);
      
      osc.start(time);
      osc.stop(time + dur + 0.05);

      this.activeNodes.push({ node: noise, stop: () => { try { noise.stop(); } catch(e){} } });
      this.activeNodes.push({ node: osc });
    } catch (e) {
      console.error(e);
    }
  }

  // Synthesized metallic digital click/hi-hat
  private playHighClick(time: number, dur: number, vol: number) {
    if (!this.ctx || !this.musicVolume) return;

    try {
      const buffer = this.createNoiseBuffer();
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(7500, time);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(vol, time + 0.001);
      gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicVolume);

      noise.start(time);
      noise.stop(time + dur + 0.02);

      this.activeNodes.push({ node: noise, stop: () => { try { noise.stop(); } catch(e){} } });
    } catch (e) {
      console.error(e);
    }
  }

  public triggerUserNote(freq: number, type: OscillatorType = "sine") {
    this.init();
    if (!this.ctx || !this.musicVolume) return;
    
    try {
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(freq * 2.5, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.2, now + 0.3);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicVolume);
      
      osc.start(now);
      osc.stop(now + 0.9);
      
      this.activeNodes.push({ node: osc });
    } catch (e) {
      console.error("Error triggering user note:", e);
    }
  }
}

// Export singleton instance
export const synthEngine = new FamilySynthEngine();
