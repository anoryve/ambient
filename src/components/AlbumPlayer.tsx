import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Music,
  Volume2,
  VolumeX,
  Sparkles,
  Sliders,
  Tv,
  Disc,
  Clock,
  Coffee,
  Sun,
  Moon,
  Info,
  ChevronRight,
  Flame,
  Award
} from "lucide-react";
import { MOVEMENTS, Movement, EnvironmentalSound } from "../types";
import { synthEngine } from "../synth";

function bufferToWav(buffer: AudioBuffer) {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const bufferArr = new ArrayBuffer(length);
  const view = new DataView(bufferArr);
  const channels = [];
  let i;
  let sample;
  let offset = 0;
  let pos = 0;

  function setUint16(data: number) {
    view.setUint16(pos, data, true);
    pos += 2;
  }

  function setUint32(data: number) {
    view.setUint32(pos, data, true);
    pos += 4;
  }

  // write HEADERS
  setUint32(0x46464952); // "RIFF"
  setUint32(length - 8); // file length - 8
  setUint32(0x45564157); // "WAVE"

  setUint32(0x20746d66); // "fmt " chunk
  setUint32(16); // chunk length
  setUint16(1); // sample format (raw PCM)
  setUint16(numOfChan);
  setUint32(buffer.sampleRate);
  setUint32(buffer.sampleRate * 2 * numOfChan); // byte rate
  setUint16(numOfChan * 2); // block align
  setUint16(16); // bits per sample

  setUint32(0x61746164); // "data" - chunk
  setUint32(length - pos - 4); // chunk length

  // write interleaved data
  for (i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  while (pos < length) {
    for (i = 0; i < numOfChan; i++) { // interleave channels
      sample = Math.max(-1, Math.min(1, channels[i][offset])); // clamp
      sample = (sample < 0 ? sample * 0x8000 : sample * 0x7FFF) | 0; // scale to 16-bit signed int
      view.setInt16(pos, sample, true); // write 16-bit sample
      pos += 2;
    }
    offset++;
  }

  return new Blob([bufferArr], { type: "audio/wav" });
}

async function renderDemoAudio(movementId: number): Promise<Blob> {
  const sampleRate = 44100;
  const duration = 12; // 12 seconds loop
  const ctx = new (window.OfflineAudioContext || (window as any).webkitOfflineAudioContext)(2, sampleRate * duration, sampleRate);

  // Setup simple synth notes based on movementId
  const notesMap: { [key: number]: number[] } = {
    1: [220, 275, 330, 440],       // A3, C#4, E4, A4 (Morning Warmth)
    2: [293.66, 349.23, 440, 523.25], // D4, F4, A4, C5 (Focus & Work)
    3: [196, 246.94, 293.66, 392],   // G3, B3, D4, G4 (Afternoon Tea)
    4: [174.61, 220, 261.63, 349.23], // F3, A3, C4, F4 (Sunset Reunion)
    5: [164.81, 207.65, 246.94, 329.63], // E3, G#3, B3, E4 (Starry Dream)
  };

  const freqs = notesMap[movementId] || [220, 330, 440];

  // Create an elegant ambient pad
  freqs.forEach((freq, idx) => {
    // Principal Warm Oscillator
    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, 0);
    // Subtle vibrato
    osc.frequency.linearRampToValueAtTime(freq * 1.005, duration / 2);
    osc.frequency.linearRampToValueAtTime(freq, duration);

    // Filter
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(800, 0);
    filter.frequency.exponentialRampToValueAtTime(1200, duration / 2);
    filter.frequency.exponentialRampToValueAtTime(800, duration);

    // Gain node for smooth volume envelopes
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, 0);
    gain.gain.linearRampToValueAtTime(0.12, 2); // Fade-in
    gain.gain.linearRampToValueAtTime(0.08, duration - 2); // Slight fade-out / sustain
    gain.gain.linearRampToValueAtTime(0, duration); // Fade-out

    // Tremolo/LFO
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.25 + idx * 0.1, 0); // slow pulse
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.03, 0);
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(0);
    osc.stop(duration);
    lfo.start(0);
    lfo.stop(duration);
  });

  const renderedBuffer = await ctx.startRendering();
  return bufferToWav(renderedBuffer);
}

const SCALES_MAP = [
  // Movement 1: Morning (C Major Pentatonic)
  [
    { note: "C4", freq: 261.63, label: "Do" },
    { note: "D4", freq: 293.66, label: "Re" },
    { note: "E4", freq: 329.63, label: "Mi" },
    { note: "G4", freq: 392.00, label: "Sol" },
    { note: "A4", freq: 440.00, label: "La" },
    { note: "C5", freq: 523.25, label: "Do+" },
    { note: "D5", freq: 587.33, label: "Re+" },
    { note: "E5", freq: 659.25, label: "Mi+" },
    { note: "G5", freq: 783.99, label: "Sol+" },
    { note: "A5", freq: 880.00, label: "La+" },
  ],
  // Movement 2: School Gate (F Major Pentatonic)
  [
    { note: "F4", freq: 349.23, label: "Fa" },
    { note: "G4", freq: 392.00, label: "Sol" },
    { note: "A4", freq: 440.00, label: "La" },
    { note: "C5", freq: 523.25, label: "Do" },
    { note: "D5", freq: 587.33, label: "Re" },
    { note: "F5", freq: 698.46, label: "Fa+" },
    { note: "G5", freq: 783.99, label: "Sol+" },
    { note: "A5", freq: 880.00, label: "La+" },
    { note: "C6", freq: 1046.50, label: "Do++" },
    { note: "D6", freq: 1174.66, label: "Re++" },
  ],
  // Movement 3: Office (A Minor Pentatonic)
  [
    { note: "A3", freq: 220.00, label: "La-" },
    { note: "C4", freq: 261.63, label: "Do" },
    { note: "D4", freq: 293.66, label: "Re" },
    { note: "E4", freq: 329.63, label: "Mi" },
    { note: "G4", freq: 392.00, label: "Sol" },
    { note: "A4", freq: 440.00, label: "La" },
    { note: "C5", freq: 523.25, label: "Do+" },
    { note: "D5", freq: 587.33, label: "Re+" },
    { note: "E5", freq: 659.25, label: "Mi+" },
    { note: "G5", freq: 783.99, label: "Sol+" },
  ],
  // Movement 4: Sunset (G Major Pentatonic)
  [
    { note: "G3", freq: 196.00, label: "Sol-" },
    { note: "A3", freq: 220.00, label: "La-" },
    { note: "B3", freq: 246.94, label: "Si-" },
    { note: "D4", freq: 293.66, label: "Re" },
    { note: "E4", freq: 329.63, label: "Mi" },
    { note: "G4", freq: 392.00, label: "Sol" },
    { note: "A4", freq: 440.00, label: "La" },
    { note: "B4", freq: 493.88, label: "Si" },
    { note: "D5", freq: 587.33, label: "Re+" },
    { note: "E5", freq: 659.25, label: "Mi+" },
  ],
  // Movement 5: Night (E Minor Pentatonic)
  [
    { note: "E3", freq: 164.81, label: "Mi-" },
    { note: "G3", freq: 196.00, label: "Sol-" },
    { note: "A3", freq: 220.00, label: "La-" },
    { note: "B3", freq: 246.94, label: "Si-" },
    { note: "D4", freq: 293.66, label: "Re" },
    { note: "E4", freq: 329.63, label: "Mi" },
    { note: "G4", freq: 392.00, label: "Sol" },
    { note: "A4", freq: 440.00, label: "La" },
    { note: "B4", freq: 493.88, label: "Si" },
    { note: "D5", freq: 587.33, label: "Re+" },
  ]
];

interface AlbumPlayerProps {
  onMovementChange?: (index: number) => void;
}

