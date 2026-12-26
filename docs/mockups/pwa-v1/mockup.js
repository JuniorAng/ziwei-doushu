// Throwaway PWA v1 mockup — UI/UX review only. No app code or engine logic here.

const BRANCH_NAMES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const PALACES = {
  0: {
    name: '兄弟宫', role: '兄弟、同辈与合作', age: '12–21',
    desc: '同辈关系与协作模式。破军临兄弟，亲近的人个性鲜明，合作前先把边界讲清。',
    stars: [{ name: '破军', bright: '庙' }],
    minor: ['擎羊', '地劫', '天伤']
  },
  1: {
    name: '命宫', role: '自我、性格与先天格局', age: '2–11',
    desc: '命宫主星决定性格底色。天机坐命，思虑敏捷、擅长变通；左辅文昌相佐，学习与表达力强，宜把想法落成作品。',
    stars: [{ name: '天机', bright: '得' }],
    minor: ['左辅', '文昌', '天魁', '红鸾']
  },
  2: {
    name: '父母宫', role: '父母、长辈与文书', age: '112–121',
    desc: '紫微天府同宫，重秩序与责任。与长辈或制度的关系，会影响早期路径与可靠资源。',
    stars: [{ name: '紫微', bright: '庙' }, { name: '天府', bright: '庙' }],
    minor: ['天钺', '文曲', '恩光']
  },
  3: {
    name: '福德宫', role: '精神享受、内心福分', age: '102–111',
    desc: '太阴化科，重感受与审美。福德宫稳，内在修复力较好，需要留白与安静空间。',
    stars: [{ name: '太阴', bright: '利', siHua: '科' }],
    minor: ['禄存', '天喜', '天官']
  },
  4: {
    name: '田宅宫', role: '家庭环境、不动产', age: '92–101',
    desc: '贪狼在田宅，居住与空间偏好多元，善于经营生活环境，也重生活品质。',
    stars: [{ name: '贪狼', bright: '庙' }],
    minor: ['火星', '右弼', '天福']
  },
  5: {
    name: '官禄宫', role: '事业方向、社会角色', age: '82–91',
    desc: '巨门旺在官禄，以专业、表达与解决问题立身；宜走可积累口碑的方向。',
    stars: [{ name: '巨门', bright: '旺' }],
    minor: ['天马', '地空', '八座']
  },
  6: {
    name: '交友宫', role: '朋友、人际网络', age: '72–81',
    desc: '廉贞天相在交友，重分寸与秩序；合作中宜先定规则，再谈情分。',
    stars: [{ name: '廉贞', bright: '平' }, { name: '天相', bright: '庙' }],
    minor: ['铃星', '天姚', '三台']
  },
  7: {
    name: '迁移宫', role: '外出机遇、外部评价', age: '62–71',
    desc: '天梁旺在迁移，外出易遇照顾与指点；离开熟悉环境，反而能长见识。',
    stars: [{ name: '天梁', bright: '旺' }],
    minor: ['陀罗', '天贵', '解神']
  },
  8: {
    name: '疾厄宫', role: '健康、压力反应与节律', age: '52–61',
    desc: '七杀在疾厄，节奏快、耗能大；留意过劳与紧绷，主动安排恢复时间。',
    stars: [{ name: '七杀', bright: '庙' }],
    minor: ['阴煞', '天巫']
  },
  9: {
    name: '财帛宫', role: '财运来源、资源流动', age: '42–51',
    desc: '天同化忌在财帛，收入重稳定，但易为情绪或人情破费；预算与边界是关键。',
    stars: [{ name: '天同', bright: '平', siHua: '忌' }],
    minor: ['天才', '天寿']
  },
  10: {
    name: '子女宫', role: '子女缘分、项目与下属', age: '32–41',
    desc: '武曲化权在子女，项目执行力强，对成果要求高；适合带团队攻坚，也要留出弹性。',
    stars: [{ name: '武曲', bright: '庙', siHua: '权' }],
    minor: ['天刑', '天德', '龙池']
  },
  11: {
    name: '夫妻宫', role: '感情关系、亲密模式', age: '22–31',
    desc: '太阳化禄在夫妻，重承诺与公开支持；相处中需要被看见、被回应。',
    stars: [{ name: '太阳', bright: '陷', siHua: '禄' }],
    minor: ['孤辰', '天厨', '蜚廉']
  }
};

