// ADEL Solver App Logic

document.addEventListener('DOMContentLoaded', () => {
    // State Variables
    let questions = [];
    let searchTerm = '';
    let currentFilter = 'all';
    let searchLang = 'both';

    // DOM Elements
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const cardsGrid = document.getElementById('cards-grid');
    const emptyState = document.getElementById('empty-state');
    const totalQuestionsSpan = document.getElementById('total-questions');
    const resultsCountSpan = document.getElementById('results-count');

    // Filter Buttons
    const filterButtons = {
        all: document.getElementById('filter-all'),
        single: document.getElementById('filter-single'),
        multiple: document.getElementById('filter-multiple'),
        order: document.getElementById('filter-order')
    };

    // Language Toggles
    const langToggles = {
        both: document.getElementById('search-both'),
        en: document.getElementById('search-en'),
        jp: document.getElementById('search-jp')
    };

    // Initialize: Load Database
    async function init() {
        try {
            const response = await fetch('questions_db.json');
            if (!response.ok) {
                throw new Error('Database file not found');
            }
            questions = await response.json();
            
            // Set statistics
            totalQuestionsSpan.textContent = questions.length;
            
            // Initial Render
            render();
            setupEventListeners();
        } catch (error) {
            console.error('Initialization error:', error);
            cardsGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon" style="color: var(--wrong-text);">
                        <svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="12" y1="8" x2="12" y2="12"/>
                            <line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                    </div>
                    <h2>データベースのロードに失敗しました</h2>
                    <p>JSONファイルが正しい場所に配置されているか確認してください。</p>
                </div>
            `;
        }
    }

    // Helper: Highlight matching text
    function highlight(text, term) {
        if (!term || !text) return text;
        const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(${escapedTerm})`, 'gi');
        return text.toString().replace(regex, '<mark>$1</mark>');
    }

    // Event Listeners Configuration
    function setupEventListeners() {
        // Text Search input
        searchInput.addEventListener('input', (e) => {
            searchTerm = e.target.value.trim().toLowerCase();
            
            // Toggle clear button visibility
            if (searchTerm.length > 0) {
                clearSearchBtn.classList.add('visible');
            } else {
                clearSearchBtn.classList.remove('visible');
            }
            
            render();
        });

        // Clear button click
        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            searchTerm = '';
            clearSearchBtn.classList.remove('visible');
            searchInput.focus();
            render();
        });

        // Filter tabs click
        Object.keys(filterButtons).forEach(filter => {
            filterButtons[filter].addEventListener('click', () => {
                // Update active class
                Object.values(filterButtons).forEach(btn => btn.classList.remove('active'));
                filterButtons[filter].classList.add('active');
                
                currentFilter = filter;
                render();
            });
        });

        // Language toggle click
        Object.keys(langToggles).forEach(lang => {
            langToggles[lang].addEventListener('click', () => {
                // Update active class
                Object.values(langToggles).forEach(btn => btn.classList.remove('active'));
                langToggles[lang].classList.add('active');
                
                searchLang = lang;
                render();
            });
        });
    }

    // Match validation helper
    function isMatch(q) {
        if (!searchTerm) return true;

        const term = searchTerm.toLowerCase();
        
        // Define fields to check based on active language selection
        const checkEn = () => {
            const qEn = q.question_en.toLowerCase();
            const optEn = q.options.some(opt => opt.text_en.toLowerCase().includes(term));
            const fileMatch = q.filename.toLowerCase().includes(term);
            return qEn.includes(term) || optEn || fileMatch;
        };

        const checkJp = () => {
            const qJp = q.question_jp.toLowerCase();
            const optJp = q.options.some(opt => opt.text_jp.toLowerCase().includes(term));
            const fileMatch = q.filename.toLowerCase().includes(term);
            return qJp.includes(term) || optJp || fileMatch;
        };

        if (searchLang === 'en') return checkEn();
        if (searchLang === 'jp') return checkJp();
        return checkEn() || checkJp(); // Both
    }

    // Render logic
    function render() {
        // Filter by Type
        let filtered = questions;
        if (currentFilter !== 'all') {
            filtered = questions.filter(q => q.type === currentFilter);
        }

        // Filter by Search Keyword
        filtered = filtered.filter(isMatch);

        // Update count badge
        resultsCountSpan.textContent = filtered.length;

        // Reset grid
        cardsGrid.innerHTML = '';

        if (filtered.length === 0) {
            emptyState.classList.remove('hidden');
            return;
        } else {
            emptyState.classList.add('hidden');
        }

        // Render card elements
        filtered.forEach(q => {
            const card = document.createElement('article');
            card.className = 'quiz-card';
            
            // Format Badge type string
            let typeLabel = '単一選択';
            if (q.type === 'multiple') typeLabel = '複数選択';
            if (q.type === 'order') typeLabel = '順序整列';

            // Question Header Meta
            const headerHtml = `
                <div class="card-header">
                    <div class="card-meta-left">
                        <span class="q-number">Q${q.id}</span>
                        <span class="type-badge type-${q.type}">${typeLabel}</span>
                    </div>
                    <span class="filename-badge">${q.filename}</span>
                </div>
            `;

            // Question Text area with search highlights
            const qTextHtml = `
                <div class="question-container">
                    <h2 class="question-text-en">${highlight(q.question_en, searchTerm)}</h2>
                    <p class="question-text-jp">${highlight(q.question_jp, searchTerm)}</p>
                </div>
            `;

            // Options list area
            let optionsHtml = '<div class="options-list">';
            q.options.forEach(opt => {
                const isCorrect = opt.is_correct;
                const correctClass = isCorrect ? 'correct' : '';
                
                // Set custom markers for multiple, single and order choices
                let marker = opt.id;
                if (q.type === 'order') {
                    marker = `#${opt.id}`;
                } else if (q.type === 'multiple') {
                    marker = `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                             </svg>`;
                }

                optionsHtml += `
                    <div class="option-item ${correctClass}">
                        <div class="option-marker">${marker}</div>
                        <div class="option-content">
                            <span class="option-en">${highlight(opt.text_en, searchTerm)}</span>
                            <span class="option-jp">${highlight(opt.text_jp, searchTerm)}</span>
                        </div>
                    </div>
                `;
            });
            optionsHtml += '</div>';

            // Set content to card
            card.innerHTML = headerHtml + qTextHtml + optionsHtml;
            cardsGrid.appendChild(card);
        });
    }

    // Launch Application
    init();
});
