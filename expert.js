(function () {
    const TOPICS_BANK = [
        'Раздел 1: Какие поступки человека, по-вашему, заслуживают уважения?',
        'Раздел 1: Согласны ли Вы с утверждением, что жизненный опыт — это ошибки, которые мы совершаем?',
        'Раздел 1: Почему важно уметь прощать?',
        'Раздел 2: Какую роль в становлении личности играет семья?',
        'Раздел 2: Что значит быть настоящим гражданином своего Отечества?',
        'Раздел 2: Возможно ли полное взаимопонимание между отцами и детьми?',
        'Раздел 3: Как научно-технический прогресс влияет на внутренний мир человека?',
        'Раздел 3: Почему человек должен бережно относиться к природе?',
        'Раздел 3: Какое произведение искусства помогло Вам лучше понять себя?'
    ];

    const KNOWN_AUTHORS = [
        'пушкин', 'лермонтов', 'гоголь', 'тургенев', 'достоевский', 'толстой', 'чехов',
        'булгаков', 'шолохов', 'бунин', 'куприн', 'горький', 'платонов', 'распутин',
        'астафьев', 'быков', 'васильев', 'брэдбери', 'оруэлл', 'ремарк', 'экзюпери',
        'лондон', 'островский', 'гончаров', 'некрасов', 'солженицын', 'пастернак'
    ];

    const DRAFT_KEY = 'rf_essay_draft_text';
    const TOPIC_KEY = 'rf_essay_draft_topic';
    const API_CFG_KEY = 'rf_essay_api_cfg';

    const topicInput = document.getElementById('essayTopicInput');
    const textArea = document.getElementById('essayTextArea');
    const wordBadge = document.getElementById('wordCountBadge');
    const resultBox = document.getElementById('expertResultBox');

    if (!textArea) return;

    // Восстановление черновика
    topicInput.value = localStorage.getItem(TOPIC_KEY) || '';
    textArea.value = localStorage.getItem(DRAFT_KEY) || '';

    const savedApi = JSON.parse(localStorage.getItem(API_CFG_KEY) || '{}');
    if (savedApi.endpoint) document.getElementById('apiEndpointInput').value = savedApi.endpoint;
    if (savedApi.model) document.getElementById('apiModelInput').value = savedApi.model;
    if (savedApi.key) document.getElementById('apiKeyInput').value = savedApi.key;

    function countWordsFipi(text) {
        const cleaned = text.replace(/[—–]/g, ' ').trim();
        if (!cleaned) return [];
        return cleaned.split(/\s+/).filter(w => /[а-яёa-z0-9]/i.test(w));
    }

    function updateCounter() {
        const words = countWordsFipi(textArea.value);
        const count = words.length;
        const color = count >= 350 ? 'var(--neon-emerald)' : (count >= 250 ? 'var(--neon-cyan)' : '#f87171');
        wordBadge.innerHTML = `Слов: <strong style="color:${color}">${count}</strong> / 250 минимум (рек. 350+)`;
    }

    textArea.addEventListener('input', () => {
        localStorage.setItem(DRAFT_KEY, textArea.value);
        updateCounter();
    });

    topicInput.addEventListener('input', () => {
        localStorage.setItem(TOPIC_KEY, topicInput.value);
    });

    document.getElementById('randomTopicBtn').addEventListener('click', () => {
        const rnd = TOPICS_BANK[Math.floor(Math.random() * TOPICS_BANK.length)];
        topicInput.value = rnd;
        localStorage.setItem(TOPIC_KEY, rnd);
    });

    document.getElementById('toggleApiBtn').addEventListener('click', () => {
        document.getElementById('apiSettingsBox').classList.toggle('hidden');
    });

    document.getElementById('saveApiBtn').addEventListener('click', () => {
        const cfg = {
            endpoint: document.getElementById('apiEndpointInput').value.trim(),
            model: document.getElementById('apiModelInput').value.trim(),
            key: document.getElementById('apiKeyInput').value.trim()
        };
        localStorage.setItem(API_CFG_KEY, JSON.stringify(cfg));
        alert('Настройки API сохранены в браузере!');
    });

    // Локальный эксперт-анализатор
    document.getElementById('runLocalCheckBtn').addEventListener('click', () => {
        const text = textArea.value.trim();
        const topic = topicInput.value.trim();
        const words = countWordsFipi(text);
        const count = words.length;
        const lowerText = text.toLowerCase();

        if (count < 20) {
            resultBox.classList.remove('hidden');
            resultBox.innerHTML = '<strong style="color:#f87171">Слишком мало текста для анализа.</strong> Напишите хотя бы один абзац.';
            return;
        }

        // Т1: Объем
        const t1 = count >= 250;

        // К1: Соответствие теме
        const topicKeys = topic.toLowerCase().replace(/[^а-яё\s]/g, '').split(/\s+/).filter(w => w.length > 4 && w !== 'раздел');
        const matchedKeys = topicKeys.filter(k => lowerText.includes(k.slice(0, -1)));
        const k1 = topicKeys.length === 0 ? true : matchedKeys.length >= 1;

        // К2: Литературный аргумент
        const foundAuthor = KNOWN_AUTHORS.find(a => lowerText.includes(a));
        const hasBookMarkers = /(роман|повест|рассказ|пьес|поэм|произведени|геро|автор|«[^»]+»)/i.test(text);
        const k2 = Boolean(foundAuthor || hasBookMarkers);

        // К3: Композиция (абзацы)
        const paragraphs = text.split(/\n+/).filter(p => p.trim().length > 15);
        const k3 = paragraphs.length >= 3;

        // К4: Качество речи (лексическое разнообразие)
        const uniqueWords = new Set(words.map(w => w.toLowerCase().replace(/[^а-яё]/g, '')));
        const ratio = uniqueWords.size / count;
        const k4 = ratio >= 0.48;

        // К5: Базовая орфография/пунктуация
        const badSpelling = (text.match(/(жы|шы|чя|щя|чю|щю|незачет|в течении дня|в следствии|вообщем|по этому)/gi) || []).length;
        const badPunct = (text.match(/\s+[,.!?;:]|[,.!?;:][а-яА-ЯёЁ]/g) || []).length;
        const totalErr = badSpelling + badPunct;
        const k5 = (totalErr / Math.max(1, count / 100)) <= 5;

        const finalPass = t1 && k1 && k2 && (k3 || k4 || k5);

        const badge = (ok) => ok
            ? '<span style="color:var(--neon-emerald);font-weight:700">ЗАЧЕТ</span>'
            : '<span style="color:#f87171;font-weight:700">НЕЗАЧЕТ</span>';

        resultBox.classList.remove('hidden');
        resultBox.innerHTML = `
            <h3 style="margin-bottom:10px;">Предварительный итог: ${badge(finalPass)}</h3>
            <ul style="list-style:none; display:flex; flex-direction:column; gap:6px;">
                <li><strong>Т1 (Объем):</strong> ${badge(t1)} — ${count} слов (порог ФИПИ: 250 слов).</li>
                <li><strong>К1 (Соответствие теме):</strong> ${badge(k1)} — ${topic ? 'ключевые понятия темы ' + (k1 ? 'обнаружены' : 'не найдены в тексте') : 'тема не указана'}.</li>
                <li><strong>К2 (Аргументация):</strong> ${badge(k2)} — ${foundAuthor ? 'упомянут автор (' + foundAuthor.toUpperCase() + ')' : (hasBookMarkers ? 'найдены отсылки к произведению' : 'не обнаружена опора на литературу')}.</li>
                <li><strong>К3 (Композиция):</strong> ${badge(k3)} — выделено абзацев: ${paragraphs.length} (рекомендуется от 3 до 5).</li>
                <li><strong>К4 (Качество речи):</strong> ${badge(k4)} — индекс уникальности слов: ${(ratio * 100).toFixed(0)}%.</li>
                <li><strong>К5 (Грамотность):</strong> ${badge(k5)} — найдено грубых речевых/пунктуационных недочетов: ${totalErr}.</li>
            </ul>
            <p style="margin-top:10px; font-size:0.8rem; color:var(--text-muted);">
                Для глубокой смысловой проверки логики аргументов подключите нейросеть через кнопку «Подключить нейросеть (API)».
            </p>
        `;
    });

    // Полноценная проверка через LLM API
    document.getElementById('runAiCheckBtn').addEventListener('click', async () => {
        const cfg = JSON.parse(localStorage.getItem(API_CFG_KEY) || '{}');
        if (!cfg.key) {
            document.getElementById('apiSettingsBox').classList.remove('hidden');
            return alert('Сначала вставьте бесплатный API-ключ (например, от OpenRouter или Groq) и нажмите «Сохранить».');
        }

        const text = textArea.value.trim();
        const topic = topicInput.value.trim() || 'Тема не указана';
        if (countWordsFipi(text).length < 30) return alert('Напишите текст сочинения перед отправкой эксперту.');

        resultBox.classList.remove('hidden');
        resultBox.innerHTML = 'Эксперт ФИПИ проверяет работу... Подождите 5–10 секунд.';

        const prompt = `Ты строгий эксперт ЕГЭ по проверке итогового сочинения по критериям ФИПИ 2026/2027.
Тема: "${topic}"
Текст ученика:
"""
${text}
"""
Оцени работу строго по регламенту ФИПИ:
1. Т1 (Объем от 250 слов) и Т2 (Самостоятельность).
2. К1 (Соответствие теме), К2 (Литературная аргументация), К3 (Композиция и логика), К4 (Качество речи), К5 (Грамотность).
По каждому пункту поставь ЗАЧЕТ или НЕЗАЧЕТ, кратко укажи ошибки и дай итоговый вердикт.`;

        try {
            const res = await fetch(cfg.endpoint || 'https://openrouter.ai', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${cfg.key}`
                },
                body: JSON.stringify({
                    model: cfg.model || 'google/gemma-2-9b-it:free',
                    messages: [{ role: 'user', content: prompt }]
                })
            });
            const data = await res.json();
            const reply = data.choices && data.choices[0] ? data.choices[0].message.content : '';
            if (!reply) throw new Error(data.error?.message || 'Пустой ответ от API');

            resultBox.innerHTML = `<h3 style="margin-bottom:8px; color:var(--neon-cyan);">Рецензия ИИ-эксперта ФИПИ</h3><div style="white-space:pre-wrap;">${reply}</div>`;
        } catch (err) {
            resultBox.innerHTML = `<strong style="color:#f87171">Ошибка соединения с API:</strong> ${err.message}`;
        }
    });

    updateCounter();
})();