const GRID_POS = {
  5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4],
  4: [2, 1],                                     9: [2, 4],
  3: [3, 1],                                    10: [3, 4],
  2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4]
};

const GRID_CENTERS = {
  5: [12.5, 12.5], 6: [37.5, 12.5], 7: [62.5, 12.5], 8: [87.5, 12.5],
  4: [12.5, 37.5], 9: [87.5, 37.5],
  3: [12.5, 62.5], 10: [87.5, 62.5],
  2: [12.5, 87.5], 1: [37.5, 87.5], 0: [62.5, 87.5], 11: [87.5, 87.5]
};

const SIHUA_CLASS = { '禄': 'lu', '权': 'quan', '科': 'ke', '忌': 'ji' };

const TIME_VIEW = {
  mingpan: {
    mobile: '<span><strong>生年四化 · 庚午年</strong></span><span class="pill">点击宫位看详情</span>',
    desktop: '<span><strong>生年四化 · 庚午年 · 太阳禄 武曲权 太阴科 天同忌</strong></span><span class="pill">本地计算</span>'
  },
  daxian: {
    mobile: '<span><strong>当前大限 32–41 岁 · 子女宫</strong></span><span class="pill pill-blue">武曲化权</span>',
    desktop: '<span><strong>当前大限 32–41 岁 · 子女宫 · 武曲化权</strong></span><span class="pill pill-blue">大限四化</span>'
  },
  liunian: {
    mobile: '<span><strong>2026 丙午年 · 流年命宫在午</strong></span><span class="pill pill-blue">流年四化</span>',
    desktop: '<span><strong>2026 丙午年 · 流年命宫在午 · 丙年同机昌廉</strong></span><span class="pill pill-blue">流年四化</span>'
  }
};

const READING = {
  overview: [
    { h: '命格定性', p: '天机坐命，思虑细密、反应快，擅长在变化里找路径。整体不是蛮干型，而是先看清结构、再选落点的人。' },
    { h: '三方四正', p: '命宫天机，会官禄巨门、财帛天同、迁移天梁。以专业与表达立身，靠口碑积累资源；外出的机会往往多于原地等待。' },
    { h: '当下大限', p: '32–41 岁行子女宫，武曲化权主执行与资源整合。适合把已有能力做成可交付的项目，但要留意对结果的要求过高。' }
  ],
  love: [
    { h: '感情格局', p: '夫妻宫太阳化禄，重承诺与公开支持；在关系里愿意给对方安全感，也希望被看见与回应。' },
    { h: '相处模式', p: '命宫天机加迁移天梁，思考多、顾虑也多。表达需求时尽量直接，避免用“你应该懂”来替代沟通。' },
    { h: '当下提醒', p: '大限行子女宫，关系议题会与共同生活、家庭安排交织。先谈节奏与分工，再谈更远的承诺。' }
  ],
  career: [
    { h: '事业格局', p: '官禄宫巨门旺，适合靠专业、表达与解决问题建立位置；内容、咨询、产品、研究等需要“说清复杂事”的方向都顺。' },
    { h: '优势路径', p: '命宫天机善策划，财帛天同重稳定。比起高频冒险，更适合在可持续的平台上做出可复用的方法。' },
    { h: '当下大限', p: '32–41 岁武曲化权，执行与资源整合是关键词。今年适合把过去的积累收束成一个明确项目，而非同时开太多线。' }
  ],
  wealth: [
    { h: '财运格局', p: '财帛宫天同化忌，收入重稳定，但容易因为情绪、人情或临时起意而漏财。先设预算边界，比追高收益更重要。' },
    { h: '资源来源', p: '官禄巨门与命宫天机相会，主要财源来自专业能力与口碑；把定价、交付与复盘做成固定机制，收入会更可预期。' },
    { h: '当下提醒', p: '当前大限武曲化权，是能靠执行力加分的阶段。适合为长期项目投入，但别把“忙”当成财务进展。' }
  ],
  health: [
    { h: '疾厄宫主星', p: '疾厄宫七杀，节奏快、耗能大，遇到压力容易紧绷。需要把恢复时间排进日程，而不是等停下来才补。' },
    { h: '节律提醒', p: '命宫天机思虑多，睡前少做高强度决策；用固定作息、轻运动和留白支持神经系统的恢复。' },
    { h: '当下注意', p: '大限行子女宫，项目与家庭事务叠加时更易累。身体发出“疲惫、失眠、肩颈紧”的信号时，先减量再调整。' }
  ],
  personality: [
    { h: '命宫主星', p: '天机坐命，观察力强、逻辑快，对新鲜信息敏感，习惯先理解再行动。优点是点子多，课题是别让想法停在脑中。' },
    { h: '三方综合', p: '迁移天梁让你在外部场合显得稳、愿意照顾人；官禄巨门又推动你把复杂的事讲清楚。适合做连接与解释的角色。' },
    { h: '人生课题', p: '学会把“想清楚”落到“做出来”，并接受阶段性的灰度。先用小步验证，再逐步加重承诺，会更顺。' }
  ]
};

