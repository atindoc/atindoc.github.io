import * as params from '@params';

const escapeHtml = (text) =>
    text.replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));

const highlight = (text, query) => {
    const escaped = escapeHtml(text);
    const terms = (query || '').trim().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return escaped;
    const pattern = terms
        .sort((a, b) => b.length - a.length)
        .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('|');
    try {
        return escaped.replace(new RegExp('(' + pattern + ')', 'ig'), '<span class="search-hit">$1</span>');
    } catch (e) {
        return escaped;
    }
};

/* 搜索页现在可以通过 Pjax 进入，<main> 会被整体替换，
 * 所以这些节点不能在脚本加载时固定住，统一在 initSearch 里重新取。 */
let resList = null;
let sInput = null;
let searchBox = null;

const formatRelativeTime = (value) => {
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) return '';

    const elapsed = Math.max(0, Date.now() - timestamp);
    const hour = 60 * 60 * 1000;
    const day = 24 * hour;
    const month = 30 * day;
    const year = 365 * day;

    if (elapsed < hour) return '刚刚';
    if (elapsed < day) return `${Math.floor(elapsed / hour)} 小时前`;
    if (elapsed < month) return `${Math.floor(elapsed / day)} 天前`;
    if (elapsed < year) return `${Math.floor(elapsed / month)} 个月前`;
    return `${Math.floor(elapsed / year)} 年前`;
};

let fuse;
let searchData = [];
let indexPromise = null;
let currentElement = null;
let firstResult = null;
let lastResult = null;

const defaultFuseOptions = {
    distance: 100,
    threshold: 0.4,
    ignoreLocation: true,
    includeScore: true,
    // 标题权重最高，正文最低：搜 "Coin" 时 Coin Change 必须排在只是在正文里
    // 模糊匹配到的文章前面。
    keys: [
        { name: 'title', weight: 0.65 },
        { name: 'tags', weight: 0.15 },
        { name: 'categories', weight: 0.05 },
        { name: 'summary', weight: 0.1 },
        { name: 'content', weight: 0.05 }
    ]
};

const buildFuseOptions = () => {
    if (!params.fuseOpts) {
        return defaultFuseOptions;
    }

    return {
        isCaseSensitive: params.fuseOpts.iscasesensitive ?? false,
        includeScore: params.fuseOpts.includescore ?? true,
        includeMatches: params.fuseOpts.includematches ?? false,
        minMatchCharLength: params.fuseOpts.minmatchcharlength ?? 1,
        shouldSort: params.fuseOpts.shouldsort ?? true,
        findAllMatches: params.fuseOpts.findallmatches ?? false,
        keys: params.fuseOpts.keys ?? defaultFuseOptions.keys,
        location: params.fuseOpts.location ?? 0,
        threshold: params.fuseOpts.threshold ?? defaultFuseOptions.threshold,
        distance: params.fuseOpts.distance ?? defaultFuseOptions.distance,
        ignoreLocation: params.fuseOpts.ignorelocation ?? defaultFuseOptions.ignoreLocation
    };
};

const debounce = (fn, delay) => {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = window.setTimeout(() => fn(...args), delay);
    };
};

const reset = () => {
    currentElement = null;
    firstResult = null;
    lastResult = null;
    resList.innerHTML = '';
    sInput.value = '';
    sInput.focus();
};

const setActiveResult = (element) => {
    document.querySelectorAll('.focus').forEach((item) => item.classList.remove('focus'));

    if (!element) {
        return;
    }

    element.focus();
    element.parentElement?.classList.add('focus');
    currentElement = element;
};

