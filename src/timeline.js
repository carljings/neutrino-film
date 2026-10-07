// timeline.js: the single source of truth for "ν". Picture, captions and sound all read these numbers.

export const FPS = 30;
export const BEAT = 0.5; // 120 BPM grid
export const DUR = 192;
export const FLUX = 6.5e10; // solar neutrinos through each square centimetre at Earth, per second

export const CUE = {
  // Prologue: something passes through you
  square: [1.8, 12.4], // the 1 cm² window and its counter
  title1: [12.6, 17.0],
  // I · Born in the Sun
  approach: [16.4, 22.2], // fly upstream into the Sun
  core: [21.8, 32.0], // the core: fusion
  fuse: 26.6, launch: 27.4, // the flash, then two neutrinos leave
  fountain: [28.6, 32.0],
  race: [31.6, 43.0], // the cutaway: light's random walk against a neutrino
  walk: 32.2, escape: 37.4, surface: 39.7, arrive: 42.2,
  // II · Through
  earth: [42.4, 55.0],
  atoms: [54.2, 59.8], wall: [59.0, 67.2],
  decades: [59.9, 60.9, 61.9, 62.7, 63.5], // wall thickness 1 m, 1 km, Earth, Earth–Sun, 1 light-year
  // III · Caught
  letter: [66.8, 76.0], travel: [75.6, 77.0], detect: 77.1, telegram: [77.6, 80.4],
  descent: [80.4, 86.0], tank: [85.4, 100.0], event1: 91.6, event2: 95.9,
  // IV · Change
  missing: [99.6, 109.6],
  flight: [110.2, 118.6], stream: [119.8, 131.8],
  mass: [131.6, 141.2],
  // V · Messengers
  nova: [140.8, 155.8], collapse: 143.2, burst: 143.5, light: 147.2, events: [146.4, 154.6],
  ice: [155.2, 166.8], track: 157.2, track2: 162.3, nobel: [161.8, 166.6],
  // Finale
  cosmos: [166.0, 182.4],
  end: [180.4, 192], title2: [182.6, 192],
};

export const SCENES = [
  ['rain', 0, 17.4],
  ['sun', 16.2, 43.4],
  ['earth', 42.2, 55.4],
  ['lead', 54.0, 67.6],
  ['history', 66.6, 81.0],
  ['superk', 80.2, 100.4],
  ['missing', 99.4, 110.0],
  ['flavor', 109.0, 132.6],
  ['mass', 131.4, 141.6],
  ['nova', 140.6, 156.2],
  ['ice', 155.0, 167.2],
  ['cosmos', 165.8, 182.8],
  ['rain', 180.2, 192],
];