const SCREENS = {
  'home-empty': {
    num: '01', title: '命盘首页 · 空态', device: '手机 390 × 844', view: 'home-empty',
    tab: 'chart', tabVisible: true,
    notes: [
      '首屏直接给入口，不搬营销长页：一句话价值 + 单一主操作。',
      '本地排盘、离线、无账号在首屏交代，先回答隐私顾虑。',
      '“最近命盘”空态保留入口，也能直接查看示例盘。'
    ]
  },
  'home-saved': {
    num: '02', title: '命盘首页 · 已存', device: '手机 390 × 844', view: 'home-saved',
    tab: 'chart', tabVisible: true,
    notes: [
      '保存的命盘按卡片排列：称呼、生辰、命宫主星、大限一眼可读。',
      '主操作始终是“起盘”；合盘与典籍作为次级快捷入口。',
      '只展示本机数据，并提示可在“我的”清空。'
    ]
  },
  'form': {
    num: '03', title: '起盘 · 出生信息', device: '手机 390 × 844', view: 'form',
    tabVisible: false, cta: 'form',
    notes: [
      '三段式表单：基本 / 时间 / 地点，保留单页滚动，不拆多步跳转。',
      '真太阳时预览放在时间输入下方，让校正结果当场可见。',
      '主 CTA 固定在底部安全区上方，隐私说明放在按钮下方。'
    ]
  },
  'chart': {
    num: '04', title: '命盘工作台', device: '手机 390 × 844', view: 'chart',
    tabVisible: false,
    notes: [
      '4×4 方盘保留原结构；手机格只显示宫名、主星与四化。',
      '点击宫位高亮三方四正并打开底部抽屉，次星与亮度进抽屉。',
      '时间轴固定“本命 / 大限 / 流年”，不把所有限运塞进格子。'
    ]
  },
  'palace': {
    num: '05', title: '宫位详情', device: '手机 390 × 844', view: 'chart',
    tabVisible: false,
    notes: [
      '底部抽屉承载完整星曜、亮度、辅星、宫位释义与关联入口。',
      '抽屉打开时命盘仍可见，三方四正连线保留上下文。',
      '支持“看本宫解读”和“相关知识”两个下一步。'
    ]
  },
  'reading': {
    num: '06', title: 'AI 解读', device: '手机 390 × 844', view: 'reading',
    tabVisible: false, cta: 'reading',
    notes: [
      '解读按主题分段，固定结构便于扫读；顶部清晰标注示例/未连接。',
      '主题 chips 横向切换，不强制用户先打一大段问题。',
      '输入区固定在底部，AI 未配置状态不伪造回复。'
    ]
  },
  'heming': {
    num: '07', title: '合盘', device: '手机 390 × 844', view: 'heming',
    tab: 'heming', tabVisible: true,
    notes: [
      '双人信息先平铺检查，再开始合盘；关系类型用轻量分段控件。',
      '本地可算的双盘对照先展示价值；AI 深度合盘明确锁态。',
      '未配置后端时不提供“看起来能用”的假按钮。'
    ]
  },
  'library': {
    num: '08', title: '典籍 · 知识', device: '手机 390 × 844', view: 'library',
    tab: 'library', tabVisible: true,
    notes: [
      '知识库与古籍合并进一个“典籍”页签，用二级 segmented 切换。',
      '十四主星保留宫格入口；文章与书籍标注缓存状态。',
      '离线提示放在内容区底部，不打断阅读。'
    ]
  },
  'me': {
    num: '09', title: '我的', device: '手机 390 × 844', view: 'me',
    tab: 'me', tabVisible: true,
    notes: [
      '无账号定位：本机模式、本地数据、离线缓存一眼可见。',
      '安装入口给主按钮，iOS 另附 Safari 添加到主屏幕说明。',
      '设置按外观 / 离线 / 数据 / 法务分组，破坏性操作标红。'
    ]
  },
  'desktop': {
    num: '10', title: '桌面端 · 双栏工作台', device: '桌面 1040 × 760', view: 'desktop',
    desktop: true, tabVisible: false,
    notes: [
      '桌面端复用同一设计令牌：左栏导航 + 命盘/详情双栏。',
      '方盘限宽 460px，避免 1280 宽屏下格子被拉得松散。',
      '右侧固定展示所选宫位与 AI 解读入口，滚动更少。'
    ]
  }
};

