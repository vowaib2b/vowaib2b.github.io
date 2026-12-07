function presetForm(role, plan) {
            const roleSelect = document.getElementById('form-role');
            const planSelect = document.getElementById('form-plan');
            if (roleSelect) roleSelect.value = role;
            if (planSelect) planSelect.value = plan;
        }

        function handleLeadSubmit(e) {
            e.preventDefault();
            const value = id => document.getElementById(id).value.trim();
            const subject = 'Демонстрация VOW.AI — ' + value('form-company');
            const body = [
                'Роль: ' + value('form-role'), 'Формат: ' + value('form-plan'),
                'Имя: ' + value('form-name'), 'Компания: ' + value('form-company'),
                'Город: ' + value('form-city'), 'Контакт: ' + value('form-contact')
            ].join('\n');
            window.location.href = 'mailto:hello@vow-ai.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
            document.getElementById('lead-form').classList.add('hidden');
            document.getElementById('form-success').classList.remove('hidden');
        }

        function resetLeadForm() {
            document.getElementById('lead-form').reset();
            document.getElementById('form-success').classList.add('hidden');
            document.getElementById('lead-form').classList.remove('hidden');
        }

        // --- 7. MOBILE MENU ---
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const mobileMenu = document.getElementById('mobile-menu');
        const burgerIcon = document.getElementById('burger-icon');
        const closeIcon = document.getElementById('close-icon');

        mobileMenuBtn.addEventListener('click', () => {
            const isHidden = mobileMenu.classList.contains('hidden');
            mobileMenuBtn.setAttribute('aria-expanded', String(isHidden));
            mobileMenu.classList.toggle('hidden', !isHidden);
            burgerIcon.classList.toggle('hidden', isHidden);
            closeIcon.classList.toggle('hidden', !isHidden);
        });

        document.querySelectorAll('.mobile-link').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
                mobileMenuBtn.setAttribute('aria-expanded', 'false');
                burgerIcon.classList.remove('hidden');
                closeIcon.classList.add('hidden');
            });
        });

        
const params = new URLSearchParams(window.location.search);
if (document.getElementById('lead-form')) {
    presetForm(params.get('role') || 'Свадебное агентство', params.get('plan') || 'Агентство / Оптимум');
}
const legacySections = {
    '#simulator': '/smeta-svadby/', '#how-it-works': '/kak-eto-rabotaet/',
    '#solutions': '/sotrudnichestvo/', '#pricing': '/sotrudnichestvo/', '#contact': '/kontakty/'
};
if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
    const target = legacySections[window.location.hash];
    if (target && !document.getElementById(window.location.hash.slice(1))) window.location.replace(target + window.location.hash);
}
