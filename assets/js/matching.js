// Local mock catalogue and deterministic selection. No LLM or external calendar calls.
const cityLabels = {msk: 'Москва', spb: 'Санкт-Петербург'};
const styleLabels = {oldmoney: 'Old money', classic: 'Современная классика', minimal: 'Минимализм', garden: 'Романтика в саду'};
const formatLabels = {estate: 'Усадьба', mansion: 'Особняк', restaurant: 'Ресторан', garden: 'Сад / оранжерея', any: 'На ваш выбор'};
const tierLabels = {econom: 'Эконом', optimum: 'Оптимум', premium: 'Премиум'};

const venueRows = {
    msk: [
        ['Усадьба «Липовая аллея»', 'estate', 140000, 90, ['oldmoney', 'classic', 'garden'], 2, 'Парк, камерный банкет и пространство для церемонии.'],
        ['Усадьба «Белый парк»', 'estate', 480000, 200, ['oldmoney', 'classic', 'garden'], 4, 'Парадный дом, большая терраса и закрытый парк.'],
        ['Особняк «На Поварской»', 'mansion', 220000, 80, ['oldmoney', 'classic', 'minimal'], 2, 'Исторические интерьеры, лепнина и отдельный зал для ужина.'],
        ['Особняк «Белая гостиная»', 'mansion', 450000, 200, ['oldmoney', 'classic'], 4, 'Парадная лестница, высокие потолки и приватный двор.'],
        ['Ресторан «Тихий сад»', 'restaurant', 100000, 90, ['minimal', 'classic'], 2, 'Светлый зал, лаконичная сервировка и собственная кухня.'],
        ['Ресторан «Панорама»', 'restaurant', 320000, 200, ['minimal', 'classic', 'oldmoney'], 4, 'Панорамный зал и отдельная зона welcome.'],
        ['Павильон «Зелёный берег»', 'garden', 110000, 100, ['garden', 'minimal'], 2, 'Церемония в саду и крытый павильон для ужина.'],
        ['Оранжерея «Белые цветы»', 'garden', 300000, 200, ['garden', 'oldmoney', 'classic'], 4, 'Стеклянная оранжерея, сад и пространство для большого банкета.']
    ],
    spb: [
        ['Усадьба «Северный сад»', 'estate', 130000, 90, ['oldmoney', 'classic', 'garden'], 2, 'Камерная усадьба с парком и крытой верандой.'],
        ['Усадьба «Петергофский парк»', 'estate', 430000, 200, ['oldmoney', 'classic', 'garden'], 4, 'Парадные залы и большая парковая территория.'],
        ['Особняк «У Невы»', 'mansion', 200000, 80, ['oldmoney', 'classic', 'minimal'], 2, 'Исторические залы и камерная атмосфера.'],
        ['Особняк «Белые ночи»', 'mansion', 420000, 200, ['oldmoney', 'classic'], 4, 'Парадная анфилада и внутренний двор для встречи гостей.'],
        ['Ресторан «На набережной»', 'restaurant', 90000, 90, ['minimal', 'classic'], 2, 'Светлый зал у воды и собственная банкетная кухня.'],
        ['Ресторан «Северное сияние»', 'restaurant', 280000, 200, ['minimal', 'classic', 'oldmoney'], 4, 'Панорамные окна и отдельный зал для церемонии.'],
        ['Павильон «Елагин сад»', 'garden', 100000, 100, ['garden', 'minimal'], 2, 'Зелёный сад и крытая площадка для камерного ужина.'],
        ['Оранжерея «Пальмовый дом»', 'garden', 290000, 200, ['garden', 'oldmoney', 'classic'], 4, 'Оранжерея с высокими окнами и местом для выездной церемонии.']
    ]
};