export default function AlbumPlayer({ onMovementChange }: AlbumPlayerProps = {}) {
  const [currentMovementIndex, setCurrentMovementIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [visualMode, setVisualMode] = useState<"vinyl" | "mv">("vinyl");
  
  // Volume controls
  const [masterVolume, setMasterVolume] = useState(0.8);
  const [musicVolume, setMusicVolume] = useState(0.6);
  // Track ambient volumes individually by id
  const [ambientVolumes, setAmbientVolumes] = useState<{ [key: string]: number }>({
    birds: 0.6,
    coffee: 0.4,
    bell: 0.5,
    leaves: 0.4,
    keyboard: 0.5,
    chalk: 0.3,
    traffic: 0.4,
    cooking: 0.5,
    crickets: 0.6,
    breeze: 0.5,
  });

  const [tempoMultiplier, setTempoMultiplier] = useState(1.0);

  // Lyria AI Music generation states
  const [isGenerating, setIsGenerating] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");
  const [aiTracks, setAiTracks] = useState<{ [movementId: number]: { audioUrl: string; lyrics: string; model: string } }>({});
  const [aiTrackActive, setAiTrackActive] = useState<{ [movementId: number]: boolean }>({});
  const [errorInfo, setErrorInfo] = useState<{ type: string; message: string } | null>(null);

  // Canvas ref for MV wave visualizer
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameId = useRef<number | null>(null);

  const activeMovement = MOVEMENTS[currentMovementIndex];
  
  // Custom HTML Audio element for playing Lyria generated audio tracks
  const audioPlayersRef = useRef<{ [movementId: number]: HTMLAudioElement | null }>({});

  // Dynamic progress and fade states
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(60); // 60s default for Synth mode
  const [isAutoplayEnabled, setIsAutoplayEnabled] = useState(true);
  const [fadeMultiplier, setFadeMultiplier] = useState(1.0);
  const isFadingRef = useRef(false);

  // Interactive Synthesizer keyboard states
  const [oscType, setOscType] = useState<OscillatorType>("sine");
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const triggerNote = (freq: number, noteName: string) => {
    synthEngine.triggerUserNote(freq, oscType);
    setActiveKey(noteName);
    setTimeout(() => {
      setActiveKey((prev) => (prev === noteName ? null : prev));
    }, 250);
  };

  // Keyboard controls listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "TEXTAREA" ||
        document.activeElement?.tagName === "INPUT"
      ) {
        return;
      }
      
      const keyMap: { [key: string]: number } = {
        "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, "6": 5, "7": 6, "8": 7, "9": 8, "0": 9,
        "q": 0, "w": 1, "e": 2, "r": 3, "t": 4, "y": 5, "u": 6, "i": 7, "o": 8, "p": 9,
        "a": 0, "s": 1, "d": 2, "f": 3, "g": 4, "h": 5, "j": 6, "k": 7, "l": 8, ";": 9
      };

      const index = keyMap[e.key.toLowerCase()];
      if (index !== undefined) {
        const scale = SCALES_MAP[currentMovementIndex];
        if (scale && scale[index]) {
          triggerNote(scale[index].freq, scale[index].note);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [currentMovementIndex, oscType]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const fadeTransitionToNext = (nextIdx: number) => {
    if (isFadingRef.current) return;
    isFadingRef.current = true;
    
    let currentFade = 1.0;
    const fadeStep = 0.08;
    const intervalTime = 80;
    
    const fadeOutInterval = setInterval(() => {
      currentFade -= fadeStep;
      if (currentFade <= 0) {
        currentFade = 0;
        clearInterval(fadeOutInterval);
        
        // Swap current chapter timeline index
        setCurrentMovementIndex(nextIdx);
        setCurrentTime(0);
        
        // play next
        playCurrent(nextIdx, 0);
        
        const fadeInInterval = setInterval(() => {
          currentFade += fadeStep;
          if (currentFade >= 1.0) {
            currentFade = 1.0;
            clearInterval(fadeInInterval);
            isFadingRef.current = false;
          }
          setFadeMultiplier(currentFade);
        }, intervalTime);
      }
      setFadeMultiplier(currentFade);
    }, intervalTime);
  };

  // Sync volume inputs with synthesizer engine and fadeMultiplier
  useEffect(() => {
    synthEngine.setMasterVolume(masterVolume);
  }, [masterVolume]);

  useEffect(() => {
    synthEngine.setMusicVolume(musicVolume * fadeMultiplier);
  }, [musicVolume, fadeMultiplier]);

  useEffect(() => {
    Object.keys(ambientVolumes).forEach((soundId) => {
      synthEngine.setAmbientVolume(soundId, ambientVolumes[soundId]);
    });
  }, [ambientVolumes]);

  useEffect(() => {
    synthEngine.setTempoMultiplier(tempoMultiplier);
  }, [tempoMultiplier]);

  // Sync current movement index with parent component for dynamic gradients
  useEffect(() => {
    if (onMovementChange) {
      onMovementChange(currentMovementIndex);
    }
  }, [currentMovementIndex, onMovementChange]);

  // Ensure Lyria audio volume is unity-gain since Web Audio controls it
  useEffect(() => {
    const activeAudio = audioPlayersRef.current[activeMovement.id];
    if (activeAudio) {
      activeAudio.volume = 1.0;
    }
  }, [activeMovement.id]);

  // Track progress and handle ended events for Synth/Lyria modes
  useEffect(() => {
    let intervalId: any = null;
    
    if (isPlaying) {
      const isAi = aiTrackActive[activeMovement.id] && aiTracks[activeMovement.id];
      
      if (isAi) {
        const audio = audioPlayersRef.current[activeMovement.id];
        if (audio) {
          // Dynamic loop based on autoplay option
          audio.loop = !isAutoplayEnabled;
          
          const handleTimeUpdate = () => {
            setCurrentTime(audio.currentTime);
            if (audio.duration) {
              setDuration(audio.duration);
            }
          };
          
          const handleEnded = () => {
            if (isAutoplayEnabled) {
              const nextIdx = (currentMovementIndex + 1) % MOVEMENTS.length;
              fadeTransitionToNext(nextIdx);
            }
          };
          
          audio.addEventListener("timeupdate", handleTimeUpdate);
          audio.addEventListener("ended", handleEnded);
          
          if (audio.duration) {
            setDuration(audio.duration);
          }
          
          return () => {
            audio.removeEventListener("timeupdate", handleTimeUpdate);
            audio.removeEventListener("ended", handleEnded);
          };
        }
      } else {
        // Synth Mode: Custom virtual time duration
        setDuration(60);
        
        intervalId = setInterval(() => {
          setCurrentTime((prev) => {
            const nextTime = prev + 1;
            if (nextTime >= 60) {
              if (isAutoplayEnabled) {
                clearInterval(intervalId);
                const nextIdx = (currentMovementIndex + 1) % MOVEMENTS.length;
                fadeTransitionToNext(nextIdx);
                return 60;
              } else {
                return 0; // loop single track progress
              }
            }
            return nextTime;
          });
        }, 1000);
      }
    }
    
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isPlaying, activeMovement.id, aiTrackActive, aiTracks, isAutoplayEnabled, currentMovementIndex]);

  useEffect(() => {
    const handleExternalVisualMV = () => {
      setVisualMode("mv");
      setTimeout(() => {
        const element = document.getElementById("visual-stage-container");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 50);
    };
    const handleExternalScrollTimeline = () => {
      const element = document.getElementById("timeline-chapters-list");
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
    window.addEventListener("trigger-visual-mv", handleExternalVisualMV);
    window.addEventListener("trigger-scroll-timeline", handleExternalScrollTimeline);
    return () => {
      window.removeEventListener("trigger-visual-mv", handleExternalVisualMV);
      window.removeEventListener("trigger-scroll-timeline", handleExternalScrollTimeline);
    };
  }, []);

  // Handle Play/Pause
  const handlePlayToggle = () => {
    if (isPlaying) {
      pauseAll();
    } else {
      playCurrent();
    }
  };

  const playCurrent = (movementIdx = currentMovementIndex, initialFade = 1.0) => {
    setFadeMultiplier(initialFade);
    const mov = MOVEMENTS[movementIdx];
    setIsPlaying(true);
    setErrorInfo(null);
    setCurrentTime(0);

    // If Lyria AI track is active for this movement, play the actual generated audio
    if (aiTrackActive[mov.id] && aiTracks[mov.id]) {
      // Pause synthesis music volume, but keep ambient sound generator playing!
      synthEngine.start(mov.id, tempoMultiplier);
      synthEngine.setMusicVolume(0); // mute synth, we are playing real audio
      
      // Play HTML Audio
      const audio = audioPlayersRef.current[mov.id];
      if (audio) {
        audio.currentTime = 0;
        audio.volume = 1.0;
        audio.play().catch((err) => {
          console.error("Audio playback error:", err);
        });
      }
    } else {
      // Normal synthesis mode
      synthEngine.start(mov.id, tempoMultiplier);
      synthEngine.setMusicVolume(musicVolume * initialFade);
    }
  };

  const pauseAll = () => {
    setIsPlaying(false);
    synthEngine.stop();
    // Stop any HTML Audio element currently playing
    MOVEMENTS.forEach((mov) => {
      const audio = audioPlayersRef.current[mov.id];
      if (audio) {
        audio.pause();
      }
    });
  };

  // Skip and back handlers
  const handleNext = () => {
    const nextIdx = (currentMovementIndex + 1) % MOVEMENTS.length;
    if (isPlaying) {
      fadeTransitionToNext(nextIdx);
    } else {
      setCurrentMovementIndex(nextIdx);
      setCurrentTime(0);
    }
  };

  const handlePrev = () => {
    const prevIdx = (currentMovementIndex - 1 + MOVEMENTS.length) % MOVEMENTS.length;
    if (isPlaying) {
      fadeTransitionToNext(prevIdx);
    } else {
      setCurrentMovementIndex(prevIdx);
      setCurrentTime(0);
    }
  };

  // Change movement manually
  const selectMovement = (idx: number) => {
    if (isPlaying) {
      fadeTransitionToNext(idx);
    } else {
      setCurrentMovementIndex(idx);
      setCurrentTime(0);
    }
  };

  // Toggle between Synth sound and Lyria generated sound
  const toggleAiTrackMode = (movId: number) => {
    const hasAiTrack = !!aiTracks[movId];
    if (!hasAiTrack) return;

    const currentlyActive = !!aiTrackActive[movId];
    const updated = { ...aiTrackActive, [movId]: !currentlyActive };
    setAiTrackActive(updated);

    if (isPlaying) {
      // Restart to apply the track change cleanly
      pauseAll();
      setTimeout(() => {
        setIsPlaying(true);
        const mov = MOVEMENTS[currentMovementIndex];
        if (!currentlyActive) { // was false, now true
          synthEngine.start(mov.id, tempoMultiplier);
          synthEngine.setMusicVolume(0); // mute synth
          const audio = audioPlayersRef.current[mov.id];
          if (audio) {
            audio.currentTime = 0;
            audio.volume = 1.0;
            audio.play().catch(e => console.error(e));
          }
        } else { // was true, now false
          synthEngine.start(mov.id, tempoMultiplier);
          synthEngine.setMusicVolume(musicVolume);
        }
      }, 100);
    }
  };

  // Generate music with Lyria
  const generateLyriaMusic = async () => {
    setIsGenerating(true);
    setErrorInfo(null);
    const promptToUse = customPrompt.trim() || activeMovement.suggestedPrompt;

    try {
      const response = await fetch("/api/generate-music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptToUse,
          isPro: false, // clip-preview model (up to 30s)
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.error === "API_KEY_MISSING") {
          throw new Error("API_KEY_MISSING");
        } else if (data.error === "QUOTA_EXCEEDED") {
          throw new Error("QUOTA_EXCEEDED");
        } else {
          throw new Error(data.message || "Failed to generate music.");
        }
      }

      // We have base64 audio data! Create a playable URL
      const mimeType = data.mimeType || "audio/wav";
      const binaryString = atob(data.audioBase64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      const audioUrl = URL.createObjectURL(blob);

      setAiTracks((prev) => ({
        ...prev,
        [activeMovement.id]: {
          audioUrl,
          lyrics: data.lyrics || "No lyrics generated.",
          model: data.model,
        },
      }));

      // Auto-activate the newly generated track
      setAiTrackActive((prev) => ({
        ...prev,
        [activeMovement.id]: true,
      }));

      // Setup audio player
      if (audioPlayersRef.current[activeMovement.id]) {
        audioPlayersRef.current[activeMovement.id]?.pause();
      }
      const newAudio = new Audio(audioUrl);
      newAudio.loop = true;
      synthEngine.connectHTMLAudio(newAudio);
      audioPlayersRef.current[activeMovement.id] = newAudio;

      // If playing right now, seamlessly hot-swap the track
      if (isPlaying) {
        pauseAll();
        setTimeout(() => {
          setIsPlaying(true);
          synthEngine.start(activeMovement.id, tempoMultiplier);
          synthEngine.setMusicVolume(0); // mute synth
          newAudio.currentTime = 0;
          newAudio.volume = 1.0;
          newAudio.play().catch(e => console.error(e));
        }, 100);
      }

    } catch (err: any) {
      console.error(err);
      if (err.message === "API_KEY_MISSING") {
        setErrorInfo({
          type: "API_KEY_MISSING",
          message: "您的 API 密钥未配置。请打开 AI Studio 界面右上角的「Settings」菜单 -> 选择「Secrets」-> 添加键名为 GEMINI_API_KEY 的密钥（填入您的 Gemini API 密钥），即可无缝激活 Google 领先的 Lyria 智能音乐生成！",
        });
      } else if (err.message === "QUOTA_EXCEEDED") {
        setErrorInfo({
          type: "QUOTA_EXCEEDED",
          message: "⚠️ Google Lyria 音乐模型配额超限（RESOURCE_EXHAUSTED / Limit 0）。由于您的 API 密钥目前处于免费层（Free Tier），暂无调用公测阶段 Lyria 音频大模型的权限。请开通 Google Cloud Paid Plan 或直接点击下方按钮一键启用本地模拟合成，体验播放器的全部精彩功能！",
        });
      } else {
        setErrorInfo({
          type: "GENERATION_ERROR",
          message: err.message || "生成音乐失败。请检查网络或重新配置您的密钥后重试。",
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  // Generate local demo fallback track procedurally
  const generateDemoTrack = async () => {
    setIsGenerating(true);
    setErrorInfo(null);
    try {
      // Simulate rendering delay for realism
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const blob = await renderDemoAudio(activeMovement.id);
      const audioUrl = URL.createObjectURL(blob);

      setAiTracks((prev) => ({
        ...prev,
        [activeMovement.id]: {
          audioUrl,
          lyrics: `[00:00] (温暖而深邃的模拟合成器铺底缓缓升起...)\n[00:03] (钢琴微光点缀，融入温暖的日常氛围)\n[00:06] 日常生活的微光，在普通的日子里泛起涟漪...\n[00:09] 这一天的相守，是家庭最动人的乐章...\n[00:12] (在宁静的混响包围中，模拟音轨完美循环)`,
          model: "Local Synth Emulation (Demo Model)",
        },
      }));

      // Auto-activate the newly generated track
      setAiTrackActive((prev) => ({
        ...prev,
        [activeMovement.id]: true,
      }));

      // Setup audio player
      if (audioPlayersRef.current[activeMovement.id]) {
        audioPlayersRef.current[activeMovement.id]?.pause();
      }
      const newAudio = new Audio(audioUrl);
      newAudio.loop = true;
      synthEngine.connectHTMLAudio(newAudio);
      audioPlayersRef.current[activeMovement.id] = newAudio;

      // If playing right now, seamlessly hot-swap the track
      if (isPlaying) {
        pauseAll();
        setTimeout(() => {
          setIsPlaying(true);
          synthEngine.start(activeMovement.id, tempoMultiplier);
          synthEngine.setMusicVolume(0); // mute synth
          newAudio.currentTime = 0;
          newAudio.volume = 1.0;
          newAudio.play().catch(e => console.error(e));
        }, 100);
      }
    } catch (err: any) {
      console.error(err);
      setErrorInfo({
        type: "DEMO_ERROR",
        message: "合成演示音频失败，请刷新页面重试。",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      pauseAll();
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, []);

  // Visualizer drawing function for Real-time Web Audio Analyser
  useEffect(() => {
    if (!canvasRef.current) {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = canvas.parentElement?.clientWidth || 210);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 300);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        width = canvas.width = entry.contentRect.width || 210;
        height = canvas.height = entry.contentRect.height || 300;
      }
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    // Get the analyser from our FamilySynthEngine
    const analyser = synthEngine.getAnalyser();
    const bufferLength = analyser ? analyser.frequencyBinCount : 128;
    const freqData = new Uint8Array(bufferLength);
    const timeData = new Uint8Array(bufferLength);

    // Initialize Cosmic Dust Particles
    interface DustParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      alpha: number;
      decay: number;
    }
    const particles: DustParticle[] = [];
    const maxParticles = 40;

    // Dynamic wave phase
    let phase = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Fetch latest audio analyzer data
      let normVolume = 0;
      let normBass = 0;
      let normMids = 0;
      let normTreble = 0;

      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        // Calculate frequency bands
        let totalVal = 0;
        let bassVal = 0;
        let midsVal = 0;
        let trebleVal = 0;

        const bassCutoff = Math.floor(bufferLength * 0.12);
        const midsCutoff = Math.floor(bufferLength * 0.55);

        for (let i = 0; i < bufferLength; i++) {
          const val = freqData[i];
          totalVal += val;
          if (i < bassCutoff) {
            bassVal += val;
          } else if (i < midsCutoff) {
            midsVal += val;
          } else {
            trebleVal += val;
          }
        }

        normVolume = (totalVal / bufferLength) / 255;
        normBass = (bassVal / Math.max(1, bassCutoff)) / 255;
        normMids = (midsVal / Math.max(1, midsCutoff - bassCutoff)) / 255;
        normTreble = (trebleVal / Math.max(1, bufferLength - midsCutoff)) / 255;
      }

      const colorHex = activeMovement.color;
      
      // Speed multiplier for wave speed based on tempo or average volume
      const speedFactor = isPlaying ? (activeMovement.bpm / 120) * tempoMultiplier * 0.04 * (1.0 + normVolume) : 0.005;
      phase += speedFactor;

      // Draw beautiful fluid overlapping sine waves representing ambient harmonics, modulated by frequency bands
      const waveCount = 5;
      for (let i = 0; i < waveCount; i++) {
        ctx.beginPath();
        
        // Modulate amplitude and frequency with volume & frequency bands
        const modFactor = isPlaying ? (0.4 + 1.2 * (i % 2 === 0 ? normBass : normMids)) : 0.2;
        const amplitude = (height * 0.12) * (1 - i * 0.14) * modFactor;
        const frequency = (0.003 + i * 0.0015) * (1.0 + normTreble * 0.2);
        const offset = i * (Math.PI / 3.5);

        ctx.strokeStyle = `${colorHex}${Math.floor((0.15 + (waveCount - i) * 0.08) * 255).toString(16).padStart(2, '0')}`;
        ctx.lineWidth = 3 - i * 0.4;

        for (let x = 0; x < width; x++) {
          const y =
            height / 2 +
            Math.sin(x * frequency + phase + offset) * amplitude +
            Math.cos(x * 0.0015 - phase * 0.4) * (amplitude * 0.35);

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      // 1. Draw glowing background radial gradient that pulses with Bass
      if (isPlaying) {
        ctx.beginPath();
        const glowRad = Math.min(width, height) * (0.35 + normBass * 0.25);
        const grad = ctx.createRadialGradient(width / 2, height / 2, 10, width / 2, height / 2, glowRad);
        grad.addColorStop(0, `${colorHex}${Math.floor(0.18 * 255).toString(16).padStart(2, '0')}`);
        grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Draw circular/ripple rings that pulse with mid-frequencies
      if (isPlaying) {
        const centerCircleRad = (Math.sin(phase * 1.8) * 12) + 65 + normMids * 35;
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, centerCircleRad, 0, Math.PI * 2);
        ctx.strokeStyle = `${colorHex}22`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(width / 2, height / 2, centerCircleRad * 1.4, 0, Math.PI * 2);
        ctx.strokeStyle = `${colorHex}0c`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3. Draw elegant Frequency Spectrum Bars at the bottom
      if (isPlaying) {
        const barCount = 28;
        const barWidth = Math.max(2, (width / barCount) - 1);
        ctx.save();
        for (let i = 0; i < barCount; i++) {
          // Use a non-linear index mapping to emphasize bass and mids
          const freqIndex = Math.floor(Math.pow(i / barCount, 1.5) * (bufferLength * 0.65));
          const freqVal = freqData[freqIndex] || 0;
          const percent = freqVal / 255;
          const barHeight = Math.max(3, percent * 50);

          ctx.fillStyle = `${colorHex}${Math.floor((0.2 + percent * 0.6) * 255).toString(16).padStart(2, '0')}`;
          
          // Center the bars horizontally and draw them rising from the bottom curve area
          const xPos = (width - barCount * (barWidth + 1)) / 2 + i * (barWidth + 1);
          const yPos = height - 42;
          
          ctx.beginPath();
          ctx.roundRect(xPos, yPos - barHeight, barWidth, barHeight, 1);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Draw sleek oscilloscope waveform path (in MV mode)
      if (isPlaying && visualMode === "mv") {
        ctx.beginPath();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = `${colorHex}44`;
        const sliceWidth = width / bufferLength;
        let x = 0;
        for (let i = 0; i < bufferLength; i++) {
          const v = timeData[i] / 128.0; // 0.0 to 2.0
          const y = (v * height) / 2 + 10;
          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }
        ctx.stroke();
      }

      // 4.5 Cosmic Dust Particles (responds dynamically to sound volume & frequency)
      if (isPlaying && particles.length < maxParticles && Math.random() < 0.12 + normBass * 0.2) {
        particles.push({
          x: Math.random() * width,
          y: height + 10,
          vx: (Math.random() - 0.5) * 0.3,
          vy: -0.3 - Math.random() * 0.6,
          size: 1 + Math.random() * 2.5,
          alpha: 0.2 + Math.random() * 0.5,
          decay: 0.0015 + Math.random() * 0.003,
        });
      }

      ctx.save();
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const speedBoost = isPlaying ? (1.0 + normBass * 1.5) : 0.5;
        p.y += p.vy * speedBoost;
        p.x += p.vx + Math.sin(phase + p.y * 0.04) * 0.15 * (isPlaying ? normTreble * 3.0 : 0.2);
        p.alpha -= p.decay * (isPlaying ? 1.0 : 0.5);

        ctx.beginPath();
        const currentAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = `${colorHex}${Math.floor(currentAlpha * 255).toString(16).padStart(2, '0')}`;
        ctx.shadowBlur = isPlaying ? 5 * (1.0 + normMids) : 2;
        ctx.shadowColor = colorHex;
        ctx.arc(p.x, p.y, p.size * (isPlaying ? (1.0 + normTreble * 0.8) : 1.0), 0, Math.PI * 2);
        ctx.fill();

        if (p.y < -10 || p.alpha <= 0 || p.x < -10 || p.x > width + 10) {
          particles.splice(i, 1);
        }
      }
      ctx.restore();

      // 5. Update Vinyl elements directly in DOM for extreme performance (60 FPS)
      if (visualMode === "vinyl") {
        const vinylDisc = document.getElementById("vinyl-record-disc");
        if (vinylDisc) {
          const scaleVal = 1.0 + (isPlaying ? normBass * 0.05 : 0);
          vinylDisc.style.transform = `scale(${scaleVal})`;
        }
        
        const toneArm = document.getElementById("vinyl-tonearm");
        if (toneArm) {
          const angle = isPlaying ? -12 + (normTreble * 1.5) : -35;
          toneArm.style.transform = `rotate(${angle}deg)`;
        }
      }

      animationFrameId.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      resizeObserver.disconnect();
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [currentMovementIndex, isPlaying, tempoMultiplier, visualMode]);

  const handleAmbientVolumeChange = (soundId: string, value: number) => {
    setAmbientVolumes((prev) => ({
      ...prev,
      [soundId]: value,
    }));
  };

  return (
    <div id="album-dashboard-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-7xl mx-auto px-6 relative z-10">
      
      {/* LEFT PANEL: Chapter Timeline & General Settings */}
      <div id="left-sidebar-timeline" className="lg:col-span-4 flex flex-col gap-6">
        
        {/* Album Cover Meta Card */}
        <div id="album-title-card" className="bg-white/5 border border-white/10 rounded-[24px] p-6 backdrop-blur-md flex flex-col gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-white/5 border border-white/10">
              <Disc className="w-6 h-6 animate-spin-slow text-zinc-100" />
            </span>
            <div>
              <h1 className="text-xl font-serif font-semibold text-[#FDFCF0] tracking-tight italic">Family Warmth</h1>
              <p className="text-[10px] text-zinc-400 font-mono tracking-wider uppercase">家庭一天的温情时光 • 概念专辑</p>
            </div>
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed font-light">
            本专辑以“普通家庭的日常守候”为主线，编织了一幅从清晨微光到星空安眠的温暖电子音乐长卷。
          </p>
          <div className="border-t border-white/5 pt-3.5 mt-1 flex justify-between items-center text-[11px] font-mono text-zinc-400">
            <span>5 乐章 (Movements)</span>
            <span>合成器 & Lyria AI</span>
          </div>
        </div>

        {/* Chronological Navigation Sidebar (Chapter List) */}
        <div id="timeline-chapters-list" className="bg-white/5 border border-white/10 rounded-[24px] p-5 backdrop-blur-md flex flex-col gap-4 shadow-xl">
          <h2 className="text-[10px] font-mono text-zinc-400 uppercase tracking-[0.2em] px-1">乐章时间线 Timeline</h2>
          
          <div className="flex gap-4">
            {/* The Vertical Rail */}
            <div className="hidden sm:flex flex-col items-center justify-between border-r border-white/5 pr-4 py-2 gap-8 shrink-0">
              <div className="text-[9px] [writing-mode:vertical-lr] rotate-180 opacity-30 tracking-[0.3em] uppercase font-mono">Sequence 01 — 05</div>
              <div className="flex flex-col gap-5 items-center justify-center">
                {MOVEMENTS.map((mov, mIdx) => {
                  const isCurrent = mIdx === currentMovementIndex;
                  return (
                    <div
                      key={`rail-dot-${mov.id}`}
                      className={`transition-all duration-300 ${
                        isCurrent
                          ? "w-2.5 h-2.5 ring-4 rounded-full"
                          : "w-1 h-1 rounded-full"
                      }`}
                      style={{
                        backgroundColor: mov.color,
                        boxShadow: isCurrent ? `0 0 12px ${mov.color}` : "none",
                        opacity: isCurrent ? 1 : 0.4,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* The Buttons list */}
            <div className="flex-1 flex flex-col gap-2">
              {MOVEMENTS.map((mov, idx) => {
                const isSelected = idx === currentMovementIndex;
                const hasGeneratedTrack = !!aiTracks[mov.id];
                const isAiActive = aiTrackActive[mov.id];

                return (
                  <button
                    key={mov.id}
                    id={`timeline-chapter-btn-${mov.id}`}
                    onClick={() => selectMovement(idx)}
                    className={`w-full text-left p-3 rounded-xl transition-all duration-300 flex items-center justify-between group ${
                      isSelected
                        ? "bg-white/10 border border-white/20 shadow-md translate-x-1"
                        : "bg-transparent hover:bg-white/5 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0 shadow-sm"
                        style={{
                          backgroundColor: mov.color,
                          boxShadow: isSelected ? `0 0 12px ${mov.color}` : "none",
                        }}
                      />
                      <div className="min-w-0">
                        <p className={`text-xs md:text-sm font-medium transition-colors ${isSelected ? "text-[#FDFCF0]" : "text-zinc-300 group-hover:text-zinc-100"}`}>
                          {mov.title.includes("：") ? mov.title.split("：")[1] : mov.title}
                        </p>
                        <p className="text-[10px] text-zinc-400 font-mono truncate">{mov.englishTitle}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 shrink-0">
                      {hasGeneratedTrack && (
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                          isAiActive ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" : "bg-white/10 text-zinc-500"
                        }`}>
                          AI
                        </span>
                      )}
                      <ChevronRight className={`w-3.5 h-3.5 text-zinc-500 transition-transform group-hover:translate-x-0.5 ${
                        isSelected ? "rotate-90 text-zinc-300" : ""
                      }`} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Global Sound Mixer Desk */}
        <div id="master-vol-deck" className="bg-white/5 border border-white/10 rounded-[24px] p-5 backdrop-blur-md flex flex-col gap-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-[10px] font-mono text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-zinc-400" /> 调音台 Mixer Desk
            </h2>
          </div>

          <div className="flex flex-col gap-4">
            {/* Master Volume */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-300 font-medium flex items-center gap-1"><Volume2 className="w-3 h-3 text-zinc-400" /> 总音量 Master Vol</span>
                <span className="text-zinc-400 font-mono text-[11px]">{Math.round(masterVolume * 100)}%</span>
              </div>
              <input
                id="slider-master-volume"
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={masterVolume}
                onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-zinc-100"
                style={{ accentColor: activeMovement.color }}
              />
            </div>

            {/* Music Volume */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-zinc-300 font-medium flex items-center gap-1"><Music className="w-3 h-3 text-zinc-400" /> 音乐伴奏 Music Vol</span>
                <span className="text-zinc-400 font-mono text-[11px]">{Math.round(musicVolume * 100)}%</span>
              </div>
              <input
                id="slider-music-volume"
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={musicVolume}
                onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                style={{ accentColor: activeMovement.color }}
              />
            </div>
          </div>
        </div>

      </div>

      {/* RIGHT PANEL: Dynamic Visualizer, Player Deck & Environmental Mixer */}
      <div id="right-player-display" className="lg:col-span-8 flex flex-col gap-6">
        
        {/* Visual Stage Container */}
        <div id="visual-stage-container" className="bg-[#0A0B0E]/80 border border-white/10 rounded-[32px] overflow-hidden shadow-2xl relative flex flex-col md:h-[480px] group">
          
          {/* Header Controls: Visualizer Toggle */}
          <div className="absolute top-6 left-6 right-6 z-20 flex justify-between items-center">
            <span
              className="text-[10px] font-mono px-3 py-1.5 rounded-full font-medium tracking-wider uppercase backdrop-blur-md border shadow-sm transition-all duration-300"
              style={{
                borderColor: `${activeMovement.color}30`,
                backgroundColor: `${activeMovement.color}0F`,
                color: activeMovement.color,
              }}
            >
              BPM {activeMovement.bpm} • {activeMovement.musicStyle.split(" (")[0]}
            </span>

            {/* Mode Switcher Buttons */}
            <div className="flex gap-1 bg-black/60 p-1 rounded-full border border-white/10 backdrop-blur-md">
              <button
                id="toggle-vinyl-mode"
                onClick={() => setVisualMode("vinyl")}
                className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
                  visualMode === "vinyl"
                    ? "bg-white/10 text-zinc-100 shadow-md"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Disc className="w-3 h-3" /> Vinyl
              </button>
              <button
                id="toggle-mv-mode"
                onClick={() => setVisualMode("mv")}
                className={`px-3 py-1.5 rounded-full text-[10px] uppercase tracking-wider font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
                  visualMode === "mv"
                    ? "bg-white/10 text-zinc-100 shadow-md"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Tv className="w-3 h-3" /> MV
              </button>
            </div>
          </div>

          {/* ACTIVE SCREEN SPREAD */}
          <div className="flex-1 w-full relative grid grid-cols-1 md:grid-cols-12 gap-8 p-8 pt-20 items-center overflow-hidden z-10">
            
            {/* BACKGROUND MOVEMENT EFFECT */}
            <div
              className="absolute inset-0 transition-all duration-1000 opacity-20 filter blur-[100px] pointer-events-none"
              style={{
                backgroundImage: `radial-gradient(circle at center, ${activeMovement.color} 0%, transparent 70%)`,
              }}
            />

            {/* Left Column of the Stage: Poetic Text & Chapter Metadata (7 cols) */}
            <div className="md:col-span-7 flex flex-col justify-center text-left h-full relative z-10">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span 
                  className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[9px] uppercase tracking-[0.2em] font-mono font-semibold"
                  style={{ color: activeMovement.color }}
                >
                  {activeMovement.englishTitle}
                </span>
                <span className="text-[10px] font-mono opacity-50 uppercase tracking-wider">
                  Movement {activeMovement.id} / 05
                </span>
              </div>

              <h2 className="text-4xl md:text-5xl lg:text-6xl font-serif text-[#FDFCF0] mb-4 leading-tight font-light italic tracking-tight">
                {activeMovement.title.includes("：") ? activeMovement.title.split("：")[1] : activeMovement.title}
              </h2>

              <p className="text-sm md:text-base text-white/70 leading-relaxed font-light mb-6 italic">
                “{activeMovement.description}”
              </p>

              {/* Decorative environment indicator */}
              <div className="flex items-center gap-4 border-t border-white/5 pt-4">
                <div className="w-9 h-9 rounded-full border border-white/10 flex items-center justify-center bg-white/5">
                  <Music className="w-3.5 h-3.5 text-zinc-400" />
                </div>
                <div className="flex flex-col text-xs min-w-0">
                  <span className="text-[9px] uppercase tracking-wider opacity-40 mb-0.5 font-mono">Atmosphere Style</span>
                  <span className="text-zinc-300 font-light italic truncate max-w-xs">{activeMovement.musicStyle}</span>
                </div>
              </div>
            </div>

            {/* Right Column of the Stage: Visual Motif Area (5 cols) */}
            <div className="md:col-span-5 relative flex items-center justify-center h-full min-h-[260px] md:min-h-0 z-10">
              {/* Decorative capsule/card outline with movement color gradient */}
              <div 
                className="w-full max-w-[210px] h-[300px] rounded-[110px] p-[1px] shadow-2xl transition-all duration-1000 flex items-center justify-center"
                style={{
                  background: `linear-gradient(180deg, ${activeMovement.color}50 0%, #ec489930 100%)`,
                  boxShadow: isPlaying ? `0 20px 40px ${activeMovement.color}20` : 'none',
                }}
              >
                <div className="w-full h-full bg-[#0A0B0E] rounded-[110px] flex flex-col items-center justify-center overflow-hidden relative">
                  
                  {/* Canvas Visual Backdrop (always active for real-time Web Audio rendering) */}
                  <div className="absolute inset-0 w-full h-full pointer-events-none">
                    <canvas ref={canvasRef} className={`w-full h-full block transition-opacity duration-500 ${visualMode === "mv" ? "opacity-90" : "opacity-40"}`} />
                  </div>

                  {/* 1. VINYL RECORD VIEW */}
                  {visualMode === "vinyl" && (
                    <div id="vinyl-stage" className="flex items-center justify-center w-full h-full relative z-10">
                      {/* Physical Tonearm */}
                      <div
                        id="vinyl-tonearm"
                        className="absolute top-2 right-6 w-14 h-18 origin-top-right transition-transform duration-1000 z-10 pointer-events-none"
                        style={{
                          transform: isPlaying ? "rotate(-12deg)" : "rotate(-35deg)",
                        }}
                      >
                        <svg width="50" height="80" viewBox="0 0 120 150" fill="none" className="drop-shadow-lg scale-75 origin-top-right">
                          <path d="M100,10 L30,40 L40,110 L25,125" stroke="#a1a1aa" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                          <rect x="18" y="122" width="14" height="14" rx="2" fill="#71717a" />
                          <circle cx="100" cy="10" r="6" fill="#3f3f46" />
                        </svg>
                      </div>

                      {/* Vinyl Record inside capsule */}
                      <div
                        id="vinyl-record-disc"
                        className={`w-32 h-32 rounded-full bg-[#121318] border border-zinc-800 shadow-xl relative flex items-center justify-center transition-transform duration-500 ${
                          isPlaying ? "animate-spin-infinite" : ""
                        }`}
                      >
                        {/* Vinyl grooves */}
                        <div className="absolute inset-1.5 rounded-full border border-zinc-900/40" />
                        <div className="absolute inset-3.5 rounded-full border border-zinc-900/30" />
                        <div className="absolute inset-5.5 rounded-full border border-zinc-900/20" />
                        <div className="absolute inset-7.5 rounded-full border border-zinc-900/10" />

                        {/* Album label center */}
                        <div
                          className="w-12 h-12 rounded-full overflow-hidden flex flex-col items-center justify-center p-1 relative text-center border border-zinc-950"
                          style={{ backgroundColor: activeMovement.color }}
                        >
                          <div className="absolute inset-0 bg-black/10 backdrop-blur-[0.5px]" />
                          <span className="text-[5px] font-bold text-zinc-950 font-mono tracking-wider uppercase relative z-10 truncate max-w-full">
                            {activeMovement.englishTitle.split(" ")[0]}
                          </span>
                          <span className="text-[7px] font-black text-zinc-950 relative z-10 leading-none mt-0.5 truncate max-w-full">
                            {activeMovement.title.includes("：") ? activeMovement.title.split("：")[1] : activeMovement.title}
                          </span>
                          
                          {/* Vinyl spindle hole */}
                          <div className="w-1 h-1 rounded-full bg-[#0A0B0E] absolute z-20" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. MV FLUID WAVE VIEW */}
                  {visualMode === "mv" && (
                    <div id="mv-stage" className="absolute inset-0 w-full h-full flex items-center justify-center z-10">
                      <div className="absolute text-center pointer-events-none flex flex-col items-center p-2 bg-black/60 rounded-xl border border-white/5 backdrop-blur-sm max-w-[120px]">
                        <h4 className="text-[9px] font-bold text-zinc-100 truncate w-full">{activeMovement.title.includes("：") ? activeMovement.title.split("：")[1] : activeMovement.title}</h4>
                        <p className="text-[7px] font-mono text-zinc-400 truncate w-full">{activeMovement.subtitle}</p>
                      </div>
                    </div>
                  )}

                  {/* Miniature Track duration bar */}
                  <div className="absolute bottom-6 w-full px-5 z-15">
                    <div className="h-[2px] w-full bg-white/10 overflow-hidden rounded-full">
                      <div 
                        className="h-full bg-white transition-all duration-300"
                        style={{ 
                          width: `${(currentTime / Math.max(1, duration)) * 100}%`,
                          backgroundColor: activeMovement.color
                        }}
                      />
                    </div>
                    <div className="flex justify-between mt-1.5 text-[7px] font-mono opacity-40 uppercase tracking-wider">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>

                </div>
              </div>
              
              {/* Decorative vertical text inside stage */}
              <div className="absolute right-0 bottom-4 [writing-mode:vertical-rl] text-[8px] uppercase tracking-[0.5em] opacity-20 font-mono">
                The Warmth of family
              </div>
            </div>

          </div>

          {/* Descriptive caption at bottom of visual stage */}
          <div className="bg-white/5 border-t border-white/10 p-5 relative z-10 flex flex-col gap-1.5 backdrop-blur-md">
            <h4 className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase">创作设计理念 Vision Concept</h4>
            <p className="text-xs text-zinc-300 leading-relaxed font-light">{activeMovement.musicDetails}</p>
          </div>
        </div>

        {/* CONTROLS BAR: Playback Console, Tempo Adjuster */}
        <div id="playback-controls-bar" className="bg-black/40 border border-white/10 rounded-[24px] p-5 backdrop-blur-md flex flex-col gap-4 shadow-xl">
          
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            
            {/* Playback Button Deck */}
            <div className="flex items-center gap-4">
              <button
                id="btn-prev-chapter"
                onClick={handlePrev}
                className="p-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-300 transition-colors cursor-pointer"
                title="上一个乐章 (Previous Chapter)"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                id="btn-play-pause-toggle"
                onClick={handlePlayToggle}
                className="p-5 rounded-full transition-all duration-300 shadow-md hover:scale-105 cursor-pointer flex items-center justify-center"
                style={{
                  backgroundColor: activeMovement.color,
                  boxShadow: isPlaying ? `0 0 20px ${activeMovement.color}50` : "none",
                }}
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 text-zinc-950 fill-zinc-950" />
                ) : (
                  <Play className="w-5 h-5 text-zinc-950 fill-zinc-950 ml-0.5" />
                )}
              </button>

              <button
                id="btn-next-chapter"
                onClick={handleNext}
                className="p-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-300 transition-colors cursor-pointer"
                title="下一个乐章 (Next Chapter)"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Selected Track Meta Display */}
            <div className="text-center sm:text-left flex-1 sm:pl-4 min-w-0">
              <span className="text-[9px] font-mono tracking-widest font-semibold uppercase px-2 py-0.5 rounded" style={{ backgroundColor: `${activeMovement.color}20`, color: activeMovement.color }}>
                Chapter {activeMovement.id} of 5
              </span>
              <h3 className="text-md font-serif text-[#FDFCF0] font-medium truncate mt-1.5 italic">{activeMovement.title}</h3>
              <p className="text-xs text-zinc-400 font-mono truncate">{activeMovement.subtitle}</p>
            </div>

            {/* Interactive Tempo Multiplier */}
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-4 py-2 rounded-xl">
              <div className="flex flex-col items-end">
                <span className="text-[8px] font-mono text-zinc-500 uppercase tracking-wider">速度调节 Tempo</span>
                <span className="text-xs font-mono font-bold text-zinc-300">x{tempoMultiplier.toFixed(2)} Speed</span>
              </div>
              <div className="flex flex-col gap-1">
                <button
                  id="tempo-preset-increase"
                  onClick={() => setTempoMultiplier(prev => Math.min(1.5, prev + 0.05))}
                  className="px-1.5 py-0.5 bg-white/10 text-[8px] font-bold rounded text-zinc-400 hover:bg-white/20"
                >
                  ▲
                </button>
                <button
                  id="tempo-preset-decrease"
                  onClick={() => setTempoMultiplier(prev => Math.max(0.5, prev - 0.05))}
                  className="px-1.5 py-0.5 bg-white/10 text-[8px] font-bold rounded text-zinc-400 hover:bg-white/20"
                >
                  ▼
                </button>
              </div>
              <button
                id="tempo-preset-reset"
                onClick={() => setTempoMultiplier(activeMovement.speed)}
                className="text-[9px] font-mono bg-white/10 hover:bg-white/20 px-2 py-1 rounded text-zinc-300 ml-1"
              >
                恢复
              </button>
            </div>

          </div>

          {/* Controls Bar Sub-Row: Autoplay & Mode Toggle */}
          <div className="border-t border-white/5 pt-3.5 flex flex-wrap gap-4 items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <button
                id="toggle-autoplay-mode"
                onClick={() => setIsAutoplayEnabled(prev => !prev)}
                className="flex items-center gap-2.5 text-[11px] font-mono font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                title="开启后将自动无缝淡入播放下一个乐章 (Toggle seamless autoplay of next movement)"
              >
                <div className={`w-8 h-4 rounded-full relative transition-colors duration-300 ${isAutoplayEnabled ? "bg-amber-500/80" : "bg-zinc-800"}`}>
                  <div className={`w-3 h-3 rounded-full bg-white absolute top-[2px] transition-all duration-300 ${isAutoplayEnabled ? "left-[17px]" : "left-[3px]"}`} />
                </div>
                <span>自动连播 (Autoplay)</span>
              </button>
              
              {/* Show fading status if active */}
              {isFadingRef.current && (
                <span className="text-[10px] text-amber-400 animate-pulse font-mono flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  正在淡入淡出中...
                </span>
              )}
            </div>

            {aiTracks[activeMovement.id] && (
              <div className="flex items-center gap-2">
                <span className="text-zinc-500 font-mono text-[10px]">音轨 Path：</span>
                <div className="flex gap-1 bg-white/5 p-0.5 rounded-lg border border-white/10">
                  <button
                    id="activate-synth-track"
                    onClick={() => {
                      if (aiTrackActive[activeMovement.id]) toggleAiTrackMode(activeMovement.id);
                    }}
                    className={`px-2 py-1 rounded font-mono text-[10px] cursor-pointer transition-all ${
                      !aiTrackActive[activeMovement.id]
                        ? "bg-white/10 text-[#FDFCF0]"
                        : "text-zinc-500 hover:text-zinc-400"
                    }`}
                  >
                    合成器
                  </button>
                  <button
                    id="activate-lyria-track"
                    onClick={() => {
                      if (!aiTrackActive[activeMovement.id]) toggleAiTrackMode(activeMovement.id);
                    }}
                    className={`px-2 py-1 rounded font-mono text-[10px] cursor-pointer transition-all flex items-center gap-1 ${
                      aiTrackActive[activeMovement.id]
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "text-zinc-500 hover:text-zinc-400"
                    }`}
                  >
                    <Sparkles className="w-2.5 h-2.5" /> Lyria AI
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* INTERACTIVE SYNTH KEYBOARD: Play along with the soundtrack */}
        <div id="interactive-synth-keyboard" className="bg-black/40 border border-white/10 rounded-[24px] p-5 backdrop-blur-md flex flex-col gap-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-1.5">
                🎹 互动合成器键盘 (Interactive Synth Keyboard)
              </h3>
            </div>
            
            {/* Waveform Selector */}
            <div className="flex items-center gap-1.5 bg-white/5 p-0.5 rounded-lg border border-white/10">
              {(["sine", "triangle", "sawtooth", "square"] as OscillatorType[]).map((type) => (
                <button
                  key={type}
                  id={`btn-synth-wave-${type}`}
                  onClick={() => setOscType(type)}
                  className={`px-2 py-1 rounded text-[9px] font-mono uppercase tracking-wider transition-all cursor-pointer ${
                    oscType === type
                      ? "bg-white/10 text-zinc-100 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {type === "sine" && "正弦波"}
                  {type === "triangle" && "三角波"}
                  {type === "sawtooth" && "锯齿波"}
                  {type === "square" && "方波"}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs text-zinc-400 leading-relaxed">
            实时弹奏与当前乐章和弦完美契合的专属音符（已锁定 <span className="font-semibold italic" style={{ color: activeMovement.color }}>{activeMovement.title.includes("：") ? activeMovement.title.split("：")[1] : activeMovement.title}</span> 对应调式，永不跑调）。
            可以使用电脑键盘按键 <code className="bg-white/10 px-1 py-0.5 rounded font-mono text-zinc-300">1-0</code>、<code className="bg-white/10 px-1 py-0.5 rounded font-mono text-zinc-300">Q-P</code> 或 <code className="bg-white/10 px-1 py-0.5 rounded font-mono text-zinc-300">A-;</code> 弹奏：
          </p>

          {/* Piano Keys Board */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5 mt-2">
            {SCALES_MAP[currentMovementIndex]?.map((k, index) => {
              const isKeyActive = activeKey === k.note;
              const computerKeys = ["1/Q/A", "2/W/S", "3/E/D", "4/R/F", "5/T/G", "6/Y/H", "7/U/J", "8/I/K", "9/O/L", "0/P/;"];
              
              return (
                <button
                  key={`${k.note}-${index}`}
                  id={`piano-key-${k.note}`}
                  onClick={() => triggerNote(k.freq, k.note)}
                  className="relative h-24 rounded-xl flex flex-col justify-between p-3 border select-none transition-all duration-150 cursor-pointer text-left group overflow-hidden"
                  style={{
                    backgroundColor: isKeyActive 
                      ? `${activeMovement.color}30` 
                      : "rgba(255,255,255,0.02)",
                    borderColor: isKeyActive 
                      ? activeMovement.color 
                      : "rgba(255,255,255,0.08)",
                    boxShadow: isKeyActive 
                      ? `0 0 15px ${activeMovement.color}30, inset 0 -4px 0 rgba(255,255,255,0.1)` 
                      : "inset 0 -4px 0 rgba(0,0,0,0.2)",
                    transform: isKeyActive ? "translateY(2px)" : "none",
                  }}
                >
                  {/* Subtle hover/active radial gradient */}
                  <div 
                    className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none" 
                    style={{
                      background: `radial-gradient(circle at center, ${activeMovement.color} 0%, transparent 80%)`
                    }}
                  />
                  
                  {/* Top Note info */}
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold text-zinc-100 font-mono tracking-tight">{k.note}</span>
                    <span className="text-[9px] text-zinc-500 font-medium">{k.label}</span>
                  </div>
                  
                  {/* Bottom Shortcut trigger display */}
                  <div className="flex flex-col mt-auto items-end w-full text-right">
                    <span className="text-[8px] font-mono opacity-30 text-zinc-400 group-hover:opacity-75 transition-opacity">
                      {computerKeys[index]}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* BOTTOM DOUBLE CONTAINER: Ambient Sound Mixer & Lyria AI Generation Lab */}
        <div id="bottom-modules-grid" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Module 1: Chapter Environmental Sound Mixer */}
          <div id="environmental-mixer-card" className="bg-white/5 border border-white/10 rounded-[24px] p-5 backdrop-blur-md flex flex-col gap-4 shadow-xl">
            <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-1.5 border-b border-white/5 pb-2.5">
              🍃 环境音效混合 (Scene Environment Mixer)
            </h3>
            
            <p className="text-xs text-zinc-400 leading-relaxed">
              根据当前时间场景，调节以下真实的家庭环境声效量感，融入属于普通日常的温暖：
            </p>

            <div className="flex flex-col gap-4 mt-2">
              {activeMovement.envSounds.map((sound: EnvironmentalSound) => {
                const currentVol = ambientVolumes[sound.id] ?? sound.defaultVolume;
                return (
                  <div key={sound.id} id={`ambient-mixer-row-${sound.id}`} className="flex flex-col gap-1.5 bg-white/[0.02] border border-white/5 p-3 rounded-xl">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-zinc-300 font-medium flex items-center gap-2">
                        <span className="text-lg leading-none">{sound.icon}</span>
                        <div>
                          <p className="text-xs font-medium text-zinc-200">{sound.chineseName}</p>
                          <p className="text-[9px] text-zinc-500 font-mono uppercase">{sound.name}</p>
                        </div>
                      </span>
                      <span className="text-zinc-400 font-mono text-[10px]">{Math.round(currentVol * 100)}%</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <VolumeX className="w-3.5 h-3.5 text-zinc-600" />
                      <input
                        id={`slider-ambient-${sound.id}`}
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={currentVol}
                        onChange={(e) => handleAmbientVolumeChange(sound.id, parseFloat(e.target.value))}
                        className="flex-1 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                        style={{ accentColor: activeMovement.color }}
                      />
                      <Volume2 className="w-3.5 h-3.5 text-zinc-500" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Module 2: Lyria AI Music Generation Laboratory */}
          <div id="lyria-lab-card" className="bg-white/5 border border-white/10 rounded-[24px] p-5 backdrop-blur-md flex flex-col gap-4 shadow-xl">
            <h3 className="text-[10px] font-mono text-zinc-400 uppercase tracking-[0.2em] flex items-center gap-1.5 border-b border-white/5 pb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" /> Google Lyria 音乐工坊
            </h3>

            <p className="text-xs text-zinc-400 leading-relaxed">
              调用 Google 专属音频大模型 <code className="text-amber-400/90 font-mono text-[11px]">lyria-3-clip-preview</code> 生成符合当前乐章意境的 30 秒高品质原声电子音乐。
            </p>

            {/* Suggested prompts picker or dynamic typing */}
            <div className="flex flex-col gap-2 mt-1.5">
              <div className="flex justify-between items-center">
                <span className="text-[9px] font-mono text-zinc-500 uppercase">定制提示词 Custom Prompt</span>
                <button
                  id="reset-prompt-btn"
                  onClick={() => setCustomPrompt(activeMovement.suggestedPrompt)}
                  className="text-[9px] text-zinc-400 hover:text-zinc-200 underline font-mono"
                >
                  填入预设
                </button>
              </div>
              <textarea
                id="lyria-prompt-input"
                className="w-full text-xs bg-black/40 border border-white/10 rounded-xl p-2.5 text-zinc-300 focus:outline-none focus:border-white/20 font-mono resize-none h-20 leading-relaxed"
                placeholder={activeMovement.suggestedPrompt}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
              />
            </div>

            {/* Error notifications & key guides */}
            {errorInfo && (
              <div id="lyria-error-callout" className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs flex flex-col gap-2">
                <div className="flex items-start gap-2 text-red-400">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="leading-relaxed font-medium">{errorInfo.message}</p>
                </div>
                {errorInfo.type === "API_KEY_MISSING" && (
                  <div className="bg-black/40 p-2.5 rounded border border-white/10 text-[10px] text-zinc-400 font-mono leading-relaxed">
                    <p className="text-zinc-300 font-semibold mb-1">💡 如何配置您的 API 密钥？</p>
                    <ol className="list-decimal pl-4 flex flex-col gap-1">
                      <li>点击右上角的齿轮 ⚙️ 「Settings」图标。</li>
                      <li>在左侧菜单点击「Secrets」或「API Keys」。</li>
                      <li>添加名为 <code className="text-amber-400 font-bold">GEMINI_API_KEY</code> 的变量。</li>
                      <li>填入您的 Google AI Studio API 密钥并保存，即可体验大模型生成音乐！</li>
                    </ol>
                  </div>
                )}
                {errorInfo.type === "QUOTA_EXCEEDED" && (
                  <div className="bg-black/40 p-3 rounded-xl border border-white/10 text-[11px] text-zinc-400 leading-relaxed flex flex-col gap-2">
                    <p className="text-zinc-300 font-semibold">💡 什么是免费层限额为 0 (RESOURCE_EXHAUSTED)？</p>
                    <p className="text-zinc-400 text-xs font-light">
                      根据 Google 官方 API 规则，公测中的 Lyria 音频大模型 (<code className="text-amber-400 font-mono">lyria-3-clip-preview</code>) 在部分公测区域的免费套餐中额度限制为 0。您可以选择启用 <b>「本地合成演示音轨」</b> 快速解锁测试。
                    </p>
                    <button
                      id="btn-use-demo-fallback"
                      onClick={generateDemoTrack}
                      className="mt-1 py-1.5 px-3 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg text-xs font-medium cursor-pointer transition-colors flex items-center justify-center gap-1.5 self-start"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> 开启「本地模拟合成演示」
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div className="mt-auto">
              {isGenerating ? (
                <button
                  id="lyria-generating-spinner"
                  disabled
                  className="w-full py-3 px-4 bg-white/5 border border-white/10 text-zinc-400 font-medium text-xs rounded-xl flex items-center justify-center gap-2"
                >
                  <span className="w-3.5 h-3.5 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
                  正在调用 Lyria 生成音频 (约需 15-20 秒)...
                </button>
              ) : (
                <button
                  id="btn-generate-lyria"
                  onClick={generateLyriaMusic}
                  className="w-full py-3 px-4 text-zinc-100 font-bold text-xs rounded-xl shadow-lg transition-all duration-300 hover:shadow-indigo-500/5 cursor-pointer flex items-center justify-center gap-2"
                  style={{
                    backgroundImage: `linear-gradient(135deg, ${activeMovement.color} 0%, #ec4899 100%)`
                  }}
                >
                  <Sparkles className="w-4 h-4 text-yellow-300" />
                  一键生成本章 AI 音乐
                </button>
              )}
            </div>

            {/* Generated Tracks Metadata (Lyrics display) */}
            {aiTracks[activeMovement.id] && (
              <div id="ai-lyrics-display-card" className="bg-black/40 border border-white/5 p-3 rounded-xl mt-2 flex flex-col gap-2">
                <div className="flex justify-between items-center text-[9px] font-mono text-zinc-500">
                  <span>✨ 音乐生成元数据 & 歌词</span>
                  <span>Model: lyria-3-clip</span>
                </div>
                <div className="text-xs text-zinc-300 font-mono leading-relaxed whitespace-pre-wrap max-h-24 overflow-y-auto bg-black/60 p-2.5 rounded border border-white/5">
                  {aiTracks[activeMovement.id]?.lyrics || activeMovement.lyricsPlaceholder}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}