const renderResults = (results) => {
    if (!Array.isArray(results) || results.length === 0) {
        resList.innerHTML = '';
        firstResult = lastResult = currentElement = null;
        return;
    }

    const fragment = document.createDocumentFragment();

    for (const result of results) {
        const li = document.createElement('li');
        const titleEl = document.createElement('span');
        titleEl.className = 'search-result-title';
        titleEl.innerHTML = highlight(result.item.title, sInput.value);
        const editedEl = document.createElement('time');
        editedEl.className = 'search-result-edited';
        editedEl.dateTime = result.item.lastmod || '';
        editedEl.textContent = formatRelativeTime(result.item.lastmod);
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '24');
        svg.setAttribute('height', '24');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.classList.add('feather', 'feather-chevrons-right');

        svg.innerHTML = '<polyline points="13 17 18 12 13 7"></polyline><polyline points="6 17 11 12 6 7"></polyline>';

        const link = document.createElement('a');
        link.className = 'entry-link';
        const hitQuery = (sInput.value || '').trim();
        link.href = result.item.permalink + (hitQuery ? (result.item.permalink.includes('?') ? '&' : '?') + 'highlight=' + encodeURIComponent(hitQuery) : '');
        link.setAttribute('aria-label', result.item.title);

        li.appendChild(titleEl);
        if (editedEl.textContent) li.appendChild(editedEl);
        li.appendChild(svg);
        li.appendChild(link);
        fragment.appendChild(li);
    }

    resList.innerHTML = '';
    resList.appendChild(fragment);
    firstResult = resList.firstElementChild;
    lastResult = resList.lastElementChild;
};

const normalizeText = (value) =>
    String(value ?? '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();

const itemHaystack = (item) => {
    const parts = [item.title, item.summary, item.content, item.permalink];
    for (const key of ['tags', 'categories']) {
        const value = item[key];
        if (Array.isArray(value)) parts.push(value.join(' '));
        else if (value) parts.push(value);
    }
    return normalizeText(parts.filter(Boolean).join(' '));
};

const timeOf = (item) => {
    const time = new Date(item.lastmod || 0).getTime();
    return Number.isFinite(time) ? time : 0;
};

const dedupeResults = (results) => {
    const byPage = new Map();
    for (const result of results) {
        const key = result.item.permalink || result.item.title;
        const previous = byPage.get(key);
        if (!previous || (result.score ?? 1) < (previous.score ?? 1)) {
            byPage.set(key, result);
        }
    }
    return [...byPage.values()];
};

const countOccurrences = (haystack, term) => {
    if (!term) return 0;
    let count = 0;
    let position = haystack.indexOf(term);
    while (position !== -1) {
        count += 1;
        position = haystack.indexOf(term, position + term.length);
    }
    return count;
};

/*
 * 主检索走“字面包含”，和 Hexo/Butterfly 的 local-search 一样：
 * 先数命中了几个关键词，再比命中次数。这样搜 Coin 时只有真正出现
 * Coin 的文章会进来，Coin Change 也不会被正文里的零散相似词挤下去。
 */
const searchBySubstring = (items, terms) => {
    const results = [];

    for (const item of items) {
        const title = normalizeText(item.title);
        const haystack = itemHaystack(item);
        let included = 0;
        let hits = 0;
        let titleHits = 0;
        let titlePos = -1;

        for (const term of terms) {
            const inTitle = countOccurrences(title, term);
            const inAll = countOccurrences(haystack, term);
            if (inAll > 0) included += 1;
            hits += inAll;
            titleHits += inTitle;
            if (inTitle > 0) {
                const pos = title.indexOf(term);
                if (titlePos === -1 || pos < titlePos) titlePos = pos;
            }
        }

        if (included > 0) {
            results.push({ item, included, hits, titleHits, titlePos });
        }
    }

    return results;
};

const compareSubstring = (a, b) => {
    if (a.included !== b.included) return b.included - a.included;
    if ((a.titleHits > 0) !== (b.titleHits > 0)) return a.titleHits > 0 ? -1 : 1;
    if (a.titleHits !== b.titleHits) return b.titleHits - a.titleHits;
    if (a.hits !== b.hits) return b.hits - a.hits;
    if (a.titlePos !== b.titlePos) {
        if (a.titlePos === -1) return 1;
        if (b.titlePos === -1) return -1;
        return a.titlePos - b.titlePos;
    }
    return timeOf(b.item) - timeOf(a.item);
};

/*
 * 拼音/拼写错误（比如 Chnge）用 Fuse 兜底；Fuse 只判断“像不像”，
 * 所以最后仍然由标题命中数和相关度决定顺序，日期只做同分兜底。
 */
const compareFuzzy = (query) => {
    const terms = normalizeText(query).split(' ').filter(Boolean);
    const titleMatches = (item) => {
        const title = normalizeText(item.title);
        return terms.length > 0 && terms.every((term) => title.includes(term));
    };

    return (a, b) => {
        const aTitle = titleMatches(a.item);
        const bTitle = titleMatches(b.item);
        if (aTitle !== bTitle) return aTitle ? -1 : 1;

        const aScore = Number.isFinite(a.score) ? a.score : 1;
        const bScore = Number.isFinite(b.score) ? b.score : 1;
        if (aScore !== bScore) return aScore - bScore;

        return timeOf(b.item) - timeOf(a.item);
    };
};

const fuzzySearch = (query, terms) => {
    if (!fuse) return [];

    // 多词查询按词分别检索再合并，避免 Fuse 把 "Coin 322" 当成一个整体匹配不到。
    let results = fuse.search(query);
    if (terms.length > 1) {
        for (const term of terms) {
            results = results.concat(fuse.search(term));
        }
    }
    return dedupeResults(results).sort(compareFuzzy(query));
};

const performSearch = () => {
    const query = sInput.value.trim();
    if (!query) {
        renderResults([]);
        return;
    }

    const terms = normalizeText(query).split(/[\s-]+/).filter(Boolean);
    if (terms.length === 0) {
        renderResults([]);
        return;
    }

    let ranked = searchBySubstring(searchData, terms);

    if (ranked.length > 0) {
        // 有结果命中全部关键词时只显示这些，避免 "coin change" 带出一堆只含 change 的文章。
        const full = ranked.filter((result) => result.included === terms.length);
        ranked = (full.length > 0 ? full : ranked).sort(compareSubstring);
    } else {
        ranked = fuzzySearch(query, terms);
    }

    const limit = Number(params.fuseOpts?.limit) || 50;
    renderResults(ranked.slice(0, limit));
};

const bindSearchEvents = () => {
    if (!sInput || sInput.dataset.searchBound === '1') {
        return;
    }
    sInput.dataset.searchBound = '1';

    sInput.addEventListener('input', debounce(performSearch, 150));
    sInput.addEventListener('search', () => {
        if (!sInput.value) {
            reset();
        }
    });
};

const loadIndex = () => {
    if (!indexPromise) {
        indexPromise = fetch('../index.json')
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`Search index load failed: ${response.status}`);
                }
                return response.json();
            })
            .catch((error) => {
                // 失败后允许下次进入搜索页重试
                indexPromise = null;
                throw error;
            });
    }
    return indexPromise;
};