const state = {
  currentScreen: 'home-empty',
  selectedBranch: null,
  timeView: 'mingpan',
  themeSetting: 'dark',
  effectiveTheme: 'dark',
  readingTopic: 'overview'
};

const els = {
  phone: document.getElementById('phoneFrame'),
  screen: document.getElementById('phoneScreen'),
  viewport: document.getElementById('viewport'),
  desktop: document.getElementById('desktopFrame'),
  desktopScreen: document.getElementById('desktopScreen'),
  screenNav: document.getElementById('screenNav'),
  previewNum: document.getElementById('previewNum'),
  previewTitle: document.getElementById('previewTitle'),
  stageMeta: document.getElementById('stageMeta'),
  reviewNotes: document.getElementById('reviewNotes'),
  tabbar: document.getElementById('tabbar'),
  formCta: document.getElementById('formCta'),
  readingComposer: document.getElementById('readingComposer'),
  sheetLayer: document.getElementById('sheetLayer'),
  toast: document.getElementById('toast'),
  chartGrid: document.getElementById('chartGrid'),
  desktopChartGrid: document.getElementById('desktopChartGrid'),
  timeBar: document.getElementById('timeBar'),
  desktopTimeBar: document.getElementById('desktopTimeBar'),
  timeContext: document.getElementById('timeContext'),
  desktopTimeContext: document.getElementById('desktopTimeContext'),
  readingBody: document.getElementById('readingBody'),
  topicScroll: document.getElementById('topicScroll'),
  sheetKicker: document.getElementById('sheetKicker'),
  sheetTitle: document.getElementById('sheetTitle'),
  sheetDesc: document.getElementById('sheetDesc'),
  sheetStars: document.getElementById('sheetStars'),
  sheetMinor: document.getElementById('sheetMinor'),
  sheetNote: document.getElementById('sheetNote'),
  deskPanel: document.getElementById('deskPalacePanel'),
  composerInput: document.getElementById('composerInput')
};

function siHuaHtml(siHua) {
  if (!siHua) return '';
  return `<span class="sihua ${SIHUA_CLASS[siHua] || ''}">${siHua}</span>`;
}

function starsCellHtml(stars) {
  return stars.map((star) =>
    `<span class="pc-star">${star.name}${star.bright ? `<span class="pc-bright">${star.bright}</span>` : ''}${siHuaHtml(star.siHua)}</span>`
  ).join('');
}

function renderChart(container, mode) {
  container.innerHTML = '';

  for (const branch of [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11]) {
    const [row, col] = GRID_POS[branch];
    const palace = PALACES[branch];
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'palace-cell';
    cell.dataset.branch = String(branch);
    cell.style.gridRow = String(row);
    cell.style.gridColumn = String(col);
    cell.setAttribute('aria-label', `${BRANCH_NAMES[branch]}宫 ${palace.name}`);

    const minorCount = palace.minor.length;
    cell.innerHTML = `
      <span class="pc-top">
        <span class="pc-branch">${BRANCH_NAMES[branch]}</span>
        <span class="pc-name">${palace.name}</span>
        <span class="pc-age">${palace.age}</span>
      </span>
      <span class="pc-stars">${starsCellHtml(palace.stars)}</span>
      <span class="pc-minor">${minorCount} 辅星</span>
    `;
    cell.addEventListener('click', () => {
      if (mode === 'desktop') {
        setSelectedPalace(branch);
        renderDesktopPanel(branch);
      } else {
        openSheet(branch);
      }
    });
    container.appendChild(cell);
  }

  const hub = document.createElement('div');
  hub.className = 'chart-hub';
  hub.innerHTML = `
    <svg class="hub-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true">
      <circle cx="12" cy="12" r="9" opacity=".45"/>
      <circle cx="12" cy="12" r="4.5" opacity=".8"/>
      <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" opacity=".55"/>
    </svg>
    <div class="hub-name">紫微斗数</div>
    <div class="hub-meta"><span>命宫 <b>丑</b></span><span>身宫 <b>巳</b></span></div>
    <div class="hub-wuxing">水二局 · 阳男顺行</div>
    <div class="hub-dx">
      <span>当前大限</span>
      <strong>32–41 岁</strong>
      <small>子女宫 · 武曲化权</small>
    </div>
    <div class="hub-lunar">庚午年 四月廿二 · 辰时</div>
  `;
  container.appendChild(hub);
}

