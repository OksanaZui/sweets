(function () {
    const STORAGE_KEY = 'sweet_moments_visit_stats_v1';

    // Словник сторінок сайту для зрозумілих підписів у статистиці
    const PAGE_NAMES = {
        'index.html': 'Головна сторінка',
        'taste.html': 'Каталог смаків',
        'decorating_cakes.html': 'Оформлення: Торти',
        'decorating_cupcakes.html': 'Оформлення: Капкейки',
        'decorating_marshmallow.html': 'Оформлення: Зефір',
        'decorating_cookies.html': 'Оформлення: Печиво'
    };

    // Визначаємо назву поточного HTML-файлу
    function getCurrentPageKey() {
        const path = window.location.pathname;
        const fileName = path.substring(path.lastIndexOf('/') + 1);
        return fileName || 'index.html';
    }

    // Створюємо початкову структуру статистики
    function createEmptyStats() {
        const pages = {};
        Object.keys(PAGE_NAMES).forEach(function (key) {
            pages[key] = 0;
        });
        return {
            totalViews: 0,
            pages: pages,
            lastVisit: ''
        };
    }

    // Зчитуємо збережені дані з localStorage
    function loadStats() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return createEmptyStats();
            const parsed = JSON.parse(raw);
            const base = createEmptyStats();
            return {
                totalViews: Number(parsed.totalViews) || 0,
                pages: Object.assign(base.pages, parsed.pages || {}),
                lastVisit: parsed.lastVisit || ''
            };
        } catch (e) {
            return createEmptyStats();
        }
    }

    // Зберігаємо оновлені дані в localStorage
    function saveStats(stats) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
        } catch (e) {
            console.warn('Не вдалося зберегти статистику в localStorage:', e);
        }
    }

    // Пошук найпопулярнішої сторінки
    function getTopPage(stats) {
        let topKey = null;
        let maxViews = 0;

        Object.keys(stats.pages).forEach(function (key) {
            if (stats.pages[key] > maxViews) {
                maxViews = stats.pages[key];
                topKey = key;
            }
        });

        if (!topKey) {
            return 'ще немає даних';
        }
        const label = PAGE_NAMES[topKey] || topKey;
        return label + ' (' + maxViews + ')';
    }

    // Додаємо стилі віджета в <head> документа
    function injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .visit_counter {
                margin-top: 28px;
                padding: 18px 22px;
                border-radius: 18px;
                background-color: rgba(255, 255, 255, 0.12);
                border: 1px solid rgba(255, 255, 255, 0.28);
                font-family: JejuMyeongjo, serif;
                color: #fff;
                max-width: 640px;
            }
            .visit_counter_title {
                margin: 0 0 12px;
                font-family: Pacifico, cursive;
                font-size: 24px;
                font-weight: 400;
                color: #fae7d9;
            }
            .visit_counter_summary {
                display: flex;
                flex-wrap: wrap;
                gap: 10px 24px;
                font-size: 18px;
                line-height: 1.45;
            }
            .visit_counter_summary span strong {
                color: #f7b7c7;
            }
            .visit_counter_actions {
                display: flex;
                flex-wrap: wrap;
                gap: 10px;
                margin-top: 14px;
            }
            .visit_counter_btn {
                padding: 8px 16px;
                border: 1px solid rgba(250, 231, 217, 0.7);
                border-radius: 20px;
                background-color: rgba(229, 142, 163, 0.35);
                color: #fff;
                font-family: JejuMyeongjo, serif;
                font-size: 15px;
                cursor: pointer;
                transition: background-color 0.25s ease;
            }
            .visit_counter_btn:hover {
                background-color: rgba(200, 100, 140, 0.85);
            }
            .visit_counter_btn--reset {
                background-color: transparent;
                border-color: rgba(255, 255, 255, 0.4);
            }
            .visit_counter_details {
                display: none;
                margin-top: 16px;
                padding-top: 14px;
                border-top: 1px solid rgba(255, 255, 255, 0.25);
            }
            .visit_counter_details.is_open {
                display: block;
            }
            .visit_counter_row {
                margin-bottom: 10px;
                font-size: 16px;
            }
            .visit_counter_row_top {
                display: flex;
                justify-content: space-between;
                gap: 12px;
                margin-bottom: 4px;
            }
            .visit_counter_bar_bg {
                width: 100%;
                height: 7px;
                border-radius: 4px;
                background-color: rgba(255, 255, 255, 0.18);
                overflow: hidden;
            }
            .visit_counter_bar_fill {
                height: 100%;
                border-radius: 4px;
                background-color: #e58ea3;
                transition: width 0.3s ease;
            }
            .visit_counter_meta {
                margin: 12px 0 0;
                font-size: 13px;
                opacity: 0.8;
            }
            @media (max-width: 600px) {
                .visit_counter {
                    margin: 24px auto 0;
                    padding: 16px;
                    text-align: left;
                }
                .visit_counter_title {
                    text-align: center;
                    font-size: 22px;
                }
                .visit_counter_summary {
                    flex-direction: column;
                    gap: 6px;
                    font-size: 16px;
                }
                .visit_counter_actions {
                    justify-content: center;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Формуємо та оновлюємо блок лічильника в DOM
    function renderWidget(container, stats, currentPageKey, isDetailsOpen) {
        const currentLabel = PAGE_NAMES[currentPageKey] || currentPageKey;
        const currentViews = stats.pages[currentPageKey] || 0;

        let rowsHtml = '';
        Object.keys(stats.pages).forEach(function (key) {
            const label = PAGE_NAMES[key] || key;
            const count = stats.pages[key] || 0;
            const percent = stats.totalViews > 0
                ? Math.round((count / stats.totalViews) * 100)
                : 0;
            const activeMark = key === currentPageKey ? ' (поточна)' : '';

            rowsHtml += `
                <div class="visit_counter_row">
                    <div class="visit_counter_row_top">
                        <span>${label}${activeMark}</span>
                        <span>${count} (${percent}%)</span>
                    </div>
                    <div class="visit_counter_bar_bg">
                        <div class="visit_counter_bar_fill" style="width: ${percent}%;"></div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = `
            <h4 class="visit_counter_title">Статистика відвідувань</h4>
            <div class="visit_counter_summary">
                <span>Усього переглядів сайту: <strong>${stats.totalViews}</strong></span>
                <span>Ця сторінка («${currentLabel}»): <strong>${currentViews}</strong></span>
                <span>Найпопулярніший розділ: <strong>${getTopPage(stats)}</strong></span>
            </div>
            <div class="visit_counter_actions">
                <button type="button" class="visit_counter_btn" id="toggleStatsBtn">
                    ${isDetailsOpen ? 'Сховати статистику по сторінках' : 'Статистика по сторінках'}
                </button>
                <button type="button" class="visit_counter_btn visit_counter_btn--reset" id="resetStatsBtn">
                    Скинути лічильник
                </button>
            </div>
            <div class="visit_counter_details ${isDetailsOpen ? 'is_open' : ''}" id="statsDetails">
                ${rowsHtml}
                <p class="visit_counter_meta">Останнє оновлення: ${stats.lastVisit || '—'}</p>
            </div>
        `;

        // Кнопка розгортання/згортання детальної таблиці
        const toggleBtn = container.querySelector('#toggleStatsBtn');
        const detailsBox = container.querySelector('#statsDetails');
        toggleBtn.addEventListener('click', function () {
            const opened = detailsBox.classList.toggle('is_open');
            toggleBtn.textContent = opened
                ? 'Сховати статистику по сторінках'
                : 'Статистика по сторінках';
        });

        // Кнопка очищення лічильника для повторної демонстрації
        const resetBtn = container.querySelector('#resetStatsBtn');
        resetBtn.addEventListener('click', function () {
            if (confirm('Скинути всю статистику переглядів сайту?')) {
                const freshStats = createEmptyStats();
                saveStats(freshStats);
                renderWidget(container, freshStats, currentPageKey, detailsBox.classList.contains('is_open'));
            }
        });
    }

    // Запуск після завантаження DOM
    document.addEventListener('DOMContentLoaded', function () {
        injectStyles();

        const currentPageKey = getCurrentPageKey();
        const stats = loadStats();

        stats.totalViews += 1;
        stats.pages[currentPageKey] = (stats.pages[currentPageKey] || 0) + 1;
        stats.lastVisit = new Date().toLocaleString('uk-UA');
        saveStats(stats);

        const target = document.querySelector('.foter_main') || document.querySelector('footer') || document.body;
        const widget = document.createElement('div');
        widget.className = 'visit_counter';
        target.appendChild(widget);

        renderWidget(widget, stats, currentPageKey, false);
    });
})();