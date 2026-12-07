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

    // Rectangles stay accurate with Safari's fractional widths and scroll offsets.
    const position = slide => slide.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
    const lastPosition = () => Math.max(0, track.scrollWidth - track.clientWidth);
    function update() {
        index = slides.reduce((nearest, slide, n) =>
            Math.abs(position(slide) - track.scrollLeft) < Math.abs(position(slides[nearest]) - track.scrollLeft) ? n : nearest, 0);
        counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= lastPosition() - 2;
        frame = null;
    }

    function move(direction) {
        const target = direction > 0
            ? slides.find(slide => position(slide) > track.scrollLeft + 2)
            : [...slides].reverse().find(slide => position(slide) < track.scrollLeft - 2);
        if (!target) return;
        track.scrollTo({left: Math.min(lastPosition(), Math.max(0, position(target))), behavior: reducedMotion.matches ? 'auto' : 'smooth'});
    }

    // Begin decoding the next photographs before a swipe reaches them.
    function warmImages() {
        slides.forEach(slide => {
            const image = slide.querySelector('img');
            image.loading = 'eager';
            if (image.decode) image.decode().catch(() => {});
        });
    }
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                warmImages();
                observer.disconnect();
            }
        }, {rootMargin: '600px'});
        observer.observe(track);
    } else warmImages();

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
    let resizeFrame;
    window.addEventListener('resize', () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            track.scrollTo({left: Math.min(lastPosition(), position(slides[index])), behavior: 'auto'});
            update();
        });
    });
    tools.hidden = false;
    update();
})();
