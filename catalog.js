export const RUNNER_SKILLS = [
  { id: "runner-shield", type: "runner", name: "세이프 실드", price: 900, effect: "shield", duration: 8000, description: "8초 안에 받는 태그 1회를 막습니다." },
  { id: "runner-smoke", type: "runner", name: "연막탄", price: 1100, effect: "smoke", duration: 3000, radius: 330, description: "주변 술래를 3초 동안 멈춥니다." },
  { id: "runner-compass", type: "runner", name: "출구 나침반", price: 650, effect: "compass", duration: 6000, description: "전체 지도와 출구를 6초 동안 밝힙니다." },
  { id: "runner-phase", type: "runner", name: "페이즈 망토", price: 1450, effect: "phase", duration: 4000, description: "4초 동안 술래와 충돌해도 잡히지 않습니다." },
  { id: "runner-blink", type: "runner", name: "블링크 슈즈", price: 1300, effect: "blink", distance: 190, description: "이동 방향으로 벽을 피해 순간 도약합니다." },
  { id: "runner-adrenaline", type: "runner", name: "아드레날린", price: 1050, effect: "speed", duration: 4500, description: "4.5초 동안 이동 속도가 크게 빨라집니다." },
  { id: "runner-camouflage", type: "runner", name: "미로 위장막", price: 1600, effect: "camouflage", duration: 5500, description: "5.5초 동안 AI 술래의 추적 대상에서 사라집니다." },
  { id: "runner-rewind", type: "runner", name: "3초 되감기", price: 1750, effect: "rewind", seconds: 3, description: "3초 전의 안전했던 위치로 돌아갑니다." },
  { id: "runner-freeze", type: "runner", name: "프로스트 펄스", price: 1700, effect: "freeze-taggers", duration: 1800, description: "모든 술래를 1.8초 동안 얼립니다." },
  { id: "runner-double-shield", type: "runner", name: "트윈 배리어", price: 2100, effect: "double-shield", duration: 10000, description: "10초 동안 태그를 최대 2회 막습니다." },
  { id: "runner-warp", type: "runner", name: "세이프 워프", price: 1900, effect: "safe-warp", description: "가장 멀고 안전한 통로로 순간이동합니다." },
  { id: "runner-radar", type: "runner", name: "위협 레이더", price: 1250, effect: "radar", duration: 8000, description: "8초 동안 지도에서 술래 위치를 확인합니다." },
  { id: "runner-jammer", type: "runner", name: "헌터 재머", price: 1850, effect: "jam-taggers", duration: 4500, description: "모든 술래의 속도를 4.5초 동안 낮춥니다." },
  { id: "runner-time", type: "runner", name: "보너스 타임", price: 1500, effect: "add-time", seconds: 15, description: "제한 시간을 15초 늘립니다." },
  { id: "runner-map-charge", type: "runner", name: "지도 배터리", price: 850, effect: "map-charge", amount: 2, description: "전체 지도 사용 횟수를 2회 충전합니다." },
  { id: "runner-rescue", type: "runner", name: "팀 부스터", price: 1800, effect: "boost-runners", duration: 5000, description: "모든 도망자의 속도를 5초 동안 올립니다." },
  { id: "runner-decoy", type: "runner", name: "홀로그램 미끼", price: 1650, effect: "decoy", duration: 5000, description: "분신을 남기고 AI 술래의 시선을 돌립니다." },
  { id: "runner-ghost", type: "runner", name: "고스트 대시", price: 2200, effect: "ghost", duration: 2800, description: "2.8초 동안 빠르게 달리며 태그를 무시합니다." },
  { id: "runner-lucky", type: "runner", name: "럭키 큐브", price: 1000, effect: "lucky", description: "실드, 질주, 지도 중 하나가 무작위 발동합니다." },
  { id: "runner-guardian", type: "runner", name: "출구 가디언", price: 2400, effect: "guardian", description: "출구 근처에서 1회 자동 보호막을 얻습니다." },
];

