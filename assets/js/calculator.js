// Conventional form calculator. Uses the same catalogue, calendar and exports as the chat.
(() => {
    const form=document.getElementById('manual-brief');
    const byId=id=>document.getElementById(id);
    const query=new URLSearchParams(location.search);
    if(cityLabels[query.get('city')])byId('brief-city').value=query.get('city');
    byId('brief-date').min=calendarToday();
    if(isCalendarDate(query.get('date'))&&query.get('date')>=calendarToday())byId('brief-date').value=query.get('date');
    let timer;
    function updateRange() {const range=byId('brief-guests');range.style.setProperty('--range-fill',((Number(range.value)-Number(range.min))/(Number(range.max)-Number(range.min))*100)+'%');byId('guests-display').textContent=range.value;}
    function calculate() {
        if(!form.checkValidity())return;
        Object.assign(chatState,{
            city:byId('brief-city').value,guests:Number(byId('brief-guests').value),
            targetBudget:Number(byId('brief-budget').value),style:byId('brief-style').value,
            format:byId('brief-format').value,date:byId('brief-date').value
        });
        byId('guests-display').textContent=chatState.guests;
        proposals=recommendWedding(chatState);selectedTier='optimum';
        document.querySelectorAll('[data-manual-budget]').forEach(button=>button.setAttribute('aria-pressed',String(Number(button.dataset.manualBudget)===chatState.targetBudget)));
        if(!proposals.optimum){
            result.hidden=true;placeholder.hidden=false;
            placeholder.querySelector('h2').textContent='Попробуйте другую дату';
            placeholder.querySelector('p').textContent='Для полного состава не хватает свободных вариантов: '+proposals.unavailable.join(', ')+'.';
            byId('manual-status').textContent='Измените дату, стиль или формат площадки.';
            return;
        }
        byId('manual-status').textContent='';
        renderProposal();placeholder.hidden=true;result.hidden=false;
    }
    form.addEventListener('submit',event=>{event.preventDefault();clearTimeout(timer);calculate();});
    form.addEventListener('input',()=>{
        updateRange();
        clearTimeout(timer);
        if(!form.checkValidity()){byId('manual-status').textContent='Проверьте бюджет и дату.';result.hidden=true;return;}
        timer=setTimeout(calculate,180);
    });
    form.addEventListener('change',()=>{clearTimeout(timer);calculate();});
    document.querySelectorAll('[data-manual-budget]').forEach(button=>button.addEventListener('click',()=>{byId('brief-budget').value=button.dataset.manualBudget;calculate();}));
    updateRange();calculate();
})();