const initSearch = async () => {
    resList = document.getElementById('searchResults');
    sInput = document.getElementById('searchInput');
    searchBox = document.getElementById('searchbox');
    if (!sInput || !resList) {
        return;
    }

    bindSearchEvents();
    sInput.disabled = false;
    sInput.focus();

    if (fuse) {
        return;
    }

    try {
        const data = await loadIndex();
        if (Array.isArray(data)) {
            searchData = data;
        }
        if (data && !fuse) {
            fuse = new Fuse(data, buildFuseOptions());
        }
        if (sInput && sInput.value.trim()) {
            performSearch();
        }
    } catch (error) {
        console.error(error);
    }
};

/* Pjax 换页后重新取节点并初始化；首次整页加载则直接初始化。
 * 搜索不依赖图片/外链等资源，DOM 就绪就启动，不挂在 window load 上。 */
window.__pjaxHooks = window.__pjaxHooks || [];
window.__pjaxHooks.push(initSearch);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSearch, { once: true });
} else {
    initSearch();
}

document.addEventListener('keydown', (event) => {
    const { key } = event;
    const active = document.activeElement;
    const isInSearchBox = searchBox?.contains(active);

    if (key === 'Escape') {
        reset();
        return;
    }

    if (!firstResult || !isInSearchBox) {
        return;
    }

    if (key === 'ArrowDown') {
        event.preventDefault();

        if (active === sInput) {
            setActiveResult(firstResult.querySelector('.entry-link'));
        } else if (active?.parentElement !== lastResult) {
            setActiveResult(active?.parentElement?.nextElementSibling?.querySelector('.entry-link'));
        }
    } else if (key === 'ArrowUp') {
        event.preventDefault();

        if (active?.parentElement === firstResult) {
            setActiveResult(sInput);
        } else if (active !== sInput) {
            setActiveResult(active?.parentElement?.previousElementSibling?.querySelector('.entry-link'));
        }
    } else if (key === 'ArrowRight') {
        if (active?.matches?.('.entry-link')) {
            active.click();
        }
    }
});
