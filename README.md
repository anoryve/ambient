# 🎵 Family Album Player (家庭日常电子概念乐章)

一个兼具情感温度与现代前沿 Web 音频技术的**互动式电子音乐概念专辑播放器**。通过五大时间乐章记录家庭日常的温馨瞬间，融合实时 Web Audio 算力合成、环境音混音器、互动式合成器键盘以及 Google Gemini AI 音乐创作实验室。

![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white)
![React](https://img.shields.io/badge/React_18-61DAFB?style=flat&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio_API-FF6F00?style=flat&logo=webaudio&logoColor=white)
![Google Gemini API](https://img.shields.io/badge/Google_Gemini-4285F4?style=flat&logo=google-gemini&logoColor=white)

---

## ✨ 核心特性 (Key Features)

### 1. 🌅 概念乐章与五声调式锁频 (Five Conceptual Movements)
专辑包含五个涵盖一日时光的日常生活乐章，每个乐章配有独一无二的视觉主题与调式锁定：
- **乐章一：清晨烤面包 (Morning Toast)** — *C Major Pentatonic* (晨光熹微中的烤面包香与温馨慢节奏)
- **乐章二：校门口的挥手 (School Gate Goodbye)** — *F Major Pentatonic* (童年回忆与依依不舍的深情怀念)
- **乐章三：办公桌前的律动 (Office Beat)** — *A Minor Pentatonic* (专注高效的数字节奏与都市工作流)
- **乐章四：夕阳下的重逢 (Sunset Reunion)** — *G Major Pentatonic* (黄昏温暖归家与家庭欢聚时刻)
- **乐章五：星空下的呢喃 (Starry Night)** — *E Minor Pentatonic* (夜幕低垂时的摇篮曲与心灵沉淀)

### 2. 🎛️ 实时程序化音轨与环境音混音器 (Web Audio & Ambient Mixer)
- **纯原生 Web Audio 引擎**：基于 `OscillatorNode`, `BiquadFilterNode`, `GainNode` 和 `DelayNode` 搭建的高保真合成器。
- **4 轨环境音混合**：独立调节 **雨声 (Rain)**、**鸟鸣 (Birds)**、**咖啡馆 (Cafe)** 和 **风吹树叶 (Wind)** 的音量，打造沉浸式白噪音环境。
- **跨乐章无缝平滑切换 (Crossfade)**：内置立体声淡入淡出逻辑，保障乐章切换时的流畅听感。
- **变速播放控制**：支持 0.8x 至 1.2x 的实时微调，满足不同情绪节律需求。

### 3. 🎹 互动式合成器键盘 (Interactive Synth Keyboard)
- **调式安全锁定**：键盘实时同步当前乐章的音阶调式（五声音阶），弹奏任意音符皆与背景音乐和谐融洽，永不跑调。
- **键盘快捷键支持**：支持电脑键盘 `1-0`、`Q-P` 或 `A-;` 按键直接弹奏。
- **多波形切换**：自由选择 **正弦波 (Sine)**、**三角波 (Triangle)**、**锯齿波 (Sawtooth)** 或 **方波 (Square)**。

### 4. 🌌 动态视觉与音频响应 (Audio-Reactive Visuals)
- **双视觉模式切换**：
  - **拟真黑胶唱片 (Vinyl Mode)**：3D 质感黑胶唱片旋转、唱针随播放状态抬起/放下、动态转速与光泽。
  - **动态 MV 模式 (MV Mode)**：基于 HTML5 Canvas 的 60 FPS 实时音频频谱波形与音浪动效。
- **宇宙微尘粒子 (Cosmic Dust Particles)**：粒子漂移速度与光泽随音频低音/高音频率实时响应。
- **氛围感渐变背景**：页面全局背景色随乐章切换呈现流畅的 1.5 秒色彩平滑过渡。

### 5. 🤖 Gemini AI 音乐创作实验室 (Gemini Lyria AI Music Lab)
- 集成 **Google Gemini API**，支持根据自定义提示词与情感风格生成全新 AI 音乐乐章。
- **音频导出**：支持合成 Wav 格式音频并一键下载本地。

### 6. 📱 沉浸式 UI & 全屏体验 (Immersive Fullscreen)
- **全屏模式**：右下角浮动控制按钮，一键开启 Fullscreen API 沉浸式听歌体验。
- **全响应式设计**：适配 Mobile、Tablet 及 Desktop 各类尺寸屏幕。

---

## 🛠️ 技术栈 (Tech Stack)

- **前端框架**：React 18 + TypeScript + Vite
- **样式与UI**：Tailwind CSS + Lucide React 图标库 + Framer Motion (Motion/React)
- **音频合成与处理**：HTML5 Web Audio API (无外部大型音频依赖)
- **可视化渲染**：HTML5 Canvas 2D Context (High-DPI 适配)
- **后端 / API**：Express 服务端代理调用 `@google/genai` SDK

---

## 🚀 快速启动 (Quick Start)

### 1. 克隆项目与安装依赖
```bash
# 安装项目依赖
npm install
```

### 2. 配置环境变量
在根目录下复制或创建 `.env` 文件（参考 `.env.example`）：
```env
# Gemini API Key (可选，用于 AI 乐章生成实验室)
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. 启动开发服务器
```bash
npm run dev
```
开发服务器将默认运行在 `http://localhost:3000`。

### 4. 构建生产版本
```bash
npm run build
npm start
```

---

## 📄 许可证 (License)

MIT License. Welcome to fork, modify and share!
