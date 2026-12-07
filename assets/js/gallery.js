(() => {
    const track = document.getElementById('wedding-gallery');
    if (!track) return;

    const slides = [...track.querySelectorAll('.gallery-slide')];
    const tools = document.querySelector('.gallery-tools');
    const previous = tools.querySelector('.gallery-prev');
    const next = tools.querySelector('.gallery-next');
    const counter = tools.querySelector('.gallery-counter');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let frame = null;

    function update() {
        index = slides.reduce((nearest, slide, position) =>
            Math.abs(slide.offsetLeft - track.scrollLeft) < Math.abs(slides[nearest].offsetLeft - track.scrollLeft) ? position : nearest, 0);
        counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
        previous.disabled = index === 0;
        next.disabled = index === slides.length - 1;
        frame = null;
    }

    function move(direction) {
        const target = Math.max(0, Math.min(slides.length - 1, index + direction));
        track.scrollTo({left: slides[target].offsetLeft, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    }

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', () => {
        if (frame === null) frame = requestAnimationFrame(update);
    }, {passive: true});
    track.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
        }
    });
    window.addEventListener('resize', update);
    tools.hidden = false;
    update();
})();
