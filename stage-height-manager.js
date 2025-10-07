/* === STAGE HEIGHT MANAGER MODULE === */
(function() {
    'use strict';
    
    const STORAGE_KEY = 'zerro.stage.baseHeight';
    const DEFAULT_HEIGHT = 1500;
    const PRESETS = [1500, 2000, 2500, 3000, 4000, 5000];
    
    let currentBaseHeight = DEFAULT_HEIGHT;
    
    // Инициализация при загрузке
    function init() {
        // Загружаем сохраненную высоту
        loadSavedHeight();
        
        // Добавляем кнопку в топбар
        addToolbarButton();
        
        // Создаем модальное окно
        createModal();
        
        // Применяем сохраненную высоту к сцене
        applySavedHeight();
    }
    
    // Загрузка сохраненной высоты
    function loadSavedHeight() {
        try {
            // Проверяем оба ключа для совместимости с resize-stage.js
            let saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) {
                // Фолбэк на ключ от resize-stage.js
                saved = localStorage.getItem('zerro.stage.height');
            }
            
            if (saved) {
                const parsed = parseInt(saved, 10);
                if (isFinite(parsed) && parsed >= 500) {
                    currentBaseHeight = parsed;
                    
                    // Синхронизируем оба ключа
                    localStorage.setItem(STORAGE_KEY, String(parsed));
                    localStorage.setItem('zerro.stage.height', String(parsed));
                } else {
                    currentBaseHeight = DEFAULT_HEIGHT;
                }
            }
        } catch(e) {
            console.warn('Не удалось загрузить сохраненную высоту:', e);
            currentBaseHeight = DEFAULT_HEIGHT;
        }
    }
    
    // Применение сохраненной высоты к сцене
    function applySavedHeight() {
        if (currentBaseHeight !== DEFAULT_HEIGHT) {
            const stage = document.getElementById('stage');
            if (stage) {
                // Обновляем глобальную константу
                if (typeof window.EDITOR_BASE_H !== 'undefined') {
                    window.EDITOR_BASE_H = currentBaseHeight;
                }
                
                // Устанавливаем высоту сцены
                stage.style.height = currentBaseHeight + 'px';
                
                // Отключаем автоподгон
                window.stageUserResized = true;
                window.stageAutoGrownOnce = true;
            }
        }
    }
    
    // Добавление кнопки в топбар
    function addToolbarButton() {
        const toolbar = document.querySelector('.topbar');
        if (!toolbar || document.getElementById('btnStageHeight')) return;
        
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btnStageHeight';
        btn.className = 'btn';
        btn.innerHTML = '⬍⬍ Высота сцены';
        btn.title = 'Изменить базовую высоту сцены редактора';
        btn.addEventListener('click', openModal);
        
        // Вставляем после кнопки "Mobile" или в конец
        const mobileBtn = toolbar.querySelector('[data-device="mobile"]');
        if (mobileBtn && mobileBtn.parentNode) {
            mobileBtn.parentNode.insertBefore(btn, mobileBtn.nextSibling);
        } else {
            toolbar.appendChild(btn);
        }
    }
    
    // Создание модального окна
    function createModal() {
        if (document.getElementById('shmBackdrop')) return;
        
        const backdrop = document.createElement('div');
        backdrop.id = 'shmBackdrop';
        backdrop.className = 'shm-backdrop hidden';
        
        backdrop.innerHTML = `
            <div class="shm-modal">
                <div class="shm-header">
                    <div class="shm-title">
                        <span>⬍⬍</span>
                        <span>Управление высотой сцены</span>
                    </div>
                    <button type="button" class="shm-close" id="shmClose">×</button>
                </div>
                <div class="shm-body">
                    <div class="shm-info">
                        <div class="shm-info-row">
                            <span class="shm-info-label">Текущая высота:</span>
                            <span class="shm-info-value" id="shmCurrentHeight">${currentBaseHeight}px</span>
                        </div>
                        <div class="shm-info-row">
                            <span class="shm-info-label">Элементов на сцене:</span>
                            <span class="shm-info-value" id="shmElementCount">0</span>
                        </div>
                    </div>
                    
                    <div class="shm-form-group">
                        <label class="shm-label" for="shmNewHeight">
                            Новая высота (px)
                        </label>
                        <input 
                            type="number" 
                            id="shmNewHeight" 
                            class="shm-input" 
                            min="500" 
                            max="10000" 
                            step="100"
                            value="${currentBaseHeight}"
                            placeholder="Введите высоту в пикселях"
                        >
                        <div class="shm-hint">
                            Минимум: 500px • Максимум: 10000px • Рекомендуется: 1500-5000px
                        </div>
                    </div>
                    
                    <div class="shm-form-group">
                        <label class="shm-label">Быстрый выбор:</label>
                        <div class="shm-presets" id="shmPresets"></div>
                    </div>
                    
                    <div class="shm-warning" id="shmWarning" style="display:none">
                        <span class="shm-warning-icon">⚠️</span>
                        <div>
                            <strong>Внимание!</strong> Изменение высоты пересчитает координаты всех элементов 
                            на всех устройствах (Desktop, Tablet, Mobile). Рекомендуется сохранить резервную копию.
                        </div>
                    </div>
                    
                    <div class="shm-status" id="shmStatus"></div>
                    
                    <div class="shm-actions">
                        <button type="button" class="shm-btn" id="shmCancel">Отмена</button>
                        <button type="button" class="shm-btn primary" id="shmApply">
                            Применить изменения
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(backdrop);
        
        // Обработчики событий
        document.getElementById('shmClose').addEventListener('click', closeModal);
        document.getElementById('shmCancel').addEventListener('click', closeModal);
        document.getElementById('shmApply').addEventListener('click', applyChanges);
        
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) closeModal();
        });
        
        // Валидация при вводе
        const input = document.getElementById('shmNewHeight');
        input.addEventListener('input', validateInput);
        
        // Пресеты
        renderPresets();
    }
    
    // Отрисовка пресетов
    function renderPresets() {
        const container = document.getElementById('shmPresets');
        if (!container) return;
        
        container.innerHTML = PRESETS.map(height => `
            <button type="button" class="shm-preset ${height === currentBaseHeight ? 'active' : ''}" 
                    data-height="${height}">
                ${height}px
            </button>
        `).join('');
        
        container.querySelectorAll('.shm-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                const height = parseInt(btn.dataset.height, 10);
                document.getElementById('shmNewHeight').value = height;
                validateInput();
                updatePresetActive(height);
            });
        });
    }
    
    // Обновление активного пресета
    function updatePresetActive(height) {
        document.querySelectorAll('.shm-preset').forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.height, 10) === height);
        });
    }
    
    // Валидация ввода
    function validateInput() {
        const input = document.getElementById('shmNewHeight');
        const warning = document.getElementById('shmWarning');
        const applyBtn = document.getElementById('shmApply');
        
        const newHeight = parseInt(input.value, 10);
        const isValid = isFinite(newHeight) && newHeight >= 500 && newHeight <= 10000;
        const hasChanges = newHeight !== currentBaseHeight;
        
        applyBtn.disabled = !isValid || !hasChanges;
        warning.style.display = (isValid && hasChanges) ? 'flex' : 'none';
        
        updatePresetActive(newHeight);
    }
    
    // Открытие модального окна
    function openModal() {
        const backdrop = document.getElementById('shmBackdrop');
        if (!backdrop) return;
        
        // Обновляем информацию
        document.getElementById('shmCurrentHeight').textContent = currentBaseHeight + 'px';
        document.getElementById('shmNewHeight').value = currentBaseHeight;
        
        // Подсчитываем элементы
        const totalElements = countElements();
        document.getElementById('shmElementCount').textContent = totalElements;
        
        // Показываем модальное окно
        backdrop.classList.remove('hidden');
        
        // Фокус на поле ввода
        setTimeout(() => {
            document.getElementById('shmNewHeight').focus();
            document.getElementById('shmNewHeight').select();
        }, 100);
        
        validateInput();
    }
    
    // Закрытие модального окна
    function closeModal() {
        const backdrop = document.getElementById('shmBackdrop');
        if (backdrop) {
            backdrop.classList.add('hidden');
        }
        
        // Сброс статуса
        showStatus('', 'processing', false);
    }
    
    // Подсчет элементов
    function countElements() {
        let total = 0;
        const deviceData = window.deviceData || {};
        
        ['desktop', 'tablet', 'mobile'].forEach(device => {
            const data = deviceData[device];
            if (data && Array.isArray(data.elements)) {
                total += data.elements.length;
            }
        });
        
        return total;
    }
    
    // Применение изменений
    async function applyChanges() {
        const input = document.getElementById('shmNewHeight');
        const newHeight = parseInt(input.value, 10);
        
        if (!isFinite(newHeight) || newHeight < 500 || newHeight > 10000) {
            showStatus('❌ Некорректное значение высоты', 'error');
            return;
        }
        
        if (newHeight === currentBaseHeight) {
            showStatus('ℹ️ Высота не изменилась', 'processing');
            return;
        }
        
        // Блокируем кнопку
        const applyBtn = document.getElementById('shmApply');
        applyBtn.disabled = true;
        
        showStatus('🔄 Пересчет координат элементов...', 'processing');
        
        try {
            // Пересчитываем элементы
            const result = await recalculateElements(currentBaseHeight, newHeight);
            
            if (!result.success) {
                throw new Error(result.error || 'Ошибка пересчета');
            }
            
            // Обновляем высоту сцены
            updateStageHeight(newHeight);
            
            // Сохраняем
            await saveChanges();
            
            // Обновляем текущую высоту
            currentBaseHeight = newHeight;
            localStorage.setItem(STORAGE_KEY, String(newHeight));
            
            showStatus(`✅ Успешно! Обработано элементов: ${result.processed}`, 'success');
            
            // Закрываем модальное окно через 1.5 секунды
            setTimeout(() => {
                closeModal();
                // Перезагружаем страницу для применения изменений
                if (confirm('Изменения применены. Перезагрузить редактор для полного применения?')) {
                    window.location.reload();
                }
            }, 1500);
            
        } catch (error) {
            console.error('Ошибка при изменении высоты:', error);
            showStatus('❌ ' + error.message, 'error');
            applyBtn.disabled = false;
        }
    }
    
    // Пересчет координат всех элементов
    function recalculateElements(oldHeight, newHeight) {
        return new Promise((resolve) => {
            try {
                const deviceData = window.deviceData;
                if (!deviceData) {
                    throw new Error('deviceData не найден');
                }
                
                const ratio = newHeight / oldHeight;
                let processed = 0;
                
                // Пересчитываем для каждого устройства
                ['desktop', 'tablet', 'mobile'].forEach(device => {
                    const data = deviceData[device];
                    if (!data || !Array.isArray(data.elements)) return;
                    
                    data.elements.forEach(element => {
                        // Пересчитываем top (в пикселях)
                        if (typeof element.top === 'number') {
                            element.top = Math.round(element.top * ratio);
                        }
                        
                        // height остается в процентах - не трогаем
                        // width остается в процентах - не трогаем
                        // left остается в процентах - не трогаем
                        
                        processed++;
                    });
                });
                
                resolve({ success: true, processed });
                
            } catch (error) {
                resolve({ success: false, error: error.message });
            }
        });
    }
    
    // Обновление высоты сцены
    function updateStageHeight(newHeight) {
        const stage = document.getElementById('stage');
        if (!stage) return;
        
        // Обновляем глобальную константу
        window.EDITOR_BASE_H = newHeight;
        
        // Устанавливаем новую высоту
        stage.style.height = newHeight + 'px';
        stage.style.minHeight = '720px';
        
        // Отключаем автоподгон
        window.stageUserResized = true;
        window.stageAutoGrownOnce = true;
        
        // Синхронизация с resize-stage.js
        try {
            // Сохраняем в оба ключа для совместимости
            localStorage.setItem('zerro.stage.height', String(newHeight));
            localStorage.setItem('zerro.stage.baseHeight', String(newHeight));
        } catch(e) {
            console.warn('Не удалось сохранить высоту в localStorage:', e);
        }
        
        // Обновляем CSS переменную если она используется
        if (document.documentElement.style) {
            document.documentElement.style.setProperty('--stage-height', newHeight + 'px');
        }
    }
    
    // Сохранение изменений
    async function saveChanges() {
        if (typeof window.savePage === 'function') {
            await window.savePage();
        } else {
            throw new Error('Функция savePage не найдена');
        }
    }
    
    // Показ статуса
    function showStatus(message, type = 'processing', show = true) {
        const status = document.getElementById('shmStatus');
        if (!status) return;
        
        status.className = 'shm-status ' + (show ? 'show ' : '') + type;
        
        if (show && type === 'processing') {
            status.innerHTML = '<span class="shm-spinner"></span>' + message;
        } else {
            status.textContent = message;
        }
    }
    
    // Инициализация при загрузке DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 100);
    }
    
    // Экспорт для отладки
    window.StageHeightManager = {
        getCurrentHeight: () => currentBaseHeight,
        openModal,
        closeModal
    };
    
})();