function paintChart(container) {
  if (!container) return;
  const selected = state.selectedBranch;
  const sanfang = selected === null ? [] : [selected, (selected + 6) % 12, (selected + 4) % 12, (selected + 8) % 12];
  const timerBranch = state.timeView === 'daxian' ? 10 : state.timeView === 'liunian' ? 6 : null;

  container.querySelectorAll('.palace-cell').forEach((cell) => {
    const b = Number(cell.dataset.branch);
    cell.classList.toggle('is-selected', selected === b);
    cell.classList.toggle('is-sanfang', selected !== null && b !== selected && sanfang.includes(b));
    cell.classList.toggle('is-limit', timerBranch === 10 && b === 10);
    cell.classList.toggle('is-year', timerBranch === 6 && b === 6);
  });

  const old = container.querySelector('.sanfang-overlay');
  if (old) old.remove();
  if (selected === null) return;

  const opp = (selected + 6) % 12;
  const tri1 = (selected + 4) % 12;
  const tri2 = (selected + 8) % 12;
  const p0 = GRID_CENTERS[selected];
  const p1 = GRID_CENTERS[opp];
  const p2 = GRID_CENTERS[tri1];
  const p3 = GRID_CENTERS[tri2];

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'sanfang-overlay');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `
    <line x1="${p0[0]}" y1="${p0[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="var(--blue)" stroke-width="1.2" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" opacity=".7"/>
    <polyline points="${p0[0]},${p0[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p0[0]},${p0[1]}" fill="none" stroke="var(--blue)" stroke-width="1" vector-effect="non-scaling-stroke" opacity=".42"/>
    <circle cx="${p0[0]}" cy="${p0[1]}" r="1.1" fill="var(--gold)" opacity=".9"/>
    <circle cx="${p1[0]}" cy="${p1[1]}" r=".8" fill="var(--blue)" opacity=".8"/>
    <circle cx="${p2[0]}" cy="${p2[1]}" r=".8" fill="var(--blue)" opacity=".8"/>
    <circle cx="${p3[0]}" cy="${p3[1]}" r=".8" fill="var(--blue)" opacity=".8"/>
  `;
  container.appendChild(svg);
}

function setSelectedPalace(branch) {
  state.selectedBranch = branch;
  paintChart(els.chartGrid);
  paintChart(els.desktopChartGrid);
}

function applyTimeView(view) {
  state.timeView = view;
  for (const bar of [els.timeBar, els.desktopTimeBar]) {
    if (!bar) continue;
    bar.querySelectorAll('[data-time]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.time === view);
    });
  }
  if (els.timeContext) els.timeContext.innerHTML = TIME_VIEW[view].mobile;
  if (els.desktopTimeContext) els.desktopTimeContext.innerHTML = TIME_VIEW[view].desktop;
  paintChart(els.chartGrid);
  paintChart(els.desktopChartGrid);
}

