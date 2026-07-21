export interface EnvironmentalSound {
  id: string;
  name: string;
  chineseName: string;
  icon: string;
  defaultVolume: number; // 0 to 1
}

export interface Movement {
  id: number;
  title: string;
  englishTitle: string;
  subtitle: string;
  description: string;
  bpm: number;
  speed: number;
  color: string; // Tailwind hex or class prefix
  textColor: string;
  bgColor: string;
  musicStyle: string;
  musicDetails: string;
  envSounds: EnvironmentalSound[];
  lyricsPlaceholder: string;
  suggestedPrompt: string;
}

export const MOVEMENTS: Movement[] = [
  {
    id: 1,
    title: "第一乐章：晨光吐司",
    englishTitle: "Morning Toast",
    subtitle: "Warm & Gentle Morning Prelude",
    description: "定格于一天的温馨序幕。厨房里咖啡滤滴与面包机跳起的微小声响，是清晨最动听的交响。全家人在朝阳柔光中围坐，用踏实的面包香气与温热饮品开启新的一天。",
    bpm: 120,
    speed: 1.0,
    color: "#f59e0b",
    textColor: "text-amber-500",
    bgColor: "bg-amber-500/10",
    musicStyle: "舒缓温暖Lo-Fi氛围电音 (Morning Lo-Fi Ambient)",
    musicDetails: "温暖安详的低频打底，融合了真实的晨鸟啁啾与咖啡起泡的白噪音，传递出松弛、安稳的居家晨光感。",
    envSounds: [
      { id: "birds", name: "Morning Birds", chineseName: "晨鸟啁啾", icon: "🐦", defaultVolume: 0.6 },
      { id: "coffee", name: "Espresso Bubbles", chineseName: "咖啡起泡", icon: "☕", defaultVolume: 0.4 },
    ],
    lyricsPlaceholder: "[乐章启动]\n朝阳穿过薄纱，吐司金黄焦香\n咖啡缓缓滴落，满室安详\n[晨光主旋律 - 舒缓低频振荡器]",
    suggestedPrompt: "Morning Toast: 30-second warm and cozy Lo-Fi electronic music track at 120 BPM, featuring gentle acoustic piano keys, smooth low bass, chirping morning birds, and a faint bubbling espresso machine sound. Relaxing, peaceful morning atmosphere.",
  },
  {
    id: 2,
    title: "第二乐章：校门告别",
    englishTitle: "School Gate Goodbye",
    subtitle: "Nostalgic Chime of Tender Growth",
    description: "定格于成长中的小分歧与深拥抱。校门口孩子攥紧父母衣角的不舍，与父母蹲下身子温柔额吻的鼓励。每一次短暂的离别，都是孩子迈向广阔世界的小小探险。",
    bpm: 134,
    speed: 1.12,
    color: "#ec4899",
    textColor: "text-pink-500",
    bgColor: "bg-pink-500/10",
    musicStyle: "清脆八音盒质感切分音电子 (Syncopated Music Box IDM)",
    musicDetails: "引入上课铃声与风吹树叶的白噪音，以八音盒般的空灵清脆主旋律，配合略带迟滞与切分的节拍，诉说离别时那种微妙、温柔而又不舍的情感波动。",
    envSounds: [
      { id: "bell", name: "School Bell", chineseName: "上课铃声", icon: "🔔", defaultVolume: 0.5 },
      { id: "leaves", name: "Wind in Trees", chineseName: "风吹树叶", icon: "🍃", defaultVolume: 0.4 },
    ],
    lyricsPlaceholder: "[情感起伏]\n攥紧的一角衣襟，温柔的额头轻吻\n铃声在远处响起，背起粉色书包的小身影\n[八音盒纯净旋律 - 迟滞电切分鼓点]",
    suggestedPrompt: "School Gate Goodbye: 30-second sweet, sentimental music box electronica track at 134 BPM. Playful, slightly syncopated glockenspiel and chime melodies, gentle string pads, and a faint rustle of wind in the trees with a soft school bell chime. Innocent, tender, and touching.",
  },
  {
    id: 3,
    title: "第三乐章：格子间律动",
    englishTitle: "Office Beat",
    subtitle: "Structured Digital Focus",
    description: "定格于平行时空中的专注与奋斗。上午10点，父母在写字楼敲击键盘、分析数据；孩子在教室里紧盯黑板、用铅笔画出梦想。虽然身处不同的空间，但两代人正以相同的专注态度，为美好的明天共同努力。",
    bpm: 150,
    speed: 1.25,
    color: "#06b6d4",
    textColor: "text-cyan-500",
    bgColor: "bg-cyan-500/10",
    musicStyle: "极简数码律动IDM节拍 (Minimalist Digital IDM Beat)",
    musicDetails: "运用富有几何感的极简数码鼓点，融入键盘敲击声、沙沙粉笔声。节奏紧凑、干净利落且毫无嘈杂，展现专注工作与学习时的蓬勃活力。",
    envSounds: [
      { id: "keyboard", name: "Keyboard Typing", chineseName: "键盘敲击", icon: "⌨️", defaultVolume: 0.5 },
      { id: "chalk", name: "Chalk Writing", chineseName: "沙沙粉笔", icon: "✏️", defaultVolume: 0.3 },
    ],
    lyricsPlaceholder: "[效率引擎]\n指尖在键盘飞舞，粉笔在黑板勾画\n平行时空下的你我，正以同样的专注，筑起明天\n[高保真IDM纯电鼓 - 精准数码声波 arpeggio]",
    suggestedPrompt: "Office Beat: 30-second clean and focused IDM electronic track at 150 BPM. Minimalist digital rhythms, crisp geometric clicks, rhythmic keyboard typing sounds, and a chalk sketching atmosphere. Energetic, productive, structured, and intellectual.",
  },
  {
    id: 4,
    title: "第四乐章：夕阳重逢",
    englishTitle: "Sunset Reunion",
    subtitle: "Uplifting Pulse of Shared Warmth",
    description: "定格于疲惫消散的治愈瞬间。晚霞将城市涂成瑰丽的玫瑰金，在晚高峰的熙攘人群中，远远望见熟悉的身影飞奔而来，扑入怀中。厨房内腾起的人间烟火气，让一整天奋斗的疲惫在欢笑中彻底融化。",
    bpm: 138,
    speed: 1.15,
    color: "#f97316",
    textColor: "text-orange-500",
    bgColor: "bg-orange-500/10",
    musicStyle: "暖色House电子舞曲 (Warm Organic House Dance)",
    musicDetails: "欢快而富有弹性、充满幸福包容感的四拍子House鼓点，夹杂着汽车鸣笛与沸腾锅铲的环境音，烘托出温暖、踏实且极具烟火气的团圆时刻。",
    envSounds: [
      { id: "traffic", name: "City Traffic", chineseName: "都市喧嚣", icon: "🚗", defaultVolume: 0.4 },
      { id: "cooking", name: "Sizzling Kitchen", chineseName: "沸腾烟火", icon: "🍳", defaultVolume: 0.5 },
    ],
    lyricsPlaceholder: "[幸福释放]\n落日染红半边天，飞奔而来的小小怀抱\n炒锅里香气腾飞，所有疲惫在欢笑里融化\n[暖色四拍子House鼓 - 饱满低音拉锯]",
    suggestedPrompt: "Sunset Reunion: 30-second uplifting, warm, and bouncy House music track at 138 BPM. Rich bassline, sunset synth pads, rhythmic handclaps, a touch of bustling city ambient sounds (car horns), and a sizzle of kitchen cooking. Happy, comforting, and full of relief.",
  },
  {
    id: 5,
    title: "第五乐章：星空安眠",
    englishTitle: "Starry Night",
    subtitle: "Dreamy Velvet Cradle",
    description: "定格于夜晚的安全感与安稳甜梦。夜幕低垂，换上棉质睡衣，台灯调至最轻柔的暖黄。一家人依偎着读完最后一页睡前故事，伴随着均匀安详的呼吸，在温和的虫鸣与点点星空下沉入甜梦。",
    bpm: 98,
    speed: 0.82,
    color: "#6366f1",
    textColor: "text-indigo-500",
    bgColor: "bg-indigo-500/10",
    musicStyle: "梦幻深邃Lo-Fi助眠氛围电子 (Dreamy Lo-Fi Ambient Sleep)",
    musicDetails: "极度轻缓、如水波般静静漂浮的柔焦Lo-Fi合成器音效，融入了夜间虫鸣与微风，温柔地为家人的梦境筑起一道屏障。",
    envSounds: [
      { id: "crickets", name: "Night Crickets", chineseName: "深静虫鸣", icon: "🦗", defaultVolume: 0.6 },
      { id: "breeze", name: "Midnight Breeze", chineseName: "温软夜风", icon: "🌌", defaultVolume: 0.5 },
    ],
    lyricsPlaceholder: "[甜梦坠落]\n棉睡衣里藏着星光，台灯摇曳最软的黄\n在均匀的呼吸声里，世界慢慢合上了眼\n[梦幻柔焦Lo-Fi合成器 - 纯净深度舒缓低频]",
    suggestedPrompt: "Starry Night: 30-second deep, dreamy, and highly ambient Lo-Fi sleeping track at 98 BPM. Warm muffled synth pads, smooth slow wave filter sweeps, soft midnight breeze, and chirping night crickets. Extremely soothing, safe, and sleepy.",
  },
];