// Chinese on top, English below. {braces} mark words drawn in the accent colour.
export const CAPTIONS = [
  [0.8, 4.6, '此刻，有东西正在穿过你。', 'Right now, something is passing through you.'],
  [5.0, 10.2, '每秒约 {650 亿} 个，穿过你指甲盖大小的地方。', 'About {65 billion} every second, through a spot the size of your thumbnail.'],
  [10.6, 13.4, '你毫无感觉。', "You don't feel a thing."],
  [17.4, 21.8, '它们诞生在太阳的核心。', 'They are born in the core of the Sun.'],
  [22.4, 27.0, '四个氢核聚变成一个氦核，放出光和热——', 'Four hydrogen nuclei fuse into one helium nucleus, releasing light and heat—'],
  [27.2, 31.2, '——还有两个{中微子}。', '—and two {neutrinos}.'],
  [31.8, 36.8, '光在太阳里跌跌撞撞，要上万年才能逃出来。', 'Light stumbles through the Sun for over ten thousand years before it escapes.'],
  [37.2, 42.2, '中微子两秒就冲出太阳，八分钟后抵达地球。', 'A neutrino is out in two seconds, and reaches Earth eight minutes later.'],
  [43.2, 47.6, '白天，它们从天而降；', 'By day, they pour down from the sky;'],
  [47.8, 53.8, '到了夜里，它们穿过整个地球，从你脚下冒出来。', 'at night, they pass through the whole Earth and come up beneath your feet.'],
  [54.8, 59.2, '它们不带电，几乎不和任何东西发生作用。', 'They carry no charge, and almost never interact with anything.'],
  [59.6, 63.0, '就算砌一堵一光年厚的铅墙——', 'Even a wall of lead a light-year thick—'],
  [63.2, 66.8, '——大多数也能径直穿过。', '—would let most of them straight through.'],
  [67.4, 71.8, '1930 年，泡利预言了这种看不见的粒子。', 'In 1930, Wolfgang Pauli predicted this invisible particle.'],
  [72.0, 75.6, '他担心，永远没人能探测到它。', 'He feared no one would ever detect it.'],
  [76.0, 80.4, '26 年后，人们在核反应堆旁抓住了它。', 'Twenty-six years later, it was caught beside a nuclear reactor.'],
  [80.8, 85.4, '想看见幽灵，先躲到地下一千米。', 'To see a ghost, first hide a kilometre underground.'],
  [86.0, 90.8, '五万吨超纯水，四周是一万一千只“眼睛”。', 'Fifty thousand tonnes of ultra-pure water, watched by eleven thousand eyes.'],
  [91.2, 97.6, '偶尔，一个中微子撞上水中的粒子，激起一圈蓝光。', 'Once in a while, a neutrino strikes a particle in the water and sets off a ring of blue light.'],
  [100.2, 105.0, '可是，来自太阳的中微子，只数到预言的三分之一。', 'But only a third of the predicted solar neutrinos showed up.'],
  [105.2, 109.2, '其余的去哪儿了？这个谜持续了三十年。', 'Where were the rest? The mystery lasted thirty years.'],
  [109.8, 114.0, '答案是：中微子在路上会“变身”。', 'The answer: neutrinos change along the way.'],
  [114.2, 119.4, '电子型、μ 子型、τ 子型，三种身份来回切换。', 'Electron, muon, tau: they keep switching between three identities.'],
  [120.0, 125.4, '早期的探测器只认得电子型，自然少了一大半。', 'Early detectors could only see the electron type, so most went unseen.'],
  [125.8, 131.0, '把三种都数上，总数和预言吻合。', 'Count all three types, and the total matches the prediction.'],
  [132.2, 136.0, '会变身，就说明它有质量——', 'Changing means they have mass—'],
  [136.2, 140.8, '可它比电子轻至少一百万倍。', 'yet they are at least a million times lighter than an electron.'],
  [141.2, 145.6, '1987 年，16.8 万光年外，一颗恒星爆炸了。', 'In 1987, a star exploded 168,000 light-years away.'],
  [145.8, 150.4, '它的中微子比光早三小时到达地球——', 'Its neutrinos reached Earth three hours ahead of its light—'],
  [150.6, 154.8, '探测器抓住了其中二十几个。', 'and detectors caught about two dozen of them.'],
  [155.6, 161.6, '如今，南极冰下的“眼睛”，正追踪几十亿光年外的中微子。', 'Today, eyes deep in Antarctic ice follow neutrinos from billions of light-years away.'],
  [161.8, 166.4, '2026 年，冰立方的开创者哈尔岑获得诺贝尔物理学奖。', "In 2026, IceCube's pioneer, Francis Halzen, won the {Nobel Prize} in Physics."],
  [166.4, 171.0, '大爆炸留下的中微子，至今仍充满整个宇宙。', 'Neutrinos left over from the Big Bang still fill the universe.'],
  [171.4, 175.8, '它为什么这么轻？宇宙为什么由物质构成？', 'Why are they so light? Why is the universe made of matter?'],
  [176.2, 180.4, '答案，也许就藏在这些幽灵里。', 'The answers may be hiding in these ghosts.'],
  [186.4, 190.4, '此刻，它们仍在穿过你。', 'And right now, they are still passing through you.'],
].map(([t0, t1, zh, en]) => ({ t0, t1, zh, en }));

export const CHAPTERS = [
  { t0: 16.8, t1: 24.6, num: '01', zh: '诞生', en: 'BORN', color: [255, 190, 110] },
  { t0: 42.8, t1: 50.6, num: '02', zh: '穿透', en: 'THROUGH', color: [120, 210, 255] },
  { t0: 67.0, t1: 74.8, num: '03', zh: '捕捉', en: 'CAUGHT', color: [90, 160, 255] },
  { t0: 99.8, t1: 107.6, num: '04', zh: '变身', en: 'CHANGE', color: [255, 110, 200] },
  { t0: 141.0, t1: 148.8, num: '05', zh: '信使', en: 'MESSENGERS', color: [190, 220, 255] },
  { t0: 166.2, t1: 174.0, num: '06', zh: '未解', en: 'UNKNOWN', color: [200, 190, 255] },
];