function renderSheet(branch) {
  const palace = PALACES[branch];
  els.sheetKicker.textContent = `${BRANCH_NAMES[branch]}宫 · 大限 ${palace.age} 岁`;
  els.sheetTitle.textContent = palace.name;
  els.sheetDesc.textContent = palace.desc;
  els.sheetStars.innerHTML = palace.stars.map((star) => `
    <div class="star-line">
      <strong>${star.name}</strong>
      <span class="b">${star.bright || ''}</span>
      ${siHuaHtml(star.siHua)}
      <span class="star-role">${palace.name.replace('宫', '')}主星${star.siHua ? ' · 生年化' + star.siHua : ''}</span>
    </div>
  `).join('');
  els.sheetMinor.innerHTML = palace.minor.map((m) => `<span>${m}</span>`).join('');
  els.sheetNote.innerHTML = `<b>三方四正</b> 已同步高亮。${palace.role} · 大限 ${palace.age} 岁。`;
}

function openSheet(branch) {
  setSelectedPalace(branch);
  renderSheet(branch);
  els.sheetLayer.classList.add('open');
  els.sheetLayer.setAttribute('aria-hidden', 'false');
}

function closeSheet(silent = false) {
  els.sheetLayer.classList.remove('open');
  els.sheetLayer.setAttribute('aria-hidden', 'true');
  if (!silent && state.currentScreen === 'palace') {
    state.currentScreen = 'chart';
    applyScreenMeta('chart');
  }
}

function renderDesktopPanel(branch) {
  const palace = PALACES[branch];
  els.deskPanel.innerHTML = `
    <div class="p-kicker">${BRANCH_NAMES[branch]}宫 · 大限 ${palace.age} 岁</div>
    <div class="p-title-row">
      <h3>${palace.name}</h3>
      <span class="pill pill-gold">${palace.role.split('、')[0]}</span>
    </div>
    <p class="d-desc">${palace.desc}</p>
    <div class="star-list">
      ${palace.stars.map((star) => `
        <div class="star-line">
          <strong>${star.name}</strong>
          <span class="b">${star.bright || ''}</span>
          ${siHuaHtml(star.siHua)}
          <span class="star-role">${palace.name.replace('宫', '')}主星</span>
        </div>
      `).join('')}
    </div>
    <div class="minor-label">辅星 / 杂曜</div>
    <div class="minor-chips">${palace.minor.map((m) => `<span>${m}</span>`).join('')}</div>
    <div class="panel-actions">
      <button type="button" class="btn btn-gold" data-go="reading">看本宫解读</button>
      <button type="button" class="btn btn-ghost" data-go="library">相关知识</button>
    </div>
  `;
}

function renderReading(topic) {
  state.readingTopic = topic;
  if (!READING[topic]) return;
  els.readingBody.innerHTML = READING[topic].map((block) => `
    <div class="reading-block">
      <div class="rb-head">${block.h}</div>
      <p>${block.p}</p>
    </div>
  `).join('') + '<span class="reading-cursor" aria-hidden="true"></span>';
}

function updateStageMeta() {
  const cfg = SCREENS[state.currentScreen] || SCREENS['home-empty'];
  els.stageMeta.textContent = `${cfg.device} · ${state.effectiveTheme === 'dark' ? '暗色' : '亮色'}`;
}

function applyScreenMeta(id) {
  const cfg = SCREENS[id];
  if (!cfg) return;
  els.screenNav.querySelectorAll('[data-screen]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.screen === id);
  });
  els.previewNum.textContent = `${cfg.num} / 10`;
  els.previewTitle.textContent = cfg.title;
  updateStageMeta();
  els.reviewNotes.querySelectorAll('.note-card p').forEach((p, i) => {
    p.textContent = cfg.notes[i] || '';
  });
}

function showScreen(id) {
  if (!SCREENS[id]) return;
  closeSheet(true);
  const cfg = SCREENS[id];
  state.currentScreen = id;

  const viewId = cfg.view || id;
  document.querySelectorAll('.view').forEach((view) => {
    view.classList.toggle('active', view.dataset.view === viewId);
  });

  const isDesktop = !!cfg.desktop;
  els.phone.classList.toggle('hidden', isDesktop);
  els.desktop.classList.toggle('hidden', !isDesktop);

  els.tabbar.classList.toggle('hidden', !cfg.tabVisible);
  els.tabbar.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.tab === cfg.tab);
  });
  els.formCta.classList.toggle('hidden', cfg.cta !== 'form');
  els.readingComposer.classList.toggle('hidden', cfg.cta !== 'reading');

  if (els.viewport) els.viewport.scrollTop = 0;
  applyScreenMeta(id);

  if (id === 'chart') setSelectedPalace(null);
  if (id === 'desktop') {
    setSelectedPalace(1);
    renderDesktopPanel(1);
  }
  if (id === 'palace') {
    openSheet(1);
  }
}

