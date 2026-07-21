import React, { useState, useEffect } from "react";
import AlbumPlayer from "./components/AlbumPlayer";
import { Heart, Sparkles, Moon, Sun, Info, BookOpen, X, Disc, Sliders, Check, Maximize2, Minimize2 } from "lucide-react";

export default function App() {
  const [isIntroOpen, setIsIntroOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("intro"); // "intro" | "disco" | "mv"
  const [currentMovementIndex, setCurrentMovementIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (err) {
      console.warn("Fullscreen request error:", err);
    }
  };

  const gradientStyles = [
    // 0: Morning Toast (Amber / Orange / Yellow) - Morning warmth
    {
      g1: "rgba(245, 158, 11, 0.18)", // #f59e0b
      g2: "rgba(249, 115, 22, 0.12)", // #f97316
      g3: "rgba(254, 240, 138, 0.05)", // #fef08a
    },
    // 1: School Gate Goodbye (Pink / Rose / Purple) - Nostalgic/Tender
    {
      g1: "rgba(236, 72, 153, 0.18)", // #ec4899
      g2: "rgba(244, 63, 94, 0.12)",  // #f43f5e
      g3: "rgba(168, 85, 247, 0.05)",  // #a855f7
    },
    // 2: Office Beat (Cyan / Blue / Teal) - Focused Digital Cyan
    {
      g1: "rgba(6, 182, 212, 0.18)",  // #06b6d4
      g2: "rgba(59, 130, 246, 0.12)",  // #3b82f6
      g3: "rgba(20, 184, 166, 0.05)",  // #14b8a6
    },
    // 3: Sunset Reunion (Sunset Orange / Red / Amber) - Warm sunset reunion
    {
      g1: "rgba(249, 115, 22, 0.22)",  // #f97316
      g2: "rgba(239, 68, 68, 0.15)",   // #ef4444
      g3: "rgba(245, 158, 11, 0.08)",  // #f59e0b
    },
    // 4: Starry Night (Indigo / Dark Blue / Purple) - Cool deep night
    {
      g1: "rgba(99, 102, 241, 0.15)",  // #6366f1
      g2: "rgba(79, 70, 229, 0.10)",   // #4f46e5
      g3: "rgba(192, 132, 252, 0.05)", // #c084fc
    }
  ];

  const currentGradient = gradientStyles[currentMovementIndex] || gradientStyles[0];

  const handleNavClick = (tab: string, e: React.MouseEvent) => {
    e.preventDefault();
    setActiveTab(tab);
    if (tab === "intro") {
      setIsIntroOpen(true);
    } else if (tab === "disco") {
      window.dispatchEvent(new CustomEvent("trigger-scroll-timeline"));
    } else if (tab === "mv") {
      window.dispatchEvent(new CustomEvent("trigger-visual-mv"));
    }
  };

  return (
    <div id="main-app-viewport" className="min-h-screen bg-[#0A0B0E] text-zinc-100 flex flex-col font-sans antialiased relative selection:bg-indigo-500/30 selection:text-indigo-200 overflow-hidden">
      
      {/* Atmospheric Background Gradients */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full blur-[120px] transition-all duration-[1500ms] ease-in-out"
          style={{ backgroundColor: currentGradient.g1 }}
        ></div>
        <div 
          className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full blur-[100px] transition-all duration-[1500ms] ease-in-out"
          style={{ backgroundColor: currentGradient.g2 }}
        ></div>
        <div 
          className="absolute top-1/4 left-1/3 w-[400px] h-[400px] rounded-full blur-[120px] transition-all duration-[1500ms] ease-in-out"
          style={{ backgroundColor: currentGradient.g3 }}
        ></div>
      </div>

      {/* Primary Header Segment */}
      <header id="primary-app-header" className="relative z-10 border-b border-white/10 bg-[#0A0B0E]/60 backdrop-blur-md px-4 sm:px-12 py-6 sm:py-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
        <div className="flex flex-col">
          <span className="text-[10px] tracking-[0.3em] uppercase opacity-50 mb-1.5 font-mono">Concept Album • 2026</span>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-serif italic tracking-tight font-light text-[#FDFCF0] leading-none">
            家庭一天的温情时光 <span className="text-xs sm:text-base md:text-lg not-italic opacity-40 ml-2 md:ml-4 font-sans tracking-normal">/ A Day of Warmth</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-2 font-mono">
            A Family's Warm Journey Through a Single Day • Ambient & Lyria AI Experience
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6 w-full sm:w-auto">
          {/* Fully Interactive Navigation Header */}
          <nav className="flex gap-4 sm:gap-8 text-[11px] uppercase tracking-[0.2em] font-semibold">
            <button 
              id="nav-btn-intro"
              onClick={(e) => handleNavClick("intro", e)}
              className={`pb-1 transition-all duration-300 border-b cursor-pointer ${
                activeTab === "intro" 
                  ? "border-white text-zinc-100 font-bold" 
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Introduction
            </button>
            <button 
              id="nav-btn-disco"
              onClick={(e) => handleNavClick("disco", e)}
              className={`pb-1 transition-all duration-300 border-b cursor-pointer ${
                activeTab === "disco" 
                  ? "border-white text-zinc-100 font-bold" 
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Discography
            </button>
            <button 
              id="nav-btn-mv"
              onClick={(e) => handleNavClick("mv", e)}
              className={`pb-1 transition-all duration-300 border-b cursor-pointer ${
                activeTab === "mv" 
                  ? "border-white text-zinc-100 font-bold" 
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Visual MV
            </button>
          </nav>

          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl text-[10px] sm:text-xs text-zinc-300 font-mono shadow-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>5 Movements Active</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main id="primary-main-stage" className="flex-1 relative z-10 py-8">
        <AlbumPlayer onMovementChange={setCurrentMovementIndex} />
      </main>

      {/* Subtle Footnotes and Design Credits */}
      <footer id="primary-app-footer" className="relative z-10 border-t border-zinc-900 bg-zinc-950/20 py-8 px-6 text-center text-xs text-zinc-500 font-mono flex flex-col gap-2">
        <div className="flex items-center justify-center gap-1.5 text-zinc-400">
          <span>用精致细腻的电子音乐、真实环境音效与流线型的视觉画面，编织一幅属于普通家庭的日常温情长卷。</span>
        </div>
        <p className="text-[11px] text-zinc-600">
          Powered by Web Audio procedural synth & Google Lyria Audio Generation Models • © 2026 Family Album Project
        </p>
      </footer>

      {/* PREMIUM ALBUM INTRODUCTION DIALOG MODAL */}
      {isIntroOpen && (
        <div 
          id="album-intro-modal" 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md transition-opacity duration-300 animate-fade-in"
        >
          <div className="relative w-full max-w-2xl bg-[#0F1014] border border-white/10 rounded-[32px] p-6 sm:p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
            
            {/* Close Button */}
            <button 
              id="close-intro-modal"
              onClick={() => setIsIntroOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header branding */}
            <div className="flex items-center gap-3 mb-6">
              <span className="p-3 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-indigo-500/20 border border-white/10">
                <Disc className="w-6 h-6 text-amber-300 animate-spin-slow" />
              </span>
              <div>
                <span className="text-[10px] font-mono tracking-[0.2em] uppercase opacity-40">Concept Introduction • 设计与创作企划书</span>
                <h2 className="text-xl sm:text-2xl font-serif text-[#FDFCF0] italic">Family Warmth / 一天的温情时光</h2>
              </div>
            </div>

            {/* Narrative Story */}
            <div className="space-y-6 text-sm text-zinc-300 font-light leading-relaxed">
              <div>
                <h3 className="text-xs uppercase tracking-wider font-mono text-amber-300 mb-2 font-semibold">🎼 专辑企划概念 (The Album Vision)</h3>
                <p>
                  本企划以<b>“普通家庭在一天24小时中的守候与温情”</b>为主线，将清晨微光、专注工作、午后小憩、夕阳归家、星夜安眠五个唯美日常切片，串联成一部具有连续情感叙事的电子音乐长卷。我们追求将真实的声学采样与现代AI生成技术有机融合，唤起内心深处关于家的安宁与眷恋。
                </p>
              </div>

              {/* Core Features */}
              <div>
                <h3 className="text-xs uppercase tracking-wider font-mono text-indigo-400 mb-2.5 font-semibold">✨ 三维交互体系 (Core Interactivities)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl flex flex-col gap-1.5">
                    <span className="text-lg leading-none">🎹</span>
                    <h4 className="text-xs font-semibold text-zinc-200">实时网页合成器伴奏</h4>
                    <p className="text-[11px] text-zinc-400">调用 Web Audio API 物理模拟，实时动态合成柔和舒缓的温暖和弦与律动音轨。</p>
                  </div>
                  <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl flex flex-col gap-1.5">
                    <span className="text-lg leading-none">🍃</span>
                    <h4 className="text-xs font-semibold text-zinc-200">环境生活声效混音台</h4>
                    <p className="text-[11px] text-zinc-400">融入鸟鸣、煮咖啡、键盘敲击、夕阳下饭菜飘香、深夜虫鸣，调制属于您的日常。</p>
                  </div>
                  <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl flex flex-col gap-1.5">
                    <span className="text-lg leading-none">✨</span>
                    <h4 className="text-xs font-semibold text-zinc-200">Google Lyria 音乐工坊</h4>
                    <p className="text-[11px] text-zinc-400">一键调用顶级音频模型，或体验内置的高保真“本地模拟合成”演示，感受智能魅力。</p>
                  </div>
                </div>
              </div>

              {/* Author / Spec */}
              <div className="border-t border-white/5 pt-4 flex flex-col sm:flex-row justify-between gap-4 text-xs font-mono text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                  <span>旨在用温度治愈忙碌生活中的每一刻。</span>
                </div>
                <button
                  id="btn-confirm-intro"
                  onClick={() => setIsIntroOpen(false)}
                  className="py-1.5 px-4 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg text-xs cursor-pointer transition-colors self-end sm:self-auto"
                >
                  开始聆听之旅
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Floating Fullscreen Mode Toggle Button */}
      <button
        id="toggle-fullscreen-btn"
        onClick={toggleFullscreen}
        title={isFullscreen ? "退出全屏模式 / Exit Fullscreen" : "全屏沉浸听歌 / Fullscreen Mode"}
        aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        className="fixed bottom-6 right-6 z-50 p-3 sm:p-3.5 rounded-full bg-black/70 hover:bg-black/90 text-zinc-300 hover:text-white border border-white/20 hover:border-amber-400/50 backdrop-blur-md shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex items-center gap-2 group cursor-pointer"
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4 text-amber-300 transition-transform group-hover:rotate-12" />
        ) : (
          <Maximize2 className="w-4 h-4 text-amber-300 transition-transform group-hover:scale-110" />
        )}
        <span className="hidden sm:inline-block max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-in-out whitespace-nowrap text-xs font-mono text-zinc-200 pr-1">
          {isFullscreen ? "退出全屏" : "全屏沉浸"}
        </span>
      </button>

    </div>
  );
}
