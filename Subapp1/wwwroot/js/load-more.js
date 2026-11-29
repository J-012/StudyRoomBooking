// Progressive disclosure for room and building lists.
document.querySelectorAll('[data-load-more]').forEach(list => {
    const groups = Array.from(list.querySelectorAll('[data-load-more-group]'));
    const paginatesGroups = list.hasAttribute('data-load-more-groups');
    const items = paginatesGroups ? groups : Array.from(list.querySelectorAll('[data-load-more-item]'));
    const pageSize = Number.parseInt(list.dataset.loadMoreSize, 10);
    const controls = Array.from(list.parentElement.children)
        .find(child => child.matches('[data-load-more-controls]'));
    const button = controls?.querySelector('[data-load-more-button]');
    const showLessButton = controls?.querySelector('[data-load-less-button]');
    const count = controls?.querySelector('[data-load-more-count]');
    const label = list.dataset.loadMoreLabel || 'items';
    let visibleCount = pageSize;

    if (!button || !Number.isInteger(pageSize) || pageSize < 1) return;

    const render = () => {
        if (paginatesGroups) {
            items.forEach((group, index) => group.classList.toggle('d-none', index >= visibleCount));
        } else {
            items.forEach((item, index) => item.classList.toggle('d-none', index >= visibleCount));
            groups.forEach(group => {
                const groupItems = Array.from(group.querySelectorAll('[data-load-more-item]'));
                group.classList.toggle('d-none', groupItems.every(item => item.classList.contains('d-none')));
            });
        }
        if (count) count.textContent = `Showing ${Math.min(visibleCount, items.length)} of ${items.length} ${label}`;
        if (controls && showLessButton) {
            button.hidden = visibleCount >= items.length;
            showLessButton.hidden = visibleCount <= pageSize;
            controls.hidden = button.hidden && showLessButton.hidden;
        } else if (controls) {
            controls.hidden = visibleCount >= items.length;
        }
    };

    button.addEventListener('click', () => {
        visibleCount = Math.min(visibleCount + pageSize, items.length);
        render();
    });
    showLessButton?.addEventListener('click', () => {
        visibleCount = pageSize;
        render();
    });

    render();
});
