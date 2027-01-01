// Runs before the page is drawn, so the saved theme never flashes the wrong colours.
document.documentElement.dataset.theme = localStorage.getItem('theme') === 'cream' ? 'cream' : 'green'
