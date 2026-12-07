// Shared estimate view and exports for the form calculator and AI chat.
const chatState = {city:null,guests:null,targetBudget:null,style:null,format:null,date:''};
let proposals = null;
let selectedTier = 'optimum';
const result = document.getElementById('proposal-result');
const placeholder = document.getElementById('proposal-placeholder');
function formatRub(value) { return new Intl.NumberFormat('ru-RU').format(value) + ' ₽'; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, symbol => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[symbol])); }
function formatDateRu(date) { return date ? new Date(date + 'T12:00:00').toLocaleDateString('ru-RU', {day:'numeric', month:'long', year:'numeric'}) : 'Дата уточняется'; }

function calculateProposal() { return proposals[selectedTier]; }
function renderProposal() {
    const data = calculateProposal();
    document.getElementById('total-estimate').textContent = formatRub(data.total);
    document.getElementById('budget-status').textContent = data.total <= chatState.targetBudget ? `В бюджете · остаётся ${formatRub(chatState.targetBudget - data.total)}` : `На ${formatRub(data.total - chatState.targetBudget)} выше бюджета`;
    document.querySelectorAll('[data-tier]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.tier === selectedTier)));
    document.getElementById('vendors-container').innerHTML = data.items.map(item => {
        const reason = item.key === 'venue' ? `${formatLabels[item.format]} · до ${item.capacity} гостей` : item.styles.includes(chatState.style) ? `Под стиль «${styleLabels[chatState.style]}»` : 'Под бюджет и формат вечера';
        return `<article class="vendor-card"><div class="vendor-category">${item.category}</div><div class="vendor-heading"><h3>${escapeHtml(item.name)}</h3><span>${formatRub(item.cost)}</span></div><p>${escapeHtml(item.desc)}</p><div class="flex flex-wrap justify-between items-center gap-2"><span class="vendor-reason">${escapeHtml(reason)}</span><a class="text-[10px] text-sage underline underline-offset-4 mt-2" href="/kalendar/?${new URLSearchParams({city:chatState.city,vendor:item.id,date:chatState.date||calendarToday()})}">Календарь ${vowIcon()}</a></div></article>`;
    }).join('') + `<div class="flex justify-between gap-4 text-xs text-sage px-1 pt-2"><span>Координация и резерв · 10%</span><span class="whitespace-nowrap">${formatRub(data.agencyFee)}</span></div>`;
}


let currentDocPlainText = '';
let currentDocFilename = '';
let lastDocFocus = null;
function briefText() { return `${cityLabels[chatState.city]} · ${chatState.guests} гостей · ${styleLabels[chatState.style]} · ${formatDateRu(chatState.date)}`; }
function csv(rows) { return rows.map(row=>row.map(cell=>'"'+String(cell).replace(/"/g,'""')+'"').join(';')).join('\n'); }
function documentTable(headers, rows) {
    return `<div class="overflow-x-auto"><table class="document-table"><thead><tr>${headers.map(header=>`<th scope="col">${escapeHtml(header)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function openDocModal(type) {
    if (!proposals?.optimum) return;
    const data = calculateProposal();
    const title = document.getElementById('modal-doc-title');
    const body = document.getElementById('modal-doc-body');
    let content = `<p class="text-xs text-sage">${escapeHtml(briefText())}</p>`;
    if (type === 'estimate') {
        title.textContent = 'Смета · ' + tierLabels[selectedTier];
        const rows = data.items.map(item=>[item.category,item.name,formatRub(item.cost)]);
        rows.push(['Координация и резерв','10%',formatRub(data.agencyFee)],['Итого','',formatRub(data.total)]);
        content += documentTable(['Статья','Команда','Стоимость'], rows);
        currentDocPlainText = csv([['Проект',briefText()],['Бюджет',chatState.targetBudget],['Статья','Команда','Стоимость, ₽'],...data.items.map(item=>[item.category,item.name,item.cost]),['Координация и резерв','10%',data.agencyFee],['Итого','',data.total]]);
        currentDocFilename = 'VOW_AI_Smeta.csv';
    } else if (type === 'compare') {
        title.textContent = 'Сравнение вариантов';
        const variants = ['econom','optimum','premium'];
        const rows = weddingCategories.map(([key,label])=>[label,...variants.map(tier=>proposals[tier].items.find(item=>item.key===key).name)]);
        rows.push(['Итого',...variants.map(tier=>formatRub(proposals[tier].total))]);
        content += documentTable(['Состав','Эконом','Оптимум','Премиум'],rows);
        currentDocPlainText = csv([['Проект',briefText()],['Состав','Эконом','Оптимум','Премиум'],...rows]);
        currentDocFilename = 'VOW_AI_Sravnenie.csv';
    } else {
        title.textContent = 'Техническое задание';
        const lines = [briefText(),`Площадка: ${data.items[0].name}`,`Формат: ${formatLabels[data.items[0].format]}`,`Бюджет: ${formatRub(chatState.targetBudget)}. Смета: ${formatRub(data.total)}.`,...data.items.slice(1).map(item=>`${item.category}: ${item.name}. ${item.desc}`),'Согласовать тайминг церемонии и банкета, монтаж и демонтаж, технические требования и окончательный состав услуг.'];
        content += lines.map(line=>`<p class="text-sm leading-relaxed">${escapeHtml(line)}</p>`).join('');
        currentDocPlainText = 'ТЕХНИЧЕСКОЕ ЗАДАНИЕ · VOW.AI\n\n'+lines.join('\n\n');
        currentDocFilename = 'VOW_AI_TZ.txt';
    }
    body.innerHTML = content;
    lastDocFocus = document.activeElement;
    document.getElementById('doc-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    document.querySelector('#doc-modal button[aria-label]').focus();
}
function closeDocModal(event) {
    if (event && event.target !== event.currentTarget) return;
    const modal=document.getElementById('doc-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');document.body.style.overflow='';
    lastDocFocus?.focus();
}
function showModalToast(text) {const toast=document.getElementById('copy-toast');toast.textContent=text;toast.classList.remove('opacity-0');setTimeout(()=>toast.classList.add('opacity-0'),2500);}
async function copyDocText() {
    try {await navigator.clipboard.writeText(currentDocPlainText);showModalToast('Текст скопирован');}
    catch {showModalToast('Не удалось скопировать. Скачайте файл.');}
}
function downloadDocFile() {
    const csvFile=currentDocFilename.endsWith('.csv');
    const url=URL.createObjectURL(new Blob(['\uFEFF'+currentDocPlainText],{type:csvFile?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}));
    const link=document.createElement('a');link.href=url;link.download=currentDocFilename;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    showModalToast('Файл подготовлен');
}
document.addEventListener('keydown',event=>{
    const modal=document.getElementById('doc-modal');
    if(modal.classList.contains('hidden')) return;
    if(event.key==='Escape') closeDocModal();
    if(event.key==='Tab'){
        const buttons=[...modal.querySelectorAll('button')];
        const first=buttons[0],last=buttons[buttons.length-1];
        if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
    }
});

document.querySelectorAll('[data-tier]').forEach(button => button.addEventListener('click', () => {if(proposals?.optimum){selectedTier=button.dataset.tier;renderProposal();}}));
document.querySelectorAll('[data-doc]').forEach(button => button.addEventListener('click', () => openDocModal(button.dataset.doc)));
