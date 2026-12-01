// ==========================================
// 1. ХРАНИЛИЩЕ И НАСТРОЙКИ ПО УМОЛЧАНИЮ
// ==========================================
const KEYS = {
    TZ: 'rf_essay_tz',
    THEME: 'rf_essay_theme',
    CHECKED: 'rf_essay_checked',
    ITEMS: 'rf_essay_items',
    ALERT: 'rf_essay_alert',
    QUOTE: 'rf_essay_quote',
    CUSTOM_DATES: 'rf_essay_custom_dates',
    PASS: 'rf_essay_pass',
    LOCAL_VISITS: 'rf_essay_visits'
};

const DEFAULT_ITEMS = [
    { id: 'p1', title: 'Паспорт без обложки', note: 'Обязательный документ для допуска в ППЭ' },
    { id: 'p2', title: '2–3 черные гелевые ручки', note: 'Проверьте заранее, чтобы не мазали' },
    { id: 'p3', title: 'Вода без газа и перекус', note: 'Прозрачная бутылка без этикетки, шоколад' },
    { id: 'p4', title: 'Необходимые лекарства', note: 'При необходимости — со справкой врача' },
    { id: 'p5', title: 'Обычные наручные часы', note: 'Без умных функций, калькулятора и связи' },
    { id: 'p6', title: 'Оставить телефон дома / в штабе', note: 'За гаджет в аудитории — удаление с экзамена' }
];

const BOOKS_DATA = [
    {
        title: '«Капитанская дочка»',
        author: 'А. С. Пушкин',
        themes: 'Честь и долг, нравственный выбор, милосердие, влияние семьи и воспитания, предательство и верность.'
    },
    {
        title: '«Судьба человека»',
        author: 'М. А. Шолохов',
        themes: 'Сила духа на войне, гуманизм, сострадание, потеря семьи, ответственность за чужую жизнь.'
    },
    {
        title: '«Война и мир»',
        author: 'Л. Н. Толстой',
        themes: 'Поиск смысла жизни, истинный и ложный патриотизм, роль семьи, духовное прозрение, природа.'
    },
    {
        title: '«Преступление и наказание»',
        author: 'Ф. М. Достоевский',
        themes: 'Цена ошибки, раскаяние и совесть, гордыня, самопожертвование, влияние среды на человека.'
    },
    {
        title: '«Мастер и Маргарита»',
        author: 'М. А. Булгаков',
        themes: 'Творчество и искусство, трусость как главный порок, настоящая любовь, добро и зло.'
    },
    {
        title: '«451 градус по Фаренгейту»',
        author: 'Рэй Брэдбери',
        themes: 'Роль книг и культуры, прогресс и духовная деградация общества, свобода мысли, одиночество.'
    }
];

const CRITERIA_DATA = [
    { badge: 'Требование №1 (Обязательно)', req: true, title: 'Объем итогового сочинения', desc: 'Минимум 250 слов (считаются все слова, включая предлоги и союзы). Рекомендуемый объем — от 350 слов. Если меньше 250 — автоматический «незачет».' },
    { badge: 'Требование №2 (Обязательно)', req: true, title: 'Самостоятельность написания', desc: 'Работа должна быть написана самостоятельно. Списывание или пересказ чужого текста без осмысления ведет к «незачету».' },
    { badge: 'Критерий К1 (Обязательно)', req: true, title: 'Соответствие теме', desc: 'Рассуждение должно отвечать на поставленный в теме вопрос. Отход от темы = «незачет» за всю работу.' },
    { badge: 'Критерий К2 (Обязательно)', req: true, title: 'Аргументация. Привлечение литературного материала', desc: 'Обязательна опора хотя бы на одно произведение художественной, публицистической или научной литературы.' },
    { badge: 'Критерий К3 (Дополнительный)', req: false, title: 'Композиция и логика рассуждения', desc: 'Четкая структура: вступление с тезисом, основная часть с аргументами, вывод. Отсутствие логических скачков.' },
    { badge: 'Критерий К4 (Дополнительный)', req: false, title: 'Качество письменной речи', desc: 'Точность выражения мысли, разнообразие лексики, отсутствие речевых штампов и тавтологии.' },
    { badge: 'Критерий К5 (Дополнительный)', req: false, title: 'Грамотность', desc: 'Допускается не более 5 ошибок (орфографических, пунктуационных, грамматических) в сумме на каждые 100 слов.' }
];

// ==========================================
// 2. ВЕЧНЫЙ КАЛЕНДАРЬ И ЧАСОВЫЕ ПОЯСА
// ==========================================
const EXAM_DURATION_MS = (3 * 60 + 55) * 60 * 1000;
let currentStageIdx = 0;
let testExamMode = false;
let testExamStart = 0;

