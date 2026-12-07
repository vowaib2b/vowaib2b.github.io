(() => {
    const byId=id=>document.getElementById(id);
    const params=new URLSearchParams(location.search);
    const today=calendarToday();
    const categories={venue:'Площадки',catering:'Кейтеринг',host:'Ведущие',photo:'Фото и видео',decor:'Декор и флористика'};
    const state={city:params.get('city')==='all'||cityLabels[params.get('city')]?params.get('city'):'msk',category:categories[params.get('category')]?params.get('category'):'all',vendor:params.get('vendor')||'all',date:isCalendarDate(params.get('date'))?params.get('date'):today,view:params.get('view')==='week'?'week':'month',freeOnly:false,selected:null};
    let anchor=state.date,visibleDates=[];
    const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const format=(date,options)=>new Date(date+'T12:00:00Z').toLocaleDateString('ru-RU',{timeZone:'UTC',...options});
    const fullDate=date=>format(date,{day:'numeric',month:'long',year:'numeric'});
    const statusText=status=>status==='free'?'Свободно':'Забронировано';
    function allContractors(){return(state.city==='all'?Object.keys(cityLabels):[state.city]).flatMap(city=>Object.entries(weddingCatalogue(city)).flatMap(([key,items])=>items.map(item=>({...item,key}))));}
    function categoryRows(){return allContractors().filter(item=>state.category==='all'||item.key===state.category);}
    function records(){return categoryRows().filter(item=>state.vendor==='all'||item.id===state.vendor);}
    function onDate(items,date){return items.filter(item=>!state.freeOnly||contractorAvailability(item.id,date)==='free');}
    function updateVendors(){
        const items=categoryRows();if(!items.some(item=>item.id===state.vendor))state.vendor='all';
        byId('calendar-vendor').replaceChildren(new Option('Все подрядчики','all'));
        for(const [key,label]of Object.entries(categories)){
            const group=document.createElement('optgroup');group.label=label;
            items.filter(item=>item.key===key).forEach(item=>group.append(new Option(item.name+(state.city==='all'&&item.key==='venue'?' · '+cityLabels[item.city]:''),item.id)));
            if(group.children.length)byId('calendar-vendor').append(group);
        }
        byId('calendar-vendor').value=state.vendor;
    }
    function gridDates(){
        if(state.view==='week')return calendarDates(anchor,'week');
        const month=calendarDates(anchor,'month');
        const start=calendarDates(month[0],'week')[0];
        const offset=Math.round((Date.parse(month[0])-Date.parse(start))/86400000);
        const count=Math.ceil((offset+month.length)/7)*7;
        return Array.from({length:count},(_,index)=>shiftCalendarDate(start,index));
    }
    function periodLabel(){
        const dates=calendarDates(anchor,state.view);
        if(state.view==='month'){const label=format(anchor,{month:'long',year:'numeric'}).replace(' г.','');return label.charAt(0).toUpperCase()+label.slice(1);}
        return format(dates[0],{day:'numeric',month:'short'})+' — '+format(dates.at(-1),{day:'numeric',month:'short',year:'numeric'}).replace(' г.','');
    }
    function updateAgenda(items){
        const free=items.filter(item=>contractorAvailability(item.id,state.date)==='free').length;
        const chosen=items.find(item=>item.id===state.selected);
        byId('calendar-selection-title').textContent=fullDate(state.date);
        byId('calendar-counts').textContent=`Свободны ${free} · забронированы ${items.length-free}`;
        byId('calendar-selection-detail').textContent=chosen?`${chosen.name} · ${statusText(contractorAvailability(chosen.id,state.date))}`:'';
        const rows=onDate(items,state.date);
        byId('calendar-day-list').innerHTML=rows.map(item=>{
            const status=contractorAvailability(item.id,state.date);
            return `<button type="button" class="agenda-contractor ${item.id===state.selected?'is-selected':''}" data-vendor="${item.id}" data-date="${state.date}" aria-pressed="${item.id===state.selected}"><span class="agenda-name">${escape(item.name)}</span><span class="agenda-meta">${categories[item.key]} · ${cityLabels[item.city]}</span><span class="agenda-status ${status}">${status==='free'?'✓':'—'} ${statusText(status)}</span></button>`;
        }).join('');
        byId('calendar-empty').hidden=rows.length!==0;
        const link=byId('calendar-match');
        link.hidden=state.date<today||(state.city==='all'&&!chosen);
        link.href='/ai-podbor/?'+new URLSearchParams({city:chosen?.city||state.city,date:state.date});
    }
    function render(){
        const items=records();
        if(!items.some(item=>item.id===state.selected))state.selected=null;
        visibleDates=gridDates();
        byId('calendar-date').value=state.date;byId('calendar-period').textContent=periodLabel();
        document.querySelectorAll('[data-calendar-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.calendarView===state.view)));
        byId('contractor-calendar').classList.toggle('week-view',state.view==='week');
        let html='';
        for(let index=0;index<visibleDates.length;index+=7){
            html+='<tr>'+visibleDates.slice(index,index+7).map(date=>{
                const available=items.filter(item=>contractorAvailability(item.id,date)==='free');
                const booked=items.filter(item=>contractorAvailability(item.id,date)==='booked');
                const filtered=onDate(items,date);
                // Show both statuses in the preview, then reveal all contractors in the day agenda.
                const mixed=state.freeOnly?available:[available[0],booked[0],...filtered].filter(Boolean);
                const preview=[...new Map(mixed.map(item=>[item.id,item])).values()].slice(0,state.view==='week'?6:3);
                const entries=preview.map(item=>{
                    const status=contractorAvailability(item.id,date);
                    return `<button type="button" class="month-event ${status}" tabindex="-1" data-vendor="${item.id}" data-date="${date}" title="${escape(item.name+' · '+statusText(status))}"><span aria-hidden="true">${status==='free'?'✓':'—'}</span><span class="month-event-label">${escape(item.name.replace(' · '+cityLabels[item.city],''))}</span></button>`;
                }).join('');
                const more=filtered.length-preview.length;
                return `<td class="month-day ${date.slice(0,7)!==anchor.slice(0,7)&&state.view==='month'?'outside-month':''} ${date===state.date?'selected-day':''} ${date===today?'today-day':''}"><button type="button" class="month-date" data-date="${date}" data-select-date="true" tabindex="${date===state.date?'0':'-1'}" aria-pressed="${date===state.date}" aria-label="${escape(fullDate(date))}, свободны ${available.length}, забронированы ${booked.length}">${Number(date.slice(8))}</button><div class="month-status-counts"><span class="free">✓ ${available.length}</span>${!state.freeOnly?`<span class="booked">— ${booked.length}</span>`:''}</div><div class="month-events">${entries}${more>0?`<button type="button" class="month-more" tabindex="-1" data-date="${date}">ещё ${more}</button>`:''}</div></td>`;
            }).join('')+'</tr>';
        }
        byId('calendar-table-body').innerHTML=html;
        updateAgenda(items);
        const query=new URLSearchParams({city:state.city,date:state.date});
        if(state.category!=='all')query.set('category',state.category);
        if(state.vendor!=='all')query.set('vendor',state.vendor);
        if(state.view==='week')query.set('view','week');
        history.replaceState(null,'','?'+query.toString());
    }
    function selectDate(date,vendor,scroll=true){
        state.date=date;if(vendor)state.selected=vendor;
        if(state.view==='month'&&date.slice(0,7)!==anchor.slice(0,7))anchor=date;
        render();
        if(scroll&&window.matchMedia('(max-width: 767px)').matches)byId('calendar-selection').scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
    byId('calendar-city').value=state.city;byId('calendar-category').value=state.category;
    byId('calendar-city').addEventListener('change',event=>{state.city=event.target.value;state.vendor='all';state.selected=null;updateVendors();render();});
    byId('calendar-category').addEventListener('change',event=>{state.category=event.target.value;state.vendor='all';state.selected=null;updateVendors();render();});
    byId('calendar-vendor').addEventListener('change',event=>{state.vendor=event.target.value;state.selected=state.vendor==='all'?null:state.vendor;render();});
    byId('calendar-free-only').addEventListener('change',event=>{state.freeOnly=event.target.checked;render();});
    byId('calendar-date').addEventListener('change',event=>{if(isCalendarDate(event.target.value)){state.date=anchor=event.target.value;render();}else event.target.value=state.date;});
    function navigate(direction){state.date=anchor=state.view==='month'?shiftCalendarMonth(state.date,direction):shiftCalendarDate(state.date,7*direction);render();}
    byId('calendar-prev').addEventListener('click',()=>navigate(-1));byId('calendar-next').addEventListener('click',()=>navigate(1));
    byId('calendar-today').addEventListener('click',()=>{state.date=anchor=today;render();});
    document.querySelectorAll('[data-calendar-view]').forEach(button=>button.addEventListener('click',()=>{state.view=button.dataset.calendarView;anchor=state.date;render();}));
    byId('contractor-calendar').addEventListener('click',event=>{const button=event.target.closest('button[data-date]');if(button)selectDate(button.dataset.date,button.dataset.vendor);});
    byId('calendar-day-list').addEventListener('click',event=>{const button=event.target.closest('[data-vendor]');if(button)selectDate(state.date,button.dataset.vendor,false);});
    byId('contractor-calendar').addEventListener('keydown',event=>{
        const button=event.target.closest('.month-date');if(!button)return;
        const shifts={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
        if(shifts[event.key]===undefined)return;
        event.preventDefault();const date=shiftCalendarDate(button.dataset.date,shifts[event.key]);
        state.date=date;if(!visibleDates.includes(date)||(state.view==='month'&&date.slice(0,7)!==anchor.slice(0,7)))anchor=date;
        render();byId('contractor-calendar').querySelector(`.month-date[data-date="${date}"]`)?.focus({preventScroll:true});
    });
    updateVendors();if(state.vendor!=='all')state.selected=state.vendor;render();
})();