export const TAGGER_SKILLS = [
  { id: "tagger-scan", type: "tagger", name: "추적 스캔", price: 950, effect: "scan", duration: 5000, description: "5초 동안 모든 도망자의 위치를 표시합니다." },
  { id: "tagger-net", type: "tagger", name: "점착 그물", price: 1200, effect: "net", duration: 4000, radius: 360, description: "주변 도망자의 속도를 4초 동안 낮춥니다." },
  { id: "tagger-rush", type: "tagger", name: "헌터 러시", price: 800, effect: "tagger-speed", duration: 2200, description: "2.2초 동안 폭발적인 속도로 추격합니다." },
  { id: "tagger-blink", type: "tagger", name: "포식자 점프", price: 1350, effect: "blink", distance: 210, description: "이동 방향으로 길게 순간 도약합니다." },
  { id: "tagger-freeze", type: "tagger", name: "빙결 포획장", price: 1750, effect: "freeze-runners", duration: 1800, radius: 390, description: "주변 도망자를 1.8초 동안 얼립니다." },
  { id: "tagger-scent", type: "tagger", name: "사냥꾼의 후각", price: 1100, effect: "scent", duration: 9000, description: "9초 동안 가장 가까운 도망자를 안내합니다." },
  { id: "tagger-emp", type: "tagger", name: "스킬 EMP", price: 1900, effect: "skill-lock", duration: 7000, description: "도망자들의 스킬을 7초 동안 봉인합니다." },
  { id: "tagger-hook", type: "tagger", name: "그림자 갈고리", price: 1950, effect: "hook", description: "가장 가까운 도망자 쪽 통로로 급습합니다." },
  { id: "tagger-trap", type: "tagger", name: "발목 덫", price: 1500, effect: "trap", duration: 6500, description: "가장 가까운 도망자를 6.5초 동안 둔화합니다." },
  { id: "tagger-time", type: "tagger", name: "타임 스틸", price: 1650, effect: "steal-time", seconds: 15, description: "남은 제한 시간을 15초 줄입니다." },
  { id: "tagger-frenzy", type: "tagger", name: "블러드 프렌지", price: 2050, effect: "tagger-speed", duration: 5200, description: "5.2초 동안 강력한 추격 속도를 얻습니다." },
  { id: "tagger-sweep", type: "tagger", name: "전장 스위프", price: 1400, effect: "scan", duration: 9000, description: "9초 동안 전체 지도와 도망자를 표시합니다." },
  { id: "tagger-shockwave", type: "tagger", name: "쇼크웨이브", price: 2100, effect: "shockwave", duration: 1500, description: "모든 도망자를 1.5초 동안 멈춥니다." },
  { id: "tagger-fog", type: "tagger", name: "블랙아웃 안개", price: 1550, effect: "map-lock", duration: 7000, description: "도망자들의 지도 기능을 7초 동안 막습니다." },
  { id: "tagger-exit-lock", type: "tagger", name: "출구 봉쇄", price: 2300, effect: "exit-lock", duration: 8000, description: "8초 동안 출구 탈출 판정을 봉쇄합니다." },
  { id: "tagger-hounds", type: "tagger", name: "AI 사냥개", price: 1850, effect: "boost-taggers", duration: 6500, description: "모든 AI 술래의 속도를 6.5초 동안 올립니다." },
  { id: "tagger-mark", type: "tagger", name: "붉은 표식", price: 1450, effect: "mark", duration: 10000, description: "가장 가까운 도망자를 10초 동안 추적 표시합니다." },
  { id: "tagger-pull", type: "tagger", name: "중력 포획", price: 2200, effect: "pull", radius: 520, distance: 125, description: "주변 도망자를 내 쪽 통로로 끌어당깁니다." },
  { id: "tagger-sonar", type: "tagger", name: "벽 너머 소나", price: 1250, effect: "sonar", duration: 12000, description: "12초 동안 가장 가까운 도망자 방향을 표시합니다." },
  { id: "tagger-overclock", type: "tagger", name: "오버클럭", price: 2500, effect: "overclock", duration: 4500, description: "4.5초 동안 질주와 전체 추적을 동시에 켭니다." },
];

