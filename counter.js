(function () {
    const STORAGE_KEY = 'sweet_moments_visit_stats_v1';

    // Словник сторінок сайту для зрозумілих підписів
    const PAGE_NAMES = {
        'index.html': 'Головна сторінка',
        'taste.html': 'Каталог смаків',
        'decorating_cakes.html': 'Оформлення: Торти',
        'decorating_cupcakes.html': 'Оформлення: Капкейки',
        'decorating_marshmallow.html': 'Оформлення: Зефір',
        'decorating_cookies.html': 'Оформлення: Печиво'
    };

    // Граф навігації сайту у вигляді списків суміжності (6 вершин, 27 дуг)
    const SITE_GRAPH = {
        'index.html': ['taste.html', 'decorating_cakes.html'],
        'taste.html': ['index.html', 'decorating_cakes.html', 'decorating_cupcakes.html', 'decorating_marshmallow.html', 'decorating_cookies.html'],
        'decorating_cakes.html': ['index.html', 'taste.html', 'decorating_cupcakes.html', 'decorating_marshmallow.html', 'decorating_cookies.html'],
        'decorating_cupcakes.html': ['index.html', 'taste.html', 'decorating_cakes.html', 'decorating_marshmallow.html', 'decorating_cookies.html'],
        'decorating_marshmallow.html': ['index.html', 'taste.html', 'decorating_cakes.html', 'decorating_cupcakes.html', 'decorating_cookies.html'],
        'decorating_cookies.html': ['index.html', 'taste.html', 'decorating_cakes.html', 'decorating_cupcakes.html', 'decorating_marshmallow.html']
    };

    // Позначення вершин v1..v6 відповідно до математичної моделі
    const VERTEX_IDS = {
        'index.html': 'v1',
        'taste.html': 'v2',
        'decorating_cakes.html': 'v3',
        'decorating_cupcakes.html': 'v4',
        'decorating_marshmallow.html': 'v5',
        'decorating_cookies.html': 'v6'
    };

    // Визначаємо назву поточного HTML-файлу
    function getCurrentPageKey() {
        const path = window.location.pathname;
        const fileName = path.substring(path.lastIndexOf('/') + 1);
        return PAGE_NAMES[fileName] ? fileName : 'index.html';
    }

    // Початкова структура статистики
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

    // Зчитування даних із localStorage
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

    // Збереження даних у localStorage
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

    // Алгоритм пошуку в ширину (BFS) для аналізу графа навігації від поточної сторінки
    function bfsNavigationAnalysis(startKey) {
        const start = SITE_GRAPH[startKey] ? startKey : 'index.html';
        const visited = new Set([start]);
        const distances = {};
        const parents = {};
        const queue = [start];

        distances[start] = 0;
        parents[start] = null;

        while (queue.length > 0) {
            const current = queue.shift();
            const neighbors = SITE_GRAPH[current] || [];

            for (let i = 0; i < neighbors.length; i++) {
                const next = neighbors[i];
                if (!visited.has(next)) {
                    visited.add(next);
                    distances[next] = distances[current] + 1;
                    parents[next] = current;
                    queue.push(next);
                }
            }
        }

        const totalVertices = Object.keys(SITE_GRAPH).length;
        let maxDistance = 0;
        const routes = [];

        Object.keys(SITE_GRAPH).forEach(function (target) {
            if (target === start) return;

            const dist = distances[target];
            if (dist !== undefined && dist > maxDistance) {
                maxDistance = dist;
            }

            // Відновлення найкоротшого маршруту за масивом попередників
            const path = [];
            let node = target;
            while (node !== null && node !== undefined) {
                path.unshift(VERTEX_IDS[node] || node);
                node = parents[node];
            }

            routes.push({
                key: target,
                vertex: VERTEX_IDS[target] || target,
                label: PAGE_NAMES[target] || target,
                distance: dist !== undefined ? dist : '∞',
                pathText: dist !== undefined ? path.join(' → ') : 'недосяжна'
            });
        });

        return {
            startVertex: VERTEX_IDS[start] || start,
            reachableCount: visited.size,
            totalVertices: totalVertices,
            maxDistance: maxDistance,
            outDegree: (SITE_GRAPH[start] || []).length,
            routes: routes
        };
    }

    // Рекурсивний алгоритм пошуку в глибину (DFS) для аналізу дерева DOM сторінки
    function dfsDomAnalysis(rootNode) {
        const metrics = {
            nodeCount: 0,
            maxDepth: 0,
            internalLinks: 0,
            totalImages: 0,
            imagesWithoutAlt: 0
        };

        function traverse(node, depth) {
            // Пропускаємо сам віджет лічильника, щоб не спотворювати метрики сторінки
            if (node.classList && node.classList.contains('visit_counter')) {
                return;
            }

            metrics.nodeCount += 1;
            if (depth > metrics.maxDepth) {
                metrics.maxDepth = depth;
            }

            const tag = node.tagName;
            if (tag === 'A') {
                const href = (node.getAttribute('href') || '').trim();
                const isExternal = href.startsWith('http://') || href.startsWith('https://') || href.startsWith('tel:') || href.startsWith('mailto:');
                if (href && !isExternal) {
                    metrics.internalLinks += 1;
                }
            } else if (tag === 'IMG') {
                metrics.totalImages += 1;
                const alt = node.getAttribute('alt');
                if (!alt || alt.trim() === '') {
                    metrics.imagesWithoutAlt += 1;
                }
            }

            const children = node.children;
            for (let i = 0; i < children.length; i++) {
                traverse(children[i], depth + 1);
            }
        }

        traverse(rootNode, 0);
        return metrics;
    }

    // Підключення адаптивних стилів віджета в <head>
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
                max-width: 680px;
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
            .visit_counter_summary span strong,
            .visit_counter_graph_metrics strong {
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
            .visit_counter_subtitle {
                margin: 0 0 10px;
                font-size: 17px;
                font-weight: 700;
                color: #fae7d9;
            }
            .visit_counter_subtitle--dom {
                margin-top: 16px;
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
            .visit_counter_graph_metrics {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 6px 18px;
                font-size: 15px;
                line-height: 1.45;
                margin-bottom: 10px;
            }
            .visit_counter_route_list {
                list-style: none;
                padding: 0;
                margin: 6px 0 0;
                font-size: 15px;
            }
            .visit_counter_route_list li {
                display: flex;
                justify-content: space-between;
                gap: 10px;
                padding: 4px 0;
                border-bottom: 1px dashed rgba(255, 255, 255, 0.15);
            }
            .visit_counter_route_path {
                color: #fae7d9;
                white-space: nowrap;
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
                .visit_counter_graph_metrics {
                    grid-template-columns: 1fr;
                }
                .visit_counter_route_list li {
                    flex-direction: column;
                    gap: 2px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Формування та оновлення віджета в DOM
    function renderWidget(container, stats, currentPageKey, bfsData, domData, state) {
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

        let routesHtml = '';
        bfsData.routes.forEach(function (item) {
            const clickWord = item.distance === 1 ? 'клік' : 'кліки';
            routesHtml += `
                <li>
                    <span>${item.vertex}: ${item.label}</span>
                    <span class="visit_counter_route_path">${item.distance} ${clickWord} (${item.pathText})</span>
                </li>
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
                    ${state.statsOpen ? 'Сховати статистику' : 'Статистика по сторінках'}
                </button>
                <button type="button" class="visit_counter_btn" id="toggleGraphBtn">
                    ${state.graphOpen ? 'Сховати аналіз структури' : 'Аналіз структури (Граф / DOM)'}
                </button>
                <button type="button" class="visit_counter_btn visit_counter_btn--reset" id="resetStatsBtn">
                    Скинути лічильник
                </button>
            </div>

            <div class="visit_counter_details ${state.statsOpen ? 'is_open' : ''}" id="statsDetails">
                ${rowsHtml}
                <p class="visit_counter_meta">Останнє оновлення: ${stats.lastVisit || '—'}</p>
            </div>

            <div class="visit_counter_details ${state.graphOpen ? 'is_open' : ''}" id="graphDetails">
                <p class="visit_counter_subtitle">Граф навігації (обхід BFS від ${bfsData.startVertex}):</p>
                <div class="visit_counter_graph_metrics">
                    <span>Досяжність вершин: <strong>${bfsData.reachableCount} / ${bfsData.totalVertices}</strong></span>
                    <span>Напівстепінь виходу d⁺(${bfsData.startVertex}): <strong>${bfsData.outDegree}</strong></span>
                    <span>Макс. відстань (ексцентриситет): <strong>${bfsData.maxDistance}</strong></span>
                    <span>Статус графа: <strong>${bfsData.reachableCount === bfsData.totalVertices ? 'зв’язний' : 'незв’язний'}</strong></span>
                </div>
                <ul class="visit_counter_route_list">
                    ${routesHtml}
                </ul>

                <p class="visit_counter_subtitle visit_counter_subtitle--dom">Дерево DOM поточної сторінки (обхід DFS):</p>
                <div class="visit_counter_graph_metrics">
                    <span>Усього HTML-вузлів: <strong>${domData.nodeCount}</strong></span>
                    <span>Макс. глибина вкладеності: <strong>${domData.maxDepth}</strong></span>
                    <span>Внутрішніх посилань: <strong>${domData.internalLinks}</strong></span>
                    <span>Зображень (без alt): <strong>${domData.totalImages} (${domData.imagesWithoutAlt})</strong></span>
                </div>
            </div>
        `;

        // Перемикання панелі статистики відвідувань
        const toggleStatsBtn = container.querySelector('#toggleStatsBtn');
        const statsBox = container.querySelector('#statsDetails');
        toggleStatsBtn.addEventListener('click', function () {
            state.statsOpen = statsBox.classList.toggle('is_open');
            toggleStatsBtn.textContent = state.statsOpen
                ? 'Сховати статистику'
                : 'Статистика по сторінках';
        });

        // Перемикання панелі аналізу графа (BFS) та дерева DOM (DFS)
        const toggleGraphBtn = container.querySelector('#toggleGraphBtn');
        const graphBox = container.querySelector('#graphDetails');
        toggleGraphBtn.addEventListener('click', function () {
            state.graphOpen = graphBox.classList.toggle('is_open');
            toggleGraphBtn.textContent = state.graphOpen
                ? 'Сховати аналіз структури'
                : 'Аналіз структури (Граф / DOM)';
        });

        // Очищення лічильника відвідувань
        const resetBtn = container.querySelector('#resetStatsBtn');
        resetBtn.addEventListener('click', function () {
            if (confirm('Скинути всю статистику переглядів сайту?')) {
                const freshStats = createEmptyStats();
                saveStats(freshStats);
                renderWidget(container, freshStats, currentPageKey, bfsData, domData, state);
            }
        });
    }

    // Ініціалізація після завантаження DOM
    document.addEventListener('DOMContentLoaded', function () {
        injectStyles();

        const currentPageKey = getCurrentPageKey();
        const stats = loadStats();

        stats.totalViews += 1;
        stats.pages[currentPageKey] = (stats.pages[currentPageKey] || 0) + 1;
        stats.lastVisit = new Date().toLocaleString('uk-UA');
        saveStats(stats);

        // Виконуємо реальний аналіз графа (BFS) і дерева DOM (DFS)
        const bfsData = bfsNavigationAnalysis(currentPageKey);
        const domData = dfsDomAnalysis(document.documentElement);

        const target = document.querySelector('.foter_main') || document.querySelector('footer') || document.body;
        const widget = document.createElement('div');
        widget.className = 'visit_counter';
        target.appendChild(widget);

        const state = { statsOpen: false, graphOpen: false };
        renderWidget(widget, stats, currentPageKey, bfsData, domData, state);
    });
})();