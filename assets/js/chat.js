// A choice-driven AI mockup: the catalogue matching runs locally in matching.js.
let answeredFields = new Set();
let currentStep = null;
let generationTimer = null;
let chatBusy = false;
const messages = document.getElementById('chat-messages');
const choices = document.getElementById('chat-choices');
const composer = document.getElementById('chat-form');
const input = document.getElementById('chat-input');
const steps = [
    {key: 'city', question: 'В каком городе планируете свадьбу?', choices: [['msk', 'Москва'], ['spb', 'Санкт-Петербург']]},
    {key: 'guests', question: 'Сколько гостей пригласим?', choices: [[30, 'До 30 гостей'], [50, '50 гостей'], [80, '80 гостей'], [120, '120 гостей']], custom: 'Другое число'},
    {key: 'targetBudget', question: 'Какой общий бюджет закладываем на площадку и команду?', choices: [[1500000, '1,5 млн ₽'], [2500000, '2,5 млн ₽'], [4200000, '4,2 млн ₽']], custom: 'Свой бюджет'},
    {key: 'style', question: 'Какое настроение вам ближе?', choices: Object.entries(styleLabels)},
    {key: 'format', question: 'Где хотите провести свадьбу?', choices: Object.entries(formatLabels)},
    {key: 'date', question: 'Есть дата свадьбы?', choices: [['', 'Пока не определились']]}
];

function todayISO() { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }

function addMessage(role, text) {
    const bubble = document.createElement('div');
    bubble.className = `chat-message ${role === 'assistant' ? 'assistant-message' : 'user-message'}`;
    if (role === 'assistant') {
        const author = document.createElement('span'); author.className = 'chat-author'; author.textContent = 'VOW.AI'; bubble.append(author);
    }
    const paragraph = document.createElement('p'); paragraph.textContent = text; bubble.append(paragraph);
    messages.append(bubble);
    messages.scrollTop = messages.scrollHeight;
}

function choiceButton(label, callback) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'chat-choice'; button.textContent = label;
    button.addEventListener('click', callback);
    choices.append(button);
    return button;
}

function showStarters() {
    currentStep = null;
    choices.replaceChildren();
    const starters = [
        ['Old money · 50 гостей', 'Хочу свадьбу в стиле old money на 50 гостей.'],
        ['Камерная классика', 'Современная классика, 30 гостей.'],
        ['Свадьба в саду', 'Хочу романтичную свадьбу в саду.']
    ];
    for (const [label, request] of starters) choiceButton(label, () => handleText(request));
}

function askNext() {
    currentStep = steps.find(step => !answeredFields.has(step.key));
    choices.replaceChildren();
    if (!currentStep) { finishBrief(); return; }
    addMessage('assistant', currentStep.question);
    const step = currentStep;
    for (const [value, label] of step.choices) choiceButton(label, () => answerChoice(step, value, label));
    if (step.custom) choiceButton(step.custom, () => {
        input.placeholder = step.key === 'guests' ? 'Напишите количество гостей: от 10 до 200' : 'Например: 1,8 млн или 1800000';
        input.focus();
    });
    if (step.key === 'date') {
        const form = document.createElement('form'); form.className = 'chat-date-form';
        const dateInput = document.createElement('input'); dateInput.type = 'date'; dateInput.min = todayISO(); dateInput.required = true; dateInput.setAttribute('aria-label', 'Дата свадьбы');
        const button = document.createElement('button'); button.type = 'submit'; button.className = 'chat-choice'; button.textContent = 'Выбрать дату';
        form.append(dateInput, button); choices.append(form);
        form.addEventListener('submit', event => { event.preventDefault(); if (form.reportValidity()) answerChoice(step, dateInput.value, formatDateRu(dateInput.value)); });
    }
    input.placeholder = {city:'Москва или Санкт-Петербург',guests:'Например: 60 гостей',targetBudget:'Например: 1,8 млн ₽',style:'Выберите стиль или напишите свой вариант',format:'Усадьба, особняк, ресторан или сад',date:'Например: 18.07.2027 или «пока без даты»'}[step.key];
}

function answerChoice(step, value, label) {
    if (chatBusy || currentStep !== step) return;
    chatState[step.key] = value;
    answeredFields.add(step.key);
    addMessage('user', label);
    askNext();
}