function showToast(text) {
  els.toast.textContent = text;
  els.toast.classList.add('show');
  window.clearTimeout(showToast._timer);
  showToast._timer = window.setTimeout(() => els.toast.classList.remove('show'), 2100);
}

function setTheme(value) {
  state.themeSetting = value;
  const resolved = value === 'system'
    ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : value;
  state.effectiveTheme = resolved;
  els.screen.classList.toggle('theme-light', resolved === 'light');
  els.desktopScreen.classList.toggle('theme-light', resolved === 'light');

  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    const inMe = btn.closest('#meTheme');
    if (inMe) btn.classList.toggle('active', btn.dataset.setTheme === state.themeSetting);
    else btn.classList.toggle('active', btn.dataset.setTheme === resolved);
  });
  updateStageMeta();
}

function appendUserMessage(text) {
  const chat = document.querySelector('.chat-stack');
  const msg = document.createElement('div');
  msg.className = 'msg user';
  const body = document.createElement('div');
  body.className = 'msg-body';
  body.textContent = text;
  msg.appendChild(body);
  chat.appendChild(msg);
  els.viewport.scrollTop = els.viewport.scrollHeight;
  showToast('示例模式：实际回复需接入后端后生成');
}

/* ── Init ───────────────────────────────────────────────── */
renderChart(els.chartGrid, 'mobile');
renderChart(els.desktopChartGrid, 'desktop');
applyTimeView('mingpan');
renderReading('overview');
setTheme('dark');
showScreen('home-empty');

/* ── Global interactions ─────────────────────────────────── */
document.addEventListener('click', (e) => {
  const target = e.target.closest('button, [data-close-sheet]');
  if (!target) return;

  if (target.matches('[data-set-theme]')) {
    setTheme(target.dataset.setTheme);
    return;
  }
  if (target.matches('[data-screen]')) {
    showScreen(target.dataset.screen);
    return;
  }
  if (target.matches('[data-close-sheet]')) {
    closeSheet();
    return;
  }
  if (target.matches('[data-go]')) {
    const next = target.dataset.go;
    if (next === 'chart' && state.currentScreen === 'chart') {
      // no-op
    }
    showScreen(next);
    return;
  }
  if (target.matches('[data-time]')) {
    applyTimeView(target.dataset.time);
    return;
  }
  if (target.matches('[data-toast]')) {
    showToast(target.dataset.toast);
    return;
  }
  if (target.matches('[data-lib]')) {
    document.querySelectorAll('#libTabs [data-lib]').forEach((b) => b.classList.toggle('active', b === target));
    const showKnowledge = target.dataset.lib === 'knowledge';
    document.getElementById('lib-knowledge').classList.toggle('hidden', !showKnowledge);
    document.getElementById('lib-classics').classList.toggle('hidden', showKnowledge);
    return;
  }
  if (target.matches('.segmented button, .rel-seg button')) {
    target.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === target));
    return;
  }
  if (target.matches('.star-tile')) {
    document.querySelectorAll('.star-tile').forEach((b) => b.classList.toggle('active', b === target));
    return;
  }
  if (target.matches('[data-topic]')) {
    const topic = target.dataset.topic;
    els.topicScroll.querySelectorAll('[data-topic]').forEach((b) => b.classList.toggle('active', b === target));
    renderReading(topic);
    return;
  }
  if (target.matches('[data-switch]')) {
    target.classList.toggle('active');
    return;
  }
  if (target.matches('[data-suggest]')) {
    els.composerInput.value = target.dataset.suggest;
    els.composerInput.focus();
    return;
  }
  if (target.id === 'sendBtn') {
    const text = els.composerInput.value.trim();
    if (text) {
      appendUserMessage(text);
      els.composerInput.value = '';
    } else {
      showToast('输入一个问题再发送');
    }
    return;
  }
  if (target.id === 'sheetReadBtn') {
    closeSheet(true);
    showScreen('reading');
    return;
  }
});

els.composerInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    document.getElementById('sendBtn').click();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && els.sheetLayer.classList.contains('open')) closeSheet();
});

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.themeSetting === 'system') setTheme('system');
  });
}