function getNthWednesday(year, monthIndex, n) {
    const firstDay = new Date(Date.UTC(year, monthIndex, 1));
    const offset = (3 - firstDay.getUTCDay() + 7) % 7;
    return { year, month: monthIndex + 1, day: 1 + offset + (n - 1) * 7 };
}

function getStages() {
    const now = new Date();
    const startYear = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
    const nextYear = startYear + 1;
    const tz = Number(localStorage.getItem(KEYS.TZ) || 4);
    const tzStr = (tz >= 0 ? '+' : '-') + String(Math.abs(tz)).padStart(2, '0') + ':00';

    const autoDates = [
        getNthWednesday(startYear, 11, 1),
        getNthWednesday(nextYear, 1, 1),
        getNthWednesday(nextYear, 3, 2)
    ];

    const customDates = JSON.parse(localStorage.getItem(KEYS.CUSTOM_DATES) || '{}');
    const names = ['Основной срок', 'Доп. срок №1', 'Доп. срок №2'];
    const monthsFull = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    const monthsShort = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];

    document.getElementById('pageTitle').textContent = `Итоговое сочинение ${startYear}/${nextYear}`;

    return names.map((title, idx) => {
        if (customDates[idx]) {
            const dt = new Date(customDates[idx] + tzStr);
            const d = dt.getDate(), m = dt.getMonth(), y = dt.getFullYear();
            const hh = String(dt.getHours()).padStart(2, '0');
            const mm = String(dt.getMinutes()).padStart(2, '0');
            return {
                title,
                shortDate: `${d} ${monthsShort[m]}`,
                fullDate: `${d} ${monthsFull[m]} ${y} года в ${hh}:${mm}`,
                startMs: dt.getTime()
            };
        }
        const dObj = autoDates[idx];
        const iso = `${dObj.year}-${String(dObj.month).padStart(2,'0')}-${String(dObj.day).padStart(2,'0')}T10:00:00${tzStr}`;
        return {
            title,
            shortDate: `${dObj.day} ${monthsShort[dObj.month - 1]}`,
            fullDate: `${dObj.day} ${monthsFull[dObj.month - 1]} ${dObj.year} года в 10:00`,
            startMs: new Date(iso).getTime()
        };
    });
}

// ==========================================
// 3. РЕНДЕРИНГ ИНТЕРФЕЙСА И ТАЙМЕРА
// ==========================================
function pad(n) { return String(n).padStart(2, '0'); }

function renderStageTabs(stages) {
    const container = document.getElementById('stageTabs');
    container.innerHTML = stages.map((st, i) => `
        <button class="tab-btn ${i === currentStageIdx ? 'active' : ''}" data-idx="${i}">
            ${st.title} (${st.shortDate})
        </button>
    `).join('');

    container.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            testExamMode = false;
            currentStageIdx = Number(btn.dataset.idx);
            updateAll();
        });
    });
}

