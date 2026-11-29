// Course cards are filtered locally so searching never resets the booking form.
document.querySelectorAll('[data-course-picker]').forEach(picker => {
    const search = picker.querySelector('[data-course-search]');
    const cards = Array.from(picker.querySelectorAll('[data-course-card]'));
    const count = picker.querySelector('[data-course-count]');
    const empty = picker.querySelector('[data-course-empty]');
    const loadMore = picker.querySelector('[data-course-load-more]');
    const selectionError = picker.querySelector('[data-course-error]');
    const pageSize = 4;
    const maxCourses = Number(picker.dataset.maxCourses);
    const selectedCount = () => cards.filter(card => card.querySelector('input').checked).length;
    let visibleCount = pageSize;

    const render = () => {
        const term = search.value.trim().toLocaleLowerCase();
        let matches = 0;
        const selectedTotal = selectedCount();

        cards.forEach((card, index) => {
            const matchesSearch = card.dataset.courseSearchText.toLocaleLowerCase().includes(term);
            const input = card.querySelector('input');
            const selected = input.checked;
            input.disabled = !selected && selectedTotal >= maxCourses;
            const inCurrentPage = index < visibleCount;
            card.classList.toggle('d-none', !selected && (term ? !matchesSearch : !inCurrentPage));
            if (matchesSearch) matches++;
        });

        const hasSelection = cards.some(card => card.querySelector('input').checked);
        count.textContent = matches === 0
            ? (hasSelection ? 'No matches; selected courses shown' : 'No matching courses')
            : `${matches} ${matches === 1 ? 'course' : 'courses'} found`;
        count.textContent += ` · ${selectedTotal}/${maxCourses} selected`;
        if (selectedTotal >= maxCourses) count.textContent += ' · Remove a course to choose another.';
        if (empty) empty.hidden = matches > 0 || hasSelection;
        if (loadMore) {
            loadMore.hidden = term.length > 0 || visibleCount >= cards.length;
            if (!loadMore.hidden) {
                const remaining = Math.min(pageSize, cards.length - visibleCount);
                loadMore.textContent = `Load ${remaining} more ${remaining === 1 ? 'course' : 'courses'}`;
            }
        }
    };

    if (loadMore) {
        loadMore.addEventListener('click', () => {
            visibleCount = Math.min(visibleCount + pageSize, cards.length);
            render();
        });
    }

    search.addEventListener('input', render);
    search.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === 'ArrowDown') {
            event.preventDefault();
            cards.find(card => !card.classList.contains('d-none'))?.querySelector('input').focus();
        }
    });
    cards.forEach(card => card.querySelector('input').addEventListener('change', () => {
        if (selectionError) selectionError.hidden = true;
        render();
    }));
    picker.closest('form')?.addEventListener('submit', event => {
        if (selectedCount() < 1 || selectedCount() > maxCourses) {
            event.preventDefault();
            if (selectionError) selectionError.hidden = false;
            cards[0]?.querySelector('input').focus();
        }
    });
    render();
});
