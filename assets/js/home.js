(() => {
    function setupTabs(selector) {
        const list=document.querySelector(selector);
        if(!list)return;
        const tabs=[...list.querySelectorAll('[role="tab"]')];
        function activate(tab,focus=false){
            tabs.forEach(item=>{
                const active=item===tab;
                item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1;
                document.getElementById(item.getAttribute('aria-controls')).hidden=!active;
            });
            if(focus)tab.focus();
        }
        tabs.forEach((tab,index)=>{
            tab.addEventListener('click',()=>activate(tab));
            tab.addEventListener('keydown',event=>{
                const next=event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:null;
                if(next!==null){event.preventDefault();activate(tabs[next],true);}
            });
        });
        list.hidden=false;activate(tabs[0]);
    }
    setupTabs('.partner-tabs');
    setupTabs('.review-tabs');
})();