function parseBudget(text, allowPlain=false) {
    const compact = text.toLowerCase().replace(/\u00a0/g, ' ');
    const units = compact.match(/(\d+(?:[.,]\d+)?)\s*(млн|миллион\w*|тыс\w*)/);
    if (units) return Math.round(Number(units[1].replace(',', '.')) * (units[2].startsWith('м') ? 1000000 : 1000));
    const plain = compact.match(/(?:бюджет\D{0,8})?(\d[\d ]{4,})\s*(?:₽|руб)/) || compact.match(/бюджет\D{0,8}(\d[\d ]{4,})/);
    if (plain) return Number(plain[1].replace(/\s/g,''));
    if (allowPlain && /^\d[\d\s]*$/.test(compact.trim())) return Number(compact.replace(/\s/g,''));
    return null;
}

function parseRequest(text) {
    const found = {};
    if (/петер|спб|питер/i.test(text)) found.city = 'spb';
    else if (/моск|мск/i.test(text)) found.city = 'msk';
    const guests = text.match(/(\d{1,3})\s*(?:гост|чел|персон)/i);
    if (guests) found.guests = Number(guests[1]);
    const budget = parseBudget(text);
    if (budget !== null) found.targetBudget = budget;
    if (/old\s*money|олд\s*мани|старые деньги/i.test(text)) found.style = 'oldmoney';
    else if (/минимал/i.test(text)) found.style = 'minimal';
    else if (/классик/i.test(text)) found.style = 'classic';
    else if (/романт|ботаник|природ|в саду/i.test(text)) found.style = 'garden';
    if (/усадьб/i.test(text)) found.format = 'estate';
    else if (/особняк/i.test(text)) found.format = 'mansion';
    else if (/ресторан/i.test(text)) found.format = 'restaurant';
    else if (/оранжер|в саду|(?:^|\s)сад(?:\s|$)/i.test(text)) found.format = 'garden';
    else if (/довер|на ваш выбор|без разницы/i.test(text)) found.format = 'any';
    const isoDate = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
    const ruDate = text.match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);
    if (isoDate) found.date = isoDate[0];
    if (ruDate) found.date = `${ruDate[3]}-${ruDate[2].padStart(2,'0')}-${ruDate[1].padStart(2,'0')}`;
    if (/без даты|пока не|не решил|не определ/i.test(text) && currentStep?.key === 'date') found.date = '';
    return found;
}

function validField(key, value) {
    if (key === 'guests') return Number.isInteger(value) && value >= 10 && value <= 200;
    if (key === 'targetBudget') return Number.isFinite(value) && value >= 300000 && value <= 20000000;
    if (key === 'date') return value === '' || (/^\d{4}-\d{2}-\d{2}$/.test(value) && value >= todayISO() && !Number.isNaN(Date.parse(value)) && new Date(value + 'T12:00:00').toISOString().slice(0,10) === value);
    return ({city:cityLabels,style:styleLabels,format:formatLabels}[key] || {})[value] !== undefined;
}

function handleText(raw) {
    const text = raw.trim();
    if (!text || chatBusy) return;
    addMessage('user', text);
    const found = parseRequest(text);
    if (currentStep?.key === 'guests' && /^\d+$/.test(text)) found.guests = Number(text);
    if (currentStep?.key === 'targetBudget') {
        const budget = parseBudget(text, true);
        if (budget !== null) found.targetBudget = budget;
    }
    if (proposals) {
        // A follow-up may revise only one preference, preserving the rest of the brief.
        const changed = Object.entries(found).filter(([key,value]) => validField(key,value));
        if (!changed.length) { addMessage('assistant', 'Могу изменить бюджет, число гостей, стиль или площадку. Например: «Теперь 80 гостей» или «Бюджет 1,5 млн».'); return; }
        for (const [key,value] of changed) {chatState[key]=value;answeredFields.add(key);}
        finishBrief(); return;
    }
    let recognized = false;
    for (const [key,value] of Object.entries(found)) {
        if (validField(key,value)) { chatState[key] = value; answeredFields.add(key); recognized = true; }
    }
    if (!currentStep) { askNext(); return; }
    if (!recognized || !answeredFields.has(currentStep.key)) {
        const help = {guests:'Укажите от 10 до 200 гостей.',targetBudget:'Напишите общий бюджет от 300 000 до 20 млн ₽, например «1,8 млн».',date:'Укажите будущую дату в формате 18.07.2027 или выберите «Пока не определились».'};
        addMessage('assistant', help[currentStep?.key] || 'Выберите один из вариантов ниже — так я точнее пойму ваши пожелания.');
        return;
    }
    askNext();
}