const paint = (id, name, price, colors, style, description) => ({ id: `paint-${id}`, type: "color", name, price, colors, style, description });

export const PAINTS = [
  paint("neon-pink", "네온 핑크", 400, ["#ff48d7"], "neon", "선명하게 빛나는 핫핑크입니다."),
  paint("laser-blue", "레이저 블루", 420, ["#25c8ff"], "neon", "차가운 레이저빛 하늘색입니다."),
  paint("acid-lime", "애시드 라임", 420, ["#b8ff22"], "neon", "미로를 밝히는 형광 라임입니다."),
  paint("ultra-violet", "울트라 바이올렛", 450, ["#9b5cff"], "neon", "깊고 강렬한 네온 보라입니다."),
  paint("solar-orange", "솔라 오렌지", 450, ["#ff8a24"], "neon", "태양처럼 뜨거운 오렌지입니다."),
  paint("ruby-red", "루비 레드", 470, ["#ff355e"], "neon", "보석처럼 진한 붉은빛입니다."),
  paint("mint-flash", "민트 플래시", 460, ["#39ffd0"], "neon", "시원하게 번쩍이는 민트입니다."),
  paint("moon-white", "문라이트 화이트", 500, ["#f7f3ff"], "neon", "달빛처럼 맑은 화이트입니다."),
  paint("sunset", "선셋 웨이브", 650, ["#ff4d6d", "#ffbe40"], "gradient", "분홍에서 노랑으로 번지는 노을입니다."),
  paint("ocean", "딥 오션", 650, ["#00d2ff", "#3a47d5"], "gradient", "바다처럼 깊어지는 파랑입니다."),
  paint("grape", "그레이프 소다", 680, ["#ff7ad9", "#7b2cff"], "gradient", "달콤한 포도 소다 그라데이션입니다."),
  paint("melon", "멜론 팝", 680, ["#f9f871", "#53ffb7"], "gradient", "상큼한 노랑과 민트 조합입니다."),
  paint("fire", "파이어 코어", 700, ["#fff200", "#ff5b00", "#e90032"], "gradient", "불꽃의 중심처럼 뜨겁게 번집니다."),
  paint("ice", "아이스 크리스털", 700, ["#ecffff", "#5be7ff", "#667eea"], "gradient", "얼음 결정 같은 3색 조합입니다."),
  paint("cotton", "코튼 캔디", 720, ["#ff9de2", "#9ee8ff", "#c8a6ff"], "gradient", "솜사탕 같은 파스텔 3색입니다."),
  paint("forest", "마법의 숲", 720, ["#d4fc79", "#38f9d7", "#147d64"], "gradient", "초록빛 숲이 깊어지는 색입니다."),
  paint("peach", "피치 스플래시", 690, ["#fff0b3", "#ff9a9e", "#ff6f91"], "gradient", "복숭아빛이 톡톡 튀는 조합입니다."),
  paint("berry", "베리 믹스", 720, ["#ff3366", "#8e2de2", "#4a00e0"], "gradient", "진한 베리색이 이어지는 조합입니다."),
  paint("sky", "스카이 드림", 700, ["#89f7fe", "#66a6ff", "#b49bff"], "gradient", "맑은 하늘에서 보라로 흐릅니다."),
  paint("mango", "망고 탱고", 700, ["#ffe259", "#ffa751", "#ff6b35"], "gradient", "잘 익은 망고 같은 따뜻한 색입니다."),
  paint("cyber", "사이버 펑크", 850, ["#00fff0", "#ff00c8", "#7200ff"], "gradient", "청록과 핑크가 충돌하는 사이버 색입니다."),
  paint("toxic", "톡식 스톰", 850, ["#d9ff00", "#00ff85", "#005f2f"], "gradient", "독성 폭풍 같은 강렬한 초록입니다."),
  paint("lava", "용암 균열", 900, ["#fff15c", "#ff3d00", "#520000"], "gradient", "노란 불꽃에서 검붉게 식어갑니다."),
  paint("galaxy", "갤럭시 퍼플", 950, ["#f953c6", "#6d27d9", "#101044"], "gradient", "우주 성운처럼 깊은 보라입니다."),
  paint("rainbow", "레인보우 러시", 1200, ["#ff3b3b", "#ffcc33", "#55e86b", "#33c8ff", "#8b5cff", "#ff4fc8"], "rainbow", "달릴 때 무지개빛이 흐릅니다."),
  paint("prism", "프리즘 빔", 1250, ["#ff5f6d", "#ffc371", "#65fdf0", "#7f7fd5"], "rainbow", "빛이 프리즘처럼 여러 색으로 갈라집니다."),
  paint("aurora", "오로라 나이트", 1300, ["#00f5a0", "#00d9f5", "#7b2ff7", "#f107a3"], "rainbow", "밤하늘 오로라가 몸 위로 흐릅니다."),
  paint("unicorn", "유니콘 드림", 1300, ["#ffb7e6", "#b4f8ff", "#d9b8ff", "#fff4a3"], "rainbow", "부드러운 판타지 무지개입니다."),
  paint("hologram", "홀로그램", 1400, ["#e4fffc", "#75e6ff", "#e879f9", "#fff68f"], "rainbow", "각도에 따라 달라 보이는 홀로그램입니다."),
  paint("arcade", "아케이드 레인보우", 1350, ["#00ff85", "#00b8ff", "#7c3cff", "#ff2db2", "#ffe600"], "rainbow", "게임센터 조명 같은 선명한 무지개입니다."),
  paint("candy", "캔디 레인", 1300, ["#ff6ec7", "#ffc75f", "#f9f871", "#75f4d8", "#8ac5ff"], "rainbow", "알록달록한 사탕색이 이어집니다."),
  paint("spectrum", "스펙트럼 X", 1450, ["#ff1744", "#ffea00", "#00e676", "#00b0ff", "#651fff"], "rainbow", "가장 강한 원색 스펙트럼입니다."),
  paint("gold", "골든 스타", 1500, ["#fff7a8", "#ffc400", "#9b5b00"], "sparkle", "금빛 별가루가 반짝입니다."),
  paint("silver", "실버 글리터", 1450, ["#ffffff", "#b8c6db", "#6b768a"], "sparkle", "은빛 글리터가 차갑게 반짝입니다."),
  paint("rose-gold", "로즈 골드", 1550, ["#ffe0d2", "#e6a08d", "#8f4f5a"], "sparkle", "장밋빛 금속 광택이 흐릅니다."),
  paint("diamond", "다이아몬드", 1800, ["#ffffff", "#9ff7ff", "#c8b6ff"], "sparkle", "밝은 보석빛이 강하게 반짝입니다."),
  paint("stardust", "스타더스트", 1700, ["#fff4a8", "#9b8cff", "#201452"], "sparkle", "밤하늘 별가루를 두른 색입니다."),
  paint("emerald", "에메랄드 보석", 1650, ["#d5ffda", "#00d084", "#006b50"], "sparkle", "깊은 초록 보석빛이 반짝입니다."),
  paint("cosmic", "코스믹 글리터", 1900, ["#ff4ecd", "#7c3cff", "#10123d", "#45f3ff"], "sparkle", "우주 먼지 같은 색점이 빛납니다."),
  paint("royal", "로열 크라운", 2000, ["#fff2a1", "#9d50bb", "#4b1f6f"], "sparkle", "황금과 로열 퍼플이 고급스럽게 빛납니다."),
];

export const PRODUCTS = [...RUNNER_SKILLS, ...TAGGER_SKILLS, ...PAINTS];
export const PRODUCT_BY_ID = Object.fromEntries(PRODUCTS.map((product) => [product.id, product]));
export const SKILL_NAMES = Object.fromEntries([...RUNNER_SKILLS, ...TAGGER_SKILLS].map((product) => [product.id, product.name]));

export function paintCss(product) {
  if (!product?.colors?.length) return "";
  if (product.colors.length === 1) return product.colors[0];
  return `linear-gradient(135deg, ${product.colors.join(", ")})`;
}