const serviceRows = {
    catering: [
        ['Банкетная команда «Вкус»', 20000, 3500, ['classic', 'garden', 'minimal', 'oldmoney'], 1, 'Банкетное меню, welcome-фуршет и обслуживание.'],
        ['Atelier Catering', 60000, 6500, ['oldmoney', 'classic', 'minimal'], 3, 'Авторское меню, сдержанная подача и сервировка.'],
        ['Maison Dinner', 120000, 10500, ['oldmoney', 'classic', 'garden', 'minimal'], 4, 'Гастрономический ужин, бар и индивидуальная подача.']
    ],
    host: [
        ['Андрей Левин', 65000, 0, ['minimal', 'classic', 'garden'], 1, 'Лёгкое ведение вечера, DJ и базовый звук.'],
        ['Михаил Орлов', 140000, 0, ['oldmoney', 'classic'], 3, 'Сдержанный стиль, персональный сценарий и работа с историей пары.'],
        ['Александр Ветров', 260000, 0, ['oldmoney', 'classic', 'minimal', 'garden'], 4, 'Режиссура вечера, ведущий, DJ и расширенный комплект звука.']
    ],
    photo: [
        ['Студия «Тёплый кадр»', 85000, 0, ['classic', 'garden'], 1, 'Живые эмоции, естественный свет и съёмка полного дня.'],
        ['Duo Editorial', 180000, 0, ['oldmoney', 'classic', 'minimal'], 3, 'Редакционные портреты, чистые композиции, фотограф и видеограф.'],
        ['Maison Film', 340000, 0, ['oldmoney', 'classic', 'minimal', 'garden'], 4, 'Fine art фото, свадебный фильм и вторая камера.']
    ],
    decor: [
        ['Бюро «Наследие»', 100000, 1000, ['oldmoney'], 2, 'Айвори, глубокая зелень, свечи и классическая флористика.'],
        ['Atelier Heritage', 420000, 2000, ['oldmoney'], 4, 'Архитектурная сценография, белые цветы, текстиль и свечи.'],
        ['Студия «Белый вечер»', 90000, 900, ['classic'], 2, 'Светлая палитра, симметричные композиции и живая флористика.'],
        ['Бюро «Форма»', 85000, 750, ['minimal'], 2, 'Чистые линии, спокойная палитра и выразительные акценты.'],
        ['Студия «Дикий сад»', 95000, 1100, ['garden'], 2, 'Сезонные цветы, лёгкие природные композиции и зелень.'],
        ['Студия «Большой день»', 380000, 1800, ['classic', 'minimal', 'garden'], 4, 'Индивидуальная концепция, флористика, свет и оформление церемонии.']
    ]
};

function weddingCatalogue(city) {
    const catalogue = {venue: venueRows[city].map(([name, format, base, capacity, styles, quality, desc], index) => ({id: `${city}-venue-${index}`, city, name, format, base, capacity, styles, quality, desc, perGuest: 0}))};
    for (const [category, rows] of Object.entries(serviceRows)) {
        catalogue[category] = rows.map(([name, base, perGuest, styles, quality, desc], index) => ({
            id: `${city}-${category}-${index}`, city,
            name: `${name} · ${cityLabels[city]}`, base: Math.round(base * (city === 'spb' ? .92 : 1)), perGuest, styles, quality, desc
        }));
    }
    return catalogue;
}

const weddingCategories = [
    ['venue', 'Площадка'], ['catering', 'Кейтеринг'], ['host', 'Ведущий и звук'], ['photo', 'Фото и видео'], ['decor', 'Декор и флористика']
];

function recommendWedding(brief) {
    if (!cityLabels[brief.city] || !styleLabels[brief.style] || !formatLabels[brief.format] || !Number.isInteger(brief.guests) || brief.guests < 10 || brief.guests > 200 || !Number.isFinite(brief.targetBudget) || brief.targetBudget < 300000) {
        throw new Error('Incomplete or invalid wedding brief');
    }
    const catalogue = weddingCatalogue(brief.city);
    const venues = catalogue.venue.filter(venue => venue.capacity >= brief.guests && (brief.format === 'any' || venue.format === brief.format));
    let groups = [venues, catalogue.catering, catalogue.host, catalogue.photo, catalogue.decor.filter(item => item.styles.includes(brief.style))];
    if (brief.date) {
        if (!isCalendarDate(brief.date)) throw new Error('Invalid wedding date');
        groups = groups.map(group => group.filter(item => contractorAvailability(item.id, brief.date) === 'free'));
    }
    const unavailable = groups.flatMap((group, index) => group.length ? [] : [weddingCategories[index][1]]);
    if (unavailable.length) return {econom:null, optimum:null, premium:null, unavailable};
    let combinations = [[]];
    for (const group of groups) combinations = combinations.flatMap(items => group.map(item => [...items, item]));
    const proposals = combinations.map(items => {
        const entries = items.map((item, index) => ({...item, key: weddingCategories[index][0], category: weddingCategories[index][1], cost: item.base + item.perGuest * brief.guests}));
        const subtotal = entries.reduce((sum, item) => sum + item.cost, 0);
        const agencyFee = Math.round(subtotal * .1);
        const quality = items.reduce((sum, item) => sum + item.quality, 0);
        const styleScore = items.reduce((sum, item, index) => sum + (item.styles.includes(brief.style) ? (index === 0 || index === 3 || index === 4 ? 3 : 1) : 0), 0);
        const total = subtotal + agencyFee;
        return {cityName: cityLabels[brief.city], items: entries, subtotal, agencyFee, total, quality, styleScore,
            score: styleScore * 16 + quality * 5 - Math.abs(total - brief.targetBudget * .9) / brief.targetBudget * 35};
    });
    const byCost = [...proposals].sort((a, b) => a.total - b.total || b.styleScore - a.styleScore);
    const inBudget = proposals.filter(proposal => proposal.total <= brief.targetBudget);
    const optimum = inBudget.length ? [...inBudget].sort((a, b) => b.score - a.score || a.total - b.total)[0] : byCost[0];
    const premium = [...proposals].sort((a, b) => (b.styleScore * 16 + b.quality * 5) - (a.styleScore * 16 + a.quality * 5) || a.total - b.total)[0];
    return {econom: byCost[0], optimum, premium};
}