function finishBrief() {
    currentStep = null;
    choices.replaceChildren();
    chatBusy = true; input.disabled = true; document.getElementById('chat-send').disabled = true;
    addMessage('assistant', 'Собираю площадку и команду под ваши пожелания…');
    clearTimeout(generationTimer);
    generationTimer = setTimeout(() => {
        proposals = recommendWedding(chatState);
        selectedTier = 'optimum';
        chatBusy = false; input.disabled = false; document.getElementById('chat-send').disabled = false;
        if (!proposals.optimum) {
            result.hidden = true; placeholder.hidden = false;
            placeholder.querySelector('h2').textContent = 'Попробуем другую дату?';
            placeholder.querySelector('p').textContent = 'Для полного состава нужны свободные площадка и специалисты.';
            input.placeholder = 'Можно изменить дату, стиль или формат площадки';
            addMessage('assistant', `На ${formatDateRu(chatState.date)} не хватает свободных вариантов: ${proposals.unavailable.join(', ')}. Можно выбрать другую дату или изменить пожелания.`);
            choiceButton('Изменить дату', () => editField('date'));
            choiceButton('Подобрать без даты', () => {chatState.date='';finishBrief();});
            addCalendarChoice();
            return;
        }
        renderProposal();
        placeholder.hidden = true; result.hidden = false;
        chatBusy = false; input.disabled = false; document.getElementById('chat-send').disabled = false;
        input.placeholder = 'Можно уточнить: «Бюджет 1,5 млн» или «Теперь 80 гостей»';
        const selected = calculateProposal();
        addMessage('assistant', selected.total <= chatState.targetBudget
            ? `Готово! Подобрала площадку и команду в стиле «${styleLabels[chatState.style]}». Смета — ${formatRub(selected.total)}, с учётом координации и резерва. Подборка рядом.`
            : `Подобрала самый доступный состав под ваши пожелания: ${formatRub(selected.total)}. Это на ${formatRub(selected.total - chatState.targetBudget)} выше бюджета. Можно уменьшить число гостей или пересмотреть формат.`);
        choiceButton('Изменить бюджет', () => editField('targetBudget'));
        choiceButton('Изменить стиль', () => editField('style'));
        choiceButton('Новый подбор', resetChat);
        addCalendarChoice();
        if (window.matchMedia('(max-width: 1023px)').matches) result.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block:'start'});
    }, 450);
}

function addCalendarChoice() {
    const link=document.createElement('a'); link.className='chat-choice'; link.innerHTML='Календарь '+vowIcon();
    link.href='/kalendar/?'+new URLSearchParams({city:chatState.city,date:chatState.date||calendarToday()});
    choices.append(link);
}

function editField(key) {
    proposals = null;
    result.hidden = true; placeholder.hidden = false;
    answeredFields.delete(key);
    askNext();
}

function resetChat() {
    clearTimeout(generationTimer);
    closeDocModal();
    Object.assign(chatState, {city:null,guests:null,targetBudget:null,style:null,format:null,date:''});
    answeredFields = new Set(); proposals = null; currentStep = null; chatBusy = false;
    input.value = ''; input.disabled = false; document.getElementById('chat-send').disabled = false;
    input.placeholder = 'Москва, 50 гостей, old money, до 2,5 млн ₽…';
    result.hidden = true; placeholder.hidden = false;
    placeholder.querySelector('h2').textContent='Ваша свадьба начинается с идеи';
    placeholder.querySelector('p').textContent='Несколько ответов — и здесь появятся площадка, команда и смета.';
    messages.replaceChildren();
    addMessage('assistant', 'Помогу подобрать площадку и команду под вашу свадьбу. Расскажите, какой вы её видите?');
    showStarters();
}

composer.addEventListener('submit', event => {event.preventDefault();const text=input.value;input.value='';handleText(text);});
input.addEventListener('keydown', event => {if(event.key==='Enter' && !event.shiftKey && !event.isComposing){event.preventDefault();composer.requestSubmit();}});
document.getElementById('restart-chat').addEventListener('click', resetChat);

const calendarRequest = new URLSearchParams(location.search);
if (cityLabels[calendarRequest.get('city')] && validField('date',calendarRequest.get('date'))) {
    chatState.city=calendarRequest.get('city');chatState.date=calendarRequest.get('date');
    answeredFields.add('city');answeredFields.add('date');
    addMessage('assistant', `Соберём команду: ${cityLabels[chatState.city]}, ${formatDateRu(chatState.date)}. Уточню остальные пожелания.`);
    askNext();
} else showStarters();