function updateTimer() {
    const stages = getStages();
    const tzSelect = document.getElementById('tzSelect');
    const regionName = tzSelect.options[tzSelect.selectedIndex].text;
    document.getElementById('regionBadge').textContent = `${regionName} • Старт 10:00`;

    const mainCard = document.getElementById('mainCard');
    const timerBox = document.getElementById('timerContainer');
    const statusBanner = document.getElementById('statusBanner');

    const now = Date.now();
    const stage = stages[currentStageIdx];
    const startMs = testExamMode ? testExamStart : stage.startMs;
    const endMs = startMs + EXAM_DURATION_MS;

    if (now < startMs) {
        mainCard.classList.remove('exam-active');
        const diff = startMs - now;
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff / 3600000) % 24);
        const m = Math.floor((diff / 60000) % 60);
        const s = Math.floor((diff / 1000) % 60);

        timerBox.innerHTML = `
            <div class="timer-grid">
                <div class="time-box"><div class="time-value">${pad(d)}</div><div class="time-label">Дней</div></div>
                <div class="time-box"><div class="time-value">${pad(h)}</div><div class="time-label">Часов</div></div>
                <div class="time-box"><div class="time-value">${pad(m)}</div><div class="time-label">Минут</div></div>
                <div class="time-box"><div class="time-value">${pad(s)}</div><div class="time-label">Секунд</div></div>
            </div>`;
        statusBanner.className = 'status-banner';
        statusBanner.innerHTML = `Выбранный этап: <strong>${stage.fullDate}</strong>`;
    } else if (now >= startMs && now < endMs) {
        mainCard.classList.add('exam-active');
        const rem = endMs - now;
        const pct = Math.min(100, ((now - startMs) / EXAM_DURATION_MS) * 100);
        const h = Math.floor(rem / 3600000);
        const m = Math.floor((rem / 60000) % 60);
        const s = Math.floor((rem / 1000) % 60);

        timerBox.innerHTML = `
            <div class="timer-grid exam-mode">
                <div class="time-box"><div class="time-value">${pad(h)}</div><div class="time-label">Часов</div></div>
                <div class="time-box"><div class="time-value">${pad(m)}</div><div class="time-label">Минут</div></div>
                <div class="time-box"><div class="time-value">${pad(s)}</div><div class="time-label">Секунд</div></div>
            </div>
            <div class="progress-wrap">
                <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct.toFixed(2)}%"></div></div>
            </div>`;
        statusBanner.className = 'status-banner live';
        statusBanner.innerHTML = testExamMode
            ? `ТЕСТОВЫЙ РЕЖИМ ЭКЗАМЕНА • Идет отсчет 3 часа 55 минут`
            : `Идет итоговое сочинение • До конца работы осталось времени`;
    } else {
        mainCard.classList.remove('exam-active');
Используйте код с осторожностью.
timerBox.innerHTML = <div style="padding:26px 0;font-size:1.3rem;font-weight:700;color:var(--neon-emerald)">Этап успешно завершен!</div>;
statusBanner.className = 'status-banner';
statusBanner.innerHTML = Дата проведения: <strong>${stage.fullDate}</strong>;
}
}
function updateAll() {
const stages = getStages();
renderStageTabs(stages);
updateTimer();
}
// ==========================================
// 4. ЧЕКЛИСТ, КНИГИ И КРИТЕРИИ
// ==========================================
function getChecklistItems() {
const saved = localStorage.getItem(KEYS.ITEMS);
return saved ? JSON.parse(saved) : DEFAULT_ITEMS;
}
function renderChecklist() {
const items = getChecklistItems();
const checkedMap = JSON.parse(localStorage.getItem(KEYS.CHECKED) || '{}');
const grid = document.getElementById('checklistGrid');
let done = 0;
grid.innerHTML = items.map(item => {
const isDone = Boolean(checkedMap[item.id]);
if (isDone) done++;
return  <div class="check-item ${isDone ? 'checked' : ''}" data-id="${item.id}"> <div class="check-box">✓</div> <div> <span class="check-title">${item.title}</span> <span class="check-note">${item.note}</span> </div> </div>;
}).join('');
document.getElementById('checkCounter').textContent = ${done} / ${items.length} готово;
grid.querySelectorAll('.check-item').forEach(el => {
el.addEventListener('click', () => {
const id = el.dataset.id;
checkedMap[id] = !checkedMap[id];
localStorage.setItem(KEYS.CHECKED, JSON.stringify(checkedMap));
renderChecklist();
});
});
}
function renderStaticSections() {
document.getElementById('booksGrid').innerHTML = BOOKS_DATA.map(b => <div class="book-card"> <h3>${b.title}</h3> <div class="book-author">${b.author}</div> <div class="book-themes"><strong>Подходит для тем:</strong> ${b.themes}</div> </div>).join('');
document.getElementById('criteriaList').innerHTML = CRITERIA_DATA.map(c => `

${c.badge}
${c.title}
${c.desc}
`).join('');
}
// ==========================================
// 5. АДМИН-ПАНЕЛЬ (Neo-DBF)
// ==========================================
function initAdmin() {
const modal = document.getElementById('adminModal');
const loginView = document.getElementById('adminLoginView');
const panelView = document.getElementById('adminPanelView');
const localCount = Number(localStorage.getItem(KEYS.LOCAL_VISITS) || 0) + 1;
localStorage.setItem(KEYS.LOCAL_VISITS, localCount);
document.getElementById('statLocalVisits').textContent = localCount;
fetch('counterapi.dev')
.then(r => r.json())
.then(d => { document.getElementById('statTotalVisits').textContent = d.count || localCount; })
.catch(() => { document.getElementById('statTotalVisits').textContent = localCount + ' (локально)'; });
document.getElementById('openAdminBtn').addEventListener('click', () => {
modal.classList.remove('hidden');
loginView.classList.remove('hidden');
panelView.classList.add('hidden');
document.getElementById('adminPassInput').value = '';
document.getElementById('loginError').classList.add('hidden');
});
document.getElementById('closeAdminBtn').addEventListener('click', () => modal.classList.add('hidden'));
document.getElementById('loginSubmitBtn').addEventListener('click', () => {
const currentPass = localStorage.getItem(KEYS.PASS) || 'Neo-DBF';
const entered = document.getElementById('adminPassInput').value;
if (entered === currentPass) {
loginView.classList.add('hidden');
panelView.classList.remove('hidden');
renderAdminChecklist();
document.getElementById('adminAlertInput').value = localStorage.getItem(KEYS.ALERT) || '';
document.getElementById('adminQuoteInput').value = localStorage.getItem(KEYS.QUOTE) || '';
} else {
document.getElementById('loginError').classList.remove('hidden');
}
});
document.getElementById('forgotPassBtn').addEventListener('click', () => {
const email = prompt('Для сброса пароля введите почту автора проекта:');
if (email && email.trim().toLowerCase() === 'borisov.danil678@gmail.com') {
localStorage.removeItem(KEYS.PASS);
alert('Пароль успешно сброшен на стандартный: Neo-DBF');
} else if (email !== null) {
alert('Неверная почта автора.');
}
});
document.getElementById('saveAlertBtn').addEventListener('click', () => {
const val = document.getElementById('adminAlertInput').value.trim();
localStorage.setItem(KEYS.ALERT, val);
applyBannerAndQuote();
});
document.getElementById('clearAlertBtn').addEventListener('click', () => {
localStorage.removeItem(KEYS.ALERT);
document.getElementById('adminAlertInput').value = '';
applyBannerAndQuote();
});
document.getElementById('saveQuoteBtn').addEventListener('click', () => {
const val = document.getElementById('adminQuoteInput').value.trim();
localStorage.setItem(KEYS.QUOTE, val);
applyBannerAndQuote();
});
document.getElementById('saveDateBtn').addEventListener('click', () => {
const idx = document.getElementById('adminStageSelect').value;
const dt = document.getElementById('adminCustomDate').value;
if (!dt) return alert('Выберите дату и время!');
const custom = JSON.parse(localStorage.getItem(KEYS.CUSTOM_DATES) || '{}');
custom[idx] = dt;
localStorage.setItem(KEYS.CUSTOM_DATES, JSON.stringify(custom));
updateAll();
alert('Дата этапа обновлена!');
});
document.getElementById('resetDatesBtn').addEventListener('click', () => {
localStorage.removeItem(KEYS.CUSTOM_DATES);
updateAll();
alert('Возвращено автоматическое расписание ФИПИ.');
});
function renderAdminChecklist() {
const items = getChecklistItems();
const box = document.getElementById('adminCheckList');
box.innerHTML = items.map((it, i) => <div class="admin-check-row"> <span>${it.title}</span> <button class="del-btn" data-i="${i}">✕</button> </div>).join('');
box.querySelectorAll('.del-btn').forEach(btn => {
btn.addEventListener('click', () => {
const list = getChecklistItems();
list.splice(Number(btn.dataset.i), 1);
localStorage.setItem(KEYS.ITEMS, JSON.stringify(list));
renderAdminChecklist();
renderChecklist();
});
});
}
document.getElementById('addCheckBtn').addEventListener('click', () => {
const title = document.getElementById('newCheckTitle').value.trim();
const note = document.getElementById('newCheckNote').value.trim();
if (!title) return;
const list = getChecklistItems();
list.push({ id: 'c_' + Date.now(), title, note: note || 'Добавлено администратором' });
localStorage.setItem(KEYS.ITEMS, JSON.stringify(list));
document.getElementById('newCheckTitle').value = '';
document.getElementById('newCheckNote').value = '';
renderAdminChecklist();
renderChecklist();
});
document.getElementById('testExamBtn').addEventListener('click', () => {
testExamMode = !testExamMode;
testExamStart = Date.now();
modal.classList.add('hidden');
updateTimer();
});
document.getElementById('changePassBtn').addEventListener('click', () => {
const np = document.getElementById('newPassInput').value.trim();
if (np.length < 4) return alert('Пароль должен быть не короче 4 символов.');
localStorage.setItem(KEYS.PASS, np);
document.getElementById('newPassInput').value = '';
alert('Новый пароль сохранен!');
});
document.getElementById('exportConfigBtn').addEventListener('click', () => {
const dump = {};
Object.values(KEYS).forEach(k => { if (localStorage.getItem(k)) dump[k] = localStorage.getItem(k); });
navigator.clipboard.writeText(JSON.stringify(dump));
alert('JSON-конфигурация скопирована в буфер обмена!');
});
document.getElementById('importConfigBtn').addEventListener('click', () => {
const raw = prompt('Вставьте скопированный JSON настроек:');
if (!raw) return;
try {
const parsed = JSON.parse(raw);
Object.entries(parsed).forEach(([k, v]) => localStorage.setItem(k, v));
location.reload();
} catch (e) {
alert('Ошибка формата JSON.');
}
});
}
function applyBannerAndQuote() {
const alertText = localStorage.getItem(KEYS.ALERT);
const alertEl = document.getElementById('globalAlert');
if (alertText) {
alertEl.textContent = alertText;
alertEl.classList.remove('hidden');
} else {
alertEl.classList.add('hidden');
}
const quoteText = localStorage.getItem(KEYS.QUOTE) || '«Главное — спокойствие, четкий тезис и опора на любимую книгу.»';
document.getElementById('dailyQuote').textContent = quoteText;
}
// ==========================================
// 6. АНИМАЦИЯ ФОНА (ЗВЕЗДЫ / СНЕГ / ВЕСНА)
// ==========================================
const canvas = document.createElement('canvas');
canvas.id = 'bgCanvas';
document.body.prepend(canvas);
const ctx = canvas.getContext('2d');
let particles = [];
function initParticles() {
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
const theme = document.documentElement.getAttribute('data-theme');
const count = theme === 'minimal' ? 0 : 65;
particles = Array.from({ length: count }, () => ({
x: Math.random() * canvas.width,
y: Math.random() * canvas.height,
r: Math.random() * 2.2 + 0.8,
vy: theme === 'aurora' ? -(Math.random() * 0.4 + 0.15) : (Math.random() * 0.55 + 0.2),
vx: (Math.random() - 0.5) * 0.35,
alpha: Math.random() * 0.5 + 0.2
}));
}
function animateBg() {
ctx.clearRect(0, 0, canvas.width, canvas.height);
const theme = document.documentElement.getAttribute('data-theme');
for (const p of particles) {
ctx.beginPath();
ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
if (theme === 'spring') {
ctx.fillStyle = rgba(244, 114, 182, ${p.alpha});
} else if (theme === 'aurora') {
ctx.fillStyle = rgba(45, 212, 191, ${p.alpha});
} else {
ctx.fillStyle = rgba(219, 234, 254, ${p.alpha});
}
ctx.fill();
p.y += p.vy;
p.x += p.vx;
if (p.y > canvas.height) p.y = -5;
if (p.y < -5) p.y = canvas.height;
if (p.x > canvas.width) p.x = 0;
if (p.x < 0) p.x = canvas.width;
}
requestAnimationFrame(animateBg);
}
// ==========================================
// 7. ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ
// ==========================================
function startApp() {
    const params = new URLSearchParams(window.location.search);
    const urlTz = params.get('tz');
    if (urlTz) localStorage.setItem(KEYS.TZ, urlTz);

    const savedTz = localStorage.getItem(KEYS.TZ) || '4';
    const tzSelect = document.getElementById('tzSelect');
    tzSelect.value = savedTz;
    tzSelect.addEventListener('change', () => {
        localStorage.setItem(KEYS.TZ, tzSelect.value);
        updateAll();
    });

    const savedTheme = localStorage.getItem(KEYS.THEME) || 'winter';
    const themeSelect = document.getElementById('themeSelect');
    themeSelect.value = savedTheme;
    document.documentElement.setAttribute('data-theme', savedTheme);
    themeSelect.addEventListener('change', () => {
        localStorage.setItem(KEYS.THEME, themeSelect.value);
        document.documentElement.setAttribute('data-theme', themeSelect.value);
        initParticles();
    });

    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.section-view').forEach(s => s.classList.add('hidden'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.section).classList.remove('hidden');
        });
    });

    document.getElementById('shareBtn').addEventListener('click', () => {
        const url = new URL(window.location.href);
        url.searchParams.set('tz', tzSelect.value);
        navigator.clipboard.writeText(url.toString());
        const btn = document.getElementById('shareBtn');
        btn.textContent = 'Ссылка скопирована!';
        setTimeout(() => { btn.textContent = 'Поделиться'; }, 2000);
    });

    const stages = getStages();
    const nextIdx = stages.findIndex(st => (st.startMs + EXAM_DURATION_MS) > Date.now());
    if (nextIdx !== -1) currentStageIdx = nextIdx;

    applyBannerAndQuote();
    renderChecklist();
    renderStaticSections();
    initAdmin();
    updateAll();
    setInterval(updateTimer, 1000);

    window.addEventListener('resize', initParticles);
    initParticles();
    animateBg();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
} else {
    startApp();
}
