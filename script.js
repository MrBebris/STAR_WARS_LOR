if (typeof THREE !== 'undefined' && THREE.FileLoader && !THREE.FileLoader.prototype.setPriority) {
    THREE.FileLoader.prototype.setPriority = function() { return this; };
}
if (typeof THREE !== 'undefined' && typeof THREE.OrbitControls === 'undefined') {
    THREE.OrbitControls = function(camera, domElement) {
        this.object = camera;
        this.domElement = domElement || document;
        this.enableDamping = true;
        this.dampingFactor = 0.08;
        this.autoRotate = false;
        this.autoRotateSpeed = 1.5;
        this.target = new THREE.Vector3(0, 0, 0);

        var scope = this;
        var isDragging = false;
        var prevX = 0, prevY = 0;
        var spherical = new THREE.Spherical();
        spherical.setFromVector3(camera.position.clone().sub(this.target));

        this.domElement.addEventListener('mousedown', function(e) {
            isDragging = true;
            prevX = e.clientX;
            prevY = e.clientY;
        });
        window.addEventListener('mouseup', function() { isDragging = false; });
        window.addEventListener('mousemove', function(e) {
            if (!isDragging) return;
            spherical.theta -= (e.clientX - prevX) * 0.008;
            spherical.phi -= (e.clientY - prevY) * 0.008;
            spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));
            prevX = e.clientX;
            prevY = e.clientY;
        });
        this.domElement.addEventListener('wheel', function(e) {
            e.preventDefault();
            spherical.radius *= (e.deltaY > 0) ? 1.08 : 0.92;
            spherical.radius = Math.max(1.2, Math.min(35, spherical.radius));
        }, { passive: false });

        this.update = function() {
            if (scope.autoRotate && !isDragging) {
                spherical.theta -= 0.004 * scope.autoRotateSpeed;
            }
            var offset = new THREE.Vector3().setFromSpherical(spherical);
            scope.object.position.copy(scope.target).add(offset);
            scope.object.lookAt(scope.target);
        };
    };
}
const SoundEngine = (() => {
    let ctx = null;
    let enabled = true;
    let lastHoverTime = 0;

    function init() {
        if (!ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            ctx = new AudioCtx();
        }
        if (ctx.state === 'suspended') {
            ctx.resume();
        }
    }

    function setEnabled(state) {
        enabled = state;
    }

    function isEnabled() {
        return enabled;
    }

    // Мягкий голографический тик при наведении (стиль меню Battlefront II)
    function playUIHover() {
        if (!enabled) return;
        const nowMs = performance.now();
        if (nowMs - lastHoverTime < 65) return;
        lastHoverTime = nowMs;

        init();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1150, now);
        osc.frequency.exponentialRampToValueAtTime(1680, now + 0.035);

        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.045);
    }

    // Двойной подтверждающий импульс при клике (стиль Battlefront II)
    function playUIClick() {
        if (!enabled) return;
        init();
        const now = ctx.currentTime;

        [0, 0.045].forEach((offset, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'triangle';
            const baseFreq = idx === 0 ? 740 : 1280;
            osc.frequency.setValueAtTime(baseFreq, now + offset);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + offset + 0.055);

            gain.gain.setValueAtTime(0.09, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.065);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.07);
        });
    }

    // Каноничный звук зажигания и гудения светового меча
    function playLightsaber(isSith = false) {
        if (!enabled) return;
        init();
        const now = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'sine';

        const pitch = isSith ? 78 : 98;
        osc1.frequency.setValueAtTime(45, now);
        osc1.frequency.exponentialRampToValueAtTime(pitch * 1.7, now + 0.14);
        osc1.frequency.exponentialRampToValueAtTime(pitch, now + 0.35);

        osc2.frequency.setValueAtTime(pitch * 2, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(180, now);
        filter.frequency.exponentialRampToValueAtTime(950, now + 0.16);
        filter.frequency.exponentialRampToValueAtTime(340, now + 0.5);

        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.2);
        osc2.stop(now + 1.2);
    }

    // Каноничный выстрел имперского бластера E-11
    function playBlaster() {
        if (!enabled) return;
        init();
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1450, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);

        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
    }

    // Рёв сдвоенного ионного двигателя TIE Fighter при пролёте
    function playTieFlyby() {
        if (!enabled) return;
        init();
        const now = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';

        osc1.frequency.setValueAtTime(520, now);
        osc1.frequency.exponentialRampToValueAtTime(210, now + 1.1);

        osc2.frequency.setValueAtTime(538, now);
        osc2.frequency.exponentialRampToValueAtTime(217, now + 1.1);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 1.2);
        osc2.stop(now + 1.2);
    }

    // Зарядка и импульс суперлазера / гиперпрыжка
    function playHeavyPulse() {
        if (!enabled) return;
        init();
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(90, now);
        osc.frequency.exponentialRampToValueAtTime(640, now + 0.55);
        osc.frequency.exponentialRampToValueAtTime(55, now + 1.1);

        gain.gain.setValueAtTime(0.02, now);
        gain.gain.linearRampToValueAtTime(0.25, now + 0.55);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.2);
    }

    return {
        setEnabled,
        isEnabled,
        playUIHover,
        playUIClick,
        playLightsaber,
        playBlaster,
        playTieFlyby,
        playHeavyPulse
    };
})();let currentTab = 'episodes';
let currentSub = 'Все';
let currentCanon = 'all';
let searchQuery = '';

function toggleSound() {
    const nextState = !SoundEngine.isEnabled();
    SoundEngine.setEnabled(nextState);
    const btn = document.getElementById('soundToggleBtn');
    if (nextState) {
        btn.classList.add('active');
        btn.innerHTML = '<i class="fa-solid fa-volume-high"></i><span>Звук: ВКЛ</span>';
        SoundEngine.playUIClick();
    } else {
        btn.classList.remove('active');
        btn.innerHTML = '<i class="fa-solid fa-volume-xmark"></i><span>Звук: ВЫКЛ</span>';
    }
}

function switchTab(tabKey) {
    currentTab = tabKey;
    currentSub = 'Все';
    SoundEngine.playUIClick();

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabKey);
    });

    const cfg = TAB_CONFIG[tabKey];
    if (cfg) {
        document.getElementById('sectionTitle').textContent = cfg.title;
        document.getElementById('sectionDesc').textContent = cfg.desc;
        document.getElementById('dynamic-bg').style.backgroundImage = `url('${cfg.bg}')`;
        renderSubCategories(cfg.subs);
    }

    renderCards();
}

function renderSubCategories(subsList) {
    const container = document.getElementById('subCategories');
    container.innerHTML = '';

    subsList.forEach(sub => {
        const btn = document.createElement('button');
        btn.className = 'sub-chip' + (sub === currentSub ? ' active' : '');
        btn.textContent = sub;
        btn.onmouseenter = () => SoundEngine.playUIHover();
        btn.onclick = () => {
            currentSub = sub;
            SoundEngine.playUIClick();
            document.querySelectorAll('.sub-chip').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            renderCards();
        };
        container.appendChild(btn);
    });
}

function setCanonFilter(filterVal) {
    currentCanon = filterVal;
    SoundEngine.playUIClick();
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.canon === filterVal);
    });
    renderCards();
}

function handleSearch() {
    searchQuery = document.getElementById('globalSearch').value.trim().toLowerCase();
    renderCards();
}

function renderCards() {
    const grid = document.getElementById('cardsGrid');
    grid.innerHTML = '';

    const filtered = SW_DATABASE.filter(item => {
        const matchTab = searchQuery ? true : item.tab === currentTab;
        const matchSub = searchQuery || currentSub === 'Все' ? true : item.sub === currentSub;
        const matchCanon =
            currentCanon === 'all' ? true :
            currentCanon === 'canon' ? item.isCanon === true :
            item.isCanon === false;

        const matchSearch = !searchQuery || (
            item.title.toLowerCase().includes(searchQuery) ||
            item.summary.toLowerCase().includes(searchQuery) ||
            item.source.toLowerCase().includes(searchQuery) ||
            item.sub.toLowerCase().includes(searchQuery) ||
            item.content.some(p => p.toLowerCase().includes(searchQuery))
        );

        return matchTab && matchSub && matchCanon && matchSearch;
    });

    document.getElementById('bannerStats').textContent = `Записей найдено: ${filtered.length}`;

    if (filtered.length === 0) {
        grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:#94a3b8;">В голокронах не найдено записей по выбранным фильтрам.</div>';
        return;
    }

    filtered.forEach(item => {
        const card = document.createElement('article');
        card.className = 'lore-card';
        card.onmouseenter = () => SoundEngine.playUIHover();
        card.onclick = () => openArticleModal(item.id);

        const canonBadge = item.isCanon
            ? '<span class="status-badge canon">Канон</span>'
            : '<span class="status-badge legends">Не Канон (Легенды)</span>';

        const badge3D = item.model3d
            ? '<span class="has-3d-badge"><i class="fa-solid fa-cube"></i> 3D</span>'
            : '';

        card.innerHTML = `
            <div class="card-cover">
                <img src="${item.image}" alt="${item.title}" loading="lazy">
                <div class="card-badges">
                    ${canonBadge}
                    ${badge3D}
                </div>
            </div>
            <div class="card-body">
                <div class="card-subcat">${item.sub}</div>
                <h3 class="card-title">${item.title}</h3>
                <p class="card-summary">${item.summary}</p>
                <div class="card-source"><i class="fa-solid fa-bookmark"></i> ${item.source}</div>
            </div>
        `;
        grid.appendChild(card);
    });
}

function openArticleModal(id) {
    const item = SW_DATABASE.find(x => x.id === id);
    if (!item) return;

    SoundEngine.playUIClick();

    const canonBadge = item.isCanon
        ? '<span class="status-badge canon">Официальный Канон</span>'
        : '<span class="status-badge legends">Не Канон — Легенды (Расширенная Вселенная)</span>';

    const specsHTML = (item.specs || []).map(s => `
        <div class="spec-box">
            <span>${s.label}</span>
            <strong>${s.value}</strong>
        </div>
    `).join('');

    const textHTML = item.content.map(p => `<p>${p}</p>`).join('');

    const btn3DHTML = item.model3d
        ? `<button class="action-btn" style="margin-bottom:20px;" onclick="forceCloseArticle(); open3DModal('${item.model3d}')">
               <i class="fa-solid fa-cube"></i> Открыть интерактивную 3D-модель в голопроекторе
           </button>`
        : '';

    document.getElementById('articleModalBody').innerHTML = `
        <img class="article-hero-img" src="${item.image}" alt="${item.title}">
        <div class="article-meta-row">
            ${canonBadge}
            <span class="sub-chip active">${item.sub}</span>
        </div>
        <h2 class="article-title">${item.title}</h2>
        <div class="article-source-box">
            <strong>Первоисточник и статус:</strong> ${item.source}
        </div>
        ${btn3DHTML}
        <div class="article-specs">${specsHTML}</div>
        <div class="article-text">${textHTML}</div>
    `;

    document.getElementById('articleModal').classList.add('open');
}

function closeArticleModal(e) {
    if (e.target.id === 'articleModal') forceCloseArticle();
}

function forceCloseArticle() {
    SoundEngine.playUIClick();
    document.getElementById('articleModal').classList.remove('open');
}let scene, camera, renderer, controls, currentGroup, animFrameId;
let currentModelKey = 'lightsaber_anakin';
let autoRotateEnabled = true;
let bladeMesh = null;
let bladeExtended = true;

function initThreeScene() {
    const container = document.getElementById('threeCanvasContainer');
    if (renderer) return;

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 1.4, 5.2);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotateEnabled;
    controls.autoRotateSpeed = 1.8;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.75);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf43f5e, 0.8);
    rimLight.position.set(-5, -3, -4);
    scene.add(rimLight);

    // Звёздная пыль вокруг 3D-модели
    const starsGeo = new THREE.BufferGeometry();
    const starCoords = [];
    for (let i = 0; i < 450; i++) {
        starCoords.push((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40);
    }
    starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(starCoords, 3));
    const starsMat = new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.08 });
    scene.add(new THREE.Points(starsGeo, starsMat));

    window.addEventListener('resize', () => {
        if (!renderer || !container.clientWidth) return;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });

    animate3D();
}

function buildLightsaber(isSith) {
    const group = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });

    // Рукоять
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 24), metalMat);
    hilt.position.y = -0.9;
    group.add(hilt);

    // Ребристые накладки и эмиттер
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.42, 24), darkMat);
    grip.position.y = -1.2;
    group.add(grip);

    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.16, 24), darkMat);
    emitter.position.y = -0.28;
    group.add(emitter);

    // Плазменный клинок
    const bladeColor = isSith ? 0xff1e42 : 0x00e5ff;
    const bladeGeo = new THREE.CylinderGeometry(0.055, 0.055, 2.5, 20);
    bladeGeo.translate(0, 1.25, 0);
    const bladeMat = new THREE.MeshBasicMaterial({ color: bladeColor });
    bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
    bladeMesh.position.y = -0.22;

    // Внешнее свечение клинка
    const glowGeo = new THREE.CylinderGeometry(0.11, 0.11, 2.54, 20);
    glowGeo.translate(0, 1.25, 0);
    const glowMat = new THREE.MeshBasicMaterial({ color: bladeColor, transparent: true, opacity: 0.28 });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    bladeMesh.add(glowMesh);

    group.add(bladeMesh);
    group.rotation.z = -0.35;
    bladeExtended = true;
    return group;
}

function buildBlasterE11() {
    const group = new THREE.Group();
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.35 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 20), gunMat);
    barrel.rotation.z = Math.PI / 2;
    group.add(barrel);

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.85, 16), silverMat);
    scope.rotation.z = Math.PI / 2;
    scope.position.set(-0.05, 0.24, 0);
    group.add(scope);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.45), gunMat);
    mag.position.set(0.1, 0, 0.28);
    group.add(mag);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.16), gunMat);
    grip.position.set(-0.45, -0.32, 0);
    grip.rotation.z = 0.25;
    group.add(grip);

    return group;
}

function buildPlanet(type) {
    const group = new THREE.Group();
    let mainColor = 0x38bdf8;
    let wireColor = 0xfbbf24;

    if (type === 'planet_tatooine') {
        mainColor = 0xd97706;
        wireColor = 0xfef08a;
    } else if (type === 'planet_mustafar') {
        mainColor = 0x450a0a;
        wireColor = 0xf97316;
    } else if (type === 'planet_deathstar') {
        mainColor = 0x64748b;
        wireColor = 0x38bdf8;
    }

    const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, 36, 36),
        new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.65, metalness: type === 'planet_deathstar' ? 0.7 : 0.15 })
    );
    group.add(sphere);

    if (type === 'planet_deathstar') {
        // Фокусирующая чаша суперлазера
        const dish = new THREE.Mesh(
            new THREE.SphereGeometry(0.45, 24, 24),
            new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 })
        );
        dish.position.set(0.85, 0.75, 0.92);
        group.add(dish);
    } else {
        // Голографическая орбитальная сетка
        const holoRing = new THREE.Mesh(
            new THREE.TorusGeometry(1.85, 0.018, 12, 64),
            new THREE.MeshBasicMaterial({ color: wireColor, transparent: true, opacity: 0.65 })
        );
        holoRing.rotation.x = Math.PI / 2.4;
        group.add(holoRing);
    }

    return group;
}

function buildTieFighter() {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.4 });

    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 24), hullMat);
    group.add(cockpit);

    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.2, 16), hullMat);
    pylon.rotation.z = Math.PI / 2;
    group.add(pylon);

    [-1.12, 1.12].forEach(xPos => {
        const wing = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.06, 6), panelMat);
        wing.rotation.z = Math.PI / 2;
        wing.position.x = xPos;
        group.add(wing);
    });

    return group;
}

function load3DModel(modelKey) {
    currentModelKey = modelKey;
    bladeMesh = null;
    if (!scene) initThreeScene();

    if (currentGroup) {
        scene.remove(currentGroup);
    }

    const selectEl = document.getElementById('modelSelect');
    if (selectEl) {
        selectEl.value = modelKey;
        const selectedOption = selectEl.options[selectEl.selectedIndex];
        if (selectedOption) {
            document.getElementById('viewer3DTitle').textContent = selectedOption.text;
        }
    }

    if (modelKey === 'lightsaber_anakin') {
        currentGroup = buildLightsaber(false);
        SoundEngine.playLightsaber(false);
    } else if (modelKey === 'lightsaber_vader') {
        currentGroup = buildLightsaber(true);
        SoundEngine.playLightsaber(true);
    } else if (modelKey === 'blaster_e11') {
        currentGroup = buildBlasterE11();
        SoundEngine.playBlaster();
    } else if (modelKey === 'ship_tie') {
        currentGroup = buildTieFighter();
        SoundEngine.playTieFlyby();
    } else {
        currentGroup = buildPlanet(modelKey);
        SoundEngine.playHeavyPulse();
    }

    scene.add(currentGroup);
}

function triggerModelAction() {
    if (currentModelKey.startsWith('lightsaber')) {
        const isSith = currentModelKey === 'lightsaber_vader';
        SoundEngine.playLightsaber(isSith);
        if (bladeMesh) {
            bladeExtended = !bladeExtended;
            bladeMesh.scale.y = bladeExtended ? 1 : 0.01;
            bladeMesh.visible = bladeExtended;
        }
    } else if (currentModelKey === 'blaster_e11') {
        SoundEngine.playBlaster();
        if (currentGroup) {
            currentGroup.position.x = -0.25;
            setTimeout(() => { if (currentGroup) currentGroup.position.x = 0; }, 110);
        }
    } else if (currentModelKey === 'ship_tie') {
        SoundEngine.playTieFlyby();
    } else {
        SoundEngine.playHeavyPulse();
    }
}

function toggleAutoRotate() {
    SoundEngine.playUIClick();
    autoRotateEnabled = !autoRotateEnabled;
    if (controls) controls.autoRotate = autoRotateEnabled;
}

function open3DModal(modelKey = 'lightsaber_anakin') {
    SoundEngine.playUIClick();
    document.getElementById('viewer3DModal').classList.add('open');
    setTimeout(() => {
        initThreeScene();
        const container = document.getElementById('threeCanvasContainer');
        renderer.setSize(container.clientWidth, container.clientHeight);
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        load3DModel(modelKey);
    }, 50);
}

function close3DModal(e) {
    if (e.target.id === 'viewer3DModal') forceClose3D();
}

function forceClose3D() {
    SoundEngine.playUIClick();
    document.getElementById('viewer3DModal').classList.remove('open');
}

function animate3D() {
    animFrameId = requestAnimationFrame(animate3D);
    if (controls) controls.update();
    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}
// Навешиваем звуки Battlefront II на статичные кнопки шапки и вкладок
document.addEventListener('DOMContentLoaded', () => {
document.querySelectorAll('.tab-btn, .control-btn, .filter-chip, .action-btn').forEach(btn => {
btn.addEventListener('mouseenter', () => SoundEngine.playUIHover());
});
switchTab('episodes');
});
const LORE_ALIASES = [
    { key: "Дарта Вейдера", id: "char_vader" }, { key: "Дарт Вейдер", id: "char_vader" },
    { key: "Энакина Скайуокера", id: "char_anakin" }, { key: "Энакин Скайуокер", id: "char_anakin" },
    { key: "Дарта Сидиуса", id: "char_sidious" }, { key: "Дарт Сидиус", id: "char_sidious" },
    { key: "Палпатина", id: "char_sidious" }, { key: "Палпатин", id: "char_sidious" },
    { key: "Оби-Вана Кеноби", id: "char_obiwan" }, { key: "Оби-Ван Кеноби", id: "char_obiwan" },
    { key: "Люка Скайуокера", id: "char_luke" }, { key: "Люк Скайуокер", id: "char_luke" },
    { key: "Асоку Тано", id: "char_ahsoka" }, { key: "Асока Тано", id: "char_ahsoka" },
    { key: "Йоды", id: "char_yoda" }, { key: "Йода", id: "char_yoda" },
    { key: "Дарта Мола", id: "char_maul" }, { key: "Дарт Мол", id: "char_maul" },
    { key: "Дарта Бэйна", id: "char_bane" }, { key: "Дарт Бэйн", id: "char_bane" },
    { key: "Бобы Фетта", id: "char_boba_fett" }, { key: "Боба Фетт", id: "char_boba_fett" },
    { key: "Хана Соло", id: "char_han_solo" }, { key: "Хан Соло", id: "char_han_solo" },
    { key: "Падме Амидалы", id: "char_padme" }, { key: "Падме Амидала", id: "char_padme" },
    { key: "капитаном Рексом", id: "char_rex" }, { key: "Капитан Рекс", id: "char_rex" },
    { key: "Приказа 66", id: "ep_3" }, { key: "Приказ 66", id: "ep_3" },
    { key: "Войн клонов", id: "ep_1_2" }, { key: "Войны клонов", id: "ep_1_2" },
    { key: "Битве при Явине", id: "battle_yavin" }, { key: "Битва при Явине", id: "battle_yavin" },
    { key: "Битве при Эндоре", id: "battle_endor" }, { key: "Битва при Эндоре", id: "battle_endor" },
    { key: "Осады Мандалора", id: "battle_mandalore" }, { key: "Осада Мандалора", id: "battle_mandalore" },
    { key: "Битва на Джеонозисе", id: "battle_geonosis" }, { key: "Джеонозисе", id: "battle_geonosis" },
    { key: "Корусанте", id: "pl_coruscant" }, { key: "Корусанта", id: "pl_coruscant" }, { key: "Корусант", id: "pl_coruscant" },
    { key: "Татуине", id: "pl_tatooine" }, { key: "Татуина", id: "pl_tatooine" }, { key: "Татуин", id: "pl_tatooine" },
    { key: "Мустафаре", id: "pl_mustafar" }, { key: "Мустафар", id: "pl_mustafar" },
    { key: "Храм джедаев", id: "temple_coruscant" }, { key: "Храма джедаев", id: "temple_coruscant" },
    { key: "Звезды Смерти", id: "arsenal_deathstar_tie" }, { key: "Звезда Смерти", id: "arsenal_deathstar_tie" }
];

function linkifyLoreText(text, currentId) {
    let result = text;
    LORE_ALIASES.forEach(alias => {
        if (alias.id === currentId) return;
        const regex = new RegExp(`(?<![>\\wА-Яа-яЁё])(${alias.key})(?![<\\wА-Яа-яЁё])`, 'g');
        result = result.replace(regex, `<span class="auto-lore-link" onmouseenter="SoundEngine.playUIHover()" onclick="openArticlePage('${alias.id}')">$1</span>`);
    });
    return result;
}

renderSubCategories = function(subsList) {
    const container = document.getElementById('subCategories');
    container.innerHTML = '';

    subsList.forEach(sub => {
        const btn = document.createElement('button');
        btn.className = 'sub-chip' + (sub === currentSub ? ' active' : '');
        btn.textContent = sub;
        btn.onmouseenter = () => SoundEngine.playUIHover();
        btn.onclick = () => {
            currentSub = sub;
            SoundEngine.playUIClick();
            document.querySelectorAll('.sub-chip').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');

            document.getElementById('sectionBanner').style.display = 'flex';
            document.getElementById('cardsGrid').style.display = 'grid';

            if (sub !== 'Все') {
                document.getElementById('sectionTitle').textContent = `${TAB_CONFIG[currentTab].title} — ${sub}`;
                const matching = SW_DATABASE.filter(x => x.tab === currentTab && x.sub === sub);
                if (matching.length === 1) {
                    openArticlePage(matching[0].id);
                    return;
                }} else {
                document.getElementById('sectionTitle').textContent = TAB_CONFIG[currentTab].title;
            }
            renderCards();
        };
        container.appendChild(btn);
    });
};

openArticleModal = function(id) {
    openArticlePage(id);
};

function openArticlePage(id) {
    const item = SW_DATABASE.find(x => x.id === id);
    if (!item) return;

    SoundEngine.playUIClick();
    document.getElementById('sectionBanner').style.display = 'none';

    const canonBadge = item.isCanon
        ? '<span class="status-badge canon">Официальный Канон</span>'
        : '<span class="status-badge legends">Не Канон — Легенды</span>';

    const specsHTML = (item.specs || []).map(s => `
        <div class="spec-box"><span>${s.label}</span><strong>${s.value}</strong></div>
    `).join('');

    const textHTML = item.content.map(p => `<p>${linkifyLoreText(p, item.id)}</p>`).join('');

    const btn3DHTML = item.model3d
        ? `<button class="action-btn" style="margin-bottom:20px;" onclick="open3DModal('${item.model3d}')">
               <i class="fa-solid fa-cube"></i> Открыть 3D-модель в голопроекторе
           </button>`
        : '';

    const grid = document.getElementById('cardsGrid');
    grid.style.display = 'block';
    grid.innerHTML = `
        <div class="article-view-page">
            <div class="back-nav-bar">
                <button class="action-btn secondary" onmouseenter="SoundEngine.playUIHover()" onclick="returnToCatalog('${item.tab}', '${item.sub}')">
                    <i class="fa-solid fa-arrow-left"></i> Назад в раздел «${item.sub}»
                </button>
                <span class="card-subcat">${TAB_CONFIG[item.tab].title} / ${item.sub}</span>
            </div>
            <img class="article-hero-img" src="${item.image}" alt="${item.title}">
            <div class="article-meta-row">${canonBadge}<span class="sub-chip active">${item.sub}</span></div>
            <h2 class="article-title">${item.title}</h2>
            <div class="article-source-box"><strong>Первоисточник:</strong> ${item.source}</div>
            ${btn3DHTML}
            <div class="article-specs">${specsHTML}</div>
            <div class="article-text">${textHTML}</div>
        </div>
    `;
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function returnToCatalog(targetTab, targetSub) {
    SoundEngine.playUIClick();
    if (targetTab) currentTab = targetTab;
    if (targetSub) currentSub = targetSub;

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === currentTab);
    });

    const cfg = TAB_CONFIG[currentTab];
    if (cfg) {
        document.getElementById('sectionTitle').textContent = currentSub !== 'Все' ? `${cfg.title} — ${currentSub}` : cfg.title;
        document.getElementById('sectionDesc').textContent = cfg.desc;
        document.getElementById('dynamic-bg').style.backgroundImage = `url('${cfg.bg}')`;
        renderSubCategories(cfg.subs);
    }

    document.getElementById('sectionBanner').style.display = 'flex';
    document.getElementById('cardsGrid').style.display = 'grid';
    renderCards();
}
openArticlePage = function(id) {
    const item = SW_DATABASE.find(x => x.id === id);
    if (!item) return;

    SoundEngine.playUIClick();

    // 1. Скрываем баннер раздела и панель подфильтров — остаётся только чистая страница объекта
    const subBar = document.querySelector('.sub-filters-bar');
    if (subBar) subBar.style.display = 'none';
    document.getElementById('sectionBanner').style.display = 'none';

    // 2. Меняем фоновый арт страницы на изображение выбранного объекта
    if (item.image) {
        document.getElementById('dynamic-bg').style.backgroundImage = `url('${item.image}')`;
    }

    // 3. Подсвечиваем родительскую вкладку в шапке
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === item.tab);
    });

    const canonBadge = item.isCanon
        ? '<span class="status-badge canon">Официальный Канон</span>'
        : '<span class="status-badge legends">Не Канон — Легенды</span>';

    const specsHTML = (item.specs || []).map(s => `
        <div class="spec-box"><span>${s.label}</span><strong>${s.value}</strong></div>
    `).join('');

    const textHTML = item.content.map(p => `<p>${linkifyLoreText(p, item.id)}</p>`).join('');

    const btn3DHTML = item.model3d
        ? `<button class="action-btn" style="margin-bottom:20px;" onmouseenter="SoundEngine.playUIHover()" onclick="open3DModal('${item.model3d}')">
               <i class="fa-solid fa-cube"></i> Запустить 3D-голопроектор объекта
           </button>`
        : '';

    // 4. Соседние статьи внутри этой же подкатегории для перелистывания
    const groupItems = SW_DATABASE.filter(x => x.tab === item.tab && x.sub === item.sub);
    const idx = groupItems.findIndex(x => x.id === item.id);
    const prevItem = idx > 0 ? groupItems[idx - 1] : null;
    const nextItem = idx >= 0 && idx < groupItems.length - 1 ? groupItems[idx + 1] : null;

    const prevBtn = prevItem
        ? `<button class="action-btn secondary" onmouseenter="SoundEngine.playUIHover()" onclick="openArticlePage('${prevItem.id}')">
               <i class="fa-solid fa-chevron-left"></i> ${prevItem.title}
           </button>`
        : `<div></div>`;

    const nextBtn = nextItem
        ? `<button class="action-btn secondary" onmouseenter="SoundEngine.playUIHover()" onclick="openArticlePage('${nextItem.id}')">
               ${nextItem.title} <i class="fa-solid fa-chevron-right"></i>
           </button>`
        : `<div></div>`;

    const grid = document.getElementById('cardsGrid');
    grid.style.display = 'block';
    grid.innerHTML = `
        <div class="standalone-page-wrap">
            <div class="standalone-topbar">
                <button class="action-btn secondary" onmouseenter="SoundEngine.playUIHover()" onclick="returnToCatalog('${item.tab}', '${item.sub}')">
                    <i class="fa-solid fa-arrow-left"></i> Вернуться в «${item.sub}»
                </button>
                <div class="standalone-breadcrumbs">
                    <span class="crumb-link" onclick="returnToCatalog('${item.tab}', 'Все')">${TAB_CONFIG[item.tab].title}</span>
                    <i class="fa-solid fa-angle-right"></i>
                    <span class="crumb-link" onclick="returnToCatalog('${item.tab}', '${item.sub}')">${item.sub}</span>
                    <i class="fa-solid fa-angle-right"></i>
                    <span>${item.title}</span>
                </div>
            </div>

            <div class="article-view-page">
                <img class="article-hero-img" src="${item.image}" alt="${item.title}">
                <div class="article-meta-row">
                    ${canonBadge}
                    <span class="sub-chip active">${item.sub}</span>
                </div>
                <h1 class="article-title">${item.title}</h1>
                <div class="article-source-box">
                    <strong>Первоисточник и статус:</strong> ${item.source}
                </div>
                ${btn3DHTML}
                <div class="article-specs">${specsHTML}</div>
                <div class="article-text">${textHTML}</div>

                <div class="standalone-footer-nav">
                    ${prevBtn}
                    ${nextBtn}
                </div>
            </div>
        </div>
    `;

    // Записываем переход в историю браузера, чтобы работала кнопка «Назад»
    if (window.history && window.history.pushState) {
        window.history.pushState({ articleId: item.id }, item.title, `#${item.id}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
};

returnToCatalog = function(targetTab, targetSub) {
    SoundEngine.playUIClick();
    if (targetTab) currentTab = targetTab;
    if (targetSub) currentSub = targetSub;

    // Возвращаем панель фильтров и баннер раздела
    const subBar = document.querySelector('.sub-filters-bar');
    if (subBar) subBar.style.display = 'flex';
    document.getElementById('sectionBanner').style.display = 'flex';
    document.getElementById('cardsGrid').style.display = 'grid';

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === currentTab);
    });

    const cfg = TAB_CONFIG[currentTab];
    if (cfg) {
        document.getElementById('sectionTitle').textContent = currentSub !== 'Все' ? `${cfg.title} — ${currentSub}` : cfg.title;
        document.getElementById('sectionDesc').textContent = cfg.desc;
        document.getElementById('dynamic-bg').style.backgroundImage = `url('${cfg.bg}')`;
        renderSubCategories(cfg.subs);
    }

    if (window.history && window.history.pushState) {
        window.history.pushState(null, '', window.location.pathname);
    }

    renderCards();
};

// Возврат при нажатии на главную вкладку сверху, если пользователь был внутри статьи
const _origSwitchTab = switchTab;
switchTab = function(tabKey) {
    const subBar = document.querySelector('.sub-filters-bar');
    if (subBar) subBar.style.display = 'flex';
    document.getElementById('sectionBanner').style.display = 'flex';
    document.getElementById('cardsGrid').style.display = 'grid';
    _origSwitchTab(tabKey);
};

// Поддержка системной кнопки «Назад» в браузере
window.addEventListener('popstate', (e) => {
    if (e.state && e.state.articleId) {
        openArticlePage(e.state.articleId);
    } else {
        returnToCatalog(currentTab, currentSub);
    }
});
SW_DATABASE.forEach(entry => {
    const cleanTitle = entry.title.split('(')[0].trim();
    if (cleanTitle.length > 3 && !LORE_ALIASES.some(a => a.key === cleanTitle)) {
        LORE_ALIASES.push({ key: cleanTitle, id: entry.id });
    }
});
const _prevOpenArticlePage = openArticlePage;
openArticlePage = function(id) {
    _prevOpenArticlePage(id);
    const item = SW_DATABASE.find(x => x.id === id);
    if (!item || !item.holo) return;

    const specsEl = document.querySelector('.article-specs');
    if (!specsEl) return;

    const sithClass = item.holo.isSith ? ' sith-holo' : '';
    const holoDiv = document.createElement('div');
    holoDiv.className = 'holo-transmission-box' + sithClass;
    holoDiv.innerHTML = `
        <div class="holo-header">
            <span><i class="fa-solid fa-satellite-dish"></i> ПЕРЕХВАТ ГОЛОГРАММЫ // ${item.holo.channel}</span>
            <button class="holo-play-btn" onclick="SoundEngine.playHeavyPulse()">
                <i class="fa-solid fa-wave-square"></i> Воспроизвести сигнал голопроектора
            </button>
        </div>
        <div class="holo-quote">«${item.holo.quote}»</div>
        <div style="font-size:0.82rem;color:#94a3b8;">Источник сигнала: <strong>${item.holo.sender}</strong> | Локация: ${item.holo.location}</div>
    `;
    specsEl.insertAdjacentElement('afterend', holoDiv);
    SoundEngine.playHeavyPulse();
};

// Привязываем готовые голограммы к уже существующим легендарным событиям и местам
(function attachClassicHolograms() {
    const holoMap = {
        "ep_3": {
            isSith: true,
            channel: "ЧАСТОТА ВЕРХОВНОГО КАНЦЛЕРА // ШИФР-66",
            sender: "Дарт Сидиус (Император Палпатин)",
            location: "Корусант → Все сектора Великой армии Республики",
            quote: "Настало время. Исполните Приказ 66. Каждый джедай, включая вашего друга Оби-Вана Кеноби, теперь враг Республики. Действуйте без колебаний и не проявляйте жалости."
        },
        "pl_alderaan": {
            isSith: true,
            channel: "МОСТИК БОЕВОЙ СТАНЦИИ DS-1 // ОРБИТА АЛЬДЕРААНА",
            sender: "Гранд-мофф Уилхафф Таркин",
            location: "Система Альдераан (0 ДБЯ)",
            quote: "Дантуин слишком далёк для эффективной демонстрации, но не волнуйтесь — мы разберёмся с вашими друзьями-повстанцами позже. Можете стрелять, когда будете готовы."
        },
        "battle_scarif": {
            isSith: false,
            channel: "ЭКСТРЕННЫЙ МАЯК ДРОИДА R2-D2 // ТАНТИВ IV",
            sender: "Принцесса Лея Органа",
            location: "Орбита Татуина (после прорыва со Скарифа)",
            quote: "Генерал Кеноби, много лет назад вы служили моему отцу в Войнах клонов. Сейчас он просит вас помочь ему в борьбе против Империи. В память этого дроида я вложила информацию, жизненно важную для выживания Восстания. Помогите мне, Оби-Ван Кеноби. Вы моя единственная надежда."
        },
        "temple_coruscant": {
            isSith: false,
            channel: "МАЯК ВЫСШЕГО СОВЕТА ДЖЕДАЕВ // ПЕРЕКОДИРОВАННЫЙ СИГНАЛ",
            sender: "Мастер-джедай Оби-Ван Кеноби",
            location: "Зал связи Храма джедаев на Корусанте (19 ДБЯ)",
            quote: "Это мастер Оби-Ван Кеноби. С прискорбием сообщаю, что наш Орден и Республика пали, а на их месте восстала тёмная тень Империи. Это сообщение — предупреждение для всех выживших джедаев. Доверяйте только Силе. Не возвращайтесь в Храм. Это время прошло, и наше будущее неопределённо."
        },
        "battle_endor": {
            isSith: false,
            channel: "ФЛАГМАН «ДОМ ОДИН» // ПЕРЕДНИЙ КРАЙ ЭНДОРА",
            sender: "Адмирал Джиал Акбар",
            location: "Орбита лесистого спутника Эндора (4 ПБЯ)",
            quote: "Это ловушка! Всем кораблям — сблизиться с звёздными разрушителями в упор! При такой плотности боя их суперлазер не сможет вести огонь по нашим крейсерам!"
        }
    };

    SW_DATABASE.forEach(entry => {
        if (holoMap[entry.id]) entry.holo = holoMap[entry.id];
    });
})();
const SceneFXEngine = (() => {
    function getLayer() {
        let layer = document.getElementById('page-fx-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.id = 'page-fx-layer';
            document.body.appendChild(layer);
        }
        return layer;
    }

    function clear() {
        const layer = document.getElementById('page-fx-layer');
        if (layer) layer.innerHTML = '';
    }

    function triggerFlyby(isSith = false, label = "X-WING") {
        const layer = getLayer();
        if (isSith) SoundEngine.playTieFlyby();
        else SoundEngine.playHeavyPulse();

        [0, 260, 520].forEach((delay, idx) => {
            setTimeout(() => {
                const ship = document.createElement('div');
                ship.className = 'fx-ship-flyby' + (isSith ? ' sith-ship' : '');
                ship.style.top = (22 + idx * 14) + '%';
                ship.innerHTML = `<div class="fx-ship-trail"></div><i class="fa-solid fa-jet-fighter"></i><span style="font-size:0.72rem;font-weight:800;letter-spacing:1px;">${label}</span>`;
                layer.appendChild(ship);
                setTimeout(() => ship.remove(), 2500);
            }, delay);
        });
    }

    function spawnDuelBackground() {
        const layer = getLayer();
        const duel = document.createElement('div');
        duel.className = 'fx-duel-clash';
        duel.innerHTML = `
            <div class="duel-blade-left"></div>
            <div class="duel-blade-right"></div>
            <div class="duel-spark-core"></div>
        `;
        layer.appendChild(duel);
    }

    function spawnWeather(mode) {
        const layer = getLayer();
        const count = mode === 'rain' ? 45 : 32;
        for (let i = 0; i < count; i++) {
            const p = document.createElement('div');
            p.className = 'fx-particle';
            p.style.left = Math.random() * 100 + 'vw';
            p.style.animationDuration = (mode === 'rain' ? 0.9 + Math.random() * 0.7 : 3.5 + Math.random() * 4) + 's';
            p.style.animationDelay = (Math.random() * 3) + 's';

            if (mode === 'lava') {
                p.style.width = '6px';
                p.style.height = '6px';
                p.style.background = '#f97316';
                p.style.boxShadow = '0 0 8px #ef4444';
            } else if (mode === 'snow') {
                p.style.width = '5px';
                p.style.height = '5px';
                p.style.background = '#e0f2fe';
            } else if (mode === 'sand') {
                p.style.width = '4px';
                p.style.height = '4px';
                p.style.background = '#fbbf24';
            } else {
                p.style.width = '2px';
                p.style.height = '16px';
                p.style.borderRadius = '2px';
                p.style.background = '#38bdf8';
            }
            layer.appendChild(p);
        }
    }

    function detectBladeColor(item) {
        const full = (item.title + ' ' + item.summary + ' ' + item.content.join(' ')).toLowerCase();
        if (item.id === 'arsenal_darksaber' || full.includes('тёмный меч')) return { color: '#94a3b8', glow: '#ffffff', isSith: true, name: 'Чёрный плазменный клинок' };
        if (item.sub === 'Ситхи' || full.includes('красн') || full.includes('багров') || full.includes('вейдер') || full.includes('сидиус')) return { color: '#ff1e42', glow: '#f43f5e', isSith: true, name: 'Багровый клинок Тёмной стороны' };
        if (full.includes('фиолетов') || full.includes('пурпурн') || full.includes('винду')) return { color: '#c084fc', glow: '#a855f7', isSith: false, name: 'Аметистовый клинок' };
        if (full.includes('белые клинки') || full.includes('белых мечей') || full.includes('асока')) return { color: '#f8fafc', glow: '#e2e8f0', isSith: false, name: 'Очищенный белый клинок' };
        if (full.includes('жёлт') || full.includes('рей скайуокер')) return { color: '#facc15', glow: '#eab308', isSith: false, name:'Золотисто-жёлтый клинок' };
        if (full.includes('зелён') || full.includes('йода') || full.includes('квай-гон')) return { color: '#4ade80', glow: '#22c55e', isSith: false, name: 'Изумрудный клинок' };
        return { color: '#38bdf8', glow: '#00f0ff', isSith: false, name: 'Кобальтовый клинок джедая' };
    }

    function applyForArticle(item) {
        clear();
        const textAll = (item.title + ' ' + item.summary + ' ' + item.content.join(' ')).toLowerCase();
        const titleEl = document.querySelector('.article-title');

        // 1. Световой меч в шапке для мечей, джедаев и ситхов
        if (item.sub === 'Световые мечи' || item.sub === 'Джедаи' || item.sub === 'Ситхи') {
            const blade = detectBladeColor(item);
            if (titleEl) {
                const saberWidget = document.createElement('div');
                saberWidget.className = 'live-saber-widget';
                saberWidget.title = 'Нажмите, чтобы включить или выключить световой меч';
                saberWidget.innerHTML = `
                    <div class="saber-hilt-ui"></div>
                    <div class="saber-blade-ui" id="activeArticleBlade" style="background:${blade.color};--blade-glow:${blade.glow};"></div>
                    <span style="font-size:0.75rem;color:#94a3b8;white-space:nowrap;">${blade.name} (клик)</span>
                `;
                saberWidget.onclick = () => {
                    const bEl = document.getElementById('activeArticleBlade');
                    bEl.classList.toggle('off');
                    SoundEngine.playLightsaber(blade.isSith);
                };
                titleEl.insertAdjacentElement('afterend', saberWidget);
            }
        }

        // 2. Пролёт кораблей на страницах звездолётов, пилотов и космических битв
        if (item.sub === 'Звездолёты и Станции' || textAll.includes('x-wing') || textAll.includes('истребител') || textAll.includes('тысячелетний сокол')) {
            const isImp = textAll.includes('tie') || textAll.includes('разрушитель') || textAll.includes('палач') || textAll.includes('звезда смерти');
            const tag = textAll.includes('x-wing') ? 'X-WING SQUADRON' : isImp ? 'IMPERIAL TIE SQUADRON' : 'STARSHIP FLYBY';
            triggerFlyby(isImp, tag);

            if (titleEl) {
                const flyBtn = document.createElement('button');
                flyBtn.className = 'action-btn secondary';
                flyBtn.style.margin = '10px 0 16px';
                flyBtn.innerHTML = '<i class="fa-solid fa-jet-fighter"></i> Запустить пролёт эскадрильи';
                flyBtn.onclick = () => triggerFlyby(isImp, tag);
                titleEl.insertAdjacentElement('afterend', flyBtn);
            }
        }

        // 3. Фоновая дуэль клинков за текстом там, где описываются поединки
        if (textAll.includes('дуэл') || textAll.includes('поедин') || textAll.includes('схватк') || item.sub === 'Ключевые битвы') {
            spawnDuelBackground();
        }

        // 4. Погодные эффекты планет
        if (textAll.includes('мустафар') || textAll.includes('лава')) spawnWeather('lava');
        else if (textAll.includes('хот') || textAll.includes('илум') || textAll.includes('ледян')) spawnWeather('snow');
        else if (textAll.includes('татуин') || textAll.includes('пустын') || textAll.includes('джакку')) spawnWeather('sand');
        else if (textAll.includes('камино') || textAll.includes('джабиим') || textAll.includes('ливн')) spawnWeather('rain');
    }

    return { applyForArticle, clear };
})();

const _holoOpenArticlePage = openArticlePage;
openArticlePage = function(id) {
    _holoOpenArticlePage(id);
    const item = SW_DATABASE.find(x => x.id === id);
    if (item) SceneFXEngine.applyForArticle(item);
};

const _fxReturnToCatalog = returnToCatalog;
returnToCatalog = function(targetTab, targetSub) {
    SceneFXEngine.clear();
    _fxReturnToCatalog(targetTab, targetSub);
};

const _fxSwitchTab = switchTab;
switchTab = function(tabKey) {
    SceneFXEngine.clear();
    _fxSwitchTab(tabKey);
};
const GALAXY_TIMELINE_ERAS = [
    { year: -3956, label: "3956 ДБЯ — Старая Республика vs Империя ситхов Ревана и Малака" },
    { year: -1000, label: "1000 ДБЯ — Битва при Руусане (Золотой век Республики)" },
    { year: -22,   label: "22–19 ДБЯ — Войны клонов (Республика vs Сепаратисты)" },
    { year: -14,   label: "14–0 ДБЯ — Расцвет Галактической Империи (Jedi: Fallen Order)" },
    { year: 4,     label: "4–5 ПБЯ — Галактическая гражданская война (Альянс vs Империя)" },
    { year: 34,    label: "34–35 ПБЯ — Вторжение Первого Ордена и Последний Орден" }
];

const GALAXY_PLANETS_DATA = [
    { id: "pl_coruscant", name: "Корусант", sector: "Центральные Миры", coords: "0, 0, 0", x: 0.1, z: 0.1, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Столица галактики и планета-город. Здесь располагались Галактический Сенат и главный Храм джедаев." },
    { id: "pl_alderaan", name: "Альдераан", sector: "Центральные Миры", coords: "M-10", x: 0.55, z: -0.35, color: 0x60a5fa,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Империя (Уничтожен в 0 ДБЯ)", "4": "Астероидное поле", "34": "Астероидное поле" },
      brief: "Мирный мир искусства и дом семьи Органа. Полностью уничтожен суперлазером первой «Звезды Смерти»." },
    { id: "pl_kamor_corellia", name: "Кореллия", sector: "Центральные Миры", coords: "M-11", x: 0.45, z: 0.45, color: 0x93c5fd,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Индустриальный гигант с кольцевыми верфями, где построили «Тысячелетний сокол» и вырос Хан Соло." },
    { id: "pl_naboo", name: "Набу", sector: "Среднее Кольцо", coords: "O-17", x: 1.1, z: 1.65, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Живописный мир озёр и водопадов, родина Падме Амидалы и императора Палпатина." },
    { id: "pl_kashyyyk", name: "Кашиик", sector: "Среднее Кольцо", coords: "P-9", x: 1.45, z: -0.75, color: 0x22c55e,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Освобождён Альянсом", "34": "Свободный мир вуки" },
      brief: "Планета многокилометровых деревьев врошир и родина благородных воинов вуки." },
    { id: "pl_mandalore", name: "Мандалор", sector: "Внешнее Кольцо", coords: "O-7", x: 1.35, z: -1.75, color: 0xf59e0b,
      control: { "-3956": "Мандалорские кланы", "-1000": "Мандалорский сектор", "-22": "Нейтральные системы / Мол", "-14": "Галактическая Империя", "4": "Осколки Империи", "34": "Объединённый Мандалор" },
      brief: "Суровый мир воинов в бескаровой броне, превращённый древними войнами с джедаями в белую пустыню." },
    { id: "pl_dathomir", name: "Датомир", sector: "Внешнее Кольцо", coords: "O-6", x: 1.15, z: -2.1, color: 0xf43f5e,
      control: { "-3956": "Мир Силы", "-1000": "Ночные сёстры", "-22": "Ночные сёстры / КНС", "-14": "Галактическая Империя", "4": "Руины кланов", "34": "Свободный мир" },
      brief: "Багровая планета болот, где ведьмы Ночных сестёр практиковали магию зелёного ихора." },
    { id: "temple_korriban_valley", name: "Коррибан", sector: "Внешнее Кольцо", coords: "R-5", x: 2.35, z: -2.35, color: 0xef4444,
      control: { "-3956": "Империя ситхов", "-1000": "Братство Тьмы ситхов", "-22": "Заброшенный мир ситхов", "-14": "Запретная зона Империи", "4": "Заброшенный мир", "34": "Последний Орден" },
      brief: "Древняя прародина Ордена ситхов и Долина Тёмных Лордов, полная гробниц владык Тьмы." }
];
GALAXY_PLANETS_DATA.push(
    { id: "pl_tatooine", name: "Татуин", sector: "Внешнее Кольцо", coords: "R-16", x: 2.45, z: 1.55, color: 0xfbbf24,
      control: { "-3956": "Корпорация Цзерка", "-1000": "Пространство Хаттов", "-22": "Картель Хаттов", "-14": "Картель Хаттов / Империя", "4": "Картель Хаттов", "34": "Свободный фронтир" },
      brief: "Пустынный мир двух солнц на краю галактики — родина Энакина и Люка Скайуокеров." },
    { id: "pl_geonosis", name: "Джеонозис", sector: "Внешнее Кольцо", coords: "R-16", x: 2.65, z: 1.75, color: 0xd97706,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Конфедерация (КНС)", "-14": "Империя (Стерилизован)", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Кольцевая планета-кузница, где началась Война клонов и создали чертежи «Звезды Смерти»." },
    { id: "pl_mustafar", name: "Мустафар", sector: "Внешнее Кольцо", coords: "L-19", x: 0.35, z: 2.55, color: 0xf97316,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Техносоюз (КНС)", "-14": "Замок Дарта Вейдера", "4": "Замок Вейдера", "34": "Первый Орден" },
      brief: "Вулканический мир лавовых рек, где Оби-Ван победил Энакина и где Вейдер возвёл свой замок." },
    { id: "pl_battle_hoth", name: "Хот", sector: "Внешнее Кольцо", coords: "K-18", x: -0.25, z: 2.35, color: 0xe0f2fe,
      control: { "-3956": "Неисследованный мир", "-1000": "Необитаемый мир", "-22": "Необитаемый мир", "-14": "Необитаемый мир", "4": "База «Эхо» → Империя", "34": "Необитаемый мир" },
      brief: "Ледяная пустыня, скрывавшая штаб-квартиру Альянса повстанцев до штурма шагоходов AT-AT." },
    { id: "pl_dagobah", name: "Дагоба", sector: "Внешнее Кольцо", coords: "M-19", x: 0.85, z: 2.45, color: 0x4ade80,
      control: { "-3956": "Дикий мир", "-1000": "Дикий мир", "-22": "Дикий мир", "-14": "Изгнание магистра Йоды", "4": "Обучение Люка Скайуокера", "34": "Заповедный мир Силы" },
      brief: "Затерянная в туманах болотная планета, ставшая прибежищем Гранд-мастера Йоды." },
    { id: "pl_kamino", name: "Камино", sector: "Дикое Пространство", coords: "S-15", x: 3.15, z: 1.25, color: 0x06b6d4,
      control: { "-3956": "Нейтральный мир", "-1000": "Вне карт Республики", "-22": "Республика (Фабрика клонов)", "-14": "Уничтожен Империей", "4": "Затопленный мир", "34": "Затопленный мир" },
      brief: "Штормовой океанический мир генетиков-каминоанцев, вырастивших Великую армию Республики." },
    { id: "pl_lothal", name: "Лотал", sector: "Внешнее Кольцо", coords: "U-7", x: 3.05, z: -1.65, color: 0xa3e635,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Освобождён повстанцами", "34": "Новая Республика" },
      brief: "Мир степей и Храма Волков, ставший первой планетой, освободившейся от имперской оккупации." },
    { id: "pl_exegol_sith_citadel", name: "Экзегол", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.75, z: -1.85, color: 0xdc2626,
      control: { "-3956": "Бастион ситхов", "-1000": "Затерянный мир", "-22": "Обсерватория ситхов", "-14": "Лаборатория Сидиуса", "4": "Верфи армады «Ксистон»", "34": "Последний Орден" },
      brief: "Скрытая за туманностью планета Вечных ситхов, где возродился Дарт Сидиус." }
);

const HYPERLANE_ROUTES = [
    ["pl_coruscant", "pl_alderaan"], ["pl_coruscant", "pl_kamor_corellia"],
    ["pl_kamor_corellia", "pl_kashyyyk"], ["pl_kashyyyk", "pl_mandalore"],
    ["pl_mandalore", "pl_dathomir"], ["pl_dathomir", "temple_korriban_valley"],
    ["pl_kamor_corellia", "pl_naboo"], ["pl_naboo", "pl_tatooine"],
    ["pl_tatooine", "pl_geonosis"], ["pl_tatooine", "pl_kamino"],
    ["pl_kamor_corellia", "pl_battle_hoth"], ["pl_battle_hoth", "pl_mustafar"],
    ["pl_mustafar", "pl_dagobah"], ["pl_kashyyyk", "pl_lothal"]
];

let mapScene, mapCamera, mapRenderer, mapControls, mapAnimId;
let mapPlanetMeshes = [];
let mapZoneRings = [];
let currentMapEraIndex = 3;
let selectedMapPlanetObj = GALAXY_PLANETS_DATA[0];
function renderStarMapTab() {
    document.getElementById('sectionBanner').style.display = 'flex';
    const subBar = document.querySelector('.sub-filters-bar');
    if (subBar) subBar.style.display = 'none';

    const grid = document.getElementById('cardsGrid');
    grid.style.display = 'block';
    grid.innerHTML = `
        <div class="holomap-wrapper">
            <div class="holomap-viewport" id="holoMapCanvasContainer">
                <div class="holomap-hud-top">
                    <div class="holomap-era-badge" id="holoEraTitle"></div>
                    <div style="font-size:0.75rem;color:#94a3b8;background:rgba(4,15,30,0.8);padding:5px 10px;border-radius:6px;border:1px solid rgba(56,189,248,0.25);">
                        ЛКМ — вращать карту | Колёсико — масштаб | Клик по планете — досье
                    </div>
                </div>
                <div class="holomap-timeline-bar">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;color:#38bdf8;font-weight:700;">
                        <span>ХРОНОЛОГИЧЕСКИЙ СКАНЕР ГАЛАКТИКИ</span>
                        <span style="font-family:'Aurebesh',monospace;font-size:0.68rem;">GALACTIC MAP</span>
                    </div>
                    <input type="range" id="galaxyEraSlider" min="0" max="5" step="1" value="${currentMapEraIndex}" oninput="updateGalaxyMapEra(this.value)">
                    <div class="holomap-era-presets" id="eraPresetButtons"></div>
                </div>
            </div>

            <aside class="holomap-inspector" id="holoPlanetInspector">
                <div>
                    <div style="font-size:0.72rem;color:var(--accent-cyan);font-weight:800;letter-spacing:1.5px;margin-bottom:8px;">
                        ГОЛОПРОЕКТОР «БОГОМОЛ» // ВЫБОР ПЛАНЕТЫ
                    </div>
                    <h2 id="inspPlanetName" style="font-family:'Orbitron',sans-serif;font-size:1.35rem;margin-bottom:6px;color:#fff;">Корусант</h2>
                    <div id="inspPlanetMeta" style="font-size:0.82rem;color:#94a3b8;margin-bottom:14px;">Сектор: Центральные Миры</div>
                    <div id="inspPlanetControl" style="padding:10px 14px;border-radius:8px;background:rgba(0,240,255,0.1);border:1px solid var(--accent-cyan);font-size:0.88rem;font-weight:700;color:#e0f2fe;margin-bottom:14px;"></div>
                    <p id="inspPlanetBrief" style="font-size:0.92rem;line-height:1.6;color:#cbd5e1;margin-bottom:18px;"></p>
                </div>
                <div>
                    <button class="action-btn" style="width:100%;justify-content:center;" id="inspOpenArticleBtn">
                        <i class="fa-solid fa-book-open"></i> Открыть полную статью о планете
                    </button>
                    <div class="faction-legend">
                        <span><i class="legend-dot" style="background:#38bdf8;"></i>Республика / Альянс</span>
                        <span><i class="legend-dot" style="background:#f43f5e;"></i>Империя / Ситхи / Первый Орден</span>
                        <span><i class="legend-dot" style="background:#f59e0b;"></i>Сепаратисты / Картели / Мандалор</span>
                    </div>
                </div>
            </aside>
        </div>
    `;

    const presetsEl = document.getElementById('eraPresetButtons');
    GALAXY_TIMELINE_ERAS.forEach((era, idx) => {
        const b = document.createElement('button');
        b.className = 'era-preset-btn' + (idx === currentMapEraIndex ? ' active' : '');
        b.textContent = era.label.split('—')[0].trim();
        b.onclick = () => {
            document.getElementById('galaxyEraSlider').value = idx;
            updateGalaxyMapEra(idx);
        };
        presetsEl.appendChild(b);
    });

    setTimeout(() => {
        initHoloGalaxyScene();
        updateGalaxyMapEra(currentMapEraIndex);
        selectMapPlanet(GALAXY_PLANETS_DATA[0]);
    }, 40);
}
function initHoloGalaxyScene() {
    const container = document.getElementById('holoMapCanvasContainer');
    if (!container) return;
    if (mapAnimId) cancelAnimationFrame(mapAnimId);
    mapPlanetMeshes = [];
    mapZoneRings = [];

    mapScene = new THREE.Scene();
    mapCamera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    mapCamera.position.set(0, 5.2, 5.6);

    mapRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    mapRenderer.setSize(container.clientWidth, container.clientHeight);
    mapRenderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(mapRenderer.domElement);

    mapControls = new THREE.OrbitControls(mapCamera, mapRenderer.domElement);
    mapControls.enableDamping = true;
    mapControls.dampingFactor = 0.06;
    mapControls.maxDistance = 12;
    mapControls.minDistance = 2.5;

    const gridHelper = new THREE.PolarGridHelper(4.2, 16, 8, 64, 0x0ea5e9, 0x0369a1);
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.28;
    mapScene.add(gridHelper);

    const dustGeo = new THREE.BufferGeometry();
    const dustPts = [];
    for (let i = 0; i < 1400; i++) {
        const arm = i % 4;
        const r = 0.3 + Math.random() * 3.7;
        const angle = arm * (Math.PI / 2) + r * 1.15 + (Math.random() - 0.5) * 0.45;
        dustPts.push(Math.cos(angle) * r, (Math.random() - 0.5) * 0.14, Math.sin(angle) * r);
    }
    dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dustPts, 3));
    mapScene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.035, transparent: true, opacity: 0.55 })));

    HYPERLANE_ROUTES.forEach(([idA, idB]) => {
        const pA = GALAXY_PLANETS_DATA.find(p => p.id === idA);
        const pB = GALAXY_PLANETS_DATA.find(p => p.id === idB);
        if (!pA || !pB) return;
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(pA.x, 0.06, pA.z),
            new THREE.Vector3(pB.x, 0.06, pB.z)
        ]);
        mapScene.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.35 })));
    });

    GALAXY_PLANETS_DATA.forEach(planet => {
        const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 20, 20),
            new THREE.MeshBasicMaterial({ color: planet.color })
        );
        sphere.position.set(planet.x, 0.08, planet.z);
        sphere.userData = planet;
        mapScene.add(sphere);
        mapPlanetMeshes.push(sphere);

        const zoneRing = new THREE.Mesh(
            new THREE.RingGeometry(0.16, 0.24, 32),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
        );
        zoneRing.rotation.x = -Math.PI / 2;
        zoneRing.position.set(planet.x, 0.03, planet.z);
        zoneRing.userData = planet;
        mapScene.add(zoneRing);
        mapZoneRings.push(zoneRing);
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    mapRenderer.domElement.addEventListener('pointerdown', (e) => {
        const rect = mapRenderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, mapCamera);
        const hits = raycaster.intersectObjects(mapPlanetMeshes);
        if (hits.length > 0) {
            SoundEngine.playUIClick();
            selectMapPlanet(hits[0].object.userData);
        }
    });

    function animateMap() {
        mapAnimId = requestAnimationFrame(animateMap);
        if (mapControls) mapControls.update();
        if (mapRenderer && mapScene && mapCamera) mapRenderer.render(mapScene, mapCamera);
    }
    animateMap();
}

function selectMapPlanet(planet) {
    selectedMapPlanetObj = planet;
    const eraKey = String(GALAXY_TIMELINE_ERAS[currentMapEraIndex].year);
    const factionText = planet.control[eraKey] || "Нейтральный сектор";

    document.getElementById('inspPlanetName').textContent = planet.name;
    document.getElementById('inspPlanetMeta').textContent = `Сектор: ${planet.sector} | Сетка: ${planet.coords}`;
    document.getElementById('inspPlanetControl').innerHTML = `<i class="fa-solid fa-flag"></i> Контроль в эпоху: ${factionText}`;
    document.getElementById('inspPlanetBrief').textContent = planet.brief;

    const btn = document.getElementById('inspOpenArticleBtn');
    if (SW_DATABASE.some(x => x.id === planet.id)) {
        btn.style.display = 'inline-flex';
        btn.onclick = () => openArticlePage(planet.id);
    } else {
        btn.style.display = 'none';
    }
}

function updateGalaxyMapEra(idxVal) {
    currentMapEraIndex = Number(idxVal);
    const eraObj = GALAXY_TIMELINE_ERAS[currentMapEraIndex];
    const eraKey = String(eraObj.year);

    const titleEl = document.getElementById('holoEraTitle');
    if (titleEl) titleEl.textContent = eraObj.label;

    document.querySelectorAll('.era-preset-btn').forEach((b, i) => b.classList.toggle('active', i === currentMapEraIndex));

    mapZoneRings.forEach(ring => {
        const status = (ring.userData.control[eraKey] || "").toLowerCase();
        if (status.includes("импер") || status.includes("ситх") || status.includes("первый орден") || status.includes("последний орден") || status.includes("вейдер") || status.includes("уничтожен")) {
            ring.material.color.setHex(0xf43f5e);
        } else if (status.includes("республик") || status.includes("альянс") || status.includes("йод") || status.includes("освобожд")) {
            ring.material.color.setHex(0x38bdf8);
        } else {
            ring.material.color.setHex(0xf59e0b);
        }
    });

    if (selectedMapPlanetObj) selectMapPlanet(selectedMapPlanetObj);
    SoundEngine.playUIHover();
}

const _mapSwitchTab = switchTab;
switchTab = function(tabKey) {
    if (tabKey === 'starmap') {
        currentTab = 'starmap';
        SoundEngine.playUIClick();
        SceneFXEngine.clear();
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === 'starmap'));
        document.getElementById('sectionTitle').textContent = "Интерактивная Голокарта Галактики";
        document.getElementById('sectionDesc').textContent = "Бортовой голопроектор в стиле «Богомола»: переключайте эпохи и нажимайте на планеты.";
        document.getElementById('bannerStats').textContent = `Картографировано ключевых миров: ${GALAXY_PLANETS_DATA.length}`;
        renderStarMapTab();
        return;
    }
    _mapSwitchTab(tabKey);
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_tython", name: "Тайтон", sector: "Глубокое Ядро", coords: "L-10", x: -0.15, z: -0.18, color: 0x38bdf8,
      control: { "-3956": "Орден джедаев", "-1000": "Заброшенный мир", "-22": "Заброшенный мир", "-14": "Скрытый мир Силы", "4": "Скрытый мир Силы", "34": "Свободный мир" },
      brief: "Колыбель Ордена дже'дайи в Глубоком Ядре, где зародились первые учения о балансе Света и Тьмы." },
    { id: "pl_byss", name: "Бисс", sector: "Глубокое Ядро", coords: "K-11", x: -0.28, z: 0.12, color: 0xef4444,
      control: { "-3956": "Неисследованный мир", "-1000": "Дикий мир", "-22": "Тайная база Палпатина", "-14": "Цитадель Императора", "4": "Тёмная Империя (Клоны)", "34": "Уничтожен Галактической пушкой" },
      brief: "Затерянный в Глубоком Ядре мир, куда Дарт Сидиус перенёс свои лаборатории клонирования и дредноуты «Затмение»." },
    { id: "pl_chandrila", name: "Чандрила", sector: "Центральные Миры", coords: "L-9", x: 0.25, z: -0.45, color: 0x60a5fa,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Первая столица Новой Республики", "34": "Новая Республика" },
      brief: "Живописный мир зелёных равнин, родина канцлера Мон Мотмы и место рождения Бена Соло." },
    { id: "pl_hosnian", name: "Хосниан-Прайм", sector: "Центральные Миры", coords: "M-12", x: 0.35, z: 0.75, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Уничтожен Базой «Старкиллер»" },
      brief: "Столица Сената Новой Республики, стёртая с лица галактики первым выстрелом Базы «Старкиллер» в 34 ПБЯ." },
    { id: "pl_onderon_dxun", name: "Ондерон и Дксун", sector: "Внутреннее Кольцо", coords: "O-9", x: 1.05, z: -0.65, color: 0x22c55e,
      control: { "-3956": "Королевство Ондерон", "-1000": "Галактическая Республика", "-22": "КНС → Партизаны Со Герреры", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Мир диких джунглей и Наездников на зверях, где Со Геррера начинал свою партизанскую войну." },
    { id: "pl_jakku", name: "Джакку", sector: "Внутреннее Кольцо", coords: "I-13", x: -0.95, z: 0.85, color: 0xfbbf24,
      control: { "-3956": "Пустынный мир", "-1000": "Пустынный мир", "-22": "Пустынный мир", "-14": "Тайная обсерватория Сидиуса", "4": "Финал войны (Битва при Джакку)", "34": "Кладбище кораблей (Дом Рей)" },
      brief: "Пустынный мир на краю Внутреннего Кольца, где в 5 ПБЯ погиб последний суперразрушитель Империи и выросла Рей." },
    { id: "pl_jedha", name: "Джедха", sector: "Среднее Кольцо", coords: "H-10", x: -1.35, z: -0.25, color: 0xf59e0b,
      control: { "-3956": "Храм Кайбера", "-1000": "Священный город джедаев", "-22": "Стражи Уиллов", "-14": "Оккупация Империи → Взорвана DS-1", "4": "Расколотая луна", "34": "Расколотая луна" },
      brief: "Холодная пустынная луна, богатая кайбер-кристаллами, ставшая первой мишенью суперлазера «Звезды Смерти»." },
    { id: "pl_naboo_ruusan", name: "Руусан", sector: "Среднее Кольцо", coords: "P-11", x: 1.55, z: 0.25, color: 0xa855f7,
      control: { "-3956": "Нейтральный мир", "-1000": "Битва Армии Света и Братства Тьмы", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Долина джедаев (Кайл Катарн)", "34": "Свободный мир" },
      brief: "Место финальной битвы Новых войн ситхов, где Дарт Бэйн уничтожил Братство Тьмы Ментальной бомбой." }
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_mon_cala", name: "Мон-Кала (Дак)", sector: "Внешнее Кольцо", coords: "U-6", x: 3.25, z: -2.05, color: 0x06b6d4,
      control: { "-3956": "Неисследованный мир", "-1000": "Галактическая Республика", "-22": "Республика (Король Ли-Чар)", "-14": "Имперская оккупация", "4": "Верфи Альянса и Новой Республики", "34": "Свободный океанический мир" },
      brief: "Океаническая родина адмирала Акбара, чьи плавучие города-лайнеры превратились в мощные крейсеры Восстания." },
    { id: "pl_ossus", name: "Оссус", sector: "Внешнее Кольцо", coords: "R-6", x: 2.55, z: -1.95, color: 0x38bdf8,
      control: { "-3956": "Великая Библиотека джедаев", "-1000": "Выжженный мир", "-22": "Заброшенные руины", "-14": "Заброшенные руины", "4": "Академия Люка Скайуокера", "34": "Академия Единых ситхов (130 ПБЯ)" },
      brief: "Древний центр знаний Ордена джедаев, сожжённый в Великой войне ситхов и позже выбранный Люком для новой академии." },
    { id: "pl_yavin4", name: "Явин-4", sector: "Внешнее Кольцо", coords: "P-6", x: 1.85, z: -2.05, color: 0x22c55e,
      control: { "-3956": "Цитадель Экзара Куна", "-1000": "Дикая луна джунглей", "-22": "Дикая луна", "-14": "Главная база Альянса повстанцев", "4": "Праксиум джедаев (Легенды)", "34": "Свободный мир" },
      brief: "Покрытая джунглями луна с пирамидами массасси, откуда Люк Скайуокер вылетел на уничтожение первой «Звезды Смерти»." },
    { id: "pl_felucia", name: "Фелуция", sector: "Внешнее Кольцо", coords: "R-6", x: 2.45, z: -1.65, color: 0xec4899,
      control: { "-3956": "Дикий мир", "-1000": "Галактическая Республика", "-22": "КНС → 327-й корпус Республики", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Яркая планета гигантских светящихся грибов и хищной флоры, где во время Приказа 66 погибла Аайла Секура." },
    { id: "pl_utapau", name: "Утапау", sector: "Внешнее Кольцо", coords: "N-19", x: 1.05, z: 2.75, color: 0x94a3b8,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Оккупация Гривуса → Республика", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Мир гигантских карстовых провалов, где Оби-Ван Кеноби победил генерала Гривуса в финале Войн клонов." },
    { id: "pl_scarif", name: "Скариф", sector: "Внешнее Кольцо", coords: "S-15", x: 2.95, z: 1.05, color: 0x2dd4bf,
      control: { "-3956": "Дикий архипелаг", "-1000": "Дикий архипелаг", "-22": "Нейтральный мир", "-14": "Цитадель архивов DS-1 (0 ДБЯ)", "4": "Опалённый архипелаг", "34": "Свободный мир" },
      brief: "Тропический мир-архив Империи, где отряд «Изгой-один» ценой жизни похитил чертежи «Звезды Смерти»." },
    { id: "pl_ryloth", name: "Рилот", sector: "Внешнее Кольцо", coords: "R-17", x: 2.65, z: 2.15, color: 0xf97316,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "КНС → Освобождён Республикой", "-14": "Имперская оккупация (Чам Синдулла)", "4": "Свободный Рилот", "34": "Новая Республика" },
      brief: "Родина тви'леков и Геры Синдуллы, где партизаны устроили покушение на Императора Палпатина и Дарта Вейдера." },
    { id: "pl_bespin", name: "Беспин", sector: "Внешнее Кольцо", coords: "K-18", x: -0.45, z: 2.15, color: 0xf472b6,
      control: { "-3956": "Неисследованный гигант", "-1000": "Нейтральная колония", "-22": "Нейтральный мир", "-14": "Облачный город Лэндо Калриссиана", "4": "Оккупирован Вейдером → Освобождён", "34": "Свободный порт" },
      brief: "Газовый гигант с парящим Облачным городом добычи газа тибанна, место роковой дуэли Вейдера и Люка." },
    { id: "pl_sullust_endor", name: "Эндор", sector: "Внешнее Кольцо", coords: "H-16", x: -1.45, z: 1.85, color: 0x4ade80,
      control: { "-3956": "Неисследованный мир", "-1000": "Дикий лесной спутник", "-22": "Дикий лесной спутник", "-14": "Строительство Звезды Смерти II", "4": "Гибель Императора и DS-2 (4 ПБЯ)", "34": "Заповедный мир эвоков" },
      brief:"Лесистый спутник газового гиганта, над которым флот Альянса и племя эвоков сокрушили Галактическую Империю." },
    { id: "pl_malachor", name: "Малакор V", sector: "Внешнее Кольцо", coords: "S-4", x: 2.85, z: -2.65, color: 0x991b1b,
      control: { "-3956": "Финал Мандалорских войн / Трайус", "-1000": "Запретный мёртвый мир", "-22": "Запретный мир", "-14": "Храм ситхов (Дуэль Асоки и Вейдера)", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Расколотый гравитационным оружием мир ситхов, где Асока Тано сразилась с Дартом Вейдером." },
    { id: "pl_ilum", name: "Илум (Старкиллер)", sector: "Неизведанные Регионы", coords: "G-7", x: -1.95, z: -1.35, color: 0xbae6fd,
      control: { "-3956": "Священный мир джедаев", "-1000": "Храм обряда Сбора", "-22": "Храм обряда Сбора", "-14": "Кристальные шахты Империи", "4": "Секретная стройка Первого Ордена", "34": "База «Старкиллер» → Новая звезда" },
      brief: "Священная ледяная планета кайбер-кристаллов, переделанная Первым Орденом в супероружие «Старкиллер»." },
    { id: "pl_csilla", name: "Ксилла (Доминация чиссов)", sector: "Неизведанные Регионы", coords: "F-8", x: -2.45, z: -0.95, color: 0x3b82f6,
      control: { "-3956": "Доминация чиссов", "-1000": "Доминация чиссов", "-22": "Доминация чиссов (Траун)", "-14": "Доминация чиссов", "4": "Доминация чиссов", "34": "Доминация чиссов" },
      brief: "Ледяная столица закрытой звёздной империи чиссов в Неизведанных Регионах, откуда родом гранд-адмирал Траун." },
    { id: "pl_ahchto", name: "Ак-То", sector: "Неизведанные Регионы", coords: "F-13", x: -2.55, z: 0.95, color: 0x0ea5e9,
      control: { "-3956": "Первый Храм джедаев", "-1000": "Затерянный мир", "-22": "Затерянный мир", "-14": "Затерянный мир", "4": "Затерянный мир", "34": "Изгнание Люка Скайуокера" },
      brief: "Океанический мир на краю Неизведанных Регионов, где был основан самый первый Храм джедаев." },
    { id: "pl_kessel", name: "Кессель", sector: "Внешнее Кольцо", coords: "T-10", x: 3.15, z: -0.35, color: 0xd97706,
      control: { "-3956": "Спайсовые шахты", "-1000": "Синдикат Пайков", "-22": "Синдикат Пайков", "-14": "Империя / Пайки (Рейд Хана Соло)", "4": "Свободные рудники", "34": "Свободный сектор" },
      brief: "Планета-каторга у вихря чёрных дыр, через который Хан Соло провёл «Тысячелетний сокол» за 12 парсеков." },
    { id: "pl_koboh", name: "Кобо и Таналорр", sector: "Внешнее Кольцо", coords: "Q-18", x: 2.15, z: 2.45, color: 0xa855f7,
      control: { "-3956": "Неисследованный мир", "-1000": "Расцвет Республики (Даган Гера)", "-22": "Заброшенный фронтир", "-14": "Убежище Кэла Кестиса (9 ДБЯ)", "4": "Скрытый Путь (Таналорр)", "34": "Свободный мир" },
      brief: "Пограничный мир старателей у туманности Бездны Кобо, скрывающей недосягаемую планету-убежище Таналорр." },
    { id: "pl_crait", name: "Крэйт", sector: "Внешнее Кольцо", coords: "N-17", x: 0.95, z: 1.95, color: 0xf43f5e,
      control: { "-3956": "Необитаемый мир", "-1000": "Необитаемый мир", "-22": "Необитаемый мир", "-14": "Секретный аванпост Бэйла Органы", "4": "Заброшенный бункер", "34": "Битва при Крэйте (Проекция Люка)" },
      brief: "Соляной мир с ярко-красной почвой, где Люк Скайуокер задержал армию Первого Ордена проекцией Силы." }
);
HYPERLANE_ROUTES.push(
    ["pl_coruscant", "pl_tython"], ["pl_coruscant", "pl_byss"], ["pl_coruscant", "pl_chandrila"],
    ["pl_coruscant", "pl_hosnian"], ["pl_coruscant", "pl_jedha"], ["pl_chandrila", "pl_onderon_dxun"],
    ["pl_onderon_dxun", "pl_yavin4"], ["pl_yavin4", "pl_ossus"], ["pl_ossus", "pl_felucia"],
    ["pl_felucia", "pl_mon_cala"], ["pl_ossus", "pl_malachor"], ["pl_kamor_corellia", "pl_jakku"],
    ["pl_kashyyyk", "pl_naboo_ruusan"], ["pl_naboo_ruusan", "pl_kessel"], ["pl_naboo", "pl_utapau"],
    ["pl_utapau", "pl_koboh"], ["pl_tatooine", "pl_scarif"], ["pl_tatooine", "pl_ryloth"],
    ["pl_naboo", "pl_crait"], ["pl_battle_hoth", "pl_sullust_endor"], ["pl_jedha", "pl_ilum"],
    ["pl_ilum", "pl_csilla"], ["pl_jakku", "pl_ahchto"]
);

// Умный переход по кнопке «Подробнее узнать про планету»
function goToPlanetFullArticle(planetObj) {
    SoundEngine.playUIClick();
    // 1. Прямое совпадение по ID
    if (SW_DATABASE.some(x => x.id === planetObj.id)) {
        openArticlePage(planetObj.id);
        return;
    }
    // 2. Поиск по названию планеты среди всех статей в базе
    const cleanName = planetObj.name.split('(')[0].split(' ')[0].trim().toLowerCase();
    const matched = SW_DATABASE.find(x =>
        x.title.toLowerCase().includes(cleanName) ||
        x.summary.toLowerCase().includes(cleanName)
    );
    if (matched) {
        openArticlePage(matched.id);
        return;
    }
    // 3. Если статья ещё готовится в следующих выпусках — открываем вкладку «Планеты» и фильтруем поиск
    switchTab('planets');
    const searchInput = document.getElementById('globalSearch');
    if (searchInput) {
        searchInput.value = planetObj.name.split('(')[0].trim();
        searchInput.dispatchEvent(new Event('input'));
    }
}

const _prevSelectMapPlanet = selectMapPlanet;
selectMapPlanet = function(planet) {
    _prevSelectMapPlanet(planet);
    const btn = document.getElementById('inspOpenArticleBtn');
    if (btn) {
        btn.style.display = 'inline-flex';
        btn.innerHTML = '<i class="fa-solid fa-book-open"></i> Подробнее узнать про планету';
        btn.onclick = () => goToPlanetFullArticle(planet);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_prakith", name: "Пракит", sector: "Глубокое Ядро", coords: "K-10", x: -0.22, z: -0.05, color: 0xef4444,
      control: { "-3956": "Цитадель Дарта Андедду", "-1000": "Запретный мир", "-22": "Республика", "-14": "Галактическая Империя", "4": "Осколки Империи", "34": "Свободный мир" },
      brief: "Мрачный вулканический мир в Глубоком Ядре, служивший цитаделью бессмертному ситху Дарту Андедду." },
    { id: "pl_empress_teta", name: "Императрица Тета (Корос-Майор)", sector: "Глубокое Ядро", coords: "L-10", x: -0.08, z: 0.24, color: 0x38bdf8,
      control: { "-3956": "Культ Кратов / Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Богатый углеродными рудниками мир Глубокого Ядра, где в древности возник тёмный культ Кратов." },
    { id: "pl_khomm", name: "Кхомм", sector: "Глубокое Ядро", coords: "L-12", x: -0.12, z: 0.36, color: 0x94a3b8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Мир закрытой цивилизации кхоммцев, веками поддерживавших неизменное общество с помощью самоклонирования." },
    { id: "pl_kalist", name: "Калист VI", sector: "Глубокое Ядро", coords: "K-12", x: -0.34, z: 0.26, color: 0x64748b,
      control: { "-3956": "Неизвестно", "-1000": "Неизвестно", "-22": "Республика", "-14": "Имперский лагерь", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Малоизученный мир Глубокого Ядра. Подробные сведения о планете в открытых архивах отсутствуют." },
    { id: "pl_anaxes", name: "Анаксис", sector: "Центральные Миры", coords: "L-9", x: 0.18, z: -0.28, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Республика (Штаб флота)", "-14": "Империя → Разрушен катаклизмом", "4": "Астероидный пояс", "34": "Астероидный пояс" },
      brief: "Древняя морская крепость и верфь Республики, расколовшаяся на астероиды из-за взрыва в недрах после падения Империи." },
    { id: "pl_alsakan", name: "Алсакан", sector: "Центральные Миры", coords: "L-9", x: 0.28, z: -0.15, color: 0x60a5fa,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Древний соперник Корусанта за звание столицы Республики, покрытый океанами и парящими городами." },
    { id: "pl_brentaal", name: "Брентаал IV", sector: "Центральные Миры", coords: "L-9", x: 0.42, z: -0.22, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Главный торговый перекрёсток галактики на пересечении Перлемианского и Хайдианского гиперпутей." },
    { id: "pl_tinnel", name: "Тиннель IV", sector: "Центральные Миры", coords: "M-10", x: 0.62, z: -0.12, color: 0x64748b,
      control: { "-3956": "Старая Республика", "-1000": "Республика", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Промышленная планета Центральных Миров. Подробные сведения о поздней истории мира отсутствуют." }
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_humbarine", name: "Хамбарин", sector: "Центральные Миры", coords: "M-10", x: 0.68, z: 0.02, color: 0x94a3b8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Выжжен флотом Гривуса", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Один из миров-основателей Республики, полностью выжженный орбитальной бомбардировкой генерала Гривуса в Войнах клонов." },
    { id: "pl_duro", name: "Дуро", sector: "Центральные Миры", coords: "M-11", x: 0.52, z: 0.32, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "КНС → Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Родина синекожих звездоплавателей дуросов (включая Кэда Бэйна), живущих в гигантских орбитальных городах над отравленной поверхностью." },
    { id: "pl_rendili", name: "Рендили", sector: "Центральные Миры", coords: "M-11", x: 0.58, z: 0.58, color: 0x60a5fa,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Республика (Верфи Дредноутов)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Знаменитые корабельные верфи Центральных Миров, создавшие тяжёлые крейсеры типа «Дредноут»." },
    { id: "pl_nubia", name: "Нубия", sector: "Центральные Миры", coords: "M-11", x: 0.38, z: 0.62, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Индустриальный мир, поставлявший гипердвигатели J-типа для королевских яхт Набу." },
    { id: "pl_cato_neimoidia", name: "Кейто-Неймодия", sector: "Колонии", coords: "N-11", x: 0.85, z: 0.35, color: 0xf59e0b,
      control: { "-3956": "Нейтральный мир", "-1000": "Торговая Федерация", "-22": "КНС (Города-мосты)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Богатейший мир-кошелёк Торговой Федерации с городами, подвешенными на гигантских мостах между скалами." },
    { id: "pl_carida", name: "Карида", sector: "Колонии", coords: "M-9", x: 0.82, z: -0.42, color: 0xf43f5e,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Военная академия Республики", "-14": "Главная Имперская академия", "4": "Уничтожен Суперразрушителем", "34": "Астероидное поле" },
      brief: "Мир с повышенной гравитацией и главная военная академия штурмовиков Галактической Империи." },
    { id: "pl_fondor", name: "Фондор", sector: "Колонии", coords: "L-13", x: 0.15, z: 0.92, color: 0xf43f5e,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Верфи суперразрушителя «Палач»", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Крупнейшие орбитальные верфи Колоний, где был построен личный суперразрушитель Дарта Вейдера «Палач»." },
    { id: "pl_balmorra", name: "Балморра", sector: "Колонии", coords: "M-10", x: 0.78, z: -0.18, color: 0xf59e0b,
      control: { "-3956": "Республика / Империя ситхов", "-1000": "Галактическая Республика", "-22": "КНС (Заводы дроидов)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Планета-фабрика по производству боевых дроидов, шагоходов и тяжёлой бронетехники." }
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_thyferra", name: "Тайферра", sector: "Внутреннее Кольцо", coords: "L-14", x: 0.25, z: 1.18, color: 0x22c55e,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Монополия бакты)", "-14": "Галактическая Империя", "4": "Картель Бакты → Новая Республика", "34": "Новая Республика" },
      brief: "Единственный мир в галактике, где производится целебная жидкость бакта." },
    { id: "pl_yagdhul", name: "Яг'Дул", sector: "Внутреннее Кольцо", coords: "L-14", x: 0.08, z: 1.25, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Мир инсектоидов гивинов с чудовищными приливами, создаваемыми тремя лунами." },
    { id: "pl_bogano", name: "Богано", sector: "Внешнее Кольцо", coords: "Q-18", x: 1.95, z: 2.35, color: 0x38bdf8,
      control: { "-3956": "Цивилизация Зеффо", "-1000": "Необитаемый мир", "-22": "Тайное хранилище Кордовы", "-14": "Посещён Кэлом Кестисом (14 ДБЯ)", "4": "Необитаемый мир", "34": "Необитаемый мир" },
      brief: "Безлюдная планета травянистых мес с древним Хранилищем Зеффо, где хранился голокрон Ордена." },
    { id: "pl_zeffo", name: "Зеффо", sector: "Внешнее Кольцо", coords: "Q-17", x: 1.82, z: 2.12, color: 0x94a3b8,
      control: { "-3956": "Древние мудрецы Зеффо", "-1000": "Заброшенный мир", "-22": "Заброшенный мир", "-14": "Имперские раскопки (Проект «Бурильщик»)", "4": "Заброшенный мир", "34": "Ничего не известно" },
      brief: "Ветреный горный мир исчезнувшей расы чувствительных к Силе мудрецов Зеффо." },
    { id: "pl_bracca", name: "Бракка", sector: "Среднее Кольцо", coords: "O-14", x: 1.25, z: 1.15, color: 0xf97316,
      control: { "-3956": "Неизвестно", "-1000": "Нейтральный мир", "-22": "Галактическая Республика", "-14": "Гильдия утилизаторов (Кэл Кестис)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Индустриальная планета-свалка, где рабочие разрезали списанные крейсеры Войн клонов." },
    { id: "pl_nur", name: "Нур (Крепость Инквизитория)", sector: "Внешнее Кольцо", coords: "L-19", x: 0.48, z: 2.68, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Подводная база Инквизитория", "4": "Заброшенная база", "34": "Ничего не известно" },
      brief: "Океаническая луна системы Мустафар, в глубинах которой скрывалась неприступная подводная цитадель Инквизитория." },
    { id: "pl_morak", name: "Морак", sector: "Внешнее Кольцо", coords: "P-17", x: 1.65, z: 1.95, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Имперский завод ридониума", "4": "Осколки Империи (9 ПБЯ)", "34": "Ничего не известно" },
      brief: "Лесистый мир с секретным имперским заводом по переработке взрывоопасного топлива ридониума." },
    { id: "pl_nevarro", name: "Неварро", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.05, z: 1.45, color: 0xf59e0b,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Нейтральный мир", "-14": "Гарнизон Империи", "4": "Торговый порт Грифа Карги", "34": "Свободный мир" },
      brief: "Вулканическая планета Внешнего Кольца, ставшая штабом Гильдии охотников за головами и домом Дина Джарина." }
);

HYPERLANE_ROUTES.push(
    ["pl_tython", "pl_prakith"], ["pl_tython", "pl_empress_teta"], ["pl_empress_teta", "pl_khomm"],
    ["pl_coruscant", "pl_anaxes"], ["pl_anaxes", "pl_alsakan"], ["pl_alsakan", "pl_brentaal"],
    ["pl_brentaal", "pl_carida"], ["pl_coruscant", "pl_duro"], ["pl_duro", "pl_rendili"],
    ["pl_rendili", "pl_cato_neimoidia"], ["pl_kamor_corellia", "pl_fondor"], ["pl_fondor", "pl_thyferra"],
    ["pl_thyferra", "pl_yagdhul"], ["pl_naboo", "pl_bracca"], ["pl_koboh", "pl_bogano"],
    ["pl_bogano", "pl_zeffo"], ["pl_mustafar", "pl_nur"], ["pl_tatooine", "pl_nevarro"]
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_ord_mantell", name: "Орд-Мантелл", sector: "Среднее Кольцо", coords: "L-7", x: 0.35, z: -1.15, color: 0xf59e0b,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Республика / Чёрное солнце", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Планета-свалка и пристанище наёмников, где Бракованная партия выполняла заказы Сид." },
    { id: "pl_pantora", name: "Пантора", sector: "Внешнее Кольцо", coords: "M-19", x: 0.72, z: 2.62, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Галактическая Республика", "-22": "Республика (Барон Папаноида)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Луна ледяной планеты Орто-Плутония, населённая синекожими панторанцами во главе с сенатором Чучи." },
    { id: "pl_saleucami", name: "Салукемай", sector: "Внешнее Кольцо", coords: "S-8", x: 2.75, z: -0.95, color: 0x22c55e,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "КНС → Осада Республики", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Мир геотермальных кратеров, где поселился дезертир-клон Кат Локуэйн и погибла мастер Стасс Алли." },
    { id: "pl_christophsis", name: "Кристофсис", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.25, z: 1.35, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Галактическая Республика", "-22": "КНС → Освобождён Энакином", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Планета гигантских кристаллических небоскрёбов, где Асока Тано стала падаваном Энакина Скайуокера." },
    { id: "pl_sullust", name: "Салласт", sector: "Внешнее Кольцо", coords: "M-17", x: 0.65, z: 2.05, color: 0xf97316,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Корпорация СороСууб)", "-14": "Галактическая Империя", "4": "Сбор флота Альянса (4 ПБЯ)", "34": "Новая Республика" },
      brief: "Вулканический мир подземных городов и верфей, откуда флот Восстания вылетел на Битву при Эндоре." },
    { id: "pl_eridu", name: "Эриаду", sector: "Внешнее Кольцо", coords: "M-18", x: 0.78, z: 2.22, color: 0xf43f5e,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Семья Таркинов)", "-14": "Галактическая Империя", "4": "Осколки Империи", "34": "Первый Орден" },
      brief: "Индустриальный мир Внешнего Кольца и суровая родина гранд-моффа Уилхаффа Таркина." },
    { id: "pl_dromund_kaas", name: "Дромунд-Каас", sector: "Внешнее Кольцо", coords: "R-5", x: 2.55, z: -2.52, color: 0xdc2626,
      control: { "-3956": "Столица Империи ситхов", "-1000": "Пророки Тёмной стороны", "-22": "Заброшенный мир ситхов", "-14": "Запретная зона Империи", "4": "Заброшенный мир", "34": "Ничего не известно" },
      brief: "Мир вечных гроз и кислотных дождей — столица Возрождённой Империи ситхов Вишейта." },
    { id: "pl_manaan", name: "Манаан", sector: "Внутреннее Кольцо", coords: "O-11", x: 1.25, z: 0.15, color: 0x0ea5e9,
      control: { "-3956": "Нейтралитет селкатов (Кольто)", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Океаническая планета расы селкатов с плавучим городом Ахто-Сити, монополист целебного кольто." }
);

GALAXY_PLANETS_DATA.push(
    { id: "pl_taris", name: "Тарис", sector: "Внешнее Кольцо", coords: "N-7", x: 0.95, z: -1.45, color: 0x94a3b8,
      control: { "-3956": "Бомбардирован Дартом Малаком", "-1000": "Восстанавливаемый мир", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Некогда богатый мегаполис Внешнего Кольца, выжженный с орбиты флотом Дарта Малака в 3956 ДБЯ." },
    { id: "pl_ren_var", name: "Рен-Вар", sector: "Внешнее Кольцо", coords: "Q-6", x: 2.15, z: -1.85, color: 0xe0f2fe,
      control: { "-3956": "Изгнание Улика Кель-Дромы", "-1000": "Необитаемый мир", "-22": "Аванпост Республики", "-14": "Имперский пост", "4": "Необитаемый мир", "34": "Ничего не известно" },
      brief: "Безжизненная ледяная планета, где лишённый Силы Улик Кель-Дрома провёл последние годы жизни." },
    { id: "pl_katarr", name: "Катарр", sector: "Среднее Кольцо", coords: "O-14", x: 1.38, z: 1.28, color: 0x64748b,
      control: { "-3956": "Опустошён Дартом Нихилусом", "-1000": "Мёртвый мир", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Колония миралук, всю жизнь на которой одним усилием воли поглотил Дарт Нихилус в 3952 ДБЯ." },
    { id: "pl_abafar", name: "Абафар", sector: "Внешнее Кольцо", coords: "S-7", x: 2.95, z: -1.25, color: 0xfbbf24,
      control: { "-3956": "Ничего не известно", "-1000": "Необитаемый мир", "-22": "Шахты ридониума КНС", "-14": "Галактическая Империя", "4": "Пустынный мир", "34": "Ничего не известно" },
      brief: "Планета ослепительной белой пустыни «Пустота», где потерявший память клон Грегор спас отряд дроидов." },
    { id: "pl_kijimi", name: "Киджими", sector: "Среднее Кольцо", coords: "M-17", x: 0.55, z: 1.92, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Нейтральный мир", "-14": "Галактическая Империя", "4": "Гильдия контрабандистов", "34": "Уничтожен разрушителем «Ксистон»" },
      brief: "Холодный горный мир контрабандистов, взорванный суперлазером звездолёта Последнего Ордена в 35 ПБЯ." },
    { id: "pl_batuu", name: "Батуу", sector: "Внешнее Кольцо", coords: "G-15", x: -1.85, z: 1.55, color: 0xf59e0b,
      control: { "-3956": "Ничего не известно", "-1000": "Древний торговый форпост", "-22": "Встреча Энакина и Трауна", "-14": "Аванпост Чёрный Шпиль", "4": "Свободный фронтир", "34": "База Сопротивления и Первого Ордена" },
      brief: "Пограничный мир окаменевших гигантских деревьев на краю Неизведанных Регионов." },
    { id: "pl_zakuul", name: "Закуул", sector: "Дикое Пространство", coords: "Неизвестно", x: -3.15, z: 2.15, color: 0xfacc15,
      control: { "-3956": "Столица Вечной Империи Валкориона", "-1000": "Затерянный мир", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Болотный мир в Диком Пространстве, превращённый Императором Валкорионом в центр Вечной Империи (Легенды)." },
    { id: "pl_lira_san", name: "Лира-Сан", sector: "Дикое Пространство", coords: "Скрыто", x: 3.45, z: -2.45, color: 0xa855f7,
      control: { "-3956": "Прародина ласатов", "-1000": "Затерянный мир за имплозией", "-22": "Затерянный мир", "-14": "Обнаружен Зебом Оррелиозом", "4": "Новый дом народа ласатов", "34": "Свободный мир" },
      brief: "Таинственная прародина расы ласатов, скрытая за непроходимым скоплением коллапсирующих звёзд." }
);

HYPERLANE_ROUTES.push(
    ["pl_brentaal", "pl_ord_mantell"], ["pl_ord_mantell", "pl_taris"], ["pl_ossus", "pl_ren_var"],
    ["pl_temple_korriban_valley", "pl_dromund_kaas"], ["pl_saleucami", "pl_abafar"],
    ["pl_naboo", "pl_kijimi"], ["pl_kijimi", "pl_sullust"], ["pl_sullust", "pl_eridu"],
    ["pl_eridu", "pl_pantora"], ["pl_tatooine", "pl_christophsis"], ["pl_jakku", "pl_batuu"]
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_bastion", name: "Бастион", sector: "Внешнее Кольцо", coords: "K-3", x: -0.55, z: -2.95, color: 0xf43f5e,
      control: { "-3956": "Ничего не известно", "-1000": "Неисследованный мир", "-22": "Республика (Сартинйаниан)", "-14": "Галактическая Империя", "4": "Столица Осколков Империи", "34": "Цитадель Империи Фела (130 ПБЯ)" },
      brief: "Неприступная планета-крепость в далёком северном секторе Внешнего Кольца, ставшая столицей Осколков Империи Пеллеона и династии Фелов." },
    { id: "pl_mygeeto", name: "Майгито", sector: "Внешнее Кольцо", coords: "K-4", x: -0.35, z: -2.65, color: 0xbae6fd,
      control: { "-3956": "Ничего не известно", "-1000": "Банковский клан", "-22": "КНС (Хранилища Муунилинста)", "-14": "Галактическая Империя", "4": "Осколки Империи", "34": "Свободный мир" },
      brief: "Кристаллический ледяной мир Межгалактического банковского клана, где во время Приказа 66 погиб Ки-Ади-Мунди." },
    { id: "pl_muunilinst", name: "Муунилинст", sector: "Внешнее Кольцо", coords: "K-4", x: -0.42, z: -2.45, color: 0xfbbf24,
      control: { "-3956": "Нейтральный мир", "-1000": "Банковский клан", "-22": "КНС → Захвачен Оби-Ваном", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Финансовая столица галактики и родина расы муунов, контролировавших Межгалактический банковский клан." },
    { id: "pl_serenno", name: "Серенно", sector: "Внешнее Кольцо", coords: "P-5", x: 1.65, z: -2.42, color: 0xef4444,
      control: { "-3956": "Империя ситхов", "-1000": "Галактическая Республика", "-22": "Родовой замок графа Дуку (КНС)", "-14": "Бомбардирован Империей", "4": "Руины замка", "34": "Свободный мир" },
      brief: "Аристократический мир графа Дуку, подвергшийся орбитальной бомбардировке Империи сразу после Войн клонов." },
    { id: "pl_florrum", name: "Флоррум", sector: "Внешнее Кольцо", coords: "R-5", x: 2.15, z: -2.25, color: 0xd97706,
      control: { "-3956": "Ничего не известно", "-1000": "Дикий мир", "-22": "Банда пиратов Хондо Онаки", "-14": "Заброшенная база", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Вулканический мир серных гейзеров, служивший логовом космических пиратов Хондо Онаки." },
    { id: "pl_saleucami_oba_diah", name: "Оба-Диа", sector: "Внешнее Кольцо", coords: "T-10", x: 2.95, z: -0.45, color: 0xa855f7,
      control: { "-3956": "Ничего не известно", "-1000": "Синдикат Пайков", "-22": "Синдикат Пайков (Гибель Сайфо-Диаса)", "-14": "Синдикат Пайков / Империя", "4": "Синдикат Пайков", "34": "Свободный мир" },
      brief: "Мрачный скалистый мир на входе в сектор Кессель, родная планета наркокартеля Синдикат Пайков." },
    { id: "pl_mon_gazza_nal", name: "Нар-Шаддаа", sector: "Внешнее Кольцо", coords: "S-12", x: 2.85, z: 0.35, color: 0xf59e0b,
      control: { "-3956": "Торговый пост хаттов", "-1000": "Картель Хаттов", "-22": "Картель Хаттов", "-14": "Картель Хаттов", "4": "Картель Хаттов", "34": "Свободный мегаполис" },
      brief: "Луна контрабандистов на орбите Нал-Хатты — вертикальный неоновый мегаполис, где можно купить что угодно." },
    { id: "pl_toy_daria", name: "Тойдария", sector: "Внешнее Кольцо", coords: "R-11", x: 2.55, z: 0.15, color: 0x22c55e,
      control: { "-3956": "Нейтральный мир", "-1000": "Королевство Тойдария", "-22": "Союзник Республики (Король Катуунко)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Болотистый мир крылатых тойдарианцев (родина Уотто), устойчивых к ментальному внушению Силы." },
    { id: "pl_rodia", name: "Родия", sector: "Внешнее Кольцо", coords: "R-16", x: 2.35, z: 1.85, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Сенатор Онаконда Фарр)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Джунглевый мир охотников-родианцев, откуда родом наёмник Гридо." },
    { id: "pl_rishi_planet", name: "Риши", sector: "Внешнее Кольцо", coords: "S-15", x: 3.05, z: 1.15, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Республика (Аванпост у Камино)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Тропическая планета у входа в Лабиринт Риши, луна которой прикрывала подступы к Камино." }
);

GALAXY_PLANETS_DATA.push(
    { id: "pl_malastare", name: "Маластар", sector: "Среднее Кольцо", coords: "N-16", x: 0.95, z: 1.55, color: 0xf97316,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Пробуждение зверя Зилло)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Топливный мир гранов и дагов (родина Себульбы), где Республика испытала электро-протонную бомбу." },
    { id: "pl_poly_sullust_eriadu", name: "Пентархия / Бакура", sector: "Дикое Пространство", coords: "G-16", x: -1.95, z: 1.95, color: 0x38bdf8,
      control: { "-3956": "Неисследованный мир", "-1000": "Неисследованный мир", "-22": "Колония Бакура", "-14": "Галактическая Империя", "4": "Перемирие с сси-руук (4 ПБЯ)", "34": "Свободный мир" },
      brief: "Далёкий аграрный мир на краю Дикого Пространства, где сразу после Эндора Альянс и Империя объединились против пришельцев сси-руук." },
    { id: "pl_rakata_prime", name: "Лехон (Раката-Прайм)", sector: "Неизведанные Регионы", coords: "G-11", x: -1.75, z: 0.15, color: 0xef4444,
      control: { "-3956": "Храм Древних / Звёздная Кузница", "-1000": "Запретный мир", "-22": "Затерянный мир", "-14": "Затерянный мир", "4": "Затерянный мир", "34": "Ничего не известно" },
      brief: "Тропический океанический мир исчезнувшей Бесконечной Империи раката, на орбите которого висела Звёздная Кузница." },
    { id: "pl_myrkr", name: "Миркр", sector: "Внутреннее Кольцо", coords: "N-7", x: 0.92, z: -1.18, color: 0x4ade80,
      control: { "-3956": "Дикий мир", "-1000": "Дикий мир", "-22": "Нейтральный мир", "-14": "Контрабандисты Тэлона Каррде", "4": "Охота Трауна за исаламири", "34": "Свободный мир" },
      brief: "Лесная планета с богатыми металлом деревьями, родина ящериц исаламири, создающих пузыри без Силы." },
    { id: "pl_honoghr", name: "Хоногр", sector: "Внешнее Кольцо", coords: "T-11", x: 3.12, z: -0.15, color: 0x94a3b8,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Отравлен в Войнах клонов", "-14": "Вассал Дарта Вейдера (Ногри)", "4": "Освобождён Леей Органой", "34": "Свободный мир" },
      brief: "Отравленный химическим оружием мир смертоносных воинов ногри, служивших личными убийцами Вейдера и Трауна." },
    { id: "pl_waytand_tantiss", name: "Вейланд (Гора Тантисс)", sector: "Внешнее Кольцо", coords: "N-7", x: 1.08, z: -1.32, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Дикий мир", "-22": "Дикий мир", "-14": "Секретная база клонирования (Доктор Хемлок)", "4": "Хранилище Палпатина (Джоруус К'баот)", "34": "Заброшенные руины" },
      brief: "Лесистый мир с секретной имперской лабораторией внутри горы Тантисс, где проводились опыты над клонами." },
    { id: "pl_kaller", name: "Каллер", sector: "Внешнее Кольцо", coords: "S-8", x: 2.68, z: -1.12, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Приказ 66 (Гибель Депы Биллабы)", "-14": "Галактическая Империя", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Заснеженный лесной мир, где Калеб Дьюм (Кэнан Джаррус) пережил Приказ 66 и встретил Бракованную партию." },
    { id: "pl_atu_noor_unknown", name: "Нуурия / Сектор Аноат", sector: "Внешнее Кольцо", coords: "K-18", x: -0.35, z: 2.25, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Нейтральный сектор", "-14": "Галактическая Империя", "4": "Железная блокада Аноата", "34": "Ничего не известно" },
      brief: "Малоизученный сектор рядом с Хотом и Беспином. Подробные сведения о большинстве планет сектора отсутствуют." },
    { id: "pl_dathomir_peridea", name: "Перидея (Другая Галактика)", sector: "Дикое Пространство", coords: "Вне карты", x: 3.85, z: -2.85, color: 0xa855f7,
      control: { "-3956": "Древняя империя Датомира", "-1000": "Великие Матери и Ноти", "-22": "Затерянный мир", "-14": "Изгнание Трауна и Эзры (1 ДБЯ)", "4": "Изгнание Трауна и Эзры", "34": "Бэйлан Сколл и Шин Хати" },
      brief: "Древний мир в соседней галактике на краю пути миграции пурргилов, откуда вернулся гранд-адмирал Траун." },
    { id: "pl_unknown_deep_void", name: "Сектор 7G / Пустошь Хаоса", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.35, z: -0.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная область гравитационных аномалий. Ничего не известно." }
);

HYPERLANE_ROUTES.push(
    ["pl_ord_mantell", "pl_bastion"], ["pl_bastion", "pl_mygeeto"], ["pl_mygeeto", "pl_muunilinst"],
    ["pl_yavin4", "pl_serenno"], ["pl_serenno", "pl_florrum"], ["pl_kessel", "pl_saleucami_oba_diah"],
    ["pl_mon_gazza_nal", "pl_toy_daria"], ["pl_tatooine", "pl_rodia"], ["pl_naboo", "pl_malastare"],
    ["pl_batuu", "pl_poly_sullust_eriadu"], ["pl_jedha", "pl_rakata_prime"], ["pl_ord_mantell", "pl_myrkr"],
    ["pl_myrkr", "pl_waytand_tantiss"], ["pl_kessel", "pl_honoghr"]
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_ziost", name: "Зиост", sector: "Внешнее Кольцо", coords: "R-5", x: 2.25, z: -2.55, color: 0xdc2626,
      control: { "-3956": "Столица Империи ситхов", "-1000": "Запретный мир", "-22": "Заброшенный мир", "-14": "Заброшенный мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Ледяной мир-цитадель первой Империи ситхов, всю жизнь на котором поглотил Император Вишейт (Легенды)." },
    { id: "pl_ambria", name: "Амбрия", sector: "Внутреннее Кольцо", coords: "O-12", x: 1.15, z: 0.45, color: 0xf97316,
      control: { "-3956": "Озеро Натама", "-1000": "Дуэль Бэйна и Занны", "-22": "Пустынный мир", "-14": "Пустынный мир", "4": "Пустынный мир", "34": "Ничего не известно" },
      brief: "Засушливая планета с озером Тёмной стороны, где Дарт Занна одолела Дарта Бэйна и унаследовала Правило Двух." },
    { id: "pl_baldemnic", name: "Бал'демник", sector: "Внешнее Кольцо", coords: "R-7", x: 2.42, z: -1.42, color: 0xa855f7,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Шахты кортозиса", "-14": "Остров Кимира (132 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Океанический мир с месторождениями редкого кортозиса, где Плэгас убил Тенебруса и где скрывался Кимир." },
    { id: "pl_takodana", name: "Такодана", sector: "Среднее Кольцо", coords: "J-16", x: -0.75, z: 1.75, color: 0x22c55e,
      control: { "-3956": "Нейтральный мир", "-1000": "Замок Маз Канаты", "-22": "Нейтральный мир", "-14": "Замок Маз Канаты", "4": "Свободный мир", "34": "Битва у замка Маз Канаты" },
      brief: "Лесистый мир нейтрального замка тысячелетней пиратки Маз Канаты, где Рей нашла меч Скайуокеров." },
    { id: "pl_dqar", name: "Ди'Куар", sector: "Внешнее Кольцо", coords: "N-18", x: 0.92, z: 2.28, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Необитаемый мир", "-22": "Необитаемый мир", "-14": "Аванпост Альянса", "4": "Заброшенная база", "34": "Штаб Сопротивления" },
      brief: "Зелёная планета с кольцевой системой, служившая главной тайной базой Сопротивления Леи Органы." },
    { id: "pl_cantonica", name: "Канто-Байт", sector: "Внешнее Кольцо", coords: "S-4", x: 2.72, z: -2.45, color: 0xfacc15,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Корпоративный сектор", "-14": "Галактическая Империя", "4": "Казино Канто-Байт", "34": "Оружейные бароны" },
      brief: "Пустынный мир с искусственным океаном и роскошным городом-казино Канто-Байт." },
    { id: "pl_lotho_minor", name: "Лото-Минор", sector: "Внешнее Кольцо", coords: "S-17", x: 2.85, z: 2.35, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Планета-свалка", "-22": "Убежище Дарта Мола", "-14": "Токсичная свалка", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Ядовитая планета-мусорка, где десять лет скрывался сошедший с ума Дарт Мол после дуэли на Набу." },
    { id: "pl_mimban", name: "Мимбан", sector: "Внутреннее Кольцо", coords: "O-12", x: 1.32, z: 0.52, color: 0x94a3b8,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Республика", "-14": "Окопная война Империи", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Вечно дождливый болотный мир, в окопах которого Хан Соло впервые встретил Чубакку." },
    { id: "pl_vandor", name: "Вандор", sector: "Среднее Кольцо", coords: "J-15", x: -0.68, z: 1.48, color: 0xbae6fd,
      control: { "-3956": "Ничего не известно", "-1000": "Необитаемый мир", "-22": "Нейтральный мир", "-14": "Имперский поезд коаксия", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Заснеженный горный мир, где банда Тобиаса Беккета и Хана Соло совершила ограбление поезда." },
    { id: "pl_savareen", name: "Саварин", sector: "Внешнее Кольцо", coords: "T-16", x: 3.18, z: 1.72, color: 0xf59e0b,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Нейтральный мир", "-14": "Заводы коаксия", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Прибрежный пустынный мир с заводами очистки коаксия, где Хан Соло перехитрил Драйдена Воса." }
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_kef_bir", name: "Кеф-Бир", sector: "Внешнее Кольцо", coords: "H-16", x: -1.58, z: 1.98, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Дикая луна", "-22": "Дикая луна", "-14": "Дикая луна", "4": "Обломки Звезды Смерти II", "34": "Дуэль Рей и Кайло Рена" },
      brief: "Штормовая океаническая луна системы Эндор, в водах которой покоились обломки тронного зала Палпатина." },
    { id: "pl_pasaana", name: "Пасаана", sector: "Внутреннее Кольцо", coords: "O-13", x: 1.28, z: 0.85, color: 0xfbbf24,
      control: { "-3956": "Ничего не известно", "-1000": "Народ аки-аки", "-22": "Нейтральный мир", "-14": "Нейтральный мир", "4": "Свободный мир", "34": "Поиски кинжала ситхов" },
      brief: "Пустынный мир праздника Предков, где Лэндо Калриссиан помог Рей найти кинжал Очи из Бестуна." },
    { id: "pl_bren_dock", name: "Брендок", sector: "Внешнее Кольцо", coords: "P-7", x: 1.52, z: -1.48, color: 0xa855f7,
      control: { "-3956": "Ничего не известно", "-1000": "Вергенция Силы", "-22": "Заброшенная крепость", "-14": "Заброшенная крепость", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Лесистый мир с аномалией Силы, где ковен ведьм Матери Анисейи сотворил близнецов Ошу и Мэй." },
    { id: "pl_khofar", name: "Кофар", sector: "Внешнее Кольцо", coords: "P-7", x: 1.72, z: -1.58, color: 0x22c55e,
      control: { "-3956": "Ничего не известно", "-1000": "Дикий лесной мир", "-22": "Нейтральный мир", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Густой лесной мир, где изгнанный мастер-вуки Келнакка жил в отшельничестве до нападения ситха Кимира." },
    { id: "pl_corvus", name: "Корвус", sector: "Внешнее Кольцо", coords: "Q-8", x: 2.05, z: -0.95, color: 0x94a3b8,
      control: { "-3956": "Ничего не известно", "-1000": "Лесной мир", "-22": "Нейтральный мир", "-14": "Оккупация Морган Элсбет", "4": "Освобождён Асокой", "34": "Свободный мир" },
      brief: "Выжженный промышленностью лесной мир, где Асока Тано и Дин Джарин свергли магистрата Морган Элсбет." },
    { id: "pl_tanalorr_hidden", name: "Таналорр", sector: "Внешнее Кольцо", coords: "Скрыто", x: 2.28, z: 2.62, color: 0xc084fc,
      control: { "-3956": "Ничего не известно", "-1000": "Храм Дагана Геры", "-22": "Затерянный мир", "-14": "Убежище Кэла Кестиса", "4": "База Скрытого Пути", "34": "Ничего не известно" },
      brief: "Скрытая за смертоносной туманностью планета-оазис, куда нельзя добраться без компасов Расцвета Республики." },
    { id: "pl_telos", name: "Телос IV", sector: "Внешнее Кольцо", coords: "Q-4", x: 2.12, z: -2.75, color: 0x38bdf8,
      control: { "-3956": "Гибель Дарта Нихилуса", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Мир с орбитальной станцией Цитадель, над которой Изгнанница победила Дарта Нихилуса (Легенды)." },
    { id: "pl_dxun_moon", name: "Луна Дксун", sector: "Внутреннее Кольцо", coords: "O-9", x: 1.12, z: -0.52, color: 0xef4444,
      control: { "-3956": "Гробница Фридона Надда", "-1000": "Дикая луна джунглей", "-22": "База сепаратистов", "-14": "Дикая луна", "4": "Дикая луна", "34": "Ничего не известно" },
      brief: "Демоническая луна Ондерона с ядовитыми джунглями, где скрывалась гробница ситха Фридона Надда." },
    { id: "pl_mortis_unknown", name: "Монолит Мортиса", sector: "Дикое Пространство", coords: "Вне координат", x: -3.55, z: 1.15, color: 0xe0f2fe,
      control: { "-3956": "Отец, Дочь и Сын", "-1000": "Отец, Дочь и Сын", "-22": "Испытание Избранного", "-14": "Исчез из космоса", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Эфирное измерение в форме гигантского кристалла в космосе — живое воплощение баланса Силы." },
    { id: "pl_odessen", name: "Одессен", sector: "Дикое Пространство", coords: "Неизвестно", x: -2.95, z: 1.75, color: 0x34d399,control: { "-3956": "Штаб Вечного Альянса", "-1000": "Затерянный мир Силы", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Затерянный мир гармонии Света и Тьмы в Диком Пространстве (из игры Star Wars: The Old Republic)." }
);

const _prevRenderStarMapTab = renderStarMapTab;
renderStarMapTab = function() {
    _prevRenderStarMapTab();
    const inspector = document.getElementById('holoPlanetInspector');
    if (!inspector) return;
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.placeholder = 'Найти планету на карте...';
    inp.style.cssText = 'width:100%;padding:8px 12px;margin-bottom:12px;border-radius:8px;border:1px solid var(--accent-cyan);background:rgba(4,15,30,0.9);color:#fff;font-size:0.84rem;outline:none;';
    inspector.firstElementChild.prepend(inp);
    inp.oninput = (e) => {
        const q = e.target.value.trim().toLowerCase();
        if (!q) return;
        const found = GALAXY_PLANETS_DATA.find(p => p.name.toLowerCase().includes(q));
        if (found) {
            selectMapPlanet(found);
            if (mapControls && mapCamera) {
                mapControls.target.set(found.x, 0, found.z);
                mapCamera.position.set(found.x, 3.6, found.z + 3.4);
            }
        }
    };
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_ord_cestus", name: "Орд-Цестус", sector: "Внешнее Кольцо", coords: "O-8", x: 1.22, z: -1.35, color: 0x94a3b8,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "КНС (Фабрика дроидов JK-13)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Пустынный мир-тюрьма, где в годы Войн клонов производили боевых дроидов-убийц джедаев." },
    { id: "pl_jabiim", name: "Джабиим", sector: "Внешнее Кольцо", coords: "S-7", x: 2.82, z: -1.48, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Галактическая Республика", "-22": "Мятеж Альто Стратуса (КНС)", "-14": "База Скрытого Пути (9 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Планета бесконечных кислотных ливней и грязи, где погибла мастер-джедай Лесия и действовал Скрытый Путь." },
    { id: "pl_rhen_var_alzo", name: "Алзоквис III", sector: "Внешнее Кольцо", coords: "T-5", x: 3.12, z: -2.35, color: 0xbae6fd,
      control: { "-3956": "Ничего не известно", "-1000": "Дикий ледяной мир", "-22": "Нейтральный мир", "-14": "Заброшенная база Империи", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Арктический мир ледяных пустошей и гигантских скелетов древних морских левиафанов." },
    { id: "pl_hapes", name: "Хейпс (Консорциум Хейпс)", sector: "Внутреннее Кольцо", coords: "O-9", x: 1.18, z: -0.82, color: 0xec4899,
      control: { "-3956": "Пираты Лорелла", "-1000": "Закрытый Консорциум Хейпс", "-22": "Нейтральный Консорциум", "-14": "Закрытые границы (Туманность)", "4": "Союзник Новой Республики (Тенел Ка)", "34": "Консорциум Хейпс" },
      brief: "Богатейшее звёздное скопление из 63 миров за туманностью Трансмистори, управляемое королевами-матриархами." },
    { id: "pl_bakura_bilbringi", name: "Билбринджи", sector: "Внутреннее Кольцо", coords: "J-8", x: -0.58, z: -0.95, color: 0xf43f5e,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Имперские верфи", "4": "Гибель гранд-адмирала Трауна (9 ПБЯ)", "34": "Новая Республика" },
      brief: "Орбитальные верфи и астероидный пояс, где ногри Рух убил гранд-адмирала Трауна в решающей битве." },
    { id: "pl_wayfar_polis", name: "Полис-Масса", sector: "Внешнее Кольцо", coords: "L-20", x: 0.22, z: 2.88, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Астероидный пояс", "-22": "Тайная медстанция (Рождение Люка и Леи)", "-14": "Заброшенная база", "4": "Заброшенная база", "34": "Ничего не известно" },
      brief: "Безвоздушный астероид на краю галактики, где Падме Амидала родила близнецов Люка и Лею и ушла из жизни." },
    { id: "pl_umbara_shadow", name: "Умбара", sector: "Среднее Кольцо", coords: "P-10", x: 1.62, z: -0.35, color: 0xa855f7,
      control: { "-3956": "Мир Теней", "-1000": "Галактическая Республика", "-22": "КНС → Кровавая осада Республики", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Мир вечной ночи в туманности Призраков, где предатель-джедай Понг Крелл стравил 501-й и 212-й батальоны клонов." },
    { id: "pl_saleucami_ringo", name: "Ринго-Винда", sector: "Среднее Кольцо", coords: "P-8", x: 1.68, z: -1.05, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Галактическая Республика", "-22": "Орбитальное кольцо-верфь (Сбой чипа Тапа)", "-14": "Галактическая Империя", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Планета, опоясанная гигантской космической станцией-кольцом, где сбой биочипа клона Тапа раскрыл заговор Приказа 66." }
);
GALAXY_PLANETS_DATA.push(
    { id: "pl_ferrix", name: "Феррикс", sector: "Внешнее Кольцо", coords: "R-4", x: 2.32, z: -2.72, color: 0xf97316,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Нейтральный мир", "-14": "Восстание на улице Рикс-Роуд (5 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Суровый мир-утилизатор кораблей, где вырос Кассиан Андор и вспыхнуло первое открытое восстание против Империи." },
    { id: "pl_aldhani", name: "Алдани", sector: "Внешнее Кольцо", coords: "P-6", x: 1.78, z: -1.88, color: 0x34d399,
      control: { "-3956": "Ничего не известно", "-1000": "Священные долины дхани", "-22": "Нейтральный мир", "-14": "Имперское хранилище (Ограбление Андора)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Горный мир явления «Око Алдани», где группа Кассиана Андора похитила 80 миллионов кредитов имперской казны." },
    { id: "pl_narkina5", name: "Наркина-5", sector: "Внешнее Кольцо", coords: "Q-5", x: 1.98, z: -2.48, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Океанический мир", "-22": "Ничего не известно", "-14": "Имперская тюрьма (Бунт Кино Лоя)", "4": "Заброшенные комплексы", "34": "Ничего не известно" },
      brief: "Океаническая луна с высокотехнологичными тюремными заводами, на которых заключённые собирали детали «Звезды Смерти»." },
    { id: "pl_pabu", name: "Пабу", sector: "Внешнее Кольцо", coords: "S-14", x: 2.92, z: 0.78, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный островной мир", "-22": "Нейтральный мир", "-14": "Убежище Бракованной партии (18 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Мирный океанический мир с террасным островом-городом, ставший новым домом для Отряда 99 и Омеги." },
    { id: "pl_ato_llon", name: "Атоллон", sector: "Внешнее Кольцо", coords: "U-6", x: 3.38, z: -2.18, color: 0xf59e0b,
      control: { "-3956": "Ничего не известно", "-1000": "Логово пауков крикна и Бенду", "-22": "Необитаемый мир", "-14": "База «Чоппер» → Разгром Трауна (2 ДБЯ)", "4": "Необитаемый мир", "34": "Ничего не известно" },
      brief: "Коралловая пустынная планета — место обитания древнего существа Силы Бенду и разгрома эскадрильи «Феникс»." },
    { id: "pl_malachor_canon", name: "Малакор (Храм ситхов)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.68, z: -2.78, color: 0xdc2626,
      control: { "-3956": "Великая битва джедаев и ситхов", "-1000": "Запретный мир", "-22": "Запретный мир", "-14": "Дуэль Асоки, Вейдера и Мола (3 ДБЯ)", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Окаменевший мир с чёрной пирамидой-супероружием ситхов и статуями воинов, обращённых в пепел." },
    { id: "pl_unknown_rim_1", name: "Сектор Ракатан / Край Пустоты", sector: "Дикое Пространство", coords: "Z-1", x: 3.72, z: -3.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неизученная пограничная система на самом краю галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_2", name: "Аномалия Стык / Хаос-9", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.48, z: -2.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в глубине Неизведанных Регионов. Ничего не известно." }
);

// Выводим точные галактические координаты в инспекторе при нажатии на любую планету
const _coordSelectMapPlanet = selectMapPlanet;
selectMapPlanet = function(planet) {
    _coordSelectMapPlanet(planet);
    const metaEl = document.getElementById('inspPlanetMeta');
    if (metaEl) {
        metaEl.innerHTML = [
            '<div>Сектор: <strong>' + planet.sector + '</strong></div>',
            '<div style="color:var(--accent-cyan);margin-top:4px;font-family:Orbitron,monospace;font-size:0.78rem;">',
            '<i class="fa-solid fa-crosshairs"></i> КООРДИНАТЫ: Сетка [' + planet.coords + '] | X: ' + planet.x.toFixed(2) + ' / Z: ' + planet.z.toFixed(2),
            '</div>'
        ].join('');
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_ord_ibanna", name: "Орд-Ибанна", sector: "Внешнее Кольцо", coords: "K-18", x: -0.52, z: 2.02, color: 0x94a3b8,
      control: { "-3956": "Ничего не известно", "-1000": "Газовые платформы", "-22": "Республика", "-14": "Заброшенные руины", "4": "Укрытие контрабандистов", "34": "Ничего не известно" },
      brief: "Газовый гигант рядом с Беспином с заброшенными парящими шахтами газа тибанна." },
    { id: "pl_subterrel", name: "Субтеррел", sector: "Внешнее Кольцо", coords: "L-20", x: 0.45, z: 2.95, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Шахтёрский сектор", "-22": "КНС (Сектор Камино)", "-14": "Галактическая Империя", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Малоизученный шахтёрский мир на южной границе Внешнего Кольца неподалёку от Камино." },
    { id: "pl_teth", name: "Тет", sector: "Дикое Пространство", coords: "U-12", x: 3.42, z: 0.25, color: 0x22c55e,
      control: { "-3956": "Ничего не известно", "-1000": "Монастыри Б'омарр", "-22": "Битва за сына Джаббы Хатта", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Джунглевый мир в Диком Пространстве, где Энакин и Асока спасли малыша Ротту из древнего монастыря." },
    { id: "pl_shili", name: "Шили", sector: "Внутреннее Кольцо", coords: "L-8", x: 0.22, z: -0.78, color: 0xf97316,
      control: { "-3956": "Родина тогрут", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Мир красно-белых травянистых саванн и родина расы тогрут (Асоки Тано и Шаак Ти)." },
    { id: "pl_mirial", name: "Мириал", sector: "Внешнее Кольцо", coords: "Q-6", x: 1.92, z: -1.72, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Луминара Ундули)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Холодный пустынный мир зеленокожих мириаланцев, известных своими геометрическими татуировками." },
    { id: "pl_rattatak", name: "Раттатак", sector: "Внешнее Кольцо", coords: "H-16", x: -1.65, z: 1.68, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Враждующие военачальники", "-22": "Арена Асажж Вентресс (КНС)", "-14": "Дикий мир", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Суровый мир гладиаторских арен на краю Внешнего Кольца, где граф Дуку нашёл Асажж Вентресс." },
    { id: "pl_zeltros", name: "Зелтрос", sector: "Внутреннее Кольцо", coords: "O-10", x: 1.02, z: -0.15, color: 0xec4899,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Знаменитый курортный мир розовокожих зелтронов, известный своими фестивалями и искусством." },
    { id: "pl_alderaan_graveyard", name: "Кладбище Альдераана", sector: "Центральные Миры", coords: "M-10", x: 0.62, z: -0.42, color: 0x94a3b8,
      control: { "-3956": "Орбита Альдераана", "-1000": "Орбита Альдераана", "-22": "Орбита Альдераана", "-14": "Поле обломков (после 0 ДБЯ)", "4": "Мемориальный пояс астероидов", "34": "Мемориальный пояс астероидов" },
      brief: "Смертельно опасное скопление миллионов обломков, оставшихся на месте взорванного Альдераана." },
    { id: "pl_kalee", name: "Кали", sector: "Дикое Пространство", coords: "J-4", x: -0.78, z: -2.68, color: 0xd97706,
      control: { "-3956": "Ничего не известно", "-1000": "Воины-калишцы", "-22": "Родина генерала Гривуса (КНС)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Горный мир ящероподобных воинов калишцев, где до киборгизации жил полководец Кимаен джай Шилал (Гривус)." },
    { id: "pl_unknown_sector_x", name: "Пустота Глубокого Края", sector: "Дикое Пространство", coords: "X-20", x: 3.65, z: 2.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованный сектор за границей навигационных маяков. Ничего не известно." }
);
let activeRouteLine = null;
let activeRouteMarkers = [];

function clearHoloRoute() {
    if (activeRouteLine && mapScene) {
        mapScene.remove(activeRouteLine);
        activeRouteLine = null;
    }
    activeRouteMarkers.forEach(m => { if (mapScene) mapScene.remove(m); });
    activeRouteMarkers = [];
}

function buildNavHazardList(pStart, pEnd, eraKey) {
    const hazards = [];
    const ids = [pStart.id, pEnd.id];
    const minX = Math.min(pStart.x, pEnd.x);
    const maxX = Math.max(pStart.x, pEnd.x);
    const minZ = Math.min(pStart.z, pEnd.z);
    const maxZ = Math.max(pStart.z, pEnd.z);

    if (ids.includes("pl_kessel") || (maxX > 2.6 && minZ < 0.2 && maxZ > -0.8)) {
        hazards.push("Скопление чёрных дыр «Чрево» и Аккадский Водоворот у Кесселя — смертельный риск схода с гипертрассы.");
    }
    if (ids.includes("pl_exegol_sith_citadel") || ids.includes("pl_csilla") || minX < -1.8) {
        hazards.push("Неизведанные Регионы (Хаос): блуждающие звёзды и гравитационные аномалии, требующие ручной коррекции прыжка.");
    }
    if (ids.includes("pl_koboh") || ids.includes("pl_tanalorr_hidden")) {
        hazards.push("Туманность Бездны Кобо — магнитные бури выводят из строя навигационные компьютеры без компаса.");
    }
    if (ids.includes("pl_alderaan") || ids.includes("pl_alderaan_graveyard")) {
        hazards.push("Пояс астероидов «Кладбище Альдераана» — высокая плотность обломков, требуется выход из гиперпространства заранее.");
    }
    if (ids.includes("pl_tatooine") || ids.includes("pl_mon_gazza_nal") || ids.includes("pl_saleucami_oba_diah")) {
        hazards.push("Пространство Хаттов и Синдиката Пайков — риск пиратского перехвата и осмотра груза.");
    }
    if (eraKey === "-14") {
        hazards.push("Имперские блокпосты и крейсеры типа «Запрещающий» (Interdictor) с генераторами гравитационных колодцев.");
    } else if (eraKey === "-22") {
        hazards.push("Зона боевых действий Войн клонов — минные поля Сепаратистов и патрули крейсеров «Венатор».");
    } else if (eraKey === "34") {
        hazards.push("Рейды звёздных разрушителей Первого Ордена и гиперпространственные следящие маяки.");
    }
    if (hazards.length === 0) {
        hazards.push("Стандартная гиперпространственная трасса класса А: повышенных гравитационных угроз не зафиксировано.");
    }
    return hazards;
}

function plotGalaxyNavRoute(startId, endId) {
    const pStart = GALAXY_PLANETS_DATA.find(p => p.id === startId);
    const pEnd = GALAXY_PLANETS_DATA.find(p => p.id === endId);
    const outEl = document.getElementById('navRouteReport');
    if (!pStart || !pEnd || !outEl) return;

    if (pStart.id === pEnd.id) {
        outEl.innerHTML = '<div style="color:#fbbf24;">Выберите две разные планеты для расчёта гиперпрыжка.</div>';
        return;
    }

    clearHoloRoute();
    SoundEngine.playHeavyPulse();

    // Вычисляем расстояние (1 единица карты ≈ 14,500 световых лет / ~4,450 парсеков)
    const dx = pEnd.x - pStart.x;
    const dz = pEnd.z - pStart.z;
    const rawDist = Math.sqrt(dx * dx + dz * dz);
    const parsecs = Math.max(12, Math.round(rawDist * 4450));
    const lightYears = Math.round(parsecs * 3.26);

    // Определяем количество промежуточных гиперпрыжков и точки дозаправки
    const jumpsCount = Math.max(1, Math.min(4, Math.ceil(rawDist / 1.4)));
    const waypoints = [pStart];

    for (let step = 1; step < jumpsCount; step++) {
        const ratio = step / jumpsCount;
        const targetX = pStart.x + dx * ratio;
        const targetZ = pStart.z + dz * ratio;
        let closest = null;
        let bestD = 999;
        GALAXY_PLANETS_DATA.forEach(cand => {
            if (cand.id === pStart.id || cand.id === pEnd.id) return;
            const d = Math.hypot(cand.x - targetX, cand.z - targetZ);
            if (d < bestD) { bestD = d; closest = cand; }
        });
        if (closest && !waypoints.some(w => w.id === closest.id)) {
            waypoints.push(closest);
        }
    }
    waypoints.push(pEnd);

    // Рисуем 3D-дугу маршрута на Голокарте
    if (mapScene) {
        const curvePts = [];
        for (let i = 0; i < waypoints.length - 1; i++) {
            const a = waypoints[i];
            const b = waypoints[i + 1];
            const midX = (a.x + b.x) / 2;
            const midZ = (a.z + b.z) / 2;
            const arcH = 0.25 + Math.hypot(b.x - a.x, b.z - a.z) * 0.14;
            const curve = new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(a.x, 0.12, a.z),
                new THREE.Vector3(midX, arcH, midZ),
                new THREE.Vector3(b.x, 0.12, b.z)
            );
            curvePts.push(...curve.getPoints(24));
        }

        const geo = new THREE.BufferGeometry().setFromPoints(curvePts);
        const mat = new THREE.LineBasicMaterial({ color: 0xfacc15 });
        activeRouteLine = new THREE.Line(geo, mat);
        mapScene.add(activeRouteLine);

        waypoints.forEach((wp, idx) => {
            const ringColor = idx === 0 ? 0x22c55e : idx === waypoints.length - 1 ? 0xf43f5e : 0xfacc15;
            const marker = new THREE.Mesh(
                new THREE.RingGeometry(0.24, 0.33, 32),
                new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide })
            );
            marker.rotation.x = -Math.PI / 2;
            marker.position.set(wp.x, 0.05, wp.z);
            mapScene.add(marker);
            activeRouteMarkers.push(marker);
        });

        if (mapControls) {
            mapControls.target.set((pStart.x + pEnd.x) / 2, 0, (pStart.z + pEnd.z) / 2);
        }
    }

    const eraKey = String(GALAXY_TIMELINE_ERAS[currentMapEraIndex].year);
    const hazards = buildNavHazardList(pStart, pEnd, eraKey);
    const hoursFalcon = Math.max(1, Math.round(parsecs / 850));
    const hoursStandard = Math.max(2, Math.round(parsecs / 420));
    const routeNames = waypoints.map((w, i) => (i === 0 ? 'Старт: ' : i === waypoints.length - 1 ? 'Цель: ' : 'Прыжок ' + i + ': ') + w.name).join(' → ');

    outEl.innerHTML = [
        '<div style="color:#facc15;font-weight:800;margin-bottom:6px;"><i class="fa-solid fa-route"></i> МАРШРУТ ПРОЛОЖЕН (' + waypoints.length + ' точек)</div>',
        '<div style="font-size:0.82rem;color:#e0f2fe;margin-bottom:6px;"><strong>Дистанция:</strong> ' + parsecs.toLocaleString('ru-RU') + ' парсеков (' + lightYears.toLocaleString('ru-RU') + ' св. лет)</div>',
        '<div style="font-size:0.8rem;color:#94a3b8;margin-bottom:6px;"><strong>Время в гиперпространстве:</strong> ~' + hoursFalcon + ' ч. (Класс 0.5 «Сокол») / ~' + hoursStandard + ' ч. (Класс 1.0)</div>',
        '<div style="font-size:0.8rem;color:#38bdf8;margin-bottom:8px;"><strong>Точки гиперпрыжков:</strong> ' + routeNames + '</div>',
        '<div style="font-size:0.78rem;color:#fda4af;border-top:1px solid rgba(244,63,94,0.3);padding-top:6px;"><strong><i class="fa-solid fa-triangle-exclamation"></i> Опасности на пути:</strong><ul style="margin:4px 0 0 16px;padding:0;">' + hazards.map(h => '<li style="margin-bottom:3px;">' + h + '</li>').join('') + '</ul></div>'
    ].join('');
}
const _navRenderStarMapTab = renderStarMapTab;
renderStarMapTab = function() {
    _navRenderStarMapTab();
    const inspector = document.getElementById('holoPlanetInspector');
    if (!inspector) return;

    const sortedPlanets = [...GALAXY_PLANETS_DATA].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const optionsHtml = sortedPlanets.map(p => '<option value="' + p.id + '">' + p.name + ' (' + p.sector + ')</option>').join('');

    const navPanel = document.createElement('div');
    navPanel.style.cssText = 'margin-top:14px;padding:12px;border-radius:10px;background:rgba(4,16,32,0.88);border:1px solid rgba(250,204,21,0.45);';
    navPanel.innerHTML = [
        '<div style="font-size:0.76rem;font-weight:800;color:#facc15;letter-spacing:1px;margin-bottom:8px;"><i class="fa-solid fa-compass"></i> НАВИГАТОР ГИПЕРПРЫЖКОВ</div>',
        '<select id="navStartSelect" style="width:100%;padding:6px 8px;margin-bottom:6px;border-radius:6px;background:#091326;color:#fff;border:1px solid #334155;font-size:0.8rem;">' + optionsHtml + '</select>',
        '<select id="navEndSelect" style="width:100%;padding:6px 8px;margin-bottom:8px;border-radius:6px;background:#091326;color:#fff;border:1px solid #334155;font-size:0.8rem;">' + optionsHtml + '</select>',
        '<div style="display:flex;gap:6px;">',
        '<button id="btnCalcRoute" class="action-btn" style="flex:1;justify-content:center;padding:7px 10px;font-size:0.78rem;"><i class="fa-solid fa-route"></i> Проложить курс</button>',
        '<button id="btnClearRoute" class="action-btn secondary" style="padding:7px 10px;font-size:0.78rem;" title="Сбросить маршрут"><i class="fa-solid fa-xmark"></i></button>',
        '</div>',
        '<div id="navRouteReport" style="margin-top:10px;font-size:0.8rem;line-height:1.45;"></div>'
    ].join('');

    inspector.firstElementChild.appendChild(navPanel);

    const endSel = document.getElementById('navEndSelect');
    if (endSel && endSel.options.length > 9) endSel.selectedIndex = 9;

    document.getElementById('btnCalcRoute').onclick = () => {
        plotGalaxyNavRoute(document.getElementById('navStartSelect').value, document.getElementById('navEndSelect').value);
    };
    document.getElementById('btnClearRoute').onclick = () => {
        clearHoloRoute();
        document.getElementById('navRouteReport').innerHTML = '';
        SoundEngine.playUIClick();
    };
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_concord_dawn", name: "Конкорд-Доун", sector: "Внешнее Кольцо", coords: "O-7", x: 1.48, z: -1.88, color: 0xf59e0b,
      control: { "-3956": "Мандалорский сектор", "-1000": "Мандалорский сектор", "-22": "Защитники Конкорд-Доуна (Фенн Рау)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Расколотый пополам мандалорский мир — родина Джанго Фетта и элитной эскадрильи Защитников Фенна Рау." },
    { id: "pl_concordia", name: "Конкордия", sector: "Внешнее Кольцо", coords: "O-7", x: 1.28, z: -1.68, color: 0xef4444,
      control: { "-3956": "Луна Мандалора", "-1000": "Рудники Мандалора", "-22": "Тайная база «Дозора смерти»", "-14": "Убежище «Детей Дозора»", "4": "Свободная луна", "34": "Свободная луна" },
      brief: "Лесистая луна Мандалора, в заброшенных шахтах которой Пре Визсла возродил «Дозор смерти»." },
    { id: "pl_saleucami_gorse", name: "Горс и Сайнда", sector: "Внутреннее Кольцо", coords: "O-11", x: 1.38, z: 0.05, color: 0xf97316,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика", "-14": "Торадийские шахты (Кэнан и Гера)", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Приливно-синхронизированная планета вечного дня и ночи, где впервые встретились Кэнан Джаррус и Гера Синдулла." },
    { id: "pl_vardos", name: "Вардос", sector: "Центральные Миры", coords: "M-12", x: 0.68, z: 0.72, color: 0xf43f5e,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Оплот Империи (Отряд «Инферно»)", "4": "Выжжен в «Операции: Пепел»", "34": "Восстанавливаемый мир" },
      brief: "Образцовый имперский мир в Центральных Мирах и родина Иден Версио, предательски сожжённый самой Империей." },
    { id: "pl_pillio", name: "Пиллио", sector: "Внешнее Кольцо", coords: "R-13", x: 2.38, z: 0.68, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Океанический мир", "-22": "Нейтральный мир", "-14": "Тайная обсерватория Императора", "4": "Посещён Люком Скайуокером", "34": "Свободный мир" },
      brief: "Коралловый океанический мир с древней обсерваторией Палпатина, где Люк Скайуокер нашёл звёздный компас." },
    { id: "pl_ahchto_at_attin", name: "Ат-Аттин", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.15, z: -0.55, color: 0xfacc15,
      control: { "-3956": "Ничего не известно", "-1000": "Драгоценность Старой Республики", "-22": "Изолированный мир за барьером", "-14": "Изолированный мир", "4": "Монетный двор Республики", "34": "Ничего не известно" },
      brief: "Затерянный за грозовым барьером мир «Опорной команды», хранивший несметные запасы кредитов Старой Республики." },
    { id: "pl_bracca_zeffo_nur", name: "Коррибан-2 / Зиост-Пост", sector: "Внешнее Кольцо", coords: "S-5", x: 2.48, z: -2.62, color: 0x64748b,
      control: { "-3956": "Аванпост ситхов", "-1000": "Заброшенный сектор", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Малоизученный пограничный сектор у старых владений ситхов. Ничего не известно." },
    { id: "pl_chandrila_nakadia", name: "Накадия", sector: "Внутреннее Кольцо", coords: "M-13", x: 0.48, z: 0.98, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Временная столица Новой Республики", "34": "Новая Республика" },
      brief: "Аграрный мир Внутреннего Кольца, ставший новой столицей Сената Новой Республики после Чандрилы." },
    { id: "pl_malachor_medstar", name: "Дронгар", sector: "Внешнее Кольцо", coords: "S-13", x: 2.78, z: 0.58, color: 0x22c55e,
      control: { "-3956": "Ничего не известно", "-1000": "Джунглевый мир", "-22": "Полевой госпиталь Республики (Бота)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },brief: "Болотный мир, где росли бесценные целебные споры бота и работала Баррисс Оффи в полевом госпитале." },
    { id: "pl_wild_rim_edge", name: "Сектор Внешний Предел", sector: "Дикое Пространство", coords: "Y-18", x: 3.55, z: 2.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического рукава. Ничего не известно." }
);
let routeScoutMesh = null;
let routeCurvePoints = [];
let routeProgress = 0;

function triggerHyperspaceJumpFX() {
    SoundEngine.playHeavyPulse();
    let overlay = document.getElementById('hyperspace-jump-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'hyperspace-jump-overlay';
        document.body.appendChild(overlay);
    }
    overlay.classList.remove('active');
    void overlay.offsetWidth;
    overlay.classList.add('active');
}

const _fxClearHoloRoute = clearHoloRoute;
clearHoloRoute = function() {
    _fxClearHoloRoute();
    if (routeScoutMesh && mapScene) {
        mapScene.remove(routeScoutMesh);
        routeScoutMesh = null;
    }
    routeCurvePoints = [];
    routeProgress = 0;
};

const _fxPlotGalaxyNavRoute = plotGalaxyNavRoute;
plotGalaxyNavRoute = function(startId, endId) {
    _fxPlotGalaxyNavRoute(startId, endId);
    if (!activeRouteLine || !mapScene) return;

    // Берём точки построенной 3D-линии и запускаем по ней светящийся корабль-разведчик
    const posAttr = activeRouteLine.geometry.getAttribute('position');
    routeCurvePoints = [];
    for (let i = 0; i < posAttr.count; i++) {
        routeCurvePoints.push(new THREE.Vector3(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)));
    }
    routeProgress = 0;

    routeScoutMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.22, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    routeScoutMesh.rotation.x = Math.PI / 2;
    mapScene.add(routeScoutMesh);

    // Добавляем кнопку симуляции гиперпрыжка в отчёт навигатора
    const outEl = document.getElementById('navRouteReport');
    if (outEl) {
        outEl.classList.add('nav-route-active-box');
        const jumpBtn = document.createElement('button');
        jumpBtn.className = 'action-btn';
        jumpBtn.style.cssText = 'width:100%;justify-content:center;margin-top:8px;padding:7px 10px;font-size:0.78rem;';
        jumpBtn.innerHTML = '<i class="fa-solid fa-forward-fast"></i> Совершить гиперпрыжок по курсу';
        jumpBtn.onclick = () => triggerHyperspaceJumpFX();
        outEl.appendChild(jumpBtn);
    }
};

// Анимируем движение маяка-корабля вдоль маршрута
setInterval(() => {
    if (routeScoutMesh && routeCurvePoints.length > 1) {
        routeProgress = (routeProgress + 1) % (routeCurvePoints.length - 1);
        const cur = routeCurvePoints[routeProgress];
        const nxt = routeCurvePoints[routeProgress + 1];
        routeScoutMesh.position.copy(cur);
        routeScoutMesh.lookAt(nxt);
        routeScoutMesh.rotateX(Math.PI / 2);
    }
}, 45);
GALAXY_PLANETS_DATA.push(
    { id: "pl_kiros", name: "Кирос", sector: "Среднее Кольцо", coords: "P-11", x: 1.58, z: 0.08, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Мирная колония тогрут", "-22": "Захвачен работорговцами Зайгеррии", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Зелёный мир водопадов и колония тогрут-пацифистов, похищенных зайгеррианцами в годы Войн клонов." },
    { id: "pl_zygerria", name: "Зайгеррия", sector: "Внешнее Кольцо", coords: "S-6", x: 2.62, z: -1.98, color: 0xf59e0b,
      control: { "-3956": "Работорговцы Зайгеррии", "-1000": "Империя работорговцев", "-22": "Союзник КНС (Королева Мирадж Скинтел)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Столица галактической империи работорговцев, разгромленная Энакином Скайуокером и Оби-Ваном Кеноби." },
    { id: "pl_kadavo", name: "Кадаво", sector: "Дикое Пространство", coords: "T-5", x: 3.18, z: -2.58, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Вулканический мир", "-22": "Перерабатывающий завод рабов КНС", "-14": "Заброшенный комплекс", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Лавовая планета в Диком Пространстве, где Пло Кун и 104-й батальон спасли порабощённых жителей Кироса." },
    { id: "pl_ord_pardron_lola", name: "Лола-Саю (Цитадель)", sector: "Внешнее Кольцо", coords: "R-6", x: 2.32, z: -1.78, color: 0xf97316,
      control: { "-3956": "Ничего не известно", "-1000": "Необитаемый вулканический мир", "-22": "Тюрьма ситхов «Цитадель» (КНС)", "-14": "Заброшенная тюрьма", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Вулканический мир с неприступной тюрьмой «Цитадель», созданной для удержания джедаев (место гибели Эвена Пиелла)." },
    { id: "pl_umb_bardotta", name: "Бардотта", sector: "Внутреннее Кольцо", coords: "N-12", x: 0.88, z: 0.62, color: 0xa855f7,
      control: { "-3956": "Мистический орден Дагоян", "-1000": "Нейтральный мир", "-22": "Союзник Республики (Королева Джулия)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Духовный мир мудрецов Дагоян, которых Мать Талзин и Джа-Джа Бинкс с Мейсом Винду спасли от культа Франгоул." },
    { id: "pl_trandosha", name: "Трандоша", sector: "Среднее Кольцо", coords: "P-9", x: 1.52, z: -0.85, color: 0x22c55e,
      control: { "-3956": "Нейтральный мир", "-1000": "Гильдия охотников трандошан", "-22": "Союзник КНС (Охота на падаванов)", "-14": "Союзник Империи (Охота на вуки)", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Сосед Кашиика в той же звёздной системе, населённый ящероподобными охотниками-трандошанами (родина Босска)." },
    { id: "pl_quarzite", name: "Кварцит", sector: "Внутреннее Кольцо", coords: "N-14", x: 0.78, z: 1.15, color: 0xec4899,
      control: { "-3956": "Ничего не известно", "-1000": "Подземные кристалльные пещеры", "-22": "КНС (Лорд Отуа Бланк)", "-14": "Галактическая Империя", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Планета с чудовищным атмосферным давлением, где жизнь возможна только в глубоких кристальных пещерах." },
    { id: "pl_nal_skako", name: "Скако-Майор", sector: "Центральные Миры", coords: "L-9", x: 0.32, z: -0.22, color: 0x06b6d4,
      control: { "-3956": "Старая Республика", "-1000": "Штаб Техносоюза", "-22": "КНС (Спасение клона Эхо)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Мир с сверхплотной атмосферой метана — родина Уата Тамбора, где Бракованная партия спасла живого Эхо." },
    { id: "pl_anaxes_fort", name: "Калаан / Каррида-2", sector: "Внешнее Кольцо", coords: "T-8", x: 3.12, z: -0.92, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "База дроидов КНС (Тактик Калани)", "-14": "Заброшенный форпост", "4": "Ничего не известно", "34":"Ничего не известно" },
      brief: "Малоизученный мир Внешнего Кольца. Подробные сведения в открытых архивах отсутствуют." },
    { id: "pl_deep_edge_void3", name: "Сектор Омега-0 / Бездна", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.28, z: 0.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная пустошь в Неизведанных Регионах. Ничего не известно." }
);
let isScoutAnimationActive = false;

function startOptionalRouteSimulation() {
    if (!activeRouteLine || !mapScene) return;

    // Если анимация уже запущена — повторный клик останавливает её
    if (isScoutAnimationActive) {
        isScoutAnimationActive = false;
        if (routeScoutMesh) {
            mapScene.remove(routeScoutMesh);
            routeScoutMesh = null;
        }
        const btn = document.getElementById('btnOptionalJumpSim');
        if (btn) btn.innerHTML = '<i class="fa-solid fa-forward-fast"></i> Запустить полёт и гиперпрыжок';
        SoundEngine.playUIClick();
        return;
    }

    // Запускаем световой туннель гиперпрыжка и корабль-разведчик на линии маршрута
    triggerHyperspaceJumpFX();

    const posAttr = activeRouteLine.geometry.getAttribute('position');
    routeCurvePoints = [];
    for (let i = 0; i < posAttr.count; i++) {
        routeCurvePoints.push(new THREE.Vector3(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i)));
    }
    routeProgress = 0;

    if (!routeScoutMesh) {
        routeScoutMesh = new THREE.Mesh(
            new THREE.ConeGeometry(0.07, 0.22, 8),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        routeScoutMesh.rotation.x = Math.PI / 2;
        mapScene.add(routeScoutMesh);
    }

    isScoutAnimationActive = true;
    const btn = document.getElementById('btnOptionalJumpSim');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-stop"></i> Остановить симуляцию полёта';
}

// Переопределяем прокладку маршрута: по умолчанию БЕЗ автозапуска анимации, только кнопка по желанию
plotGalaxyNavRoute = function(startId, endId) {
    isScoutAnimationActive = false;
    _fxPlotGalaxyNavRoute(startId, endId);

    // Сразу убираем автоматически созданный в прошлом шаге корабль, чтобы он ждал нажатия кнопки
    if (routeScoutMesh && mapScene) {
        mapScene.remove(routeScoutMesh);
        routeScoutMesh = null;
    }

    const outEl = document.getElementById('navRouteReport');
    if (!outEl) return;

    // Заменяем старую кнопку на управляемую кнопку запуска/остановки
    const oldBtn = outEl.querySelector('button');
    if (oldBtn) {
        oldBtn.id = 'btnOptionalJumpSim';
        oldBtn.innerHTML = '<i class="fa-solid fa-forward-fast"></i> Запустить полёт и гиперпрыжок';
        oldBtn.onclick = () => startOptionalRouteSimulation();
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_serenno_rattatak_dorin", name: "Дорин", sector: "Внутреннее Кольцо", coords: "J-8", x: -0.68, z: -0.82, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Республика (Родина Пло Куна)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Мир с богатой гелием и редкими газами атмосферой, из-за чего уроженцы кел-доры носят защитные маски вне дома." },
    { id: "pl_glee_anselm", name: "Гли-Анселм", sector: "Среднее Кольцо", coords: "J-7", x: -0.78, z: -1.18, color: 0x06b6d4,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Родина Кита Фисто)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Океанический мир архипелагов и болот, родина амфибийной расы наутолан." },
    { id: "pl_champala", name: "Чампала", sector: "Внутреннее Кольцо", coords: "L-8", x: 0.12, z: -0.68, color: 0x3b82f6,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Республика (Родина Маса Амедды)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Водный мир огромных приливов и родина синекожих шагрианов." },
    { id: "pl_iktotch", name: "Иктотч", sector: "Внутреннее Кольцо", coords: "L-14", x: 0.15, z: 1.38, color: 0xf97316,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Родина Сэси Тийна)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Ветреная скалистая луна, жители которой — рогатые иктотчи — обладают врождённым даром предвидения." },
    { id: "pl_thisspias", name: "Тисспиас", sector: "Внутреннее Кольцо", coords: "O-8", x: 1.08, z: -1.02, color: 0x22c55e,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Оппо Ранцизис)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Родина змееподобных четырёхруких тисспиасийцев, мастеров боевой медитации." },
    { id: "pl_lannik", name: "Ланник", sector: "Среднее Кольцо", coords: "R-13", x: 2.28, z: 0.52, color: 0xef4444,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Родина Эвена Пиелла)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Воинственный мир невысоких остроухих ланников, славящихся бесстрашием в бою." },
    { id: "pl_aleen", name: "Алин", sector: "Среднее Кольцо", coords: "L-7", x: 0.25, z: -1.32, color: 0x34d399,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Республика (Миссия C-3PO и R2-D2)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Планета с двумя экосистемами: поверхностью, где живут милые алины, и светящимся подземным миром киндридов." },
    { id: "pl_mon_gazza", name: "Мон-Газза", sector: "Внешнее Кольцо", coords: "R-16", x: 2.52, z: 1.42, color: 0xfacc15,
      control: { "-3956": "Ничего не известно", "-1000": "Горнодобывающий мир", "-22": "Трассы гонок на подах", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Пустынный мир спайсовых шахт, знаменитый опаснейшими трассами гонок на подах." },
    { id: "pl_bimmisaari", name: "Биммисаари", sector: "Среднее Кольцо", coords: "R-9", x: 2.18, z: -0.68, color: 0x38bdf8,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика (Засада ногри)", "34": "Свободный мир" },
      brief: "Мир покрытых жёлтыми рощами рек, где ногри впервые попытались похитить Лею Органу (Легенды)." },
    { id: "pl_far_rim_unknown4", name: "Сектор Внешняя Тень / Пустота", sector: "Дикое Пространство", coords: "W-3", x: 3.68, z: -2.92, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неизученная окраина спирального рукава. Ничего не известно." }
);
(function initForceSideThemeSwitcher() {
    if (document.getElementById('forceSideSwitcher')) return;
    const box = document.createElement('div');
    box.id = 'forceSideSwitcher';
    box.className = 'force-side-switcher';
    box.innerHTML = [
        '<button class="force-side-btn active-jedi" id="btnSideJedi" title="Светлая сторона Силы"><i class="fa-solid fa-jedi"></i> Свет</button>',
        '<button class="force-side-btn" id="btnSideSith" title="Тёмная сторона Силы"><i class="fa-solid fa-sith"></i> Тьма</button>'
    ].join('');
    document.body.appendChild(box);

    document.getElementById('btnSideJedi').onclick = () => {
        document.body.classList.remove('theme-sith');
        document.body.classList.add('theme-jedi');
        document.getElementById('btnSideJedi').className = 'force-side-btn active-jedi';
        document.getElementById('btnSideSith').className = 'force-side-btn';
        SoundEngine.playLightsaber(false);
    };

    document.getElementById('btnSideSith').onclick = () => {
        document.body.classList.remove('theme-jedi');
        document.body.classList.add('theme-sith');
        document.getElementById('btnSideSith').className = 'force-side-btn active-sith';
        document.getElementById('btnSideJedi').className = 'force-side-btn';
        SoundEngine.playLightsaber(true);
    };
})();
GALAXY_PLANETS_DATA.push(
    { id: "pl_ord_mantell_cato_2", name: "Каррида-Пост / Сектор Колониальный", sector: "Колонии", coords: "N-10", x: 0.92, z: -0.08, color: 0x64748b,
      control: { "-3956": "Старая Республика", "-1000": "Республика", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Пограничный узел Колоний. Подробные сведения в открытых архивах отсутствуют." },
    { id: "pl_tibrin", name: "Тибрин", sector: "Среднее Кольцо", coords: "I-16", x: -1.18, z: 1.72, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Мир иши-тибов", "-22": "КНС (Сурджик Сир)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Океанический мир коралловых рифов и родина зеленокожих амфибий иши-тибов." },
    { id: "pl_bestine", name: "Бестин IV", sector: "Внутреннее Кольцо", coords: "M-14", x: 0.52, z: 1.25, color: 0x38bdf8,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Республика", "-14": "Имперская военно-морская база", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Океаническая планета с архипелагами островов, где вырос пилот Восстания Джек Поркинс." },
    { id: "pl_ruusan_ruins", name: "Долина Джедаев (Руусан)", sector: "Среднее Кольцо", coords: "P-11", x: 1.62, z: 0.32, color: 0xc084fc,
      control: { "-3956": "Дикий мир", "-1000": "Поле Битвы при Руусане", "-22": "Заброшенная долина", "-14": "Тайное святилище Силы", "4": "Освобождена Кайлом Катарном", "34": "Заповедный мир" },
      brief: "Сакральная долина на Руусане, хранящая души воинов Армии Света и Братства Тьмы." },
    { id: "pl_danuta", name: "Данута", sector: "Внешнее Кольцо", coords: "P-16", x: 1.88, z: 1.62, color: 0xf97316,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Республика", "-14": "Имперский исследовательский центр", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Планета, с базы которой наёмник Кайл Катарн похитил чертежи «Звезды Смерти» (Легенды)." },
    { id: "pl_yavin_8", name: "Явин-8", sector: "Внешнее Кольцо", coords: "P-6", x: 1.92, z: -2.12, color: 0x34d399,
      control: { "-3956": "Ничего не известно", "-1000": "Горная тундра", "-22": "Нейтральный мир", "-14": "Нейтральный мир", "4": "Соседняя луна Академии Люка", "34": "Ничего не известно" },
      brief: "Холодная соседняя луна газового гиганта Явин, населённая племенами мелоди." },
    { id: "pl_kessel_maw", name: "Скопление «Чрево» (Мау)", sector: "Внешнее Кольцо", coords: "T-10", x: 3.28, z: -0.25, color: 0xef4444,
      control: { "-3956": "Скопление чёрных дыр", "-1000": "Скопление чёрных дыр", "-22": "Скопление чёрных дыр", "-14": "Секретная лаборатория Таркина (Убежище)", "4": "Секретная база Империи (Адмирал Даала)", "34": "Аномалия" },
      brief: "Непроходимое скопление чёрных дыр рядом с Кесселем, внутри которого скрывалась тайная база разработки супероружия." },
    { id: "pl_vortex", name: "Вортекс", sector: "Среднее Кольцо", coords: "J-9", x: -0.72, z: -0.52, color: 0xa855f7,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Мир крылатых ворсов, известный своей хрустальной Соборной Башней Ветров." },
    { id: "pl_haruun_kal", name: "Харуун-Кэл", sector: "Среднее Кольцо", coords: "M-17", x: 0.42, z: 2.08, color: 0x22c55e,
      control: { "-3956": "Дикий мир джунглей", "-1000": "Галактическая Республика", "-22": "Война корунов (Родина Мейса Винду)", "-14": "Бомбардирован Империей", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Вулканический мир ядовитых туманов и джунглей, где вырос мастер-джедай Мейс Винду." },
    { id: "pl_unknown_deep_5", name: "Сектор Тишина-12 / Неизвестный край", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.62, z: -1.35,color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованный звёздный рукав на западе галактики. Ничего не известно." }
);
(function attachForceCreedBanner() {
    const banner = document.getElementById('sectionBanner');
    if (!banner || document.getElementById('forceCreedBanner')) return;

    const creedDiv = document.createElement('div');
    creedDiv.id = 'forceCreedBanner';
    creedDiv.className = 'force-creed-banner';
    creedDiv.innerHTML = [
        '<span id="forceCreedText">«Нет эмоций — есть покой. Нет неведения — есть знание. Нет страсти — есть ясность. Есть только Сила.»</span>',
        '<span style="font-family:Aurebesh,monospace;font-size:0.68rem;opacity:0.8;">JEDI CODE</span>'
    ].join('');
    banner.insertAdjacentElement('afterend', creedDiv);

    const btnJedi = document.getElementById('btnSideJedi');
    const btnSith = document.getElementById('btnSideSith');

    if (btnJedi) {
        const oldJediClick = btnJedi.onclick;
        btnJedi.onclick = () => {
            if (oldJediClick) oldJediClick();
            document.getElementById('forceCreedText').textContent = '«Нет эмоций — есть покой. Нет неведения — есть знание. Нет страсти — есть ясность. Есть только Сила.»';
            creedDiv.lastElementChild.textContent = 'JEDI CODE';
        };
    }

    if (btnSith) {
        const oldSithClick = btnSith.onclick;
        btnSith.onclick = () => {
            if (oldSithClick) oldSithClick();
            document.getElementById('forceCreedText').textContent = '«Покой — ложь, есть только страсть. Со страстью я обрету силу. С силой я обрету власть. С властью я обрету победу. И мои оковы падут.»';
            creedDiv.lastElementChild.textContent = 'SITH CODE';
        };
    }
})();
GALAXY_PLANETS_DATA.push(
    { id: "pl_rishi_kamino_ Rothana", name: "Ротана", sector: "Дикое Пространство", coords: "T-15", x: 3.32, z: 1.48, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Секретные верфи Куата", "-22": "Сборка шагоходов AT-TE и LAAT", "-14": "Секретные верфи Империи", "4": "Заброшенные доки", "34": "Ничего не известно" },
      brief: "Засекреченный мир в Диком Пространстве, где дочерняя компания Куата тайно строила всю технику армии клонов." },
    { id: "pl_lothal_garel", name: "Гарел", sector: "Внешнее Кольцо", coords: "U-7", x: 2.95, z: -1.52, color: 0x34d399,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Галактическая Республика", "-14": "Галактическая Империя (База повстанцев)", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Соседний с Лоталом космопорт, служивший временной базой эскадрильи «Феникс»." },
    { id: "pl_seelos", name: "Силос", sector: "Внешнее Кольцо", coords: "U-8", x: 3.22, z: -0.78, color: 0xfbbf24,
      control: { "-3956": "Ничего не известно", "-1000": "Соляная пустыня", "-22": "Нейтральный мир", "-14": "Дом ветеранов клонов (Рекс, Вольф, Грегор)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Соляная планета охоты на гигантских песчаных червей джупа, где жили в отставке Рекс, Вольф и Грегор." },
    { id: "pl_kashyyyk_trandosha_2", name: "Орд-Мантелл-2 / Сектор Брайт-Джуэл", sector: "Среднее Кольцо", coords: "L-7", x: 0.42, z: -1.05, color: 0x64748b,
      control: { "-3956": "Старая Республика", "-1000": "Республика", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Малоизученный сектор Среднего Кольца. Подробные сведения отсутствуют." },
    { id: "pl_dagobah_sluis_van", name: "Слуис-Ван", sector: "Внешнее Кольцо", coords: "M-19", x: 0.72, z: 2.48, color: 0x3b82f6,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Орбитальные верфи)", "-14": "Галактическая Империя", "4": "Рейд Трауна на верфи (9 ПБЯ)", "34": "Новая Республика" },
      brief: "Крупнейшие орбитальные верфи южного сектора Внешнего Кольца, атакованные гранд-адмиралом Трауном в 9 ПБЯ." },
    { id: "pl_agamar", name: "Агамар", sector: "Внешнее Кольцо", coords: "M-5", x: 0.52, z: -2.42, color: 0x94a3b8,
      control: { "-3956": "Ничего не известно", "-1000": "Аграрный мир", "-22": "КНС → Забытый гарнизон дроидов", "-14": "Последний бой Кэнана и тактика Калани", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Мир, где Кэнан Джаррус, Эзра Бриджер и капитан Рекс сразились с уцелевшим батальоном дроидов тактика Калани." },
    { id: "pl_malachor_styrak", name: "Стигеон-Прайм", sector: "Внешнее Кольцо", coords: "R-5", x: 2.28, z: -2.18, color: 0xef4444,
      control: { "-3956": "Империя ситхов", "-1000": "Ледяной мир", "-22": "Нейтральный мир", "-14": "Тюрьма Инквизитория «Шпиль»", "4": "Заброшенная тюрьма", "34": "Ничего не известно" },
      brief: "Ледяная горная планета с неприступной тюрьмой «Шпиль», где содержались и погибли пленённые джедаи." },
    { id: "pl_mygeeto_scipio", name: "Сципио", sector: "Внешнее Кольцо", coords: "K-4", x: -0.25, z: -2.52, color: 0xbae6fd,
      control: { "-3956": "Нейтральный мир", "-1000": "Хранилища Банковского клана", "-22": "Национализирован Палпатином (19 ДБЯ)", "-14": "Имперский банк", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Ледяной горный мир с главными сейфами Межгалактического банковского клана, перешедшими под контроль Палпатина." },
    { id: "pl_naboo_chommell", name: "Район Чоммелл / Окраина", sector: "Среднее Кольцо", coords: "O-17", x: 1.18, z: 1.78, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Сектор Набу", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Малоизученная пограничная система сектора Чоммелл. Ничего не известно." },
    { id: "pl_deep_void_rim6", name: "Сектор Забытый Рукав", sector: "Дикое Пространство", coords: "Z-19", x: 3.82, z: 2.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная пустошь за пределами гипертрасс. Ничего не известно." }
);
(function attachAurebeshDecoderButton() {
    const switcher = document.getElementById('forceSideSwitcher');
    if (!switcher || document.getElementById('btnAurebeshDecode')) return;

    const decBtn = document.createElement('button');
    decBtn.id = 'btnAurebeshDecode';
    decBtn.className = 'force-side-btn';
    decBtn.title = 'Перевести символы Аурибеша на обычный шрифт и обратно';
    decBtn.innerHTML = '<i class="fa-solid fa-language"></i> Аурибеш';

    decBtn.onclick = () => {
        const isDecoded = document.body.classList.toggle('aurebesh-decoded');
        decBtn.classList.toggle('active-decode', isDecoded);
        SoundEngine.playUIClick();
    };

    switcher.appendChild(decBtn);
})();
GALAXY_PLANETS_DATA.push(
    { id: "pl_telos_peragus", name: "Перагус II", sector: "Внешнее Кольцо", coords: "Q-4", x: 2.02, z: -2.85, color: 0xf97316,
      control: { "-3956": "Горнодобывающий комплекс (Взорван)", "-1000": "Астероидное поле", "-22": "Астероидное поле", "-14": "Астероидное поле", "4": "Астероидное поле", "34": "Ничего не известно" },
      brief: "Разбитая на астероиды планета топливных шахт, где пробудилась Изгнанница (KOTOR II)." },
    { id: "pl_nar_shaddaa_sleheyron", name: "Слехейрон", sector: "Внешнее Кольцо", coords: "S-11", x: 2.75, z: -0.05, color: 0xf59e0b,
      control: { "-3956": "Картель Хаттов", "-1000": "Картель Хаттов", "-22": "Картель Хаттов", "-14": "Картель Хаттов", "4": "Картель Хаттов", "34": "Ничего не известно" },
      brief: "Древний торговый мир Картеля Хаттов на границе Пространства Хаттов." },
    { id: "pl_kashyyyk_alderaan_caamas", name: "Каамас", sector: "Центральные Миры", coords: "M-9", x: 0.72, z: -0.55, color: 0x94a3b8,
      control: { "-3956": "Старая Республика", "-1000": "Миролюбивые каамаси", "-22": "Галактическая Республика", "-14": "Выжжен с орбиты Империей (19 ДБЯ)", "4": "Отравленная пустошь", "34": "Восстанавливаемый мир" },
      brief: "Мир мудрых дипломатов каамаси, выжженный орбитальной бомбардировкой по приказу Палпатина." },
    { id: "pl_zakuul_nathema", name: "Натема (Медриаас)", sector: "Внешнее Кольцо", coords: "S-5", x: 2.65, z: -2.75, color: 0x1e293b,
      control: { "-3956": "Пустота без Силы (Ритуал Вишейта)", "-1000": "Мёртвый мир", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Родина Императора Вишейта, где он поглотил всю Силу и жизнь целой планеты в одном ритуале." },
    { id: "pl_ossus_tython_ruusan2", name: "Кенари", sector: "Внешнее Кольцо", coords: "R-4", x: 2.18, z: -2.62, color: 0x22c55e,
      control: { "-3956": "Ничего не известно", "-1000": "Дикий лесной мир", "-22": "Катастрофа шахт Республики", "-14": "Запретная зона Империи", "4": "Заброшенный мир", "34": "Ничего не известно" },
      brief: "Далёкая лесная планета с заброшенными шахтами и родина Кассиана Андора." },
    { id: "pl_narkina_segra", name: "Сегра-Майло", sector: "Внешнее Кольцо", coords: "Q-5", x: 1.88, z: -2.35, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Нейтральный мир", "-14": "Имперский патруль (Бой «Фондора»)", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Орбитальный узел, где перевозчик Лютена Раэля «Фондор» разгромил имперский крейсер." },
    { id: "pl_malachor_medstar2", name: "Восса", sector: "Внешнее Кольцо", coords: "S-10", x: 2.88, z: -0.25, color: 0xa855f7,
      control: { "-3956": "Мистики Воссы и Гормаки", "-1000": "Нейтральный мир", "-22": "Нейтральный мир", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Загадочный мир провидцев-мистиков Воссы в эпоху Старой Республики (SWTOR)." },
    { id: "pl_coruscant_polus", name: "Полус", sector: "Внешнее Кольцо", coords: "K-19", x: -0.15, z: 2.68, color: 0xbae6fd,
      control: { "-3956": "Ничего не известно", "-1000": "Ледяной мир", "-22": "Нейтральный мир", "-14": "Имперская база", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Малоизученный ледяной мир на южной границе Внешнего Кольца." },
    { id: "pl_hoth_sullust_ery", name: "Сектор Внутренний Предел", sector: "Внутреннее Кольцо", coords: "N-13", x: 0.82, z: 0.88, color: 0x64748b,
      control: { "-3956": "Старая Республика", "-1000": "Республика", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Транзитный сектор Внутреннего Кольца. Подробные сведения отсутствуют." },
    { id: "pl_deep_void_rim7", name: "Сектор Далёкая Спираль", sector: "Дикое Пространство", coords: "W-20", x: 3.45, z: 3.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." }
);
(function attachRandomArchiveJump() {
    const switcher = document.getElementById('forceSideSwitcher');
    if (!switcher || document.getElementById('btnRandomArticleJump')) return;

    const rndBtn = document.createElement('button');
    rndBtn.id = 'btnRandomArticleJump';
    rndBtn.className = 'force-side-btn random-jump-btn';
    rndBtn.title = 'Открыть случайную статью из голокрона';
    rndBtn.innerHTML = '<i class="fa-solid fa-shuffle"></i> Случайный файл';

    rndBtn.onclick = () => {
        if (typeof SW_DATABASE === 'undefined' || !SW_DATABASE.length) return;
        const rndItem = SW_DATABASE[Math.floor(Math.random() * SW_DATABASE.length)];
        SoundEngine.playHeavyPulse();
        openArticlePage(rndItem.id);
    };

    switcher.prepend(rndBtn);
})();

// Мягкая пульсация колец фракций на 3D-Голокарте
setInterval(() => {
    if (!mapZoneRings || !mapZoneRings.length) return;
    const pulse = 0.92 + Math.sin(Date.now() * 0.004) * 0.14;
    mapZoneRings.forEach(ring => {
        ring.scale.set(pulse, pulse, 1);
    });
}, 50);
GALAXY_PLANETS_DATA.push(
    { id: "pl_ord_mantell_3", name: "Андо", sector: "Внешнее Кольцо", coords: "Q-15", x: 2.12, z: 1.18, color: 0x06b6d4,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "КНС (Поиски Боллы Ропала)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Океанический мир с редкими островами и родина бивневых аквалишей (Понда Баба)." },
    { id: "pl_devaron", name: "Деварон", sector: "Колонии", coords: "M-13", x: 0.58, z: 0.88, color: 0xf97316,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Республика (Храм Эдит)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Джунглевый мир рогатых деваронцев с древним храмом Эдит, где Саваж Опресс убил мастера Халси." },
    { id: "pl_rugoosa", name: "Ругоса", sector: "Внешнее Кольцо", coords: "R-11", x: 2.42, z: 0.05, color: 0xf472b6,
      control: { "-3956": "Ничего не известно", "-1000": "Коралловая луна", "-22": "Победа Йоды над батальоном Вентресс", "-14": "Нейтральный мир", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Коралловая луна, на которой Гранд-мастер Йода с тремя клонами разгромил целую армию дроидов Асажж Вентресс." },
    { id: "pl_florrum_vassek", name: "Вассек-3", sector: "Внешнее Кольцо", coords: "S-18", x: 2.75, z: 2.58, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Туманная луна", "-22": "Тайное логово генерала Гривуса", "-14": "Заброшенный замок", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Затянутая туманами луна, в горном замке которой генерал Гривус хранил коллекцию световых мечей убитых джедаев." },
    { id: "pl_sullust_hypori", name: "Хайпори", sector: "Внешнее Кольцо", coords: "R-16", x: 2.68, z: 1.92, color: 0xd97706,
      control: { "-3956": "Ничего не известно", "-1000": "Индустриальный мир", "-22": "Заводы дроидов КНС (Дебют Гривуса)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Планета-литейная Сепаратистов, где генерал Гривус в одиночку сразился с семью рыцарями-джедаями." },
    { id: "pl_ilum_lothal_barton4", name: "Бартон-4", sector: "Внешнее Кольцо", coords: "T-4", x: 2.98, z: -2.72, color: 0xbae6fd,
      control: { "-3956": "Ничего не известно", "-1000": "Ледяной мир", "-22": "Ничего не известно", "-14": "Имперский склад (Кроссхейр и Мейдей)", "4": "Необитаемый мир", "34": "Ничего не известно" },
      brief: "Смертельно холодная ледяная планета, где снайпер Кроссхейр окончательно разочаровался в Империи." },
    { id: "pl_gorse_cynda_numidian", name: "Нумидиан-Прайм", sector: "Среднее Кольцо", coords: "P-14", x: 1.65, z: 1.22, color: 0x34d399,
      control: { "-3956": "Ничего не известно", "-1000": "Дикий мир джунглей", "-22": "Нейтральный мир", "-14": "Выигрыш «Тысячелетнего сокола» Ханом", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Тропический мир, где Хан Соло честно обыграл Лэндо Калриссиана в сабакк и стал капитаном «Тысячелетнего сокола»." },
    { id: "pl_vandor_kessel_aki", name: "Акива", sector: "Внешнее Кольцо", coords: "S-13", x: 2.92, z: 0.48, color: 0x22c55e,
      control: { "-3956": "Ничего не известно", "-1000": "Джунглевый мир", "-22": "Завод дроидов КНС", "-14": "Галактическая Империя", "4": "Саммит осколков Империи (4 ПБЯ)", "34": "Новая Республика" },
      brief: "Планета джунглей, где после Битвы при Эндоре собрался тайный совет уцелевших имперских адмиралов." },
    { id: "pl_unknown_rim_8", name: "Сектор Внешняя Завеса / Кромка", sector: "Дикое Пространство", coords: "Y-4", x: 3.65, z: -2.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно."},
    { id: "pl_unknown_rim_9", name: "Сектор Забытый Предел / Пустота", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.45, z: 1.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
function getSavedBookmarks() {
    try { return JSON.parse(localStorage.getItem('sw_holo_bookmarks') || '[]'); }
    catch (e) { return []; }
}

function toggleBookmarkArticle(articleId) {
    let list = getSavedBookmarks();
    if (list.includes(articleId)) {
        list = list.filter(x => x !== articleId);
    } else {
        list.push(articleId);
    }
    localStorage.setItem('sw_holo_bookmarks', JSON.stringify(list));
    SoundEngine.playUIClick();
    refreshBookmarksDrawer();
}

function refreshBookmarksDrawer() {
    const list = getSavedBookmarks();
    const countSpan = document.getElementById('bmCountBadge');
    if (countSpan) countSpan.textContent = String(list.length);

    const drawer = document.getElementById('bookmarksDrawerBox');
    if (!drawer) return;

    if (list.length === 0) {
        drawer.innerHTML = '<div style="font-size:0.82rem;color:#94a3b8;">Список избранных голокронов пуст. Откройте любую статью и нажмите «В закладки».</div>';
        return;
    }

    drawer.innerHTML = '<div style="font-size:0.78rem;font-weight:800;color:var(--accent-gold);margin-bottom:8px;">СОХРАНЁННЫЕ ГОЛОКРОНЫ (' + list.length + ')</div>' +
        list.map(id => {
            const item = SW_DATABASE.find(x => x.id === id);
            if (!item) return '';
            return '<div class="bookmark-item-row" onclick="openArticlePage(\'' + item.id + '\')"><span style="color:#e2e8f0;">' + item.title.split('(')[0].trim() + '</span><span style="color:var(--accent-cyan);">→</span></div>';
        }).join('');
}

(function initBookmarksWidget() {
    const switcher = document.getElementById('forceSideSwitcher');
    if (!switcher || document.getElementById('btnBookmarksOpen')) return;

    const bmBtn = document.createElement('button');
    bmBtn.id = 'btnBookmarksOpen';
    bmBtn.className = 'force-side-btn bookmarks-btn';
    bmBtn.innerHTML = '<i class="fa-solid fa-bookmark"></i> Закладки (<span id="bmCountBadge">0</span>)';
    switcher.prepend(bmBtn);

    const drawer = document.createElement('div');
    drawer.id = 'bookmarksDrawerBox';
    drawer.className = 'bookmarks-drawer';
    document.body.appendChild(drawer);

    bmBtn.onclick = () => {
        drawer.classList.toggle('open');
        refreshBookmarksDrawer();
        SoundEngine.playUIClick();
    };

    refreshBookmarksDrawer();

    // Добавляем кнопку «В закладки» внутрь каждой открываемой статьи
    const _bmOpenArticle = openArticlePage;
    openArticlePage = function(id) {
        _bmOpenArticle(id);
        const view = document.getElementById('articleView');
        if (!view) return;
        const backBtn = view.querySelector('.back-btn');
        if (backBtn && !document.getElementById('articleSaveBmBtn')) {
            const saveBtn = document.createElement('button');
            saveBtn.id = 'articleSaveBmBtn';
            saveBtn.className = 'action-btn secondary';
            saveBtn.style.marginLeft = '10px';
            const updateLabel = () => {
                const saved = getSavedBookmarks().includes(id);
                saveBtn.innerHTML = saved ? '<i class="fa-solid fa-check"></i> В закладках' : '<i class="fa-regular fa-bookmark"></i> В закладки';
            };
            updateLabel();
            saveBtn.onclick = () => { toggleBookmarkArticle(id); updateLabel(); };
            backBtn.insertAdjacentElement('afterend', saveBtn);
        }
    };
})();
GALAXY_PLANETS_DATA.push(
    { id: "pl_rishi_kamino_mon_gaz", name: "Каррида-3 / Пограничный Рубеж", sector: "Среднее Кольцо", coords: "M-9", x: 0.76, z: -0.48, color: 0x64748b,
      control: { "-3956": "Старая Республика", "-1000": "Республика", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Малоизученный сектор рядом с Каридой. Подробные сведения отсутствуют." },
    { id: "pl_tatooine_arvala7", name: "Арвала-7", sector: "Внешнее Кольцо", coords: "R-16", x: 2.38, z: 1.62, color: 0xd97706,
      control: { "-3956": "Ничего не известно", "-1000": "Пустынный мир", "-22": "Нейтральный мир", "-14": "Нейтральный мир", "4": "Спасение Грогу Дином Джарином (Куиил)", "34": "Ничего не известно" },
      brief: "Пустынная планета каньонов, где фермер угнот Куиил помог Дину Джарину впервые найти малыша Грогу." },
    { id: "pl_sorgan", name: "Сорган", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.18, z: 1.52, color: 0x22c55e,
      control: { "-3956": "Ничего не известно", "-1000": "Фермы криля", "-22": "Нейтральный мир", "-14": "Нейтральный мир", "4": "Деревня фермеров (Кара Дюн и Мандалорец)", "34": "Ничего не известно" },
      brief: "Тихий лесной мир фермеров криля, где Дин Джарин и Кара Дюн защитили деревню от рейдеров на AT-ST." },
    { id: "pl_trask", name: "Траск", sector: "Внешнее Кольцо", coords: "S-12", x: 2.95, z: 0.18, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Рыболовецкий порт", "-22": "Нейтральный мир", "-14": "Галактическая Империя", "4": "Встреча Дина Джарина и Бо-Катан Крайз", "34": "Свободный мир" },
      brief: "Штормовая океаническая луна-порт, где Дин Джарин впервые встретил Бо-Катан Крайз и «Ночных сов»." },
    { id: "pl_tython_seeing_stone", name: "Тайтон (Камень Видений)", sector: "Глубокое Ядро", coords: "L-10", x: -0.12, z: -0.22, color: 0x38bdf8,
      control: { "-3956": "Древний Храм джедаев", "-1000": "Заброшенный храм", "-22": "Заброшенный храм", "-14": "Заброшенный храм", "4": "Похищение Грогу тёмными солдатами", "34": "Заповедный мир" },
      brief: "Вершина древнего храма на Тайтоне, откуда Грогу послал зов в Силе и призвал Люка Скайуокера." },
    { id: "pl_morak_gideon_cruiser", name: "Сектор Гидеона / Рубеж", sector: "Внешнее Кольцо", coords: "P-17", x: 1.72, z: 1.88, color: 0xef4444,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Патрули Империи", "4": "Флагман моффа Гидеона (9 ПБЯ)", "34": "Ничего не известно" },
      brief: "Сектор Внешнего Кольца, где Люк Скайуокер в одиночку уничтожил взвод тёмных солдат на крейсере Гидеона." },
    { id: "pl_book_boba_fett_glavis", name: "Кольцо Глависа", sector: "Внешнее Кольцо", coords: "Q-15", x: 2.08, z: 1.28, color: 0xfacc15,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Кольцевой мир-станция", "4": "Секретная кузница Оружейницы", "34": "Торговое кольцо" },
      brief: "Гигантская искусственная кольцевая станция вокруг звезды, где Оружейница перековала бескаровое копьё." },
    { id: "pl_ahchto_ossus_luke", name: "Оссус (Школа Люка Скайуокера)", sector: "Внешнее Кольцо", coords: "R-6", x: 2.58, z: -1.88, color: 0x34d399,
      control: { "-3956": "Великая Библиотека", "-1000": "Выжженный мир", "-22": "Заброшенный мир", "-14": "Заброшенный мир", "4": "Строительство Храма Люка и Асоки", "34": "Разрушенный храм" },
      brief: "Бамбуковые рощи и каменный храм на Оссусе, где Люк Скайуокер обучал Грогу и молодого Бена Соло." },
    { id: "pl_unknown_rim_10", name: "Сектор Внешняя Граница / Тень", sector: "Дикое Пространство", coords: "Z-8", x: 3.75, z: -0.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_11", name: "Сектор Безмолвие / Хаос-14", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.55, z: 0.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
function getReadArticlesList() {
    try { return JSON.parse(localStorage.getItem('sw_holo_read_ids') || '[]'); }
    catch (e) { return []; }
}

function getExplorerRankTitle(count) {
    if (count >= 80) return "Гранд-мастер Архива";
    if (count >= 45) return "Мастер-хранитель Голокрона";
    if (count >= 20) return "Рыцарь-следопыт";
    if (count >= 7)  return "Падаван-исследователь";
    return "Юнлинг Архива";
}

function updateExplorerRankUI() {
    const readList = getReadArticlesList();
    const total = (typeof SW_DATABASE !== 'undefined') ? SW_DATABASE.length : 100;
    const rankTitle = getExplorerRankTitle(readList.length);

    let pill = document.getElementById('explorerRankPill');
    if (!pill) {
        const statsEl = document.getElementById('bannerStats');
        if (!statsEl) return;
        pill = document.createElement('span');
        pill.id = 'explorerRankPill';
        pill.className = 'explorer-rank-pill';
        statsEl.insertAdjacentElement('afterend', pill);
    }
    pill.innerHTML = '<i class="fa-solid fa-medal"></i> ' + rankTitle + ' <span class="explorer-rank-progress">(' + readList.length + ' / ' + total + ' изучено)</span>';
}

(function initExplorerRankTracker() {
    updateExplorerRankUI();
    const _rankOpenArticle = openArticlePage;
    openArticlePage = function(id) {
        _rankOpenArticle(id);
        const list = getReadArticlesList();
        if (!list.includes(id)) {
            list.push(id);
            localStorage.setItem('sw_holo_read_ids', JSON.stringify(list));
            updateExplorerRankUI();
        }
    };
})();
GALAXY_PLANETS_DATA.push(
    { id: "pl_cerea", name: "Церея", sector: "Среднее Кольцо", coords: "I-16", x: -1.08, z: 1.88, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Республика (Ки-Ади-Мунди)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Экологически чистый мир цереанцев, запрещавший тяжёлую промышленность ради сохранения природы." },
    { id: "pl_ansel_ansion", name: "Ансион", sector: "Среднее Кольцо", coords: "I-6", x: -1.12, z: -1.58, color: 0x38bdf8,
      control: { "-3956": "Нейтральный мир", "-1000": "Галактическая Республика", "-22": "Миссия Оби-Вана и Энакина", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Степной мир кочевников-алвари, который Оби-Ван и Энакин удержали от выхода из Республики." },
    { id: "pl_outer_arc_4", name: "Сектор Внешняя Дуга", sector: "Внешнее Кольцо", coords: "T-17", x: 3.18, z: 2.08, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Пограничный сектор", "-14": "Патрули Империи", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Малоизученная окраинная система Внешнего Кольца. Подробные сведения отсутствуют." },
    { id: "pl_boz_pity", name: "Боз-Пити", sector: "Внешнее Кольцо", coords: "S-9", x: 2.78, z: -0.62, color: 0xf97316,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Осада Республики (19 ДБЯ)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Кладбищенский мир гигантских статуй, где в конце Войн клонов столкнулись армии джедаев и Гривуса." },
    { id: "pl_corellia_drakna", name: "Верфи Дракны (Кореллия)", sector: "Центральные Миры", coords: "M-11", x: 0.48, z: 0.52, color: 0x60a5fa,
      control: { "-3956": "Старая Республика", "-1000": "Республика", "-22": "Республика", "-14": "Имперские верфи", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Орбитальный сборочный сектор Кореллии, где строили звёздные разрушители и «Око Сиона»." },
    { id: "pl_otoh_gunga", name: "Ото-Гунга (Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.04, z: 1.72, color: 0x06b6d4,
      control: { "-3956": "Поселения гунганов", "-1000": "Столица гунганов", "-22": "Союзник Республики", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Подводный город из гидростатических пузырей в глубинах озера Паонга на планете Набу." },
    { id: "pl_sith_redoubt", name: "Редут Ситхов", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.85, z: -1.15, color: 0xef4444,
      control: { "-3956": "Аванпост ситхов", "-1000": "Затерянный сектор", "-22": "Затерянный сектор", "-14": "Разведка Империи", "4": "Форпост Первого Ордена", "34": "Первый Орден" },
      brief: "Скрытое за гравитационными рифами звёздное скопление, где возродился Первый Орден." },
    { id: "pl_dac_shipyards", name: "Верфи Дак (Мон-Кала)", sector: "Внешнее Кольцо", coords: "U-6", x: 3.32, z: -1.95, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Орбитальные верфи", "-22": "Республика", "-14": "Имперская блокада", "4": "Кузница крейсеров MC80", "34": "Сопротивление" },
      brief: "Орбитальные верфи Мон-Каламари, подарившие Альянсу и Сопротивлению флагманы «Дом Один» и «Раддус»." },
    { id: "pl_unknown_rim_12", name: "Сектор Внешняя Мгла", sector: "Дикое Пространство", coords: "Z-14", x: 3.78, z: 0.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_13", name: "Сектор Тихий Горизонт", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.52, z: -0.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная область в Неизведанных Регионах. Ничего не известно." }
);
(function initScrollTopHoloButton() {
    if (document.getElementById('scrollTopHoloBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'scrollTopHoloBtn';
    btn.className = 'scroll-top-holo-btn';
    btn.title = 'Вернуться наверх';
    btn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
    document.body.appendChild(btn);

    window.addEventListener('scroll', () => {
        btn.classList.toggle('visible', window.scrollY > 380);
    });

    btn.onclick = () => {
        SoundEngine.playUIClick();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
})();

const _sectorRenderStarMapTab = renderStarMapTab;
renderStarMapTab = function() {
    _sectorRenderStarMapTab();
    const inspector = document.getElementById('holoPlanetInspector');
    if (!inspector) return;

    const sectors = ["Все сектора", "Глубокое Ядро", "Центральные Миры", "Колонии", "Внутреннее Кольцо", "Среднее Кольцо", "Внешнее Кольцо", "Неизведанные Регионы", "Дикое Пространство"];
    const sel = document.createElement('select');
    sel.style.cssText = 'width:100%;padding:7px 10px;margin-bottom:10px;border-radius:8px;border:1px solid rgba(56,189,248,0.45);background:#071326;color:#38bdf8;font-size:0.8rem;font-weight:700;';
    sel.innerHTML = sectors.map(s => '<option value="' + s + '">Сектор карты: ' + s + '</option>').join('');
    inspector.firstElementChild.prepend(sel);

    sel.onchange = () => {
        const val = sel.value;
        mapPlanetMeshes.forEach(mesh => {
            const match = (val === "Все сектора" || mesh.userData.sector === val);
            mesh.scale.setScalar(match ? 1.15 : 0.45);
        });
        const firstInSector = GALAXY_PLANETS_DATA.find(p => val === "Все сектора" || p.sector === val);
        if (firstInSector) {
            selectMapPlanet(firstInSector);
            if (mapControls && mapCamera) {
                mapControls.target.set(firstInSector.x, 0, firstInSector.z);
            }
        }
        SoundEngine.playUIHover();
    };
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_catoneimoidia_zarra", name: "Зарра (Кейто-Неймодия)", sector: "Колонии", coords: "N-11", x: 0.92, z: 0.42, color: 0xf59e0b,
      control: { "-3956": "Нейтральный мир", "-1000": "Торговая Федерация", "-22": "Столица-мост Нут Ганрея", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Главный город-мост Кейто-Неймодии, подвешенный на гигантских арках над туманной пропастью." },
    { id: "pl_saleucami_felucia_myg", name: "Неймодия", sector: "Колонии", coords: "N-11", x: 0.82, z: 0.28, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Родина неймодианцев", "-22": "Торговая Федерация (КНС)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Влажный мир грибных ферм и прародина торговцев-неймодианцев." },
    { id: "pl_alderaan_new", name: "Новый Альдераан", sector: "Внешнее Кольцо", coords: "S-8", x: 2.65, z: -0.82, color: 0x38bdf8,
      control: { "-3956": "Ничего не известно", "-1000": "Дикий лесной мир", "-22": "Необитаемый мир", "-14": "Тайное убежище выживших альдераанцев", "4": "Колония Новой Республики", "34": "Свободный мир" },
      brief: "Мир-убежище, основанный выжившими уроженцами Альдераана после гибели их родной планеты." },
    { id: "pl_coruscant_lower1313", name: "Уровень 1313 (Нижний Корусант)", sector: "Центральные Миры", coords: "0, 0, -1", x: 0.06, z: 0.16, color: 0x94a3b8,
      control: { "-3956": "Трущобы Корусанта", "-1000": "Криминальный уровень", "-22": "Пристанище наёмников и дроидов", "-14": "Гетто Империи", "4": "Нижний город", "34": "Нижний город" },
      brief: "Мрачный подземный ярус Корусанта без солнечного света, где скрывались Асока Тано и Боба Фетт." },
    { id: "pl_taris_end_spire", name: "Шпиль Эндара (Орбита Тариса)", sector: "Внешнее Кольцо", coords: "N-7", x: 0.88, z: -1.52, color: 0xef4444,
      control: { "-3956": "Гибель крейсера Республики (KOTOR)", "-1000": "Поле обломков", "-22": "Пустой сектор", "-14": "Пустой сектор", "4": "Пустой сектор", "34": "Ничего не известно" },
      brief: "Место первой космической схватки Ревана и Бастилы Шан против абордажных отрядов Дарта Малака." },
    { id: "pl_alderaan_corellia_3", name: "Таллус и Дралл (Система Кореллии)", sector: "Центральные Миры", coords: "M-11", x: 0.52, z: 0.42, color: 0x60a5fa,
      control: { "-3956": "Старая Республика", "-1000": "Двойные планеты Кореллии", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Двойная планетная система в секторе Кореллии, связанная древней станцией «Балансир»." },
    { id: "pl_exegol_kamino_2", name: "Камино (Глубинный разлом)", sector: "Дикое Пространство", coords: "S-15", x: 3.22, z: 1.32, color: 0x06b6d4,
      control: { "-3956": "Океанический мир", "-1000": "Вне карт", "-22": "Лаборатории клонирования", "-14": "Затопленные руины", "4": "Затопленный мир", "34": "Затопленный мир" },
      brief: "Глубоководный сектор Камино, где покоятся затопленные башни Тайпока-Сити." },
    { id: "pl_yavin_massassi", name: "Великий Храм Массасси (Явин-4)", sector: "Внешнее Кольцо", coords: "P-6", x: 1.82, z: -1.98, color: 0x22c55e,
      control: { "-3956": "Пирамида Наги Садоу", "-1000": "Заросшая пирамида", "-22": "Заброшенные руины", "-14": "Штаб Альянса (Битва при Явине)", "4": "Академия джедаев Люка", "34": "Свободный мир" },
      brief: "Циклопическая ступенчатая пирамида на Явине-4, ставшая штабом Восстания и первой Академией Люка." },
    { id: "pl_unknown_rim_14", name: "Сектор Внешняя Пустота / Рубеж-11", sector: "Дикое Пространство", coords: "Z-11", x: 3.85, z: -0.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_15", name: "Сектор Далёкий Туман / Хаос-28", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.58, z: 1.42, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная туманность в Неизведанных Регионах. Ничего не известно." }
);
// 1. Всплывающая подсказка при наведении курсора на планету на 3D-Голокарте
const _hoverInitHoloGalaxyScene = initHoloGalaxyScene;
initHoloGalaxyScene = function() {
    _hoverInitHoloGalaxyScene();
    if (!mapRenderer || !mapCamera) return;

    let tooltip = document.getElementById('holoMapHoverTip');
    if (!tooltip) {
        tooltip = document.createElement('div');
        tooltip.id = 'holoMapHoverTip';
        tooltip.className = 'holomap-hover-tooltip';
        document.body.appendChild(tooltip);
    }

    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();

    mapRenderer.domElement.addEventListener('pointermove', (e) => {
        const rect = mapRenderer.domElement.getBoundingClientRect();
        ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        ray.setFromCamera(ptr, mapCamera);
        const hits = ray.intersectObjects(mapPlanetMeshes);
        if (hits.length > 0) {
            const p = hits[0].object.userData;
            tooltip.style.display = 'block';
            tooltip.style.left = (e.clientX + 14) + 'px';
            tooltip.style.top = (e.clientY - 12) + 'px';
            tooltip.textContent = p.name + ' [' + p.coords + ']';
            mapRenderer.domElement.style.cursor = 'pointer';
        } else {
            tooltip.style.display = 'none';
            mapRenderer.domElement.style.cursor = 'grab';
        }
    });

    mapRenderer.domElement.addEventListener('pointerleave', () => {
        tooltip.style.display = 'none';
    });
};

// 2. Мини-фильтр Канон / Легенды рядом с рангом исследователя
(function attachCanonFilterButtons() {
    const rankPill = document.getElementById('explorerRankPill');
    if (!rankPill || document.getElementById('canonFilterGroup')) return;

    const grp = document.createElement('span');
    grp.id = 'canonFilterGroup';
    grp.className = 'canon-filter-group';
    grp.innerHTML = [
        '<button class="canon-filter-btn active" data-cf="all">Все</button>',
        '<button class="canon-filter-btn" data-cf="canon">Канон</button>',
        '<button class="canon-filter-btn" data-cf="legends">Легенды</button>'
    ].join('');
    rankPill.insertAdjacentElement('afterend', grp);

    grp.querySelectorAll('.canon-filter-btn').forEach(btn => {
        btn.onclick = () => {
            grp.querySelectorAll('.canon-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const mode = btn.dataset.cf;
            document.querySelectorAll('#cardsGrid .lore-card').forEach(card => {
                const isLegendCard = card.innerHTML.includes('Не канон');
                if (mode === 'all') card.style.display = '';
                else if (mode === 'canon') card.style.display = isLegendCard ? 'none' : '';
                else card.style.display = isLegendCard ? '' : 'none';
            });
            SoundEngine.playUIClick();
        };
    });
})();
GALAXY_PLANETS_DATA.push(
    { id: "pl_coruscant_senate_dist", name: "Сенатский квартал (Корусант)", sector: "Центральные Миры", coords: "0, 0, 1", x: 0.14, z: 0.06, color: 0x38bdf8,
      control: { "-3956": "Галактический Сенат", "-1000": "Галактический Сенат", "-22": "Ротонда Сената Республики", "-14": "Имперский Сенат (распущен в 0 ДБЯ)", "4": "Правительство Корусанта", "34": "Новая Республика" },
      brief: "Сердце галактической политики — гигантская ротонда Сената с тысячами парящих платформ делегатов." },
    { id: "pl_naboo_theed", name: "Тид (Столица Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.15, z: 1.58, color: 0x34d399,
      control: { "-3956": "Королевство Набу", "-1000": "Столица Набу", "-22": "Королева Падме Амидала / Джамиллия", "-14": "Галактическая Империя", "4": "Операция: Пепел → Освобождён", "34": "Новая Республика" },
      brief: "Белокаменная столица Набу на краю водопадов, в реакторном зале которой пал Квай-Гон Джинн." },
    { id: "pl_mandalore_sundari", name: "Сандари (Купольный город Мандалора)", sector: "Внешнее Кольцо", coords: "O-7", x: 1.38, z: -1.82, color: 0xf59e0b,
      control: { "-3956": "Клан Крайз", "-1000": "Купольный город в пустыне", "-22": "Герцогиня Сатин Крайз → Дарт Мол", "-14": "Разрушен в Ночь тысячи слёз", "4": "Стеклянные руины", "34": "Восстановленный Мандалор" },
      brief: "Гигантский биокупол посреди выжженной пустыни Мандалора, переживший осаду Республики и Ночь тысячи слёз." },
    { id: "pl_tatooine_mos_eisley", name: "Мос-Эйсли (Космопорт Татуина)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.48, z: 1.48, color: 0xfbbf24,
      control: { "-3956": "Космопорт контрабандистов", "-1000": "Картель Хаттов", "-22": "Картель Хаттов", "-14": "Имперский гарнизон / Кантина Чалмуна", "4": "Боба Фетт / Фритаун", "34": "Свободный порт" },
      brief: "«Улей сброда и злодейства» — космопорт в пустыне, где Люк и Оби-Ван наняли Хана Соло и Чубакку." },
    { id: "pl_tatooine_mos_espa", name: "Мос-Эспа (Столица Бобы Фетта)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.41, z: 1.62, color: 0xf97316,
      control: { "-3956": "Торговый город", "-1000": "Картель Хаттов", "-22": "Трасса Бунта-Ив (Юность Энакина)", "-14": "Дворец Джаббы / Биба Фортуны", "4": "Даймё Боба Фетт и Феннек Шанд", "34": "Свободный город" },
      brief: "Город гонок на подах, где вырос раб Энакин Скайуокер и где даймё Боба Фетт разгромил Синдикат Пайков." },
    { id: "pl_lothal_capital", name: "Кэпитал-Сити (Столица Лотала)", sector: "Внешнее Кольцо", coords: "U-7", x: 3.09, z: -1.72, color: 0xa3e635,
      control: { "-3956": "Нейтральный город", "-1000": "Столица Лотала", "-22": "Республика", "-14": "Купол Империи (Губернатор Прайс)", "4": "Освобождённый город Эзры Бриджера", "34": "Новая Республика" },
      brief: "Столица Лотала, откуда Эзра Бриджер и ячейка «Призрак» изгнали имперский гарнизон, запустив купол в небо." },
    { id: "pl_alderaan_royal_palace", name: "Альдера (Столица Альдераана)", sector: "Центральные Миры", coords: "M-10", x: 0.51, z: -0.31, color: 0x60a5fa,
      control: { "-3956": "Дом Органа", "-1000": "Королевский дворец Альдераана", "-22": "Бэйл и Бреха Органа", "-14": "Уничтожен в 0 ДБЯ", "4": "Астероидное поле", "34": "Астероидное поле" },
      brief: "Горная столица Альдераана с белоснежными башнями, где выросла принцесса Лея Органа." },
    { id: "pl_dathomir_nightbrother", name: "Деревня Братьев Ночи (Датомир)", sector: "Внешнее Кольцо", coords: "O-6", x: 1.19, z: -2.04, color: 0xef4444,
      control: { "-3956": "Забраки Датомира", "-1000": "Вассалы Ночных сестёр", "-22": "Родина Мола и Саважа Опресса", "-14": "Запретная зона", "4": "Заброшенное поселение", "34": "Свободный мир" },
      brief: "Суровое поселение воинов-забраков на другой стороне Датомира, где проходили испытания Вентресс и Саваж Опресс." },
    { id: "pl_unknown_rim_16", name: "Сектор Внешняя Заря / Рубеж-15", sector: "Дикое Пространство", coords: "Z-16", x: 3.88, z: 1.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_17", name: "Сектор Чёрная Вуаль / Хаос-33", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.65, z: -0.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
function showHoloToast(msg) {
    let t = document.getElementById('holoToastNotice');
    if (!t) {
        t = document.createElement('div');
        t.id = 'holoToastNotice';
        t.className = 'holo-toast-notice';
        document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2600);
}

// 1. Кнопка «Скопировать выписку» внутри каждой открытой статьи
const _shareOpenArticle = openArticlePage;
openArticlePage = function(id) {
    _shareOpenArticle(id);
    const view = document.getElementById('articleView');
    if (!view) return;
    const bmBtn = document.getElementById('articleSaveBmBtn') || view.querySelector('.back-btn');
    if (bmBtn && !document.getElementById('articleCopyQuoteBtn')) {
        const copyBtn = document.createElement('button');
        copyBtn.id = 'articleCopyQuoteBtn';
        copyBtn.className = 'action-btn secondary';
        copyBtn.style.marginLeft = '10px';
        copyBtn.innerHTML = '<i class="fa-solid fa-copy"></i> Скопировать выписку';
        copyBtn.onclick = () => {
            const item = SW_DATABASE.find(x => x.id === id);
            if (!item) return;
            const text = item.title + ' [' + (item.isCanon ? 'Канон' : 'Легенды') + ']\n' + item.summary;
            if (navigator.clipboard) navigator.clipboard.writeText(text);
            SoundEngine.playUIClick();
            showHoloToast('Выписка из голокрона скопирована в буфер!');
        };
        bmBtn.insertAdjacentElement('afterend', copyBtn);
    }
};

// 2. Генератор фонового космического гула корабля
let spaceHumNode = null;
(function attachSpaceAmbientBtn() {
    const switcher = document.getElementById('forceSideSwitcher');
    if (!switcher || document.getElementById('btnSpaceAmbient')) return;

    const ambBtn = document.createElement('button');
    ambBtn.id = 'btnSpaceAmbient';
    ambBtn.className = 'force-side-btn';
    ambBtn.title = 'Включить/выключить фоновый гул мостика звездолёта';
    ambBtn.innerHTML = '<i class="fa-solid fa-wave-square"></i> Мостик';

    ambBtn.onclick = () => {
        if (spaceHumNode) {
            spaceHumNode.stop();
            spaceHumNode = null;
            ambBtn.classList.remove('ambient-on');
            showHoloToast('Фоновый шум мостика отключён');
            return;
        }
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 58;
            gain.gain.value = 0.035;
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            spaceHumNode = osc;
            ambBtn.classList.add('ambient-on');
            showHoloToast('Включён фоновый гул реактора звездолёта');
        } catch (e) {}
    };

    switcher.appendChild(ambBtn);
})();
GALAXY_PLANETS_DATA.push(
    { id: "pl_coruscant_jedi_temple", name: "Храм Джедаев (Корусант)", sector: "Центральные Миры", coords: "0, 0, 2", x: 0.04, z: 0.04, color: 0x38bdf8,
      control: { "-3956": "Орден джедаев", "-1000": "Главный Храм Ордена", "-22": "Высший совет джедаев", "-14": "Императорский дворец Палпатина", "4": "Дворец Новой Республики", "34": "Новая Республика" },
      brief: "Пятибашенная цитадель Ордена джедаев на Корусанте, перестроенная Дартом Сидиусом в личный Императорский дворец." },
    { id: "pl_tatooine_jabba_palace", name: "Дворец Джаббы Хатта (Татуин)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.52, z: 1.64, color: 0xd97706,
      control: { "-3956": "Монастырь ордена Б'омарр", "-1000": "Картель Хаттов", "-22": "Резиденция Джаббы Хатта", "-14": "Дворец Джаббы (Гибель Джаббы в 4 ПБЯ)", "4": "Дворец даймё Бобы Фетта", "34": "Свободная цитадель" },
      brief: "Бывший монастырь монахов Б'омарр в Дюнном море Татуина, ставший троном Джаббы Хатта, а затем Бобы Фетта." },
    { id: "pl_endor_bright_tree", name: "Деревня Светлого Древа (Эндор)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.41, z: 1.79, color: 0x4ade80,
      control: { "-3956": "Племена эвоков", "-1000": "Племена эвоков", "-22": "Племена эвоков", "-14": "Бункер генератора щита DS-2", "4": "Победа Альянса и эвоков (4 ПБЯ)", "34": "Заповедный лес эвоков" },
      brief: "Высокогорная деревня эвоков на гигантских деревьях Эндора, где вождь Чирпа принял Люка, Хана и Лею в племя." },
    { id: "pl_hoth_echo_base", name: "База «Эхо» (Ледяной хребет Хота)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.21, z: 2.41, color: 0xe0f2fe,
      control: { "-3956": "Неисследованный ледник", "-1000": "Необитаемый ледник", "-22": "Необитаемый ледник", "-14": "Тайный штаб Альянса (с 1 ПБЯ)", "4": "Штурм 501-го легиона Вейдера (3 ПБЯ)", "34": "Заброшенные ледяные туннели" },
      brief: "Вырубленная в ледниках Хота секретная база генерала Риекана и принцессы Леи с орбитальной ионной пушкой V-150." },
    { id: "pl_bespin_cloud_city", name: "Облачный город (Беспин)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.41, z: 2.09, color: 0xf472b6,
      control: { "-3956": "Неисследованный мир", "-1000": "Колония добычи тибанны", "-22": "Нейтральная колония", "-14": "Барон-администратор Лэндо Калриссиан", "4": "Оккупирован Вейдером → Освобождён", "34": "Свободный торговый порт" },
      brief: "Парящий на высоте 60,000 километров над ядром Беспина город-курорт и шахта газа тибанна." },
    { id: "pl_dagobah_dark_cave", name: "Пещера Тёмной стороны (Дагоба)", sector: "Внешнее Кольцо", coords: "M-19", x: 0.89, z: 2.51, color: 0x22c55e,
      control: { "-3956": "Аномалия Силы", "-1000": "Гибель тёмного джедая с Бфасша", "-22": "Аномалия Силы", "-14": "Хижина магистра Йоды", "4": "Испытание Люка Скайуокера", "34": "Заповедный мир Силы" },
      brief: "Скрученное древнее дерево на Дагобе, пропитанное Тёмной стороной, где Люк увидел собственное лицо под маской Вейдера." },
    { id: "pl_kashyyyk_kachirho", name: "Качирхо (Пляж Битвы за Кашиик)", sector: "Среднее Кольцо", coords: "P-9", x: 1.49, z: -0.69, color: 0x22c55e,
      control: { "-3956": "Города вуки", "-1000": "Города вуки", "-22": "Битва Йоды, Тарффула и Чубакки (19 ДБЯ)", "-14": "Имперский гарнизон", "4": "Освобождённый город вуки", "34": "Свободный мир вуки" },
      brief: "Прибрежный город-дерево вуки на лагуне Кашиика, где мастер Йода отразил высадку армии дроидов КНС." },
    { id: "pl_mustafar_vader_castle", name: "Замок Дарта Вейдера (Мустафар)", sector: "Внешнее Кольцо", coords: "L-19", x: 0.39, z: 2.61, color: 0xef4444,
      control: { "-3956": "Древний локус ситхов", "-1000": "Аномалия Тёмной стороны", "-22": "Берег лавовой реки (Дуэль на Мустафаре)", "-14": "Обсидиановая башня Дарта Вейдера", "4": "Охраняется культом Алазмик", "34": "Руины замка (Визит Кайло Рена)" },
      brief: "Чёрная обсидиановая цитадель в форме камертона, построенная Вейдером по проекту лорда Момина над разломом Силы." },
    { id: "pl_unknown_rim_18", name: "Сектор Внешняя Грань / Рубеж-19", sector: "Дикое Пространство", coords: "Z-20", x: 3.92, z: 2.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_19", name: "Сектор Ледяная Тень / Хаос-39", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.72, z: -1.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
const _balanceUpdateGalaxyMapEra = updateGalaxyMapEra;
updateGalaxyMapEra = function(idxVal) {
    _balanceUpdateGalaxyMapEra(idxVal);
    const eraKey = String(GALAXY_TIMELINE_ERAS[currentMapEraIndex].year);
    const slider = document.getElementById('galaxyEraSlider');
    if (!slider) return;

    let meter = document.getElementById('eraBalanceMeterBox');
    if (!meter) {
        meter = document.createElement('div');
        meter.id = 'eraBalanceMeterBox';
        meter.innerHTML = [
            '<div class="era-balance-labels"><span id="lblRepCount"></span><span id="lblNeuCount"></span><span id="lblImpCount"></span></div>',
            '<div class="era-balance-meter"><div id="barRepFill" class="era-bar-rep"></div><div id="barNeuFill" class="era-bar-neu"></div><div id="barImpFill" class="era-bar-imp"></div></div>'
        ].join('');
        slider.insertAdjacentElement('beforebegin', meter);
    }

    let rep = 0, imp = 0, neu = 0;
    GALAXY_PLANETS_DATA.forEach(p => {
        const st = (p.control[eraKey] || "").toLowerCase();
        if (st.includes("импер") || st.includes("ситх") || st.includes("первый орден") || st.includes("последний орден") || st.includes("вейдер") || st.includes("уничтожен")) imp++;
        else if (st.includes("республик") || st.includes("альянс") || st.includes("йод") || st.includes("освобожд") || st.includes("джеда")) rep++;
        else neu++;
    });

    const total = Math.max(1, GALAXY_PLANETS_DATA.length);
    document.getElementById('barRepFill').style.width = ((rep / total) * 100).toFixed(1) + '%';
    document.getElementById('barNeuFill').style.width = ((neu / total) * 100).toFixed(1) + '%';
    document.getElementById('barImpFill').style.width = ((imp / total) * 100).toFixed(1) + '%';

    document.getElementById('lblRepCount').textContent = 'Свет / Республика: ' + rep;
    document.getElementById('lblNeuCount').textContent = 'Нейтральные / Неизв.: ' + neu;
    document.getElementById('lblImpCount').textContent = 'Империя / Тьма: ' + imp;
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_kamino_tipoca_spire", name: "Тайпока-Сити (Столица Камино)", sector: "Дикое Пространство", coords: "S-15", x: 3.19, z: 1.19, color: 0x06b6d4,
      control: { "-3956": "Океаническая платформа", "-1000": "Тайпока-Сити", "-22": "Центр клонирования ВАР", "-14": "Уничтожен эскадрой Рампарта", "4": "Затопленные руины", "34": "Затопленные руины" },
      brief: "Белоснежный город на сваях посреди бушующего океана Камино, где были созданы миллионы клонов." },
    { id: "pl_geonosis_petranaki", name: "Арена Петранаки (Джеонозис)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.69, z: 1.69, color: 0xd97706,
      control: { "-3956": "Улей Стагласин", "-1000": "Гладиаторская арена", "-22": "Первая битва Войн клонов", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Гигантский каменный амфитеатр на Джеонозисе, где 200 рыцарей-джедаев Мейса Винду вступили в бой с армией дроидов." },
    { id: "pl_naboo_edau_lake", name: "Озёрный край Вари-Кино (Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.07, z: 1.61, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Озёрный край Набу", "-22": "Тайная свадьба Энакина и Падме", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Уединённое поместье на берегу горного озера Набу, где тайно обвенчались Энакин Скайуокер и Падме Амидала." },
    { id: "pl_coruscant_works", name: "Промзона «Заводы» (Корусант)", sector: "Центральные Миры", coords: "0, 0, -2", x: 0.16, z: 0.14, color: 0xef4444,
      control: { "-3956": "Индустриальный сектор", "-1000": "Заброшенные литейные", "-22": "Тайное логово Дарта Сидиуса и Дуку", "-14": "Имперская зона", "4": "Заброшенные руины", "34": "Ничего не известно" },
      brief: "Заброшенный индустриальный квартал Корусанта, где граф Дуку передал Дарту Сидиусу чертежи «Звезды Смерти»." },
    { id: "pl_yavin4_great_temple", name: "База-1 Альянса (Явин-4)", sector: "Внешнее Кольцо", coords: "P-6", x: 1.88, z: -2.02, color: 0x38bdf8,
      control: { "-3956": "Храм ситхов", "-1000": "Джунгли Явина", "-22": "Джунгли Явина", "-14": "Штаб генерала Додонны (0 ДБЯ)", "4": "Академия джедаев", "34": "Свободный мир" },
      brief: "Командный бункер Восстания внутри пирамиды Явина-4, откуда координировалась атака на первую «Звезду Смерти»." },
    { id: "pl_death_star_1_orbit", name: "Боевая станция DS-1 (Орбита Явина)", sector: "Внешнее Кольцо", coords: "P-6", x: 1.91, z: -1.94, color: 0xf43f5e,
      control: { "-3956": "Не существовала", "-1000": "Не существовала", "-22": "Проект «Звёздная пыль»", "-14": "Уничтожена Люком Скайуокером (0 ДБЯ)", "4": "Обломки на орбите", "34": "Обломки" },
      brief: "160-километровая сферическая боевая станция Гранд-моффа Таркина, взорванная торпедами Люка Скайуокера." },
    { id: "pl_death_star_2_orbit", name: "Боевая станция DS-2 (Орбита Эндора)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.49, z: 1.89, color: 0xf43f5e,
      control: { "-3956": "Не существовала", "-1000": "Не существовала", "-22": "Не существовала", "-14": "Секретная стройка Палпатина", "4": "Взорвана Лэндо и Веджем (4 ПБЯ)", "34": "Обломки на Кеф-Бире" },
      brief: "Недостроенная 200-километровая «Звезда Смерти II», на борту которой погиб Император Палпатин." },
    { id: "pl_starkiller_base_orbit", name: "База «Старкиллер» (Бывший Илум)", sector: "Неизведанные Регионы", coords: "G-7", x: -1.99, z: -1.39, color: 0xdc2626,
      control: { "-3956": "Кайбер-пещеры", "-1000": "Храм джедаев", "-22": "Храм джедаев", "-14": "Шахты Империи", "4": "Секретный проект", "34": "Уничтожена Сопротивлением (34 ПБЯ)" },
      brief: "Планета-оружие Первого Ордена, поглощавшая энергию звёзд и превратившаяся в новую звезду «Соло»." },
    { id: "pl_unknown_rim_20", name: "Сектор Внешняя Дымка / Рубеж-22", sector: "Дикое Пространство", coords: "Z-6", x: 3.81, z: -1.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_21", name: "Сектор Забытый Поток / Хаос-44", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.68, z: 0.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
let holoQuizScore = 0;

function launchHoloQuizRound() {
    let modal = document.getElementById('holoQuizModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'holoQuizModal';
        modal.className = 'holo-quiz-modal';
        document.body.appendChild(modal);
    }
    modal.classList.add('open');

    if (typeof SW_DATABASE === 'undefined' || SW_DATABASE.length < 4) return;
    const pool = [...SW_DATABASE].sort(() => Math.random() - 0.5).slice(0, 4);
    const target = pool[0];
    const options = [...pool].sort(() => Math.random() - 0.5);

    const card = document.createElement('div');
    card.className = 'holo-quiz-card';
    card.innerHTML = [
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">',
        '<span style="font-size:0.75rem;font-weight:800;color:var(--accent-cyan);">ИСПЫТАНИЕ ХРАНИТЕЛЯ // ОЧКИ: ' + holoQuizScore + '</span>',
        '<button id="closeQuizBtn" style="background:none;border:none;color:#94a3b8;font-size:1.1rem;cursor:pointer;">✕</button>',
        '</div>',
        '<div style="font-size:0.95rem;color:#fff;line-height:1.5;margin-bottom:14px;"><strong>О ком или о чём эта запись в архиве?</strong>',
        '<span style="color:#cbd5e1;font-size:0.86rem;"> <<' + target.summary + '>></span></div>',
        '<div id="quizOptionsBox"></div>'
    ].join('');

    modal.innerHTML = '';
    modal.appendChild(card);

    document.getElementById('closeQuizBtn').onclick = () => modal.classList.remove('open');

    const optsBox = document.getElementById('quizOptionsBox');
    options.forEach(opt => {
        const b = document.createElement('button');
        b.className = 'quiz-opt-btn';
        b.textContent = opt.title.split('(')[0].trim();
        b.onclick = () => {
            if (opt.id === target.id) {
                holoQuizScore += 10;
                SoundEngine.playLightsaber(false);
                b.style.borderColor = '#22c55e';
                b.style.background = 'rgba(34, 197, 94, 0.25)';
                showHoloToast('Верно! +10 очков мудрости Силы');
            } else {
                SoundEngine.playLightsaber(true);
                b.style.borderColor = '#f43f5e';
                b.style.background = 'rgba(244, 63, 94, 0.25)';
                showHoloToast('Ошибка! Правильный ответ: ' + target.title.split('(')[0].trim());
            }
            setTimeout(() => launchHoloQuizRound(), 1100);
        };
        optsBox.appendChild(b);
    });
}

(function attachQuizTriggerBtn() {
    const switcher = document.getElementById('forceSideSwitcher');
    if (!switcher || document.getElementById('btnOpenHoloQuiz')) return;

    const qBtn = document.createElement('button');
    qBtn.id = 'btnOpenHoloQuiz';
    qBtn.className = 'force-side-btn';
    qBtn.title = 'Проверить знания вселенной по базе голокрона';
    qBtn.innerHTML = '<i class="fa-solid fa-graduation-cap"></i> Испытание';
    qBtn.onclick = () => { SoundEngine.playUIClick(); launchHoloQuizRound(); };
    switcher.prepend(qBtn);
})();
const HANGAR_3D_CATALOG = [
    { id: "lightsaber_anakin", name: "Световой меч Энакина Скайуокера", type: "Кайбер-кристалл: Синий (Илум)", articleId: "char_anakin_solo",
      desc: "Классическая хромированная рукоять рыцаря-джедая Войн клонов, перешедшая к Люку Скайуокеру и Рей." },
    { id: "lightsaber_vader", name: "Световой меч Дарта Вейдера", type: "Кайбер-кристалл: Багровый (Кровоточащий)", articleId: "battle_throne_room_endor",
      desc: "Утяжелённая чёрно-серебристая рукоять Тёмного лорда ситхов с излучателем повышенной мощности." },
    { id: "planet_deathstar", name: "Боевая станция DS-1 «Звезда Смерти»", type: "Диаметр: 160 км / Суперлазер", articleId: "battle_endor_space_fleet",
      desc: "Орбитальная крепость Галактической Империи, способная уничтожить целую планету одним выстрелом." },
    { id: "blaster_e11", name: "Штурмовой бластерный карабин E-11", type: "Производитель: BlasTech Industries", articleId: "arsenal_z6_rotary_acp",
      desc: "Штатное оружие имперских штурмовиков со складным прикладом и оптическим прицелом." },
    { id: "holocron_sith_3d", name: "Пирамидальный Голокрон Ситхов", type: "Древний артефакт Тёмной стороны", articleId: "arsenal_sith_holocron_wayfinder",
      desc: "Кристаллическая пирамида с багровыми рунами, хранящая запретные знания владык ситхов." },
    { id: "holocron_jedi_3d", name: "Кубический Голокрон Джедаев", type: "Хранилище знаний Ордена", articleId: "temple_coruscant_archives_jocasta",
      desc: "Светящийся синий куб Архивов Корусанта, открывающийся только при касании Светлой стороной Силы." }
];

let hangarScene, hangarCamera, hangarRenderer, hangarControls, hangarAnimId, hangarActiveGroup;
let hangarAutoSpin = true;

function renderHangar3DTab() {
    document.getElementById('sectionBanner').style.display = 'flex';
    const subBar = document.querySelector('.sub-filters-bar');
    if (subBar) subBar.style.display = 'none';

    const grid = document.getElementById('cardsGrid');
    grid.style.display = 'block';
    grid.innerHTML = '';

    const wrap = document.createElement('div');
    wrap.className = 'holomap-wrapper';

    const view = document.createElement('div');
    view.className = 'holomap-viewport';
    view.id = 'hangar3dCanvasBox';

    const hud = document.createElement('div');
    hud.className = 'holomap-hud-top';
    hud.innerHTML = [
        '<div class="holomap-era-badge" id="hangarModelTitle">3D-ПРОЕКТОР АРТЕФАКТОВ</div>',
        '<div style="display:flex;gap:8px;pointer-events:auto;">',
        '<button class="era-preset-btn active" id="btnToggleHangarSpin">Автовращение: ВКЛ</button>',
        '</div>'
    ].join('');
    view.appendChild(hud);

    const side = document.createElement('aside');
    side.className = 'holomap-inspector';
    side.innerHTML = [
        '<div>',
        '<div style="font-size:0.72rem;color:var(--accent-cyan);font-weight:800;letter-spacing:1.5px;margin-bottom:8px;">ВЫБОР 3D-МОДЕЛИ</div>',
        '<div id="hangarModelsList" style="display:flex;flex-direction:column;gap:6px;margin-bottom:14px;"></div>',
        '<div id="hangarModelType" style="padding:8px 12px;border-radius:8px;background:rgba(0,240,255,0.1);border:1px solid var(--accent-cyan);font-size:0.82rem;font-weight:700;color:#e0f2fe;margin-bottom:10px;"></div>',
        '<p id="hangarModelDesc" style="font-size:0.88rem;line-height:1.55;color:#cbd5e1;margin-bottom:14px;"></p>',
        '</div>',
        '<button class="action-btn" style="width:100%;justify-content:center;" id="btnHangarOpenLore"><i class="fa-solid fa-book-open"></i> Открыть статью об объекте</button>'
    ].join('');

    wrap.append(view, side);
    grid.appendChild(wrap);

    const listEl = document.getElementById('hangarModelsList');
    HANGAR_3D_CATALOG.forEach((item, idx) => {
        const b = document.createElement('button');
        b.className = 'era-preset-btn' + (idx === 0 ? ' active' : '');
        b.style.cssText = 'text-align:left;padding:8px 12px;font-size:0.82rem;';b.textContent = item.name;
        b.onclick = () => {
            listEl.querySelectorAll('button').forEach(x => x.classList.remove('active'));
            b.classList.add('active');
            loadHangar3DModel(item);
        };
        listEl.appendChild(b);
    });

    document.getElementById('btnToggleHangarSpin').onclick = (e) => {
        hangarAutoSpin = !hangarAutoSpin;
        e.target.textContent = 'Автовращение: ' + (hangarAutoSpin ? 'ВКЛ' : 'ВЫКЛ');
        e.target.classList.toggle('active', hangarAutoSpin);
        SoundEngine.playUIClick();
    };

    setTimeout(() => {
        initHangar3DScene();
        loadHangar3DModel(HANGAR_3D_CATALOG[0]);
    }, 40);
}

function initHangar3DScene() {
    const box = document.getElementById('hangar3dCanvasBox');
    if (!box) return;
    if (hangarAnimId) cancelAnimationFrame(hangarAnimId);

    hangarScene = new THREE.Scene();
    hangarCamera = new THREE.PerspectiveCamera(45, box.clientWidth / box.clientHeight, 0.1, 100);
    hangarCamera.position.set(0, 1.8, 5.2);

    hangarRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    hangarRenderer.setSize(box.clientWidth, box.clientHeight);
    hangarRenderer.setPixelRatio(window.devicePixelRatio);
    box.appendChild(hangarRenderer.domElement);

    hangarControls = new THREE.OrbitControls(hangarCamera, hangarRenderer.domElement);
    hangarControls.enableDamping = true;

    const grid = new THREE.PolarGridHelper(3.2, 12, 6, 48, 0x0ea5e9, 0x0369a1);
    grid.position.y = -1.3;
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    hangarScene.add(grid);

    hangarScene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    dirLight.position.set(4, 6, 5);
    hangarScene.add(dirLight);

    function loopHangar() {
        hangarAnimId = requestAnimationFrame(loopHangar);
        if (hangarAutoSpin && hangarActiveGroup) hangarActiveGroup.rotation.y += 0.008;
        if (hangarControls) hangarControls.update();
        if (hangarRenderer && hangarScene && hangarCamera) hangarRenderer.render(hangarScene, hangarCamera);
    }
    loopHangar();
}

function loadHangar3DModel(item) {
    SoundEngine.playUIClick();
    document.getElementById('hangarModelTitle').textContent = item.name;
    document.getElementById('hangarModelType').textContent = item.type;
    document.getElementById('hangarModelDesc').textContent = item.desc;

    const loreBtn = document.getElementById('btnHangarOpenLore');
    if (loreBtn) loreBtn.onclick = () => openArticlePage(item.articleId);

    if (!hangarScene) return;
    if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
    hangarActiveGroup = new THREE.Group();

    if (item.id.startsWith('lightsaber')) {
        const isRed = item.id === 'lightsaber_vader';
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 24), new THREE.MeshStandardMaterial({ color: isRed ? 0x1e293b : 0xcbd5e1, metalness: 0.85, roughness: 0.25 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: isRed ? 0xff2a55 : 0x00f0ff }));
        blade.position.y = 1.1;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        SoundEngine.playLightsaber(isRed);
    } else if (item.id === 'planet_deathstar') {
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 32), new THREE.MeshStandardMaterial({ color: 0x64748b, wireframe: true }));
        const dish = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.36, 24), new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }));
        dish.position.set(0.55, 0.55, 1.12);
        dish.lookAt(1.5, 1.5, 3);
        hangarActiveGroup.add(sphere, dish);
    } else if (item.id === 'holocron_sith_3d') {
        const pyr = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.85, 4), newTHREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0x7f1d1d, roughness: 0.2 }));
        const wire = new THREE.Mesh(new THREE.ConeGeometry(1.28, 1.88, 4), new THREE.MeshBasicMaterial({ color: 0xf43f5e, wireframe: true }));
        hangarActiveGroup.add(pyr, wire);
    } else if (item.id === 'holocron_jedi_3d') {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45), new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, roughness: 0.2 }));
        const wire = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true }));
        hangarActiveGroup.add(cube, wire);
    } else {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.35, 1.9), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.75, 16), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
        scope.rotation.x = Math.PI / 2;
        scope.position.set(0, 0.26, 0);
        hangarActiveGroup.add(body, scope);
    }

    hangarScene.add(hangarActiveGroup);
}

const _hangarSwitchTab = switchTab;
switchTab = function(tabKey) {
    if (tabKey === 'hangar3d') {
        currentTab = 'hangar3d';
        SoundEngine.playUIClick();
        SceneFXEngine.clear();
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === 'hangar3d'));
        document.getElementById('sectionTitle').textContent = "3D-Ангар и Голопроектор Артефактов";
        document.getElementById('sectionDesc').textContent = "Вращайте легендарное оружие, звездолёты и голокроны на 360 градусов.";
        document.getElementById('bannerStats').textContent = "Доступно 3D-моделей: " + HANGAR_3D_CATALOG.length;
        renderHangar3DTab();
        return;
    }
    _hangarSwitchTab(tabKey);
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_lothal_jedi_temple", name: "Храм Волков (Лотал)", sector: "Внешнее Кольцо", coords: "U-7", x: 3.01, z: -1.59, color: 0x38bdf8,
      control: { "-3956": "Древний Храм джедаев", "-1000": "Скрытый храм", "-22": "Заброшенный храм", "-14": "Врата в Мир Между Мирами", "4": "Разрушен при взрыве", "34": "Руины храма" },
      brief: "Подземный храм на Лотале с фреской Богов Мортиса, открывавший портал в Мир Между Мирами." },
    { id: "pl_korriban_valley_lords", name: "Долина Тёмных Лордов (Коррибан)", sector: "Внешнее Кольцо", coords: "R-5", x: 2.39, z: -2.29, color: 0xdc2626,
      control: { "-3956": "Гробницы ситхов и Академия", "-1000": "Братство Тьмы", "-22": "Испытание магистра Йоды", "-14": "Запретная долина", "4": "Гробницы ситхов", "34": "Единые ситхи (130 ПБЯ)" },
      brief: "Каньон красных скал с циклопическими гробницами Наги Садоу, Марки Рагноса и Аджанты Полла." },
    { id: "pl_tython_kaleth", name: "Храм Калет (Тайтон)", sector: "Глубокое Ядро", coords: "L-10", x: -0.19, z: -0.14, color: 0x38bdf8,
      control: { "-3956": "Столица дже'дайи", "-1000": "Заброшенные руины", "-22": "Заброшенные руины", "-14": "Скрытый мир", "4": "Руины Калета", "34": "Свободный мир" },
      brief: "Древнейший храм на Тайтоне, где хранились первые силовые мечи дже'дайи." },
    { id: "pl_ossus_knossa", name: "Великая Библиотека Кносса (Оссус)", sector: "Внешнее Кольцо", coords: "R-6", x: 2.51, z: -1.99, color: 0x60a5fa,
      control: { "-3956": "Архив Одан-Урра (Сожжён в 3996 ДБЯ)", "-1000": "Руины", "-22": "Руины", "-14": "Руины", "4": "Праксиум Люка Скайуокера", "34": "Храм джедаев" },
      brief: "Сокровищница знаний Старой Республики, пережившая взрыв сверхновой скопления Крон." },
    { id: "pl_ilum_crystal_caves", name: "Кристальные пещеры Илума", sector: "Неизведанные Регионы", coords: "G-7", x: -1.91, z: -1.31, color: 0xbae6fd,
      control: { "-3956": "Храм обряда Сбора", "-1000": "Храм джедаев", "-22": "Храм джедаев", "-14": "Выработка кайбера Империей", "4": "Стройка Старкиллера", "34": "Уничтожен" },
      brief: "Ледяные лабиринты Илума, где каждый юнлинг Ордена находил свой собственный кайбер-кристалл." },
    { id: "pl_jedha_kyber_temple", name: "Храм Кайбера (Священный город Джедха)", sector: "Среднее Кольцо", coords: "H-10", x: -1.31, z: -0.29, color: 0xf59e0b,
      control: { "-3956": "Орден Уиллов", "-1000": "Паломники Силы", "-22": "Стражи Уиллов", "-14": "Разграблен Империей (0 ДБЯ)", "4": "Кратер взрыва", "34": "Кратер взрыва" },
      brief: "Древний город-меза, разрушенный первым испытательным выстрелом «Звезды Смерти»." },
    { id: "pl_malachor_trayus_acad", name: "Академия Трайуса (Малакор V)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.89, z: -2.59, color: 0xef4444,
      control: { "-3956": "Цитадель Триумвирата ситхов", "-1000": "Мёртвый мир", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Тёмная цитадель в ядре расколотого Малакора V, где Дарт Трея обучала Нихилуса и Сиона." },
    { id: "pl_exegol_citadel_throne", name: "Цитадель Ситхов (Экзегол)", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.79, z: -1.89, color: 0xdc2626,
      control: { "-3956": "Храм Вечных ситхов", "-1000": "Скрытый бастион", "-22": "Лаборатории ситхов", "-14": "Клонирование Палпатина", "4": "Флот «Ксистон»", "34": "Падение Дарта Сидиуса (35 ПБЯ)" },
      brief: "Подземный амфитеатр с гигантскими статуями древних владык ситхов, где Рей и Бен Соло победили Палпатина." },
    { id: "pl_unknown_rim_22", name: "Сектор Внешний Предел / Рубеж-25", sector: "Дикое Пространство", coords: "Z-3", x: 3.85, z: -2.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_23", name: "Сектор Бездна / Хаос-50", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.75, z: 0.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "darksaber_3d", name: "Тёмный меч Мандалора (Darksaber)", type: "Уникальный чёрный кайбер-кристалл", articleId: "char_din_djarin_mandalorian",
      desc: "Древний световой меч с плоским чёрным клинком в белой ауре, выкованный первым мандалорцем-джедаем Тарром Визслой." },
    { id: "maul_double_saber_3d", name: "Двухклинковый световой меч Дарта Мола", type: "Сдвоенный синтетический красный кристалл", articleId: "char_maul_full_arc",
      desc: "Удлинённая рукоять ситхского посоха, способная выпускать плазменные клинки с обеих сторон одновременно." },
    { id: "vader_helmet_3d", name: "Шлем жизнеобеспечения Дарта Вейдера", type: "Дюрасталь и обсидиановый сплав", articleId: "battle_throne_room_endor",
      desc: "Устрашающая маска Тёмного лорда ситхов со встроенным вокодером, инфракрасными визорами и системой подачи кислорода." },
    { id: "isd_destroyer_3d", name: "Звёздный разрушитель типа «Имперский»", type: "Длина: 1,600 метров / Верфи Куата", articleId: "ship_interdictor_cruiser",
      desc: "Клиновидный символ военной мощи Галактической Империи с 60 тяжёлыми турболазерными батареями." }
);

const _extLoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _extLoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'darksaber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.22), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9 }));
        hilt.position.y = -0.8;
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.6, 0.16), new THREE.MeshBasicMaterial({ color: 0x050505 }));
        core.position.y = 1.05;
        const aura = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.66, 0.21), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
        aura.position.y = 1.05;
        hangarActiveGroup.add(hilt, core, aura);
        hangarActiveGroup.rotation.z = 0.22;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    } else if (item.id === 'maul_double_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.4, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.8, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b1.position.y = 1.6;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.8, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b2.position.y = -1.6;
        hangarActiveGroup.add(hilt, b1, b2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    } else if (item.id === 'vader_helmet_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 28), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.2 }));
        dome.position.y = 0.25;
        const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.98, 1.1, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75 }));
        mask.position.y = -0.35;
        const visor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.95), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        visor.position.set(0, 0.05, 0.12);
        hangarActiveGroup.add(dome, mask, visor);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'isd_destroyer_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.1, 4), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.35 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.26);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.35), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        bridge.position.set(0, 0.35, -0.85);
        hangarActiveGroup.add(hull, bridge);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_dantooine_enclave", name: "Анклав Джедаев (Дантуин)", sector: "Внешнее Кольцо", coords: "L-4", x: -0.15, z: -2.75, color: 0x38bdf8,
      control: { "-3956": "Академия джедаев (Разрушена Малаком)", "-1000": "Галактическая Республика", "-22": "Республика", "-14": "Заброшенная база Альянса", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Степной мир на севере Внешнего Кольца с древним Анклавом джедаев, где обучался Реван и позже скрывалась база повстанцев." },
    { id: "pl_manaan_ahto", name: "Ахто-Сити (Столица Манаана)", sector: "Внутреннее Кольцо", coords: "O-11", x: 1.29, z: 0.09, color: 0x06b6d4,
      control: { "-3956": "Нейтральный порт торговли кольто", "-1000": "Республика", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Белоснежный плавучий мегаполис селкатов на поверхности безбрежного океана Манаана." },
    { id: "pl_ord_mantell_fort", name: "Форт Гарн (Орд-Мантелл)", sector: "Среднее Кольцо", coords: "L-7", x: 0.31, z: -1.21, color: 0xf59e0b,
      control: { "-3956": "Крепость Республики", "-1000": "Республика", "-22": "Республика / Синдикат Пайков", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Укреплённый космопорт на Орд-Мантелле, служивший базой операций для Бракованной партии." },
    { id: "pl_kashyyyk_shadowlands", name: "Теневые земли (Нижний уровень Кашиика)", sector: "Среднее Кольцо", coords: "P-9", x: 1.41, z: -0.81, color: 0x15803d,
      control: { "-3956": "Карта Звёздной Кузницы", "-1000": "Дикие джунгли", "-22": "Дикие джунгли", "-14": "Охотничьи угодья трандошан", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Мрачное дно многокилометровых лесов Кашиика, куда не проникает солнечный свет и где обитают гигантские терентатеки." },
    { id: "pl_korriban_sith_academy", name: "Академия Ситхов (Коррибан)", sector: "Внешнее Кольцо", coords: "R-5", x: 2.31, z: -2.41, color: 0xdc2626,
      control: { "-3956": "Кузница ситхов Ютуры Бан и Утара Винна", "-1000": "Академия Братства Тьмы", "-22": "Заброшенные залы", "-14": "Запретная зона", "4": "Руины", "34": "Единые ситхи" },
      brief: "Тёмная цитадель на краю Долины Тёмных Лордов, где проходили испытания ученики ситхов от Ревана до Дарта Бэйна." },
    { id: "pl_lehon_star_forge", name: "Звёздная Кузница (Орбита Лехона)", sector: "Неизведанные Регионы", coords: "G-11", x: -1.79, z: 0.09, color: 0xfacc15,
      control: { "-3956": "Суперверфь Дарта Малака → Уничтожена Реваном", "-1000": "Пояс обломков", "-22": "Пояс обломков", "-14": "Пояс обломков", "4": "Пояс обломков", "34": "Ничего не известно" },
      brief: "Гигантская космическая станция раката, питавшаяся энергией звезды и Тёмной стороны для бесконечного выпуска кораблей." },
    { id: "pl_mon_cala_coral_city", name: "Коралловый город (Мон-Кала)", sector: "Внешнее Кольцо", coords: "U-6", x: 3.21, z: -2.11, color: 0x0ea5e9,
      control: { "-3956": "Ничего не известно", "-1000": "Столица мон-каламари", "-22": "Дворец короля Ли-Чара", "-14": "Имперский гарнизон", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Подводно-надводный город-раковина на Мон-Кале, где юный принц Ли-Чар объединил мон-каламари и куарренов." },
    { id: "pl_mandalore_great_forge", name: "Великая Кузница (Шахты Мандалора)", sector: "Внешнее Кольцо", coords: "O-7", x: 1.31, z: -1.69, color: 0xf97316,
      control: { "-3956": "Кузницы бескара", "-1000": "Сердце Мандалора", "-22": "Шахты Мандалора", "-14": "Секретная база моффа Гидеона", "4": "Зажжена заново Бо-Катан Крайз", "34": "Святыня Мандалора" },
      brief: "Подземные кузницы под Живыми водами Мандалора, где ковалась броня из чистого бескара и обитал Мифозавр." },
    { id: "pl_mustafar_corvax_fen", name: "Болото Корвакс (Мустафар)", sector: "Внешнее Кольцо", coords: "L-19", x: 0.31, z: 2.49, color: 0x22c55e,
      control: { "-3956": "Цветущий мир леди Корвакс", "-1000": "Обугленный лес", "-22": "Лавовый мир", "-14": "Руины замка Вейдера", "4": "Возрождающийся лес (Vader Immortal)", "34": "Битва Кайло Рена (35 ПБЯ)" },
      brief: "Обугленный железный лес на Мустафаре, где Кайло Рен сражался с культистами Алазмик в поисках путеводителя ситхов." },
    { id: "pl_exegol_omen_fleet", name: "Верфи «Ксистон» (Подлёдный Экзегол)", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.71, z: -1.79, color: 0xef4444,
      control: { "-3956": "Тайные верфи ситхов", "-1000": "Заброшенные доки", "-22": "Секретный проект Сидиуса", "-14": "Строительство флота", "4": "Армада Последнего Ордена", "34": "Разгромлены Гражданским флотом" },
      brief: "Подземные доки Экзегола, из-под льдов которых поднялась тысяча звёздных разрушителей с суперлазерами." },
    { id: "pl_unknown_rim_24", name: "Сектор Внешняя Бездна / Рубеж-28", sector: "Дикое Пространство", coords: "Z-5", x: 3.88, z: -1.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_25", name: "Сектор Тёмный Рукав / Хаос-55", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.78, z: -0.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_26", name: "Сектор Стык Пустоты / Край-30", sector: "Дикое Пространство", coords: "Z-17", x: 3.91, z: 1.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_27", name: "Сектор Неизвестный Горизонт / Хаос-60", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.82, z: 1.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "millennium_falcon_3d", name: "Лёгкий грузовик YT-1300 «Тысячелетний сокол»", type: "Гипердвигатель: Класс 0.5 / Кореллия", articleId: "ship_hyperlane_navicomputer",
      desc: "Самый быстрый кусок хлама в галактике — модифицированный кореллианский фрахтовик Лэндо Калриссиана, Хана Соло и Чубакки." },
    { id: "xwing_t65_3d", name: "Звёздный истребитель T-65B X-wing", type: "Крылья: Раскрытые S-крылья / Инком", articleId: "ship_arc170_vwing",
      desc: "Легендарный истребитель Альянса повстанцев с четырьмя лазерными пушками и астромехаником на борту." },
    { id: "tie_fighter_3d", name: "Имперский истребитель TIE/ln", type: "Двойные ионные двигатели / Сиенар", articleId: "ship_corvus_raider_corvette",
      desc: "Скоростной и маневренный истребитель Галактической Империи с шестиугольными солнечными батареями." }
);

const _fleetLoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _fleetLoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'millennium_falcon_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.24, 32), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.5, roughness: 0.4 }));
        const mand1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 1.15), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        mand1.position.set(-0.34, 0, 1.25);
        const mand2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 1.15), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        mand2.position.set(0.34, 0, 1.25);
        const cockpit = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        cockpit.rotation.x = Math.PI / 2;
        cockpit.position.set(1.38, 0.05, 0.45);
        hangarActiveGroup.add(disc, mand1, mand2, cockpit);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'xwing_t65_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.5, 4), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        nose.rotation.x = Math.PI / 2;
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.55), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        w1.rotation.z = 0.26;
        w1.position.z = -0.55;
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.55), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        w2.rotation.z = -0.26;
        w2.position.z = -0.55;
        hangarActiveGroup.add(nose, w1, w2);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tie_fighter_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.9, 16), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        bar.rotation.z = Math.PI / 2;
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 1.55), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
        pL.position.x = -0.95;
        const pR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 1.55), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
        pR.position.x = 0.95;
        hangarActiveGroup.add(ball, bar, pL, pR);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_starlight_beacon", name: "Маяк «Звёздный свет» (Орбита Ирама)", sector: "Внешнее Кольцо", coords: "T-16", x: 3.14, z: 1.82, color: 0xfacc15,
      control: { "-3956": "Не существовал", "-1000": "Станция Расцвета Республики (Уничтожена Нигилами)", "-22": "Обломки в океане", "-14": "Обломки", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гигантская космическая станция-символ Расцвета Республики, обрушенная диверсией пиратов Нигилов в океан Ирама." },
    { id: "pl_valon_republic_fair", name: "Вало (Галактическая ярмарка)", sector: "Внешнее Кольцо", coords: "R-15", x: 2.58, z: 1.28, color: 0x38bdf8,
      control: { "-3956": "Нейтральный мир", "-1000": "Республика (Атака Нигилов на Ярмарку)", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Мир с искусственной погодой, где прошла грандиозная Выставка Республики, атакованная флотом Маркиона Ро." },
    { id: "pl_hetzal_prime", name: "Хетцал-Прайм", sector: "Внешнее Кольцо", coords: "R-16", x: 2.49, z: 1.38, color: 0x22c55e,
      control: { "-3956": "Нейтральный мир", "-1000": "Аграрный мир (Великое гиперпространственное бедствие)", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Сельскохозяйственный центр Внешнего Кольца, спасённый Авар Крисс от обломков корабля «Наследие»." },
    { id: "pl_grizmallt", name: "Гризмаллт", sector: "Центральные Миры", coords: "L-9", x: 0.24, z: -0.38, color: 0x60a5fa,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Один из древних миров Центральных Миров, откуда в глубокой древности переселенцы колонизировали Набу." },
    { id: "pl_tepasi", name: "Тепаси", sector: "Центральные Миры", coords: "L-9", x: 0.34, z: -0.32, color: 0x93c5fd,
      control: { "-3956": "Старая Республика", "-1000": "Галактическая Республика", "-22": "Галактическая Республика", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Аристократический мир Центральных Миров в секторе Тага." },
    { id: "pl_ku_at_kuati", name: "Куат (Орбитальное кольцо верфей)", sector: "Центральные Миры", coords: "M-10", x: 0.79, z: 0.19, color: 0x38bdf8,
      control: { "-3956": "Верфи Куата", "-1000": "Верфи Куата", "-22": "Сборка крейсеров «Венатор»", "-14": "Сборка Звёздных разрушителей", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Колоссальное искусственное кольцо вокруг планеты Куат — крупнейшая кораблестроительная фабрика галактики." },
    { id: "pl_fondor_ring", name: "Орбитальные доки Фондора", sector: "Колонии", coords: "L-13", x: 0.19, z: 0.96, color: 0xf43f5e,
      control: { "-3956": "Верфи Фондора", "-1000": "Верфи Фондора", "-22": "Республика", "-14": "Стройка суперразрушителя «Палач»", "4": "Битва при Фондоре (4 ПБЯ)", "34": "Первый Орден" },
      brief: "Огромное кольцо верфей Колоний, где в 4 ПБЯ отряд «Инферно» и Альянс сорвали «Операцию: Пепел»." },
    { id: "pl_bespin_tibanna", name: "Сектор Тибанна / Газовый Рубеж", sector: "Внешнее Кольцо", coords: "K-18", x: -0.49, z: 2.21, color: 0xf472b6,
      control: { "-3956": "Ничего не известно", "-1000": "Газовые гиганты", "-22": "Нейтральный сектор", "-14": "Добыча тибанны", "4": "Свободный сектор", "34": "Ничего не известно" },
      brief: "Область газовых гигантов рядом с Беспином и Хотом." },
    { id: "pl_rishi_maze_edge", name: "Лабиринт Риши (Карликовая галактика)", sector: "Дикое Пространство", coords: "S-15", x: 3.25, z: 1.38, color: 0xa855f7,
      control: { "-3956": "Звёздное скопление-спутник", "-1000": "Скрытый маршрут на Камино", "-22": "Сектор Камино", "-14": "Имперский контроль", "4": "Неисследованный сектор", "34": "Ничего не известно" },brief: "Карликовая галактика-спутник на краю Дикого Пространства, скрывавшая координаты планеты Камино." },
    { id: "pl_unknown_rim_28", name: "Сектор Внешняя Завеса / Рубеж-32", sector: "Дикое Пространство", coords: "Z-7", x: 3.84, z: -1.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_29", name: "Сектор Тёмная Спираль / Хаос-64", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.79, z: -1.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_30", name: "Сектор Крайная Пустошь / Предел-35", sector: "Дикое Пространство", coords: "Z-18", x: 3.89, z: 2.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_31", name: "Сектор Забытый Вихрь / Хаос-70", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.84, z: 0.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_32", name: "Сектор Внешняя Кромка / Рубеж-38", sector: "Дикое Пространство", coords: "Z-9", x: 3.94, z: -0.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_33", name: "Сектор Тихий Предел / Хаос-75", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.86, z: 1.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "walker_atat_3d", name: "Имперский шагоход AT-AT (Бронированный транспорт)", type: "Высота: 22.5 м / Верфи Куата", articleId: "arsenal_atat_atte_walkers",
      desc: "Четвероногий гигант Битвы при Хоте, способный проламывать силовые щиты и нести взвод снежных штурмовиков." },
    { id: "walker_atst_3d", name: "Разведывательный шагоход AT-ST («Цыплёнок»)", type: "Высота: 8.6 м / Двуногий разведчик", articleId: "arsenal_barc_speeder_atrt",
      desc: "Быстрый двуногий шагоход поддержки пехоты с поворотной башней, сдвоенными бластерами и гранатомётом." },
    { id: "walker_atte_3d", name: "Республиканский шагоход AT-TE (Штурмовой танк)", type: "6 опор / Магнитные ступни (Войны клонов)", articleId: "arsenal_atat_atte_walkers",
      desc: "Шестиногий универсальный шагоход Великой армии Республики с тяжёлой масс-драйверной пушкой на спине." },
    { id: "tank_aat_3d", name: "Бронированный штурмовой танк AAT (Сепаратисты)", type: "Репульсорная тяга / Торговая Федерация", articleId: "ship_munificent_mandator",
      desc: "Парящий танк армии дроидов с тяжёлой лазерной башней и шестью пусковыми установками энергоснарядов." }
);

const _walkersLoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _walkersLoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'walker_atat_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 1.9), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.5 }));
        body.position.y = 0.45;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 12), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        neck.rotation.x = Math.PI / 2;
        neck.position.set(0, 0.4, 1.1);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.65), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        head.position.set(0, 0.42, 1.5);
        hangarActiveGroup.add(body, neck, head);
        [[-0.36, 0.65], [0.36, 0.65], [-0.36, -0.65], [0.36, -0.65]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
            leg.position.set(lx, -0.6, lz);
            hangarActiveGroup.add(leg);
        });
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'walker_atst_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.85), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
        pod.position.y = 0.55;
        const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        gun.rotation.x = Math.PI / 2;
        gun.position.set(0, 0.42, 0.62);
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.45, 12), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        legL.position.set(-0.32, -0.5, 0);
        const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.45, 12), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        legR.position.set(0.32, -0.5, 0);
        hangarActiveGroup.add(pod, gun, legL, legR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'walker_atte_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 2.2), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        hull.position.y = -0.15;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.1), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
        stripe.position.y = -0.15;const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.35, 12), new THREE.MeshStandardMaterial({ color: 0x475569 }));
        cannon.rotation.x = Math.PI / 2;
        cannon.position.set(0, 0.32, 0.45);
        hangarActiveGroup.add(hull, stripe, cannon);
        [[-0.65, 0.7], [0.65, 0.7], [-0.72, 0], [0.72, 0], [-0.65, -0.7], [0.65, -0.7]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.85, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
            leg.position.set(lx, -0.75, lz);
            hangarActiveGroup.add(leg);
        });
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tank_aat_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.35, 24), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 }));
        base.position.y = -0.55;
        const turret = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 20), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
        turret.position.set(0, -0.1, -0.2);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.45, 12), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.05, 0.65);
        hangarActiveGroup.add(base, turret, barrel);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_hoth_north_ridge", name: "Северный хребет Хота (Поле битвы)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.29, z: 2.29, color: 0xe0f2fe,
      control: { "-3956": "Неисследованный ледник", "-1000": "Необитаемый ледник", "-22": "Необитаемый ледник", "-14": "Оборонительные окопы Альянса", "4": "Прорыв шагоходов AT-AT генерала Вирса", "34": "Ледяная пустошь" },
      brief: "Ледяная равнина перед базой «Эхо», где Люк Скайуокер и пилоты спидеров Т-47 сражались с гигантскими AT-AT." },
    { id: "pl_endor_shield_bunker", name: "Бункер генератора щита (Эндор)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.39, z: 1.91, color: 0x22c55e,
      control: { "-3956": "Древний лес", "-1000": "Древний лес", "-22": "Древний лес", "-14": "Стройка генератора SLD-26", "4": "Взорван отрядом Хана Соло и эвоками", "34": "Руины бункера" },
      brief: "Укреплённый комплекс на Эндоре, питавший непробиваемый дефлекторный щит второй «Звезды Смерти»." },
    { id: "pl_geonosis_droid_foundries", name: "Литейные заводы Поггля (Джеонозис)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.71, z: 1.81, color: 0xf97316,
      control: { "-3956": "Ульи джеонозийцев", "-1000": "Подземные кузницы", "-22": "КНС → Вторая битва при Джеонозисе", "-14": "Стерилизован Империей", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Подземные фабрики боевых дроидов B1 и B2, уничтоженные Энакином, Асокой и Баррисс Оффи." },
    { id: "pl_saleucami_cut_farm", name: "Ферма Ката Локуэйна (Салукемай)", sector: "Внешнее Кольцо", coords: "S-8", x: 2.79, z: -0.89, color: 0x34d399,
      control: { "-3956": "Нейтральный мир", "-1000": "Аграрный сектор", "-22": "Убежище дезертира-клона и капитана Рекса", "-14": "Помощь Бракованной партии", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Уединённая ферма на Салукемае, где дезертир-клон Кат Локуэйн создал семью и помог раненому капитану Рексу." },
    { id: "pl_christophsis_crystal_city", name: "Кристаллический город (Кристофсис)", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.29, z: 1.41, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Шахты кристаллов", "-22": "Осада генерала Уорма Лоатсома", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Город изумрудных кристаллов, где Асока Тано и капитан Рекс отключили дефлекторный щит сепаратистов." },
    { id: "pl_tatooine_beggar_canyon", name: "Каньон Нищих (Трасса Бунта-Ив)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.36, z: 1.49, color: 0xfacc15,
      control: { "-3956": "Пустынный каньон", "-1000": "Трасса гонок на подах", "-22": "Триумф юного Энакина (32 ДБЯ)", "-14": "Тренировочная трасса Люка на T-16", "4": "Свободный сектор", "34": "Свободный сектор" },
      brief: "Узкий скалистый каньон на Татуине, где девятилетний Энакин победил Себульбу, а юный Люк гонял на «Скайхоппере»." },
    { id: "pl_naboo_edau_swamp", name: "Священное место гунганов (Болота Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.13, z: 1.71, color: 0x22c55e,
      control: { "-3956": "Древние статуи", "-1000": "Святилище гунганов", "-22": "Союз Падме Амидалы и Босса Насса", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Заросшие туманом руины древних голов в лесах Набу, где народы Набу и гунганы объединились против Торговой Федерации." },
    { id: "pl_coruscant_dex_diner", name: "Коко-Таун (Закусочная Декса, Корусант)", sector: "Центральные Миры", coords: "0, 0, 3", x: 0.08, z: 0.08, color: 0x38bdf8,
      control: { "-3956": "Жилой квартал", "-1000": "Коко-Таун", "-22": "Закусочная Декстера Джеттстера", "-14": "Имперский квартал", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Уютный квартал Корусанта, где бесалиск Декстер Джеттстер помог Оби-Вану опознать дротик с Камино." },
    { id: "pl_unknown_rim_34", name: "Сектор Внешняя Дымка / Рубеж-41", sector: "Дикое Пространство", coords: "Z-12", x: 3.92, z: 0.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_35", name: "Сектор Чёрный Горизонт / Хаос-80", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.88, z: -0.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "venator_cruiser_3d", name: "Звёздный разрушитель типа «Венатор»", type: "Длина: 1,137 м / Флагман Республики", articleId: "ship_venator_class_destroyer",
      desc: "Красно-серый крейсер-авианосец Войн клонов со сквозной полётной палубой на 420 истребителей и сдвоенным мостиком." },
    { id: "slave1_firespray_3d", name: "Патрульный корабль «Огневержец-31» («Раб I»)", type: "Корабль Джанго и Бобы Феттов", articleId: "ship_slave1_firespray",
      desc: "Уникальный звездолёт вертикальной посадки с сейсмическими зарядами и поворотным креслом пилота." },
    { id: "lambda_shuttle_3d", name: "Имперский шаттл T-4a типа «Лямбда»", type: "Три крыла / Системы флота Сиенара", articleId: "ship_corvus_raider_corvette",
      desc: "Белоснежный трёхкрылый челнок Императора Палпатина, Дарта Вейдера и ударного отряда на Эндоре." }
);

const _v53LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v53LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'venator_cruiser_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.0, 4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.24);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 2.3), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        stripe.position.set(0, 0.04, 0.15);
        const tw1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.28), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        tw1.position.set(-0.26, 0.32, -0.85);
        const tw2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.28), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        tw2.position.set(0.26, 0.32, -0.85);
        hangarActiveGroup.add(hull, stripe, tw1, tw2);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'slave1_firespray_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.42, 24), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
        base.rotation.x = Math.PI / 2;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.45), new THREE.MeshStandardMaterial({ color: 0x15803d }));
        neck.position.set(0, 0.65, 0.1);
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.35), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        wL.position.set(-1.1, 0.1, 0);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.35), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        wR.position.set(1.1, 0.1, 0);
        hangarActiveGroup.add(base, neck, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'lambda_shuttle_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.55), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.45, 1.05), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        topFin.position.set(0, 0.85, -0.15);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.95), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wingL.rotation.z = 0.55;
        wingL.position.set(-0.75, -0.35, -0.1);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.95), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wingR.rotation.z = -0.55;
        wingR.position.set(0.75, -0.35, -0.1);
        hangarActiveGroup.add(body, topFin, wingL, wingR);
        hangarScene.add(hangarActiveGroup);
    }};
    GALAXY_PLANETS_DATA.push(
    { id: "pl_coruscant_orbit_battle", name: "Орбита Корусанта (Битва 19 ДБЯ)", sector: "Центральные Миры", coords: "0, 0, 4", x: 0.19, z: -0.05, color: 0xef4444,
      control: { "-3956": "Оборона Республики", "-1000": "Оборона Республики", "-22": "Нападение Гривуса и похищение Палпатина", "-14": "Имперский флот", "4": "Флот Новой Республики", "34": "Новая Республика" },
      brief: "Поле грандиозного космического сражения в финале Войн клонов между флотами «Венаторов» и «Незримой дланью»." },
    { id: "pl_geonosis_asteroid_ring", name: "Кольца астероидов Джеонозиса", sector: "Внешнее Кольцо", coords: "R-16", x: 2.61, z: 1.84, color: 0xf59e0b,
      control: { "-3956": "Пояс астероидов", "-1000": "Пояс астероидов", "-22": "Погоня Джанго Фетта за Оби-Ваном", "-14": "Секретная верфь Звезды Смерти", "4": "Пояс астероидов", "34": "Пояс астероидов" },
      brief: "Густое кольцо ледяных и каменных глыб вокруг Джеонозиса, где Джанго Фетт применил сейсмические заряды." },
    { id: "pl_tatooine_sarlacc_pit", name: "Большая яма Каркуна (Дюнное море)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.55, z: 1.52, color: 0xd97706,
      control: { "-3956": "Пустыня Татуина", "-1000": "Логово Сарлакка", "-22": "Пустыня Татуина", "-14": "Владения Джаббы Хатта", "4": "Разгром баржи Джаббы Люком (4 ПБЯ)", "34": "Пустыня" },
      brief: "Песчаная впадина в Дюнном море, где обитает тысячелетний хищник Сарлакк и откуда спасся Боба Фетт." },
    { id: "pl_mandalore_beskar_mines", name: "Живые воды (Подземелья Мандалора)", sector: "Внешнее Кольцо", coords: "O-7", x: 1.41, z: -1.71, color: 0x06b6d4,
      control: { "-3956": "Святыня Мифозавра", "-1000": "Источник искупления", "-22": "Глубинные шахты", "-14": "Затопленные руины", "4": "Омовение Дина Джарина и Бо-Катан", "34": "Святыня Мандалора" },
      brief: "Подземное озеро в глубинах шахт Мандалора, в водах которого спит живой Мифозавр." },
    { id: "pl_peridea_whale_ring", name: "Кладбище пурргилов (Орбита Перидеи)", sector: "Дикое Пространство", coords: "Вне карты", x: 3.89, z: -2.78, color: 0xc084fc,
      control: { "-3956": "Древнее кольцо костей", "-1000": "Кольцо пурргилов", "-22": "Кольцо пурргилов", "-14": "Стоянка крейсера «Химера»", "4": "Изгнание Трауна", "34": "Прибытие «Ока Сиона» (Морган Элсбет)" },
      brief: "Гигантское орбитальное кольцо из останков космических китов пурргилов над планетой Перидея." },
    { id: "pl_kashyyyk_origin_tree", name: "Древо Истока (Глубины Кашиика)", sector: "Среднее Кольцо", coords: "P-9", x: 1.51, z: -0.79, color: 0x22c55e,
      control: { "-3956": "Священное древо вуки", "-1000": "Священное древо", "-22": "Священное древо", "-14": "Восхождение Кэла Кестиса (14 ДБЯ)", "4": "Священное древо", "34": "Священное древо" },
      brief: "Самое высокое дерево врошир на Кашиике, на вершине которого гнездится гигантская птица шиййо." },
    { id: "pl_illum_imperial_trench", name: "Имперский разлом (Илум)", sector: "Неизведанные Регионы", coords: "G-7", x: -1.89, z: -1.41, color: 0xef4444,
      control: { "-3956": "Ледяной хребет", "-1000": "Ледяной хребет", "-22": "Ледяной хребет", "-14": "Гигантская траншея добычи кайбера", "4": "Ствол суперлазера Старкиллера", "34": "Уничтожен" },
      brief: "Колоссальный каньон на экваторе Илума, вырытый Империей ради кристаллов для «Звезды Смерти»." },
    { id: "pl_bracca_scrapyard_hub", name: "Кладбище «Венаторов» (Бракка)", sector: "Среднее Кольцо", coords: "O-14", x: 1.29, z: 1.19, color: 0xf97316,
      control: { "-3956": "Неизвестно", "-1000": "Нейтральный мир", "-22": "Республика", "-14": "Утилизация флота Республики", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Гигантские поля разборки республиканских крейсеров и шагоходов, где Кэл Кестис пережил Приказ 66." },
    { id: "pl_unknown_rim_36", name: "Сектор Внешняя Завеса / Рубеж-45", sector: "Дикое Пространство", coords: "Z-10", x: 3.93, z: -0.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_37", name: "Сектор Забытый Поток / Хаос-85", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.91, z: 0.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "naboo_n1_fighter_3d", name: "Звёздный истребитель Набу N-1 (и корабль Дина Джарина)", type: "Инженерный корпус Тида / Хром и жёлтый", articleId: "ship_naboo_n1_starfighter",
      desc: "Изящный королевский истребитель Набу с двумя вытянутыми гондолами двигателей и астромехаником на борту." },
    { id: "tie_interceptor_3d", name: "Перехватчик TIE/IN (Элитный истребитель Империи)", type: "Кинжальные крылья / 4 лазерные пушки", articleId: "ship_corvus_raider_corvette",
      desc: "Сверхскоростной имперский перехватчик с разрезанными заострёнными солнечными панелями для лучшего обзора." },
    { id: "droid_b1_unit_3d", name: "Боевой дроид B1 (Армия Конфедерации)", type: "Производитель: Бактоид Комбат Автомата", articleId: "arsenal_b1_b2_battle_droids",
      desc: "Массовый пехотный дроид Торговой Федерации и КНС с вытянутой головой и бластером E-5." }
);

const _v54LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v54LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'naboo_n1_fighter_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.3, 20), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 }));
        body.rotation.x = Math.PI / 2;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.45), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }));
        wing.position.z = 0.25;
        const engL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 1.85, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 }));
        engL.rotation.x = Math.PI / 2;
        engL.position.set(-0.98, 0, -0.1);
        const engR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 1.85, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 }));
        engR.rotation.x = Math.PI / 2;
        engR.position.set(0.98, 0, -0.1);
        hangarActiveGroup.add(body, wing, engL, engR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tie_interceptor_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75 }));
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.85, 16), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        bar.rotation.z = Math.PI / 2;
        const pL = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 4), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
        pL.rotation.x = Math.PI / 2;
        pL.scale.set(0.08, 1, 0.75);
        pL.position.x = -0.92;
        const pR = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 4), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 }));
        pR.rotation.x = Math.PI / 2;
        pR.scale.set(0.08, 1, 0.75);
        pR.position.x = 0.92;
        hangarActiveGroup.add(pod, bar, pL, pR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'droid_b1_unit_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0xd6b48c, roughness: 0.5 });
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.62), mat);
        head.position.set(0, 1.15, 0.14);
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.75, 0.26), mat);
        torso.position.y = 0.55;
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.65, 0.22), mat);
        pack.position.set(0, 0.6, -0.22);
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.15, 10), mat);
        legL.position.set(-0.14, -0.45, 0);
        const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.15, 10), mat);
        legR.position.set(0.14, -0.45, 0);
        hangarActiveGroup.add(head, torso, pack, legL, legR);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_naboo_orbit_control", name: "Станция управления дроидами (Орбита Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.19, z: 1.52, color: 0xfacc15,
      control: { "-3956": "Орбита Набу", "-1000": "Орбита Набу", "-22": "Взорвана юным Энакином Скайуокером (32 ДБЯ)", "-14": "Обломки на орбите", "4": "Чистая орбита", "34": "Чистая орбита" },
      brief: "Линкор Торговой Федерации «Вуутун Палаа», уничтоженный изнутри девятилетним Энакином на истребителе N-1." },
    { id: "pl_tatooine_freetown", name: "Фритаун (Мос-Пельго, Татуин)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.34, z: 1.58, color: 0xf59e0b,
      control: { "-3956": "Шахтёрский посёлок", "-1000": "Поселение колонистов", "-22": "Посёлок Мос-Пельго", "-14": "Горнодобывающий коллектив", "4": "Маршал Кобб Вант (Победа над крайт-драконом)", "34": "Свободный город" },
      brief: "Посёлок в пустыне Татуина, где маршал Кобб Вант и Дин Джарин вместе с тускенами убили гигантского крайт-дракона." },
    { id: "pl_kamino_tipoca_clones", name: "Испытательный полигон «Цитадель» (Камино)", sector: "Дикое Пространство", coords: "S-15", x: 3.11, z: 1.29, color: 0x38bdf8,
      control: { "-3956": "Океан Камино", "-1000": "Океан Камино", "-22": "Тренировочный зал отряда «Домино» (Файвз и Эхо)", "-14": "Разрушен Империей", "4": "Затопленные руины", "34": "Затопленные руины" },
      brief: "Учебный комплекс Тайпока-Сити, где Файвз, Эхо, Хеви, Дроидбейт и Катап стали бойцами 501-го легиона." },
    { id: "pl_mandalore_keldabe", name: "Келдабе (Древняя столица Мандалора)", sector: "Внешнее Кольцо", coords: "O-7", x: 1.29, z: -1.79, color: 0xf97316,
      control: { "-3956": "Столица мандалорцев", "-1000": "Столица Мандалора", "-22": "Старый город у реки Келита", "-14": "Галактическая Империя", "4": "Свободный город", "34": "Столица Мандалора" },
      brief: "Историческая столица Мандалора, расположенная на берегу реки Келита в окружении неприступных утёсов." },
    { id: "pl_coruscant_coCo_500", name: "Республиканский район 500 (Корусант)", sector: "Центральные Миры", coords: "0, 0, 5", x: 0.12, z: -0.02, color: 0x60a5fa,
      control: { "-3956": "Элитный квартал", "-1000": "Башни дипломатов", "-22": "Апартаменты сенатора Падме Амидалы", "-14": "Квартал имперской знати", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Самый высокий и роскошный жилой район Корусанта, где находились апартаменты Падме Амидалы." },
    { id: "pl_csilla_chiss_palace", name: "Ксаплар (Ледяная столица Ксиллы)", sector: "Неизведанные Регионы", coords: "F-8", x: -2.41, z: -0.89, color: 0x3b82f6,
      control: { "-3956": "Подлёдный город чиссов", "-1000": "Столица Доминации чиссов", "-22": "Совет Девяти правящих семей", "-14": "Подлёдный мегаполис", "4": "Столица Доминации", "34": "Столица Доминации" },
      brief: "Огромный подземный город под вечными ледниками Ксиллы, согреваемый геотермальной энергией ядра." },
    { id: "pl_dagobah_yoda_hut", name: "Болото Драконьей Змеи (Хижина Йоды)", sector: "Внешнее Кольцо", coords: "M-19", x: 0.81, z: 2.39, color: 0x4ade80,
      control: { "-3956": "Дикое болото", "-1000": "Дикое болото", "-22": "Дикое болото", "-14": "Глиняная хижина Гранд-мастера Йоды", "4": "Место ухода Йоды в Силу (4 ПБЯ)", "34": "Заповедный лес" },
      brief: "Тихий берег болота на Дагобе, где Йода прожил в изгнании 22 года и обучил Люка Скайуокера путям Силы." },
    { id: "pl_endor_ewok_bridge", name: "Деревня на кронах деревьев (Эндор)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.48, z: 1.78, color: 0x22c55e,
      control: { "-3956": "Племена эвоков", "-1000": "Племена эвоков", "-22": "Племена эвоков", "-14": "Племена эвоков", "4": "Праздник победы над Империей (4 ПБЯ)", "34": "Заповедный мир" },
      brief: "Высокогорная сеть подвесных мостов на Эндоре, где повстанцы и эвоки праздновали падение Империи." },
    { id: "pl_unknown_rim_38", name: "Сектор Внешний Рубеж / Окраина-49", sector: "Дикое Пространство", coords: "Z-13", x: 3.95, z: 0.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_39", name: "Сектор Дальний Вихрь / Хаос-90", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.93, z: -0.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "laat_gunship_3d", name: "Десантная канонерка LAAT/i (Республика)", type: "Экипаж: 2 пилота + 30 клонов / Ротана", articleId: "ship_laat_gunship_74z",
      desc: "Знаменитая штурмовая канонерка Войн клонов с зелёными композитными лазерными турелями на крыльях и ракетными установками." },
    { id: "speeder_74z_3d", name: "Спидербайк 74-Z (Разведчики Эндора)", type: "Максимальная скорость: 500 км/ч / Аратек", articleId: "ship_laat_gunship_74z",
      desc: "Сверхлёгкий репульсорный байк с вытянутыми рулевыми лопастями, на котором Люк и Лея уходили от погони в лесах Эндора." },
    { id: "droid_r2d2_3d", name: "Дроид-астромеханик R2-D2 (Герой всей саги)", type: "Серия R2 / Индустриал Автоматон", articleId: "char_r2d2_c3po_full",
      desc: "Храбрый сине-белый астромеханик семьи Скайуокеров, хранивший чертежи «Звезды Смерти» и спасший героев десятки раз." }
);

const _v55LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v55LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'laat_gunship_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 2.25), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.22, 1.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.75), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wingL.rotation.z = -0.25;
        wingL.position.set(-0.95, 0.15, -0.1);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 0.75), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wingR.rotation.z = 0.25;
        wingR.position.set(0.95, 0.15, -0.1);
        const podL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        podL.position.set(-1.62, -0.02, -0.1);
        const podR = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        podR.position.set(1.62, -0.02, -0.1);
        hangarActiveGroup.add(hull, stripe, wingL, wingR, podL, podR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'speeder_74z_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 1.35), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.4 }));
        const vaneL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        vaneL.rotation.x = Math.PI / 2;
        vaneL.position.set(-0.14, 0, 1.15);
        const vaneR = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        vaneR.rotation.x = Math.PI / 2;
        vaneR.position.set(0.14, 0, 1.15);
        hangarActiveGroup.add(body, vaneL, vaneR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'droid_r2d2_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.05, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.6 }));
        dome.position.y = 0.52;
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        eye.position.set(0, 0.72, 0.52);
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.24), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        legL.position.set(-0.62, -0.15, 0);
        const legR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.24), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        legR.position.set(0.62, -0.15, 0);
        hangarActiveGroup.add(body, dome, eye, legL, legR);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_utapau_pau_city", name: "Пау-Сити (Провал на Утапау)", sector: "Внешнее Кольцо", coords: "N-19", x: 1.09, z: 2.69, color: 0x94a3b8,
      control: { "-3956": "Нейтральный город", "-1000": "Город в карстовой воронке", "-22": "Победа Оби-Вана над Гривусом (19 ДБЯ)", "-14": "Имперский гарнизон", "4": "Свободный город", "34": "Свободный город" },
      brief: "Многоуровневый город, вырубленный в стенах гигантского колодца на Утапау, где сражался 212-й батальон." },
    { id: "pl_felucia_kway_teow", name: "Квай-Теоу (Грибные джунгли Фелуции)", sector: "Внешнее Кольцо", coords: "R-6", x: 2.41, z: -1.72, color: 0xec4899,
      control: { "-3956": "Дикий мир", "-1000": "Фермы нисилинов", "-22": "Гибель Аайлы Секуры (19 ДБЯ)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Деревня фермеров на Фелуции, защищённая Энакином, Оби-Ваном, Асокой и наёмниками Суги от пиратов Хондо." },
    { id: "pl_mygeeto_jygat", name: "Джигаат (Кристальные мосты Майгито)", sector: "Внешнее Кольцо", coords: "K-4", x: -0.31, z: -2.59, color: 0xbae6fd,
      control: { "-3956": "Ледяной мир", "-1000": "Хранилища муунов", "-22": "Гибель Ки-Ади-Мунди (19 ДБЯ)", "-14": "Имперская цитадель", "4": "Осколки Империи", "34": "Свободный мир" },
      brief: "Узкие висячие мосты над ледяными каньонами Майгито, где сражался 21-й корпус Новы." },
    { id: "pl_kamino_clone_vault", name: "Лаборатория ДНК Джанго Фетта (Камино)", sector: "Дикое Пространство", coords: "S-15", x: 3.15, z: 1.24, color: 0x38bdf8,
      control: { "-3956": "Океан Камино", "-1000": "Океан Камино", "-22": "Хранилище первоисточника ДНК", "-14": "Эвакуировано на Вейланд", "4": "Затопленные руины", "34": "Затопленные руины" },
      brief: "Стерильный генетический центр Налы Се, где хранились образцы ДНК Джанго Фетта для создания клонов." },
    { id: "pl_tatooine_obiwan_cave", name: "Пещера отшельника Бена Кеноби (Дюнное море)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.44, z: 1.54, color: 0xfbbf24,
      control: { "-3956": "Пустынная скала", "-1000": "Пустынная скала", "-22": "Пустынная скала", "-14": "Убежище Оби-Вана Кеноби (19 — 0 ДБЯ)", "4": "Тайник дневников Кеноби (Найден Люком)", "34": "Пустыня" },
      brief: "Скрытое жилище в скалах Татуина, откуда Оби-Ван девятнадцать лет оберегал юного Люка Скайуокера." },
    { id: "pl_tatooine_lars_homestead", name: "Ферма Ларсов (Влагодобывающая станция)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.38, z: 1.51, color: 0xf59e0b,
      control: { "-3956": "Пустыня", "-1000": "Ферма Клигга Ларса", "-22": "Похороны Шми Скайуокер", "-14": "Дом Оуэна, Беру и Люка (Сожжён в 0 ДБЯ)", "4": "Заброшенный купол", "34": "Место захоронения мечей Скайуокеров" },
      brief: "Подземная ферма влагосборников, где вырос Люк Скайуокер и где Рей похоронила мечи Энакина и Леи." },
    { id: "pl_coruscant_galactic_museum", name: "Галактический музей и Опера (Корусант)", sector: "Центральные Миры", coords: "0, 0, 6", x: 0.05, z: -0.08, color: 0xa855f7,
      control: { "-3956": "Центр искусств", "-1000": "Оперный театр Галактики", "-22": "Рассказ Палпатина о Дарте Плэгасе", "-14": "Имперский музей", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Знаменитая опера с парящими пузырями воды, где Палпатин впервые соблазнил Энакина тайной бессмертия." },
    { id: "pl_naboo_hangar_duel", name: "Плазменный комплекс Тида (Дуэль судьбы)", sector: "Среднее Кольцо", coords: "O-17", x: 1.09, z: 1.66, color: 0xef4444,
      control: { "-3956": "Энергоузел Тида", "-1000": "Генератор плазмы", "-22": "Поединок Квай-Гона и Оби-Вана с Дартом Молом", "-14": "Имперский объект", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Многоуровневые лазерные барьеры энергокомплекса Набу, где пал Квай-Гон Джинн и был повержен Дарт Мол." },
    { id: "pl_unknown_rim_40", name: "Сектор Внешняя Завеса / Рубеж-52", sector: "Дикое Пространство", coords: "Z-15", x: 3.96, z: 1.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_41", name: "Сектор Забытый Поток / Хаос-95", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.95, z: -1.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "razor_crest_3d", name: "«Лезвие бритвы» (Корабль Дина Джарина)", type: "Штурмовой корабль ST-70 / Доимперская эпоха", articleId: "ship_razor_crest_full",
      desc: "Бронированный десантно-патрульный звездолёт мандалорца Дина Джарина с двумя массивными верхними турбинами и карбонитовой камерой." },
    { id: "tie_bomber_3d", name: "Имперский бомбардировщик TIE/sa", type: "Сдвоенный цилиндрический корпус / Сиенар", articleId: "ship_corvus_raider_corvette",
      desc: "Тяжёлый ударный корабль Империи с отдельным отсеком для протонных торпед и орбитальных бомб." },
    { id: "droideka_shield_3d", name: "Дроид-разрушитель «Дройдека» со щитом", type: "Дефлекторный купол + сдвоенные бластеры / Колликоиды", articleId: "arsenal_droideka_destroyer",
      desc: "Сворачивающийся в колесо дроид Конфедерации, разворачивающий личный генератор силового поля." }
);

const _v56LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v56LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'razor_crest_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 2.05), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 }));
        const engL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.45, 20), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 }));
        engL.rotation.x = Math.PI / 2;
        engL.position.set(-0.72, 0.32, -0.1);
        const engR = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.45, 20), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 }));
        engR.rotation.x = Math.PI / 2;
        engR.position.set(0.72, 0.32, -0.1);
        const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.55), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
        cockpit.position.set(0, 0.28, 0.95);
        hangarActiveGroup.add(hull, engL, engR, cockpit);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tie_bomber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.25, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
        pod1.rotation.x = Math.PI / 2;
        pod1.position.x = -0.34;
        const pod2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.25, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
        pod2.rotation.x = Math.PI / 2;
        pod2.position.x = 0.34;
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wL.position.x = -1.05;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.65, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wR.position.x = 1.05;
        hangarActiveGroup.add(pod1, pod2, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'droideka_shield_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.15, 16), new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.7 }));
        const gunL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 10), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        gunL.rotation.x = Math.PI / 2;
        gunL.position.set(-0.42, 0.15, 0.35);
        const gunR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 10), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        gunR.rotation.x = Math.PI / 2;
        gunR.position.set(0.42, 0.15, 0.35);
        const shield = new THREE.Mesh(new THREE.SphereGeometry(1.18, 24, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.38 }));
        hangarActiveGroup.add(core, gunL, gunR, shield);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_tython_razor_crest", name: "Орбита Тайтона (Гибель «Лезвия бритвы»)", sector: "Глубокое Ядро", coords: "L-10", x: -0.07, z: -0.18, color: 0xef4444,
      control: { "-3956": "Орбита Тайтона", "-1000": "Орбита Тайтона", "-22": "Орбита Тайтона", "-14": "Орбита Тайтона", "4": "Уничтожение «Лезвия бритвы» крейсером Гидеона", "34": "Орбита Тайтона" },
      brief: "Орбитальный сектор Тайтона, откуда лёгкий крейсер моффа Гидеона испарил корабль Дина Джарина." },
    { id: "pl_nevarro_lava_flats", name: "Лавовые равнины Неварро", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.09, z: 1.49, color: 0xf97316,
      control: { "-3956": "Ничего не известно", "-1000": "Вулканическая пустошь", "-22": "Нейтральный мир", "-14": "Имперский аванпост", "4": "Первое исцеление Грогу (Сила)", "34": "Свободный мир" },
      brief: "Базальтовые поля Неварро, где малыш Грогу впервые применил исцеление Силой, спасая раненого Грифа Каргу." },
    { id: "pl_maldo_kreis", name: "Мальдо-Крейс (Ледяная пещера пауков)", sector: "Внешнее Кольцо", coords: "S-17", x: 2.91, z: 2.21, color: 0xbae6fd,
      control: { "-3956": "Ничего не известно", "-1000": "Ледяной мир", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Аварийная посадка Дина Джарина и Леди-лягушки", "34": "Ничего не известно" },
      brief: "Замёрзшая планета с ледяными пещерами гигантских пауков-крикна, где Грогу полюбил яйца лягушек." },
    { id: "pl_coruscant_opera_plaza", name: "Площадь Галактического Сената", sector: "Центральные Миры", coords: "0, 0, 7", x: 0.02, z: 0.11, color: 0x38bdf8,
      control: { "-3956": "Площадь Республики", "-1000": "Аллея Сената", "-22": "Провозглашение Галактической Империи (19 ДБЯ)", "-14": "Имперская площадь", "4": "Свержение статуи Палпатина (4 ПБЯ)", "34": "Новая Республика" },
      brief: "Парадная площадь перед Сенатом, где жители Корусанта сносили памятники Палпатину после Битвы при Эндоре." },
    { id: "pl_endor_death_star_ruins", name: "Западное море (Кеф-Бир)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.62, z: 2.04, color: 0x06b6d4,
      control: { "-3956": "Ничего не известно", "-1000": "Океан Кеф-Бира", "-22": "Океан Кеф-Бира", "-14": "Океан Кеф-Бира", "4": "Падение тронного зала Палпатина", "34": "Поединок на обломках DS-2 (35 ПБЯ)" },
      brief: "Гигантские металлические руины второй «Звезды Смерти» посреди бушующего океана луны Кеф-Бир." },
    { id: "pl_naboo_trade_blockade", name: "Орбитальная блокада Набу (32 ДБЯ)", sector: "Среднее Кольцо", coords: "O-17", x: 1.06, z: 1.54, color: 0xfacc15,
      control: { "-3956": "Орбита Набу", "-1000": "Орбита Набу", "-22": "Кольцо линкоров «Лукрехалк» Торговой Федерации", "-14": "Имперский флот", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Орбитальная линия боевых станций «Лукрехалк», с которой начался кризис, приведший Палпатина к власти." },
    { id: "pl_kamino_deep_ocean", name: "Южный разлом (Океан Камино)", sector: "Дикое Пространство", coords: "S-15", x: 3.24, z: 1.14, color: 0x0ea5e9,
      control: { "-3956": "Безбрежный океан", "-1000": "Безбрежный океан", "-22": "Обитель гигантских айва и левиафанов", "-14": "Затопленный мир", "4": "Затопленный мир", "34": "Затопленный мир" },
      brief: "Глубоководный сектор Камино, населённый огромными морскими чудовищами и летающими ящерами айва." },
    { id: "pl_mandalore_glassed_plains", name: "Стеклянные пустоши Мандалора", sector: "Внешнее Кольцо", coords: "O-7", x: 1.33, z: -1.86, color: 0xf43f5e,
      control: { "-3956": "Пустыни Мандалора", "-1000": "Пустыни Мандалора", "-22": "Пустыни Мандалора", "-14": "Оплавлены термоядерными бомбами Империи", "4": "Ионизированные бури", "34": "Восстанавливаемый мир" },
      brief: "Превращённая в оплавленное зелёное стекло поверхность Мандалора после имперской «Ночи тысячи слёз»." },
    { id: "pl_unknown_rim_42", name: "Сектор Внешний Горизонт / Рубеж-56", sector: "Дикое Пространство", coords: "Z-19", x: 3.97, z: 2.15,color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_43", name: "Сектор Скрытый Разлом / Хаос-99", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.97, z: 0.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "ghost_vcx100_3d", name: "Лёгкий грузовик VCX-100 «Призрак»", type: "Капитан: Гера Синдулла / Кореллия", articleId: "ship_ghost_vcx100_full",
      desc: "Модифицированный кореллианский фрахтовик с пристыкованным челноком «Фантом» и круговой лазерной турелью." },
    { id: "bwing_asf01_3d", name: "Тяжёлый штурмовик A/SF-01 B-wing", type: "Гироскопическая кабина / Верфи Шантипол", articleId: "ship_bwing_snowspeeder",
      desc: "Уникальный крестообразный истребитель-убийца линкоров, спроектированный инженером мон-каламари Куарри." },
    { id: "snowspeeder_t47_3d", name: "Аэроспидер T-47 (Битва при Хоте)", type: "Гарпунная пушка / Корпорация «Инком»", articleId: "ship_bwing_snowspeeder",
      desc: "Клиновидный атмосферный перехватчик Разбойной эскадрильи с задним буксировочным тросом против шагоходов AT-AT." }
);

const _v57LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v57LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'ghost_vcx100_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 }));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.44, 0.55), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
        const turret = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        turret.position.y = 0.28;
        const phantom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.72), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        phantom.position.set(0, 0.14, -1.15);
        hangarActiveGroup.add(body, stripe, turret, phantom);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'bwing_asf01_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.65, 0.35), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6 }));
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.65, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
        pod.rotation.z = Math.PI / 2;
        pod.position.y = 1.25;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        wing.position.y = -0.15;
        hangarActiveGroup.add(mast, pod, wing);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'snowspeeder_t47_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const wedge = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.1, 4), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
        wedge.rotation.x = Math.PI / 2;
        wedge.scale.set(1.2, 1, 0.22);
        const gunL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        gunL.rotation.x = Math.PI / 2;
        gunL.position.set(-0.78, 0.02, 0.35);
        const gunR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        gunR.rotation.x = Math.PI / 2;
        gunR.position.set(0.78, 0.02, 0.35);
        hangarActiveGroup.add(wedge, gunL, gunR);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_shantipole_bwing", name: "Шантипол (Верфь прототипа B-wing)", sector: "Внешнее Кольцо", coords: "S-13", x: 2.86, z: 0.68, color: 0xf97316,
      control: { "-3956": "Ничего не известно", "-1000": "Океанический мир", "-22": "Нейтральный мир", "-14": "Секретная лаборатория Куарри (Создание B-wing)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Штормовой мир с подвесными доками, где инженер Куарри создал первый истребитель B-wing для Геры Синдуллы." },
    { id: "pl_concord_dawn_orbit", name: "Орбитальный аванпост Конкорд-Доуна", sector: "Внешнее Кольцо", coords: "O-7", x: 1.54, z: -1.94, color: 0xf59e0b,
      control: { "-3956": "Мандалорский патруль", "-1000": "Мандалорский патруль", "-22": "База Защитников Фенна Рау", "-14": "Сделка с эскадрильей «Феникс»", "4": "Свободный сектор", "34": "Свободный сектор" },
      brief: "Орбитальная станция у расколотого Конкорд-Доуна, где Сабин Врен и Кэнан Джаррус заключили союз с Фенном Рау." },
    { id: "pl_lothal_dome_sky", name: "Верхняя атмосфера Лотала (Битва за Купол)", sector: "Внешнее Кольцо", coords: "U-7", x: 3.12, z: -1.64, color: 0x38bdf8,
      control: { "-3956": "Орбита Лотала", "-1000": "Орбита Лотала", "-22": "Орбита Лотала", "-14": "Победа Эзры и пурргилов над Трауном (1 ДБЯ)", "4": "Свободное небо Лотала", "34": "Свободное небо" },
      brief: "Небо над Кэпитал-Сити, где стая гиперпространственных китов пурргилов сокрушила флот Трауна." },
    { id: "pl_ryloth_tann_province", name: "Провинция Танн (Каньоны Рилота)", sector: "Внешнее Кольцо", coords: "R-17", x: 2.51, z: 2.09, color: 0x22c55e,
      control: { "-3956": "Кланы тви'леков", "-1000": "Кланы тви'леков", "-22": "Освобождение Чамом Синдуллой и Мейсом Винду", "-14": "Сопротивление «Свободный Рилот»", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Горные ущелья Рилота, где выросла Гера Синдулла и сражался её отец Чам Синдулла." },
    { id: "pl_malachor_sith_core", name: "Ядро Храма Малакора (Око Бури)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.74, z: -2.84, color: 0xdc2626,
      control: { "-3956": "Древнее супероружие ситхов", "-1000": "Запечатанный храм", "-22": "Запечатанный храм", "-14": "Дуэль Асоки Тано и Дарта Вейдера (3 ДБЯ)", "4": "Руины храма", "34": "Ничего не известно" },
      brief: "Вершина чёрного обелиска на Малакоре, где раскололась маска Дарта Вейдера под ударами клинков Асоки." },
    { id: "pl_world_between_worlds", name: "Мир Между Мирами (Вне пространства)", sector: "Глубокое Ядро", coords: "Вне времени", x: -0.02, z: -0.25, color: 0xe0f2fe,
      control: { "-3956": "Перекрёсток времени и Силы", "-1000": "Перекрёсток времени и Силы", "-22": "Перекрёсток времени и Силы", "-14": "Спасение Асоки Эзрой Бриджером", "4": "Духовное испытание Асоки Белой", "34": "Вне времени" },
      brief: "Загадочное измерение светящихся звёздных троп и порталов, соединяющее все эпохи и события галактики." },
    { id: "pl_mandalore_krownest", name: "Кроунест (Крепость клана Врен)", sector: "Внешнее Кольцо", coords: "O-7", x: 1.44, z: -1.92, color: 0xbae6fd,
      control: { "-3956": "Владения клана Врен", "-1000": "Снежная крепость клана Врен", "-22": "Клан Врен", "-14": "Возвращение Сабин Врен с Тёмным мечом", "4": "Клан Врен", "34": "Клан Врен" },
      brief: "Заснеженный горный мир в мандалорском секторе — родовое гнездо графини Урсы и Сабин Врен." },
    { id: "pl_kessel_spice_mines", name: "Спайсовые шахты Кесселя (Подземелье)", sector: "Внешнее Кольцо", coords: "T-10", x: 3.16, z: -0.34, color: 0xfbbf24,
      control: { "-3956": "Каторжные шахты", "-1000": "Картель Пайков", "-22": "Синдикат Пайков", "-14": "Бунт дроидов L3-37 и Хана Соло (10 ДБЯ)", "4": "Свободные шахты", "34": "Ничего не известно" },
      brief: "Глубокие туннели добычи спайса и коаксия, где Хан Соло, Лэндо и Чубакка устроили восстание дроидов." },
    { id: "pl_unknown_rim_44", name: "Сектор Внешняя Дымка / Рубеж-61", sector: "Дикое Пространство",coords: "Z-17", x: 3.98, z: 1.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_45", name: "Сектор Дальний Стык / Хаос-105", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.98, z: -1.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "awing_rz1_3d", name: "Перехватчик RZ-1 A-wing (Убийца «Палача»)", type: "Двойные двигатели / Верфи Додонны", articleId: "ship_awing_ywing_fighters",
      desc: "Самый быстрый и маневренный перехватчик Альянса повстанцев, протаранивший мостик суперразрушителя «Палач» при Эндоре." },
    { id: "ywing_btl_3d", name: "Истребитель-бомбардировщик BTL-A4 Y-wing", type: "Ионная турель + протонные торпеды / Коенсейр", articleId: "ship_awing_ywing_fighters",
      desc: "Неубиваемая «рабочая лошадка» Старой Республики и Восстания с открытым каркасом и двумя длинными гондолами двигателей." },
    { id: "kylo_crossguard_3d", name: "Световой меч Кайло Рена с гардой", type: "Треснувший багровый кайбер-кристалл", articleId: "arsenal_kylo_crossguard_saber",
      desc: "Нестабильный древний дизайн меча с боковыми соплами отвода избыточной плазмы, создающими плазменную крестовину." }
);

const _v58LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v58LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'awing_rz1_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.85, 3), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5 }));
        body.rotation.x = Math.PI / 2;
        body.scale.set(1.1, 1, 0.28);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.85), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        stripe.position.z = -0.25;
        const eL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 14), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        eL.rotation.x = Math.PI / 2;
        eL.position.set(-0.35, 0.08, -0.75);
        const eR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 14), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        eR.rotation.x = Math.PI / 2;
        eR.position.set(0.35, 0.08, -0.75);
        hangarActiveGroup.add(body, stripe, eL, eR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'ywing_btl_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const cab = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 6), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        cab.rotation.x = Math.PI / 2;
        cab.position.z = 0.65;
        const spine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 1.45), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        spine.position.z = -0.35;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.18), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        bar.position.z = -0.15;
        const nL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.75, 14), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        nL.rotation.x = Math.PI / 2;
        nL.position.set(-0.65, 0, -0.75);
        const nR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.75, 14), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        nR.rotation.x = Math.PI / 2;
        nR.position.set(0.65, 0, -0.75);
        hangarActiveGroup.add(cab, spine, bar, nL, nR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'kylo_crossguard_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 20), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 }));
        hilt.position.y = -0.75;
        const mainBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.65, 18), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        mainBlade.position.y = 1.1;
        const crossBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 14), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        crossBlade.rotation.z = Math.PI / 2;
        crossBlade.position.y = -0.18;
        hangarActiveGroup.add(hilt, mainBlade, crossBlade);
        hangarActiveGroup.rotation.z = 0.22;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_jakku_niima_outpost", name: "Застава Ниима (Пустыня Джакку)", sector: "Внутреннее Кольцо", coords: "I-13", x: -1.11, z: 0.89, color: 0xfbbf24,
      control: { "-3956": "Пустынный мир", "-1000": "Пустынный мир", "-22": "Тайная обсерватория Палпатина", "-14": "Обсерватория Джакку", "4": "Кладбище звёздных разрушителей (5 ПБЯ)", "34": "Ункар Платт и Рей" },
      brief: "Торговый аванпост на Джакку на фоне исполинских обломков суперразрушителя «Опустошитель», где жила Рей." },
    { id: "pl_jakku_starship_graveyard", name: "Кладбище звёздных разрушителей (Джакку)", sector: "Внутреннее Кольцо", coords: "I-13", x: -1.19, z: 0.96, color: 0xd97706,
      control: { "-3956": "Дюны Джакку", "-1000": "Дюны Джакку", "-22": "Дюны Джакку", "-14": "Дюны Джакку", "4": "Решающая Битва при Джакку (5 ПБЯ)", "34": "Погоня «Сокола» от TIE-истребителей" },
      brief: "Место последней грандиозной битвы Галактической Империи и Новой Республики, усыпанное остовами крейсеров." },
    { id: "pl_crait_outpost", name: "Крейт (Соляная крепость Сопротивления)", sector: "Внешнее Кольцо", coords: "N-17", x: 0.98, z: 1.98, color: 0xf43f5e,
      control: { "-3956": "Минеральный мир", "-1000": "Соляная планета", "-22": "Нейтральный мир", "-14": "Заброшенная база Бэйла Органы", "4": "Заброшенная база", "34": "Проекция Люка Скайуокера против Кайло Рена" },
      brief: "Планета, покрытая ослепительно-белой солью поверх ярко-красной почвы, где Люк спас остатки Сопротивления." },
    { id: "pl_ahchto_jedi_village", name: "Храмовый остров (Эч-То)", sector: "Неизведанные Регионы", coords: "F-13", x: -2.29, z: 0.81, color: 0x38bdf8,
      control: { "-3956": "Первый Храм джедаев (Первоначальный джедай)", "-1000": "Хранительницы Ланаи", "-22": "Затерянный мир", "-14": "Затерянный мир", "4": "Изгнание Люка Скайуокера (с 28 ПБЯ)", "34": "Обучение Рей и уход Люка в Силу" },
      brief: "Скалистый океанический остров на Эч-То с древнейшим Храмом Ордена джедаев и библиотекой священных текстов." },
    { id: "pl_supremacy_mega_star", name: "Флагман «Господство» (Мобильная столица)", sector: "Неизведанные Регионы", coords: "Подвижный", x: -2.55, z: 0.35, color: 0xef4444,
      control: { "-3956": "Не существовал", "-1000": "Не существовал", "-22": "Не существовал", "-14": "Не существовал", "4": "Секретная верфь", "34": "Разрезан гиперпрыжком «Раддуса» (34 ПБЯ)" },
      brief: "60-километровый мегаразрушитель Верховного лидера Сноука — единственное звено Первого Ордена с собственными верфями." },
    { id: "pl_kijimi_city", name: "Киджими (Заснеженный мир контрабандистов)", sector: "Среднее Кольцо", coords: "P-14", x: 1.79, z: 1.09, color: 0xbae6fd,
      control: { "-3956": "Горный мир", "-1000": "Нейтральный мир", "-22": "Нейтральный мир", "-14": "Имперский гарнизон", "4": "Прибежище Зори Блисс и Бабу Фрика", "34": "Уничтожен разрушителем «Деррифан» (35 ПБЯ)" },
      brief: "Холодный горный город, разрушенный с орбиты звёздным разрушителем Последнего Ордена в 35 ПБЯ." },
    { id: "pl_ajan_kloss", name: "Аджан-Клосс (Джунглевая база Сопротивления)", sector: "Внешнее Кольцо", coords: "S-13", x: 2.81, z: 0.39, color: 0x22c55e,
      control: { "-3956": "Ничего не известно", "-1000": "Дикая луна джунглей", "-22": "Дикая луна", "-14": "Разведывательный пост Альянса", "4": "Тренировочный лагерь Люка и Леи", "34": "Штаб Сопротивления Леи Органы (35 ПБЯ)" },
      brief: "Густо заросшая лесом луна, ставшая последней базой Леи Органы и местом тренировок Рей." },
    { id: "pl_endor_super_executor", name: "Орбита Эндора (Падение «Палача»)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.43, z: 1.84, color: 0xf43f5e,
      control: { "-3956": "Орбита Эндора", "-1000": "Орбита Эндора", "-22": "Орбита Эндора", "-14": "Орбита Эндора", "4": "Таран A-wing в мостик «Палача» (4 ПБЯ)", "34": "Обломки" },
      brief: "Точка гибели 19-километрового флагмана Дарта Вейдера «Палач» в разгар космической Битвы при Эндоре." },
    { id: "pl_unknown_rim_46", name: "Сектор Внешняя Дымка / Рубеж-65", sector: "Дикое Пространство", coords: "Z-16", x: 3.99, z: 1.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_47", name: "Сектор Дальний Стык / Хаос-110", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -0.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "ebon_hawk_3d", name: "«Эбеновый ястреб» (Корабль Ревана и Изгнанницы)", type: "Контрабандный фрахтовик / Старая Республика", articleId: "ship_ebon_hawk_full",
      desc: "Легендарный красно-серый корабль эпохи KOTOR, прошедший от Тариса и Коррибана до Перагуса и Малакора V." },
    { id: "temple_guard_pike_3d", name: "Двухклинковая пика Стражей Храма джедаев", type: "Два золотисто-жёлтых кайбер-кристалла", articleId: "arsenal_scimitar_temple_pike",
      desc: "Складной световой посох элитных стражей Храма джедаев на Корусанте, позже взятый Гранд-инквизитором." },
    { id: "sith_scimitar_3d", name: "Звёздный курьер Дарта Мола «Скимитар»", type: "Стелс-генератор стигия / Сиенар", articleId: "arsenal_scimitar_temple_pike",
      desc: "Хищный ситхский перехватчик с вытянутым носом, сферическим корпусом и складными крыльями." }
);

const _v59LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v59LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'ebon_hawk_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
        const redStripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 0.45), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.95), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        nose.position.z = 1.1;
        hangarActiveGroup.add(body, redStripe, nose);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'temple_guard_pike_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 20), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.7 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        b1.position.y = 1.55;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        b2.position.y = -1.55;
        hangarActiveGroup.add(hilt, b1, b2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    } else if (item.id === 'sith_scimitar_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 24), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
        sphere.position.z = -0.65;
        const snout = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.1, 16), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75 }));
        snout.rotation.x = Math.PI / 2;
        snout.scale.set(1.2, 1, 0.45);
        snout.position.z = 0.55;
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 0.85), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        wL.position.set(-0.62, 0, -0.65);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 0.85), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        wR.position.set(0.62, 0, -0.65);
        hangarActiveGroup.add(sphere, snout, wL, wR);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_taris_undercity", name: "Нижний город Тариса (Земля Обетованная)", sector: "Внешнее Кольцо", coords: "N-7", x: 0.82, z: -1.44, color: 0x64748b,
      control: { "-3956": "Трущобы изгнанников и ракгулы (Бомбардирован Малаком)", "-1000": "Руины", "-22": "Затопленные руины", "-14": "Руины", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Мрачные уровни у основания башен Тариса, откуда Реван помог изгнанникам уйти в Землю Обетованную." },
    { id: "pl_manaan_hrakert", name: "Станция Хракерт (Дно океана Манаана)", sector: "Внутреннее Кольцо", coords: "O-11", x: 1.24, z: 0.14, color: 0x06b6d4,
      control: { "-3956": "Подводный комплекс добычи кольто", "-1000": "Руины на дне океана", "-22": "Океан", "-14": "Океан", "4": "Океан", "34": "Океан" },
      brief: "Глубоководная база Республики на Манаане, охраняемая гигантской прародительницей акул-фираксан." },
    { id: "pl_korriban_tomb_naga", name: "Гробница Наги Садоу (Коррибан)", sector: "Внешнее Кольцо", coords: "R-5", x: 2.34, z: -2.24, color: 0xdc2626,
      control: { "-3956": "Звёздная карта раката (Испытание Ревана)", "-1000": "Усыпальница ситха", "-22": "Заброшенная гробница", "-14": "Запретная зона", "4": "Руины", "34": "Единые ситхи" },
      brief: "Усыпальница древнего владыки ситхов Наги Садоу, где хранился легендарный меч и Звёздная карта." },
    { id: "pl_dromund_kaas_citadel", name: "Каас-Сити (Цитадель Императора Вишейта)", sector: "Внешнее Кольцо", coords: "R-5", x: 2.48, z: -2.38, color: 0xa855f7,
      control: { "-3956": "Столица Возрождённой Империи ситхов", "-1000": "Затерянный мир джунглей", "-22": "Затерянный мир", "-14": "Тайный мир", "4": "Затерянный мир", "34": "Ничего не известно" },
      brief: "Вечно грозовая столица Империи ситхов в эпоху Старой Республики с циклопической Цитаделью Императора." },
    { id: "pl_alderaan_house_organa", name: "Замок Дома Органа (Альдераан)", sector: "Центральные Миры", coords: "M-10", x: 0.56, z: -0.36, color: 0x38bdf8,
      control: { "-3956": "Гражданская война домов Альдераана", "-1000": "Великий дом Органа", "-22": "Бэйл Органа", "-14": "Уничтожен в 0 ДБЯ", "4": "Пояс астероидов", "34": "Пояс астероидов" },
      brief: "Родовой замок династии Органа в заснеженных горах Альдераана." },
    { id: "pl_nar_shaddaa_jekk", name: "Бар «Джекк-Джекк Тарр» (Нар-Шаддаа)", sector: "Внешнее Кольцо", coords: "S-12", x: 2.68, z: 0.22, color: 0xf59e0b,
      control: { "-3956": "Сектор беженцев и криминала", "-1000": "Картель Хаттов", "-22": "Картель Хаттов", "-14": "Картель Хаттов", "4": "Картель Хаттов", "34": "Картель Хаттов" },
      brief: "Кантина с ядовитой для людей атмосферой на Нар-Шаддаа, где Изгнанница сразилась с охотниками Гото." },
    { id: "pl_onderon_iziz", name: "Изиз (Столица-крепость Ондерона)", sector: "Внутреннее Кольцо", coords: "O-9", x: 1.09, z: -0.44, color: 0x22c55e,
      control: { "-3956": "Дворец королевы Талии", "-1000": "Столица Ондерона", "-22": "Повстанцы Со Герреры и Стилы Герреры", "-14": "Имперский гарнизон", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Окружённый гигантскими стенами город-крепость, защищающий жителей от чудовищ джунглей Ондерона и луны Дксун." },
    { id: "pl_tatooine_anchorhead", name: "Анкорхед (Старый космопорт Татуина)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.46, z: 1.44, color: 0xfbbf24,
      control: { "-3956": "Космопорт корпорации «Цзерка»", "-1000": "Торговый форпост", "-22": "Форпост в пустыне", "-14": "Имперский патруль", "4": "Свободный город", "34": "Свободный город" },
      brief: "Древний шахтёрский городок у Дюнного моря Татуина, известный ещё со времён Старой Республики." },
    { id: "pl_unknown_rim_48", name: "Сектор Внешняя Дымка / Рубеж-70", sector: "Дикое Пространство", coords: "Z-14", x: 3.99, z: 0.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_49", name: "Сектор Дальний Стык / Хаос-115", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 1.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "executor_ssd_3d", name: "Звёздный дредноут «Палач» (Суперразрушитель)", type: "Длина: 19,000 м / Флагман Дарта Вейдера", articleId: "ship_executor_super_destroyer",
      desc: "Исполинский 19-километровый флагман Эскадры Смерти с синим неоновым «городом» двигателей и щитов в центре корпуса." },
    { id: "t6_jedishuttle_3d", name: "Шаттл джедаев T-6 (Корабль Асоки Тано)", type: "Вращающееся кольцевое крыло / Слаб-4", articleId: "arsenal_t6_shuttle_mace_saber",
      desc: "Красно-белый дипломатический и разведывательный шаттл Ордена джедаев с гироскопическим вращающимся крылом." },
    { id: "mace_windu_saber_3d", name: "Световой меч Мейса Винду (Электрум и аметист)", type: "Редкий фиолетовый кайбер-кристалл с Хурикане", articleId: "arsenal_t6_shuttle_mace_saber",
      desc: "Позолоченная рукоять из сплава электрума с единственным в Высшем совете фиолетовым плазменным клинком." }
);

const _v60LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v60LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'executor_ssd_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.6, 4), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.16);
        const city = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 1.85), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        city.position.set(0, 0.08, -0.35);
        hangarActiveGroup.add(hull, city);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 't6_jedishuttle_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 1.35), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        cockpit.position.z = 0.45;
        const wing = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.5 }));
        wing.rotation.z = Math.PI / 2;
        wing.position.z = -0.25;
        hangarActiveGroup.add(cockpit, wing);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'mace_windu_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 24), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
        blade.position.y = 1.1;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_seatos_reflex_point", name: "Точка Рефлекс (Леса Сиатоса)", sector: "Внешнее Кольцо", coords: "O-6", x: 1.24, z: -2.14, color: 0xf43f5e,
      control: { "-3956": "Древний храм датомирских ведьм", "-1000": "Заросшие руины", "-22": "Нейтральный мир", "-14": "Неизвестный мир", "4": "Сборка гиперкольца «Око Сиона» (Морган Элсбет)", "34": "Свободный мир" },
      brief: "Планета багровых лесов, в древнем храме которой Морган Элсбет расшифровала звёздную карту пути на Перидею." },
    { id: "pl_peridea_nightsister_citadel", name: "Цитадель Великих Матерей (Перидея)", sector: "Дикое Пространство", coords: "Другая галактика", x: 3.85, z: -2.85, color: 0xa855f7,
      control: { "-3956": "Прародина Ночных сестёр", "-1000": "Древнее королевство датомирианцев", "-22": "Заброшенная крепость", "-14": "Убежище Трауна и Эзры (с 1 ДБЯ)", "4": "Возвращение Трауна на «Химере»", "34": "Бэйлан Сколл и Шин Хати" },
      brief: "Пустынный мир в соседней галактике, усыпанный гигантскими статуями Богов Мортиса и катакомбами Ночных сестёр." },
    { id: "pl_corellia_santhe_yards", name: "Верфи Санте / Сиенар (Кореллия)", sector: "Центральные Миры", coords: "M-11", x: 0.44, z: 0.48, color: 0x38bdf8,
      control: { "-3956": "Кореллианские верфи", "-1000": "Индустриальный сектор", "-22": "Республика", "-14": "Имперские верфи", "4": "Тайное производство гипердвигателей для Морган Элсбет", "34": "Первый Орден" },
      brief: "Гигантские производственные комплексы Кореллии, где Асока Тано и Гера Синдулла раскрыли заговор сторонников Империи." },
    { id: "pl_arcana_lothal_tower", name: "Башня Эзры Бриджера (Равнины Лотала)", sector: "Внешнее Кольцо", coords: "U-7", x: 3.04, z: -1.68, color: 0x34d399,
      control: { "-3956": "Степи Лотала", "-1000": "Коммуникационная башня", "-22": "Республика", "-14": "Убежище Эзры Бриджера", "4": "Дом Сабин Врен после освобождения Лотала", "34": "Мемориал Эзры" },
      brief: "Старая антенная башня в степях Лотала, где жил юный Эзра, а позже поселилась Сабин Врен." },
    { id: "pl_coruscant_chancellor_office", name: "Кабинет Верховного Канцлера (Корусант)", sector: "Центральные Миры", coords: "0, 0, 8", x: -0.04, z: 0.09, color: 0xdc2626,
      control: { "-3956": "Резиденция Канцлера", "-1000": "Резиденция Канцлера", "-22": "Дуэль Мейса Винду и Дарта Сидиуса (19 ДБЯ)", "-14": "Имперский зал", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Панорамный зал в башне Сената, где Мейс Винду обезоружил Палпатина, а Энакин сделал роковой выбор." },
    { id: "pl_bespin_carbon_chamber", name: "Карбонитовая морозильная камера (Беспин)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.38, z: 2.14, color: 0xf97316,
      control: { "-3956": "Газовая шахта", "-1000": "Промышленный сектор", "-22": "Облачный город", "-14": "Заморозка Хана Соло в карбонит (3 ПБЯ)", "4": "Свободный сектор", "34": "Свободный сектор" },
      brief: "Оранжево-синий промышленный зал Облачного города, где Вейдер испытал заморозку на Хане Соло и сразился с Люком." },
    { id: "pl_endor_emperor_throne", name: "Тронный зал Императора (Звезда Смерти II)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.46, z: 1.94, color: 0xef4444,
      control: { "-3956": "Не существовал", "-1000": "Не существовал", "-22": "Не существовал", "-14": "Строительство башни", "4": "Искупление Энакина и гибель Палпатина (4 ПБЯ)", "34": "Затоплен на Кеф-Бире" },
      brief: "Вершина 100-этажной императорской башни над Эндором, где Дарт Вейдер вновь стал Энакином Скайуокером." },
    { id: "pl_tatooine_dune_sea_barge", name: "Дюнное море (Гибель баржи «Кетанна»)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.51, z: 1.46, color: 0xfacc15,
      control: { "-3956": "Пески Татуина", "-1000": "Пески Татуина", "-22": "Пески Татуина", "-14": "Владения хаттов", "4": "Спасение Хана Соло и гибель Джаббы (4 ПБЯ)", "34": "Пески Татуина" },
      brief: "Место первой дуэли Люка Скайуокера с новым зелёным световым мечом над пастью Сарлакка." },
    { id: "pl_hoth_ion_cannon", name: "Орбитальная ионная пушка V-150 (Хот)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.24, z: 2.46, color: 0x38bdf8,
      control: { "-3956": "Ледник Хота", "-1000": "Ледник Хота", "-22": "Ледник Хота", "-14": "Оборона эвакуации Альянса", "4": "Залп по звёздному разрушителю «Тиран» (3 ПБЯ)", "34": "Ледяные руины" },
      brief: "Гигантская сферическая пушка на Хоте, парализовавшая имперский разрушитель для прорыва транспортов Альянса." },
    { id: "pl_unknown_rim_50", name: "Сектор Внешняя Завеса / Рубеж-75", sector: "Дикое Пространство", coords: "Z-18", x: 3.98, z: 2.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_51", name: "Сектор Дальний Стык / Хаос-120", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.98, z: 1.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_52", name: "Сектор Крайний Рубеж / Окраина-80", sector: "Дикое Пространство", coords: "Z-2", x: 3.95, z: -2.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_53", name: "Сектор Тёмная Вуаль / Хаос-125", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.95, z: -1.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_54", name: "Сектор Пустота Края / Рубеж-85", sector: "Дикое Пространство", coords: "Z-11", x: 3.99, z: -0.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_55", name: "Сектор Тихий Горизонт / Хаос-130", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -0.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "providence_cruiser_3d", name: "Крейсер типа «Провидение» («Незримая длань»)", type: "Флагман генерала Гривуса / КНС", articleId: "ship_lucrehulk_providence",
      desc: "Длинный серебристо-синий флагман Конфедерации с высоким задним гребнем, на борту которого Оби-Ван и Энакин сразились с Дуку." },
    { id: "lucrehulk_battleship_3d", name: "Линкор-кольцо типа «Лукрехалк»", type: "Диаметр: 3,170 м / Торговая Федерация", articleId: "ship_lucrehulk_providence",
      desc: "Гигантский незамкнутый кольцевой грузовоз с центральной сферой управления армиями дроидов." },
    { id: "dooku_curved_saber_3d", name: "Изогнутый световой меч графа Дуку", type: "Форма II: Макаши / Красный кристалл", articleId: "arsenal_dooku_curved_saber",
      desc: "Элегантная изогнутая рукоять дуэлянта, обеспечивающая идеальный контроль угла укола при фехтовании." }
);

const _v61LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v61LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'providence_cruiser_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.8, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
        hull.rotation.x = Math.PI / 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.65), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
        fin.position.set(0, 0.48, -0.85);
        hangarActiveGroup.add(hull, fin);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'lucrehulk_battleship_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.24, 16, 36, Math.PI * 1.65), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
        ring.rotation.x = Math.PI / 2;
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 24), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7 }));
        hangarActiveGroup.add(ring, core);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'dooku_curved_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.15, 20), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 }));
        hilt.position.set(-0.12, -0.78, 0);
        hilt.rotation.z = -0.22;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.65, 18), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        blade.position.y = 1.08;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_serenno_castle_dooku", name: "Замок графа Дуку (Серенно)", sector: "Внешнее Кольцо", coords: "P-5", x: 1.56, z: -2.29, color: 0xf43f5e,
      control: { "-3956": "Великие дома Серенно", "-1000": "Аристократия Серенно", "-22": "Резиденция лидера КНС Дарта Тирануса", "-14": "Разграблен Империей (Адмирал Рампарт)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Роскошный горный дворец графа Дуку с гигантским хранилищем сокровищ, разграбленным в 19 ДБЯ." },
    { id: "pl_coruscant_invisible_hand", name: "Верхняя стратосфера Корусанта (Крушение «Незримой длани»)", sector: "Центральные Миры", coords: "0, 0, 9", x: 0.21, z: 0.03, color: 0xf97316,
      control: { "-3956": "Небо Корусанта", "-1000": "Небо Корусанта", "-22": "Аварийная посадка Энакина и Оби-Вана (19 ДБЯ)", "-14": "Небо Имперского центра", "4": "Небо Корусанта", "34": "Небо Корусанта" },
      brief: "Место легендарной посадки горящей половины крейсера «Незримая длань» на посадочную полосу Корусанта." },
    { id: "pl_tatooine_tuskens_camp", name: "Стойбище тускенов (Дюнное море Татуина)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.31, z: 1.66, color: 0xd97706,
      control: { "-3956": "Кочевые племена песчаного народа", "-1000": "Кочевые племена тускенов", "-22": "Месть Энакина за гибель матери Шми", "-14": "Племена тускенов", "4": "Принятие Бобы Фетта в племя и обучение бою на гаффи", "34": "Племена тускенов" },
      brief: "Лагерь кочевников-тускенов в пустыне Татуина, спасших Бобу Фетта из желудка Сарлакка." },
    { id: "pl_kashyyyk_wroshyr_canopy", name: "Рвоокрорро (Столица в кронах деревьев Кашиика)", sector: "Среднее Кольцо", coords: "P-9", x: 1.44, z: -0.64, color: 0x22c55e,
      control: { "-3956": "Города вуки", "-1000": "Столица вуки", "-22": "Совет вождя Тарффула", "-14": "Имперский оккупационный блок", "4": "Освобождённая столица вуки", "34": "Свободный мир" },
      brief: "Многоярусный деревянный мегаполис на ветвях исполинских деревьев врошир, соединяемый лианами и мостами." },
    { id: "pl_naboo_edau_grotto", name: "Подводный путь через ядро планеты (Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.16, z: 1.68, color: 0x06b6d4,
      control: { "-3956": "Подводные пещеры Набу", "-1000": "Подводные пещеры", "-22": "Путь Джа-Джа Бинкса, Квай-Гона и Оби-Вана", "-14": "Подводные пещеры", "4": "Подводные пещеры", "34": "Подводные пещеры" },
      brief: "Затопленные лабиринты в недрах Набу, населённые гигантскими морскими хищниками оупи и коло-клешнями." },
    { id: "pl_mandalore_death_watch_camp", name: "Лагерь «Дозора смерти» (Карлак)", sector: "Внешнее Кольцо", coords: "O-6", x: 1.24, z: -1.94, color: 0xbae6fd,
      control: { "-3956": "Ледяной мир", "-1000": "Ледяной мир", "-22": "База Пре Визслы и Бо-Катан Крайз", "-14": "Заброшенный лагерь", "4": "Необитаемый мир", "34": "Ничего не известно" },
      brief: "Заснеженная планета, где Асока Тано в одиночку сражалась с Пре Визслой и бойцами «Дозора смерти»." },
    { id: "pl_endor_bright_tree_bridge", name: "Орбитальный сектор «Раддуса» и «Дома Один»", sector: "Внешнее Кольцо", coords: "H-16", x: -1.52, z: 1.74, color: 0x38bdf8,
      control: { "-3956": "Орбита Эндора", "-1000": "Орбита Эндора", "-22": "Орбита Эндора", "-14": "Орбита Эндора", "4": "Главный удар флота адмирала Акбара (4 ПБЯ)", "34": "Чистая орбита" },
      brief: "Позиция флагмана «Дом Один», откуда адмирал Акбар произнёс знаменитое «Это ловушка!»." },
    { id: "pl_exegol_citadel_stairs", name: "Амфитеатр Вечных Ситхов (Экзегол)", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.84, z: -1.74, color: 0xdc2626,
      control: { "-3956": "Зал культистов ситхов", "-1000": "Зал культистов", "-22": "Тайный храм", "-14": "Лаборатория клонирования", "4": "Тронный амфитеатр", "34": "Обрушение купола при гибели Сидиуса" },
      brief: "Огромный подземный стадион, заполненный тысячами безликих культистов Вечных ситхов." },
    { id: "pl_unknown_rim_56", name: "Сектор Внешняя Завеса / Рубеж-90", sector: "Дикое Пространство", coords: "Z-15", x: 3.99, z: 1.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_57", name: "Сектор Дальний Стык / Хаос-135", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 0.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "arquitens_cruiser_3d", name: "Лёгкий крейсер типа «Арквитенс» (Флагман Гидеона)", type: "Длина: 325 м / Верфи Куата", articleId: "ship_arquitens_fury_class",
      desc: "Клиновидный имперский крейсер-рейдер с глубоким носовым вырезом и тремя массивными кормовыми двигателями." },
    { id: "sith_fury_3d", name: "Перехватчик ситхов типа «Фурия» (Старая Республика)", type: "Складные крылья / Империя ситхов", articleId: "ship_arquitens_fury_class",
      desc: "Агрессивный чёрно-серый звездолёт лордов ситхов эпохи SWTOR с выдвижными носовыми крыльями и багровыми двигателями." },
    { id: "cal_kestis_saber_3d", name: "Модульный световой меч Кэла Кестиса и Джаро Тапала", type: "Двухклинковый / Сменный цвет кайбера", articleId: "arsenal_cal_kestis_saber",
      desc: "Повреждённая при Приказе 66 рукоять мастера Джаро Тапала, восстановленная Кэлом Кестисом на Илуме с двумя клинками." }
);

const _v62LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v62LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'arquitens_cruiser_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.5, 4), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.24);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.25), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        bridge.position.set(0, 0.24, -0.75);
        hangarActiveGroup.add(hull, bridge);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'sith_fury_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 20), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 1.85), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        wL.position.set(-0.68, 0, 0.25);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 1.85), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        wR.position.set(0.68, 0, 0.25);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        glow.position.z = -0.45;
        hangarActiveGroup.add(core, wL, wR, glow);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'cal_kestis_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.35, 20), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
        b1.position.y = 1.5;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
        b2.position.y = -1.5;
        hangarActiveGroup.add(hilt, b1, b2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_zeffo_tomb_eilram", name: "Гробница мудреца Эйлрама (Зеффо)", sector: "Внешнее Кольцо", coords: "S-17", x: 3.04, z: 2.34, color: 0x38bdf8,
      control: { "-3956": "Святилище древних зеффо", "-1000": "Затерянная гробница", "-22": "Заброшенные руины", "-14": "Раскопки Империи (Проект «Предсказатель»)", "4": "Заброшенные руины", "34": "Ничего не известно" },
      brief: "Гигантская подземная гробница расы зеффо на ветреных скалах, где Кэл Кестис разгадал тайну голокрона Эно Кордовы." },
    { id: "pl_bogano_vault", name: "Святилище Огдо-Богдо и Хранилище (Богано)", sector: "Внешнее Кольцо", coords: "S-18", x: 2.94, z: 2.49, color: 0x34d399,
      control: { "-3956": "Хранилище зеффо", "-1000": "Древний храм", "-22": "Забытый мир", "-14": "Тайник голокрона Эно Кордовы (Кэл Кестис и BD-1)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Зелёная планета мез и каньонов, где Кэл Кестис встретил дроида BD-1 и нашёл голокрон со списком детей Силы." },
    { id: "pl_nur_fortress_inquisitorius", name: "Подводная крепость Инквизитория (Нур)", sector: "Внешнее Кольцо", coords: "L-19", x: 0.44, z: 2.66, color: 0xef4444,
      control: { "-3956": "Океаническая луна Мустафара", "-1000": "Океаническая луна", "-22": "Необитаемая луна", "-14": "Штаб Инквизиторов (Штурм Кэла Кестиса и Оби-Вана)", "4": "Заброшенная база", "34": "Руины" },
      brief: "Подводная база на океанической луне Мустафара, где Дарт Вейдер едва не убил Кэла Кестиса и Цере Джанду." },
    { id: "pl_koboh_pyloon_saloon", name: "Форпост Бродяг и салун «Пилон» (Кобо)", sector: "Внешнее Кольцо", coords: "S-17", x: 3.16, z: 2.14, color: 0xf59e0b,
      control: { "-3956": "Обсерватория Расцвета Республики", "-1000": "Шахтёрский мир", "-22": "Нейтральный мир", "-14": "Салун Гриза Дритуса и база «Богомола»", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Пограничный посёлок старателей на планете Кобо, ставший новым домом для экипажа «Жалящего богомола»." },
    { id: "pl_jedha_cere_archive", name: "Архив Скрытого Пути (Пустыня Джедхи)", sector: "Среднее Кольцо", coords: "H-10", x: -1.36, z: -0.21, color: 0xfacc15,
      control: { "-3956": "Пустыня Джедхи", "-1000": "Монастырь паломников", "-22": "Пустыня Джедхи", "-14": "База Цере Джанды и Меррин (Гибель Цере от меча Вейдера)", "4": "Кратер взрыва", "34": "Кратер взрыва" },
      brief: "Подземная библиотека в скалах Джедхи, где Цере Джанда вступила в героический поединок с Дартом Вейдером." },
    { id: "pl_tanalorr_temple", name: "Храм Таналорра (За туманностью Бездны)", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.99, z: -0.45, color: 0xc084fc,
      control: { "-3956": "Тайный храм Дагана Геры", "-1000": "Затерянный мир", "-22": "Затерянный мир", "-14": "Убежище Кэла Кестиса, Меррин и Каты", "4": "Скрытый оплот", "34": "Ничего не известно" },
      brief: "Райский мир за смертоносной туманностью, ставший недосягаемым для Империи убежищем Скрытого Пути." },
    { id: "pl_dathomir_gorgara_nest", name: "Болото Жертвоприношений (Датомир)", sector: "Внешнее Кольцо", coords: "O-6", x: 1.14, z: -2.14, color: 0xb91c1c,
      control: { "-3956": "Владения Ночных сестёр", "-1000": "Владения Ночных сестёр", "-22": "Болота Датомира", "-14": "Встреча Кэла Кестиса с ведьмой Меррин и Тароном Маликосом", "4": "Заброшенные топи", "34": "Ничего не известно" },
      brief: "Багровые скалы и туманные болота Датомира, где последняя Ночная сестра Меррин присоединилась к экипажу «Богомола»." },
    { id: "pl_coruscant_senate_chase", name: "Уровень 2046 (Погоня Кэла Кестиса)", sector: "Центральные Миры", coords: "0, 0, 10", x: 0.17, z: -0.12, color: 0x38bdf8,
      control: { "-3956": "Жилой уровень", "-1000": "Промышленный ярус", "-22": "Ярус Корусанта", "-14": "Рейд Кэла Кестиса против сенатора Седжана (9 ДБЯ)", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Неоновые индустриальные уровни Корусанта, где команда Кэла Кестиса похитила секретные имперские архивы." },
    { id: "pl_unknown_rim_58", name: "Сектор Внешняя Дымка / Рубеж-95", sector: "Дикое Пространство", coords: "Z-8", x: 3.99, z: -0.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_59", name: "Сектор Дальний Стык / Хаос-140", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -1.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "starkiller_planet_3d", name: "Планета-оружие База «Старкиллер»", type: "Бывший Илум / Экваториальный суперлазер", articleId: "ship_starkiller_xyston_weapons",
      desc: "Ледяная планета Неизведанных Регионов, переделанная Первым Орденом в супероружие на энергии тёмной квинтэссенции звёзд." },
    { id: "xyston_destroyer_3d", name: "Звёздный разрушитель типа «Ксистон»", type: "Длина: 2,406 м / Аксиальный суперлазер", articleId: "ship_starkiller_xyston_weapons",
      desc: "Корабль Последнего Ордена с багровыми полосами и подбрюшным суперлазером, способным уничтожить планету." },
    { id: "luke_green_saber_3d", name: "Световой меч Люка Скайуокера (Зелёный клинок)", type: "Собран на Татуине по чертежам Оби-Вана", articleId: "arsenal_luke_green_saber",
      desc: "Легендарный меч рыцаря-джедая с ребристым медным эмиттером и ярким изумрудным клинком." }
);

const _v63LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v63LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'starkiller_planet_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const planet = new THREE.Mesh(new THREE.SphereGeometry(1.32, 32, 32), new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.4 }));
        const trench = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.24, 32), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 20), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        core.position.z = 1.15;
        hangarActiveGroup.add(planet, trench, core);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'xyston_destroyer_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.2, 4), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.24);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.28, 2.5), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.85, 14), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        laser.rotation.x = Math.PI / 2;
        laser.position.set(0, -0.24, 0.45);
        hangarActiveGroup.add(hull, stripe, laser);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'luke_green_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.15, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
        hilt.position.y = -0.8;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 18), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.9 }));
        neck.position.y = -0.25;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, neck, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_ahchto_tree_library", name: "Древо-библиотека джедаев (Эч-То)", sector: "Неизведанные Регионы", coords: "F-13", x: -2.34, z: 0.74, color: 0x38bdf8,
      control: { "-3956": "Священное древо Первого Храма", "-1000": "Хранилище древних манускриптов", "-22": "Затерянный мир", "-14": "Затерянный мир", "4": "Изучено Люком Скайуокером", "34": "Удар молнии призрака Йоды (34 ПБЯ)" },
      brief: "Древнее полое дерево на острове Эч-То, где хранились восемь священных текстов Ордена джедаев." },
    { id: "pl_crait_crystal_caves", name: "Кристальные пещеры вульптексов (Крейт)", sector: "Внешнее Кольцо", coords: "N-17", x: 0.92, z: 2.04, color: 0xf43f5e,
      control: { "-3956": "Кристальные туннели", "-1000": "Кристальные туннели", "-22": "Кристальные туннели", "-14": "Тайный выход базы Восстания", "4": "Заброшенные пещеры", "34": "Спасение Сопротивления Рей и кристальными лисами" },
      brief: "Подземные лабиринты красных минералов на Крейте, через которые кристальные лисы вульптексы вывели героев." },
    { id: "pl_hosnian_prime_ruins", name: "Пояс астероидов Хосниан-Прайм", sector: "Центральные Миры", coords: "M-12", x: 0.64, z: 0.78, color: 0xef4444,
      control: { "-3956": "Столичный сектор", "-1000": "Столичный сектор", "-22": "Республика", "-14": "Империя", "4": "Столица Сената Новой Республики", "34": "Уничтожен залпом Базы «Старкиллер» (34 ПБЯ)" },
      brief: "Обломки столичной системы Новой Республики, мгновенно испарённой гиперпространственным лучом Первого Ордена." },
    { id: "pl_takodana_maz_castle", name: "Замок Маз Канаты (Озеро Ниимб, Такодана)", sector: "Среднее Кольцо", coords: "J-16", x: -0.94, z: 1.84, color: 0x22c55e,
      control: { "-3956": "Древняя крепость", "-1000": "Таверна контрабандистов Маз Канаты", "-22": "Нейтральная гавань", "-14": "Нейтральная гавань", "4": "Свободный порт", "34": "Находка меча Скайуокеров Рей (34 ПБЯ)" },
      brief: "Тысячелетний замок на берегу озера Такоданы, в подземелье которого хранился синий световой меч Энакина и Люка." },
    { id: "pl_pasaana_festival", name: "Запретная долина (Пустыня Пасааны)", sector: "Внешнее Кольцо", coords: "S-13", x: 2.74, z: 0.44, color: 0xfbbf24,
      control: { "-3956": "Пустыня аки-аки", "-1000": "Праздник Предков каждые 42 года", "-22": "Нейтральный мир", "-14": "Нейтральный мир", "4": "Убежище Лэндо Калриссиана", "34": "Находка кинжала ситхов Очи (35 ПБЯ)" },
      brief: "Жаркий пустынный мир с зыбучими песками, где Лэндо Калриссиан помог Рей и По Дэмерону найти след Экзегола." },
    { id: "pl_alderaan_bail_palace", name: "Дворец Бэйла и Брехи Органы (Альдераан)", sector: "Центральные Миры", coords: "M-10", x: 0.59, z: -0.28, color: 0x38bdf8,
      control: { "-3956": "Королевский дом", "-1000": "Королевский дом", "-22": "Удочерение юной Леи Органы (19 ДБЯ)", "-14": "Уничтожен в 0 ДБЯ", "4": "Пояс астероидов", "34": "Пояс астероидов" },
      brief: "Белоснежный дворец среди водопадов Альдераана, где выросла будущая лидер Восстания принцесса Лея." },
    { id: "pl_endor_ewok_celebration", name: "Поляна костров эвоков (Лесной Эндор)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.36, z: 1.82, color: 0x4ade80,
      control: { "-3956": "Лес Эндора", "-1000": "Лес Эндора", "-22": "Лес Эндора", "-14": "Лес Эндора", "4": "Явление призраков Энакина, Йоды и Оби-Вана Люку", "34": "Заповедный лес" },
      brief: "Священное место на Эндоре, где Люк Скайуокер кремировал доспехи Дарта Вейдера и увидел светлый дух отца." },
    { id: "pl_exegol_citizen_fleet", name: "Верхняя атмосфера Экзегола (Прибытие флота)", sector: "Неизведанные Регионы", coords: "Скрыто", x: -2.74, z: -1.94, color: 0x38bdf8,
      control: { "-3956": "Небо Экзегола", "-1000": "Небо Экзегола", "-22": "Небо Экзегола", "-14": "Красные молнии", "4": "Красные молнии", "34": "Прибытие 14,000 кораблей с Лэндо и Веджем (35 ПБЯ)" },
      brief: "Точка триумфа свободных народов галактики, когда тысячи кораблей пришли на зов Лэндо Калриссиана." },
    { id: "pl_unknown_rim_60", name: "Сектор Внешняя Дымка / Рубеж-100", sector: "Дикое Пространство", coords: "Z-20", x: 3.99, z: 2.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_61", name: "Сектор Дальний Стык / Хаос-145", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 2.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "harrower_dreadnought_3d", name: "Дредноут ситхов типа «Харроуэр»", type: "Длина: 800 м / Старая Республика", articleId: "arsenal_eta5_harrower_dreadnought",
      desc: "Клиновидный линкор Возрождённой Империи ситхов с раздвоенным носом и внутренними ангарами." },
    { id: "walker_atrt_3d", name: "Лёгкий разведшагоход AT-RT", type: "Высота: 3.2 м / Разведка клонов", articleId: "arsenal_barc_speeder_atrt",
      desc: "Одноместный двуногий шагоход передового дозора Великой армии Республики с носовой лазерной пушкой." },
    { id: "rey_yellow_saber_3d", name: "Световой меч Рей Скайуокер (Золотой клинок)", type: "Собран из боевого посоха на Татуине", articleId: "arsenal_rey_yellow_saber",
      desc: "Уникальный меч с поворотным зубчатым кольцом активации из чёрного металла и ярким золотисто-жёлтым лезвием." }
);

const _v64LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v64LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'harrower_dreadnought_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.9, 4), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.24);
        const noseCut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.85), new THREE.MeshBasicMaterial({ color: 0x050505 }));
        noseCut.position.z = 1.1;
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.12), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        glow.position.z = -1.45;
        hangarActiveGroup.add(hull, noseCut, glow);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'walker_atrt_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.75), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        seat.position.y = 0.45;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.16, 0.55), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
        stripe.position.y = 0.45;
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.25, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        legL.position.set(-0.24, -0.35, 0);
        const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.25, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        legR.position.set(0.24, -0.35, 0);
        hangarActiveGroup.add(seat, stripe, legL, legR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'rey_yellow_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.25, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_mustafar_duel_bank", name: "Река лавы Мустафара (Дуэль братьев)", sector: "Внешнее Кольцо", coords: "L-19", x: 0.34, z: 2.54, color: 0xf97316,
      control: { "-3956": "Лавовая река", "-1000": "Лавовая река", "-22": "Поражение Дарта Вейдера от Оби-Вана (19 ДБЯ)", "-14": "Владения Вейдера", "4": "Владения Вейдера", "34": "Вулканический берег" },
      brief: "Чёрный вулканический склон на берегу раскалённой реки Мустафара, где Оби-Ван произнёс «Ты был мне братом, Энакин!»." },
    { id: "pl_polis_massa_medical", name: "Полис-Масса (Рождение Люка и Леи)", sector: "Внешнее Кольцо", coords: "K-20", x: -0.28, z: 2.84, color: 0x38bdf8,
      control: { "-3956": "Пояс астероидов", "-1000": "Исследовательская колония каллидахинцев", "-22": "Рождение близнецов Скайуокеров и гибель Падме", "-14": "Заброшенный астероид", "4": "Пустой сектор", "34": "Пустой сектор" },
      brief: "Тайный медицинский центр в поясе астероидов, где Падме Амидала родила Люка и Лею и прошептала «В нём ещё есть добро»." },
    { id: "pl_tatooine_twin_suns", name: "Двойной закат Татуу I и Татуу II", sector: "Внешнее Кольцо", coords: "R-16", x: 2.42, z: 1.56, color: 0xfacc15,
      control: { "-3956": "Небо Татуина", "-1000": "Небо Татуина", "-22": "Небо Татуина", "-14": "Взгляд юного Люка на горизонт (0 ДБЯ)", "4": "Небо Татуина", "34": "Финал Саги Скайуокеров (Рей на Татуине)" },
      brief: "Знаменитый горизонт Татуина под лучами двух солнц, с которого началась и на котором завершилась Сага Скайуокеров." },
    { id: "pl_corellia_coronet_city", name: "Коронет-Сити (Столица Кореллии)", sector: "Центральные Миры", coords: "M-11", x: 0.49, z: 0.44, color: 0x60a5fa,
      control: { "-3956": "Столица Кореллии", "-1000": "Коронет-Сити", "-22": "Республика", "-14": "Побег юного Хана Соло от банды Леди Проксимы", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Индустриальная столица Кореллии, где вырос Хан Соло и впервые встретил Ки'ру." },
    { id: "pl_mimban_mud_trenches", name: "Окопы Мимбана (Знакомство Хана и Чубакки)", sector: "Среднее Кольцо", coords: "O-12", x: 1.24, z: 0.54, color: 0x78350f,
      control: { "-3956": "Болотный мир", "-1000": "Шахты Мимбана", "-22": "Бои 224-й дивизии клонов", "-14": "Побег Хана Соло и Чубакки (10 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Непролазный грязный мир вечных дождей, в подземной яме которого Хан Соло впервые заговорил на языке вуки с Чубаккой." },
    { id: "pl_vandor_fort_ypso", name: "Форт Ипсо (Ледяные пики Вандора)", sector: "Среднее Кольцо", coords: "J-7", x: -0.74, z: -1.24, color: 0xbae6fd,
      control: { "-3956": "Заснеженные горы", "-1000": "Заснеженные горы", "-22": "Заснеженные горы", "-14": "Ограбление поездов «Конвейекс» и первая игра в сабакк", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Горный трактир на ледяном Вандоре, где Хан Соло впервые сыграл в сабакк с Лэндо Калриссианом." },
    { id: "pl_kashyyyk_life_day_tree", name: "Древо Жизни (Святыня Дня Жизни, Кашиик)", sector: "Среднее Кольцо", coords: "P-9", x: 1.46, z: -0.74, color: 0x4ade80,
      control: { "-3956": "Священное древо вуки", "-1000": "Праздник Дня Жизни", "-22": "Праздник Дня Жизни", "-14": "Тайный праздник семьи Чубакки", "4": "Праздник свободы Кашиика", "34": "Праздник Дня Жизни" },
      brief: "Древнее дерево в глубине лесов Кашиика, у которого вуки отмечают главный праздник гармонии и семьи — День Жизни." },
    { id: "pl_coruscant_jedi_beacon", name: "Высший шпиль Храма Джедаев (Зал Совета)", sector: "Центральные Миры", coords: "0, 0, 11", x: 0.01, z: 0.01, color: 0x38bdf8,
      control: { "-3956": "Зал Высшего совета", "-1000": "Зал Высшего совета", "-22": "Двенадцать кресел магистров Ордена", "-14": "Тронный зал Императора", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Панорамный круглый зал на вершине главной башни Храма, откуда магистры Ордена веками наблюдали за Корусантом." },
    { id:"pl_unknown_rim_62", name: "Сектор Внешняя Дымка / Рубеж-110", sector: "Дикое Пространство", coords: "Z-21", x: 3.99, z: 2.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_63", name: "Сектор Дальний Стык / Хаос-150", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -2.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "tantive4_cr90_3d", name: "Кореллианский корвет CR90 «Тантив IV»", type: "Длина: 150 м / Дипломатический корабль Леи", articleId: "ship_tantive4_juggernaut",
      desc: "Знаменитый бело-красный блокадный прорыватель с молотообразным носом и блоком из 11 мощных ионных турбин." },
    { id: "juggernaut_a6_3d", name: "Колёсный танк HAVw A6 «Джаггернаут»", type: "10 титановых колёс / Битва за Кашиик", articleId: "ship_tantive4_juggernaut",
      desc: "Исполинский десятиколёсный бронетранспортёр Республики с двумя командными рубками на обоих концах корпуса." },
    { id: "training_remote_3d", name: "Тренировочный дроид-шар Marksman-H", type: "Учебный дроид Ордена джедаев", articleId: "char_kelleran_beq_grogu",
      desc: "Парящий сферический дроид, на котором Оби-Ван Кеноби обучал Люка Скайуокера отражать выстрелы вслепую на борту «Сокола»." }
);

const _v65LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v65LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'tantive4_cr90_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        spine.rotation.x = Math.PI / 2;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.55), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        head.position.z = 1.15;
        const engines = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.45), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        engines.position.z = -1.1;
        hangarActiveGroup.add(spine, head, engines);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'juggernaut_a6_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 2.3), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.5 }));
        hull.position.y = 0.25;
        hangarActiveGroup.add(hull);
        [-0.85, -0.42, 0, 0.42, 0.85].forEach(wz => {
            const wL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
            wL.rotation.z = Math.PI / 2;
            wL.position.set(-0.52, -0.25, wz);
            const wR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
            wR.rotation.z = Math.PI / 2;
            wR.position.set(0.52, -0.25, wz);
            hangarActiveGroup.add(wL, wR);
        });
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'training_remote_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.75, 28, 28), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 }));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.03, 12, 32), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        emitter.position.set(0.55, 0.25, 0.45);
        hangarActiveGroup.add(ball, ring, emitter);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_tatooine_orbit_tantive", name: "Орбита Татуина (Абордаж «Тантива IV»)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.39, z: 1.39, color: 0xef4444,
      control: { "-3956": "Орбита Татуина", "-1000": "Орбита Татуина", "-22": "Орбита Татуина", "-14": "Захват Леи Органы Дартом Вейдером (0 ДБЯ)", "4": "Чистая орбита", "34": "Чистая орбита" },
      brief: "Точка в космосе над Татуином, где звёздный разрушитель «Опустошитель» перехватил корвет принцессы Леи." },
    { id: "pl_scarif_shield_gate", name: "Врата планетарного щита (Орбита Скарифа)", sector: "Внешнее Кольцо", coords: "S-15", x: 2.86, z: 1.34, color: 0x38bdf8,
      control: { "-3956": "Орбита Скарифа", "-1000": "Орбита Скарифа", "-22": "Орбита Скарифа", "-14": "Прорыв флота адмирала Раддуса (0 ДБЯ)", "4": "Пояс обломков", "34": "Пояс обломков" },
      brief: "Огромная орбитальная станция-шлюз, разрушенная тараном двух имперских разрушителей в Битве при Скарифе." },
    { id: "pl_coruscant_night_chase", name: "Платформа 5127 (Побег Келлерана Бека и Грогу)", sector: "Центральные Миры", coords: "0, 0, 12", x: -0.09, z: 0.05, color: 0x34d399,
      control: { "-3956": "Посадочная площадка", "-1000": "Посадочная площадка", "-22": "Спасение Грогу на крейсере Набу (19 ДБЯ)", "-14": "Имперский пост", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Посадочная платформа на Корусанте, откуда мастер Келлерэн Бек увёз малыша Грогу на звездолёте королевской гвардии Набу." },
    { id: "pl_bespin_tibanna_platforms", name: "Платформа 327 (Посадочная площадка Беспина)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.44, z: 2.18, color: 0xf472b6,
      control: { "-3956": "Облака Беспина", "-1000": "Облачный город", "-22": "Облачный город", "-14": "Прибытие «Тысячелетнего сокола» и «Раба I»", "4": "Свободный порт", "34": "Свободный порт" },
      brief: "Окружённая розовыми облаками посадочная площадка, где Лэндо Калриссиан встретил Хана Соло." },
    { id: "pl_kashyyyk_beach_fort", name: "Укреплённая дамба Качирхо (Кашиик)", sector: "Среднее Кольцо", coords: "P-9", x: 1.54, z: -0.66, color: 0x22c55e,
      control: { "-3956": "Побережье Кашиика", "-1000": "Побережье Кашиика", "-22": "Боевые позиции танков «Джаггернаут» и вуки", "-14": "Имперский периметр", "4": "Свободный берег", "34": "Свободный берег" },
      brief: "Песчаная линия обороны вуки и 41-го элитного корпуса коммандера Гри против десанта КНС." },
    { id: "pl_alderaan_mountain_lake", name: "Озеро Аппалис (Заповедник Альдераана)", sector: "Центральные Миры", coords: "M-10", x: 0.47, z: -0.34, color: 0x60a5fa,
      control: { "-3956": "Природный парк", "-1000": "Природный парк", "-22": "Любимое место прогулок юной Леи", "-14": "Уничтожен в 0 ДБЯ", "4": "Пояс астероидов", "34": "Пояс астероидов" },
      brief: "Живописное горное озеро среди заснеженных вершин Альдераана." },
    { id: "pl_naboo_gungan_sacred_lake", name: "Озеро Паонга (Глубины Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.02, z: 1.64, color: 0x06b6d4,
      control: { "-3956": "Владения гунганов", "-1000": "Владения гунганов", "-22": "Союзный мир Республики", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Бездонное озеро, скрывающее хрустальные купола подводной столицы Ото-Гунга." },
    { id: "pl_coruscant_jedi_archives_hall", name: "Главный зал Архивов Джедаев (Корусант)", sector: "Центральные Миры", coords: "0, 0, 13", x: 0.03, z: -0.04, color: 0x38bdf8,
      control: { "-3956": "Библиотека Ордена", "-1000": "Архивы Джокасты Ню", "-22": "Расследование Оби-Вана об исчезнувшем Камино", "-14": "Имперский архив", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Величественный зал бронзовых бюстов Потерянных Двадцати и бесконечных стеллажей голокронов." },
    { id: "pl_unknown_rim_64", name: "Сектор Внешняя Дымка / Рубеж-115", sector: "Дикое Пространство", coords: "Z-13", x: 3.99, z: 0.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_65", name: "Сектор Дальний Стык / Хаос-155", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 1.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "hammerhead_corvette_3d", name: "Корвет типа «Молотоглав» («Светоч»)", type: "Таранный форштевень / Битва при Скарифе", articleId: "ship_hammerhead_vulture",
      desc: "Усиленный кореллианский корвет с вертикальным носовым тараном, протаранивший звёздный разрушитель над Скарифом." },
    { id: "vulture_droid_3d", name: "Дроид-истребитель «Стервятник» (КНС)", type: "Трансформер / Ксиор Сай", articleId: "ship_hammerhead_vulture",
      desc: "Беспилотный перехватчик Конфедерации, складывающий крылья в четыре опоры для ходьбы по корпусам кораблей." },
    { id: "droid_bb8_3d", name: "Сферический астромеханик BB-8 (Сопротивление)", type: "Пилот: По Дэмерон / Магнитная башня", articleId: "char_poe_dameron_bb8",
      desc: "Оранжево-белый сферический дроид Сопротивления, доставивший фрагмент карты пути к Люку Скайуокеру." }
);

const _v66LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v66LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'hammerhead_corvette_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 2.0), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 0.42), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
        head.position.z = 1.05;
        hangarActiveGroup.add(body, head);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'vulture_droid_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const center = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 1.45), new THREE.MeshStandardMaterial({ color: 0x475569 }));
        const wL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 1.35), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
        wL.position.x = -0.68;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 1.35), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
        wR.position.x = 0.68;
        hangarActiveGroup.add(center, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'droid_bb8_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.78, 28, 28), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 12, 32), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        head.position.y = 0.76;
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
        lens.position.set(0, 0.92, 0.34);
        hangarActiveGroup.add(sphere, stripe, head, lens);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_scarif_citadel_tower", name: "Башня Цитадели Скарифа (Хранилище чертежей)", sector: "Внешнее Кольцо", coords: "S-15", x: 2.81, z: 1.29, color: 0x06b6d4,
      control: { "-3956": "Тропический архипелаг", "-1000": "Тропический архипелаг", "-22": "Необитаемые острова", "-14": "Подвиг Джин Эрсо и Кассиана Андора (0 ДБЯ)", "4": "Выжженный атолл", "34": "Затопленные руины" },
      brief: "Укреплённая башня данных на Скарифе, откуда отряд «Изгой-один» передал чертежи «Звезды Смерти» на орбиту." },
    { id: "pl_eadu_kyber_refinery", name: "Иду (Секретная лаборатория Галена Эрсо)", sector: "Внешнее Кольцо", coords: "H-6", x: -1.44, z: -1.64, color: 0x475569,
      control: { "-3956": "Штормовой мир", "-1000": "Штормовой мир", "-22": "Нейтральный мир", "-14": "Имперский центр очистки кайбер-кристаллов (0 ДБЯ)", "4": "Заброшенный комплекс", "34": "Ничего не известно" },
      brief: "Вечно дождливая каменистая планета, где Гален Эрсо встроил смертельную уязвимость в реактор «Звезды Смерти»." },
    { id: "pl_wobani_labor_camp", name: "Вобани (Имперский исправительный лагерь)", sector: "Среднее Кольцо", coords: "O-10", x: 1.29, z: -0.34, color: 0x64748b,
      control: { "-3956": "Промышленный мир", "-1000": "Нейтральный мир", "-22": "Республика", "-14": "Освобождение Джин Эрсо повстанцами (0 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Угрюмая планета-тюрьма, откуда разведка Альянса спасла Джин Эрсо для поисков Со Герреры." },
    { id: "pl_kamino_tipoca_bridge", name: "Центральный мостик Тайпока-Сити (Камино)", sector: "Дикое Пространство", coords: "S-15", x: 3.17, z: 1.34, color: 0x38bdf8,
      control: { "-3956": "Океан Камино", "-1000": "Столица клонирования", "-22": "Лама Су и Нала Се", "-14": "Эвакуация Омеги и Бракованной партии", "4": "Затопленные руины", "34": "Затопленные руины" },
      brief: "Белоснежные коридоры столицы Камино, где выросла клон-девочка Омега." },
    { id: "pl_pabu_island_refuge", name: "Пабу (Островной рай Бракованной партии)", sector: "Внешнее Кольцо", coords: "S-14", x: 2.94, z: 0.94, color: 0x34d399,
      control: { "-3956": "Океанический мир", "-1000": "Океанический мир", "-22": "Нейтральный мир", "-14": "Убежище Хантера, Эхо, Теха, Рекера и Омеги", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Солнечный островной город на скале посреди океана, ставший мирным домом для Бракованной партии и Омеги." },
    { id: "pl_tantiss_mount_weyland", name: "Гора Тантисс (Секретная база проекта «Некромант»)", sector: "Внешнее Кольцо", coords: "N-7", x: 1.04, z: -1.44, color: 0xef4444,
      control: { "-3956": "Лесная планета Вейланд", "-1000": "Дикий мир", "-22": "Секретное хранилище Палпатина", "-14": "Лаборатория доктора Хемлока (Побег Омеги)", "4": "Заброшенная база", "34": "Ничего не известно" },
      brief: "Скрытая внутри горы Вейланда сверхсекретная лаборатория клонирования Галактической Империи." },
    { id: "pl_jakku_tuanul_village", name: "Деревня Туанул (Встреча По Дэмерона и Лора Сан Текки)", sector: "Внутреннее Кольцо", coords: "I-13", x: -1.06, z: 0.94, color: 0xfbbf24,
      control: { "-3956": "Пустыня Джакку", "-1000": "Поселение Церкви Силы", "-22": "Поселение Джакку", "-14": "Поселение Джакку", "4": "Поселение Джакку", "34": "Рейд Кайло Рена и поимка По Дэмерона (34 ПБЯ)" },
      brief: "Поселение в пустыне Джакку, где исследователь Лор Сан Текка передал По Дэмерону карту пути к Люку." },
    { id: "pl_coruscant_senate_rotunda", name: "Арена Сената (Дуэль Йоды и Дарта Сидиуса)", sector: "Центральные Миры", coords: "0, 0, 14", x: -0.02, z: 0.04, color: 0xa855f7,
      control: { "-3956": "Зал Сената", "-1000": "Зал Сената", "-22": "Схватка Гранд-мастера Йоды и Императора (19 ДБЯ)", "-14": "Зал Имперского Сената", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Центральная трибуна Галактического Сената, где Йода и Дарт Сидиус сражались на парящих платформах." },
    { id: "pl_unknown_rim_66", name: "Сектор Внешняя Дымка / Рубеж-120", sector: "Дикое Пространство", coords: "Z-9", x: 3.99, z: -0.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_67", name: "Сектор Дальний Стык / Хаос-160", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 1.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "walker_atm6_3d", name: "Штурмовой шагоход AT-M6 («Горилла»)", type: "Высота: 36.2 м / Первый Орден (Битва при Крейте)", articleId: "arsenal_atm6_tiedefender",
      desc: "Исполинский четвероногий шагоход с усиленными передними «костяшками» и спинной мегакалиберной пушкой." },
    { id: "tie_defender_3d", name: "Элитный перехватчик TIE/d «Защитник»", type: "Гипердвигатель + щиты / Проект Трауна", articleId: "arsenal_atm6_tiedefender",
      desc: "Революционный трёхкрылый истребитель Империи с дефлекторными щитами и шестью лазерными и ионными пушками." },
    { id: "inquisitor_saber_3d", name: "Вращающийся световой меч Инквизитория", type: "Кольцевая гарда / Двойной багровый клинок", articleId: "char_grand_inquisitor_blade",
      desc: "Фирменное оружие охотников на джедаев с кольцевым рельсом, позволяющим лезвиям вращаться как циркулярная пила." }
);

const _v67LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v67LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'walker_atm6_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 2.2), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 }));
        body.position.y = 0.55;
        const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.85, 14), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        cannon.rotation.x = Math.PI / 2;
        cannon.position.set(0, 1.15, 0.25);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.72), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        head.position.set(0, 0.45, 1.45);
        hangarActiveGroup.add(body, cannon, head);
        [[-0.48, 0.75], [0.48, 0.75], [-0.45, -0.75], [0.45, -0.75]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.55, 12), new THREE.MeshStandardMaterial({ color: 0x475569 }));
            leg.position.set(lx, -0.55, lz);
            hangarActiveGroup.add(leg);
        });
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tie_defender_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75 }));
        for (let i = 0; i < 3; i++) {
            const ang = (i * Math.PI * 2) / 3;
            const arm = new THREE.Group();
            const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.12), new THREE.MeshStandardMaterial({ color: 0x64748b }));
            strut.position.y = 0.55;
            const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.06, 1.35), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
            wing.position.y = 1.02;
            arm.add(strut, wing);
            arm.rotation.z = ang;
            hangarActiveGroup.add(arm);
        }
        hangarActiveGroup.add(pod);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'inquisitor_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 20), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 }));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 12, 32), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b1.position.y = 1.45;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b2.position.y = -1.45;
        hangarActiveGroup.add(hilt, ring, b1, b2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_lothal_tie_factory", name: "Имперский завод TIE Defender (Лотал)", sector: "Внешнее Кольцо", coords: "U-7", x: 3.07, z: -1.54, color: 0xf97316,
      control: { "-3956": "Степи Лотала", "-1000": "Степи Лотала", "-22": "Республика", "-14": "Секретная верфь проекта Трауна (Диверсия Кэнана и Геры)", "4": "Разрушенный завод", "34": "Свободный мир" },
      brief: "Сверхсекретный топливно-сборочный комплекс на Лотале, уничтоженный ценой самопожертвования Кэнана Джарруса." },
    { id: "pl_crait_salt_plains", name: "Соляная равнина (Атака шагоходов AT-M6)", sector: "Внешнее Кольцо", coords: "N-17", x: 1.02, z: 1.94, color: 0xf43f5e,
      control: { "-3956": "Соляная пустыня", "-1000": "Соляная пустыня", "-22": "Соляная пустыня", "-14": "Полигон Альянса", "4": "Пустошь", "34": "Прорыв шагоходов Кайло Рена и таран Финна" },
      brief: "Белоснежная пустыня с алыми следами из-под лыж спидеров V-4X-D, где Люк Скайуокер вышел один против армии Первого Ордена." },
    { id: "pl_peridea_great_mothers_roof", name: "Вершина башни Великих Матерей (Перидея)", sector: "Дикое Пространство", coords: "Другая галактика", x: 3.81, z: -2.81, color: 0xc084fc,
      control: { "-3956": "Святилище датомирианцев", "-1000": "Древний храм", "-22": "Руины", "-14": "Цитадель", "4": "Поединок Асоки Тано и Морган Элсбет с мечом Талзин", "34": "Изгнание Асоки и Сабин" },
      brief: "Каменная площадка на вершине цитадели Перидеи, откуда отбыл крейсер Трауна «Химера»." },
    { id: "pl_kamino_tipoca_sink", name: "Дно океана Тайпока-Сити (Гибель лабораторий)", sector: "Дикое Пространство", coords: "S-15", x: 3.21, z: 1.26, color: 0x0ea5e9,
      control: { "-3956": "Океан Камино", "-1000": "Океан Камино", "-22": "Сваи Тайпока-Сити", "-14": "Затопленные купола после бомбардировки Империи (19 ДБЯ)", "4": "Подводные руины", "34": "Подводные руины" },
      brief: "Погрузившиеся в пучину океана разрушенные купола столицы клонирования Камино." },
    { id: "pl_serenno_tomb_ruins", name: "Кратер Дворца Дуку (Серенно)", sector: "Внешнее Кольцо", coords: "P-5", x: 1.52, z: -2.34, color: 0x64748b,
      control: { "-3956": "Горы Серенно", "-1000": "Горы Серенно", "-22": "Дворец графа Дуку", "-14": "Разрушен орбитальным огнём венаторов (19 ДБЯ)", "4": "Руины", "34": "Ничего не известно" },
      brief: "Разрушенная крепость графа Дуку, где Отряд клонов 99 едва не погиб при захвате военной казны Сепаратистов." },
    { id: "pl_coruscant_inquisitor_hall", name: "Зал посвящения Инквизитория (Корусант)", sector: "Центральные Миры", coords: "0, 0, 15", x: -0.06, z: -0.06, color: 0xdc2626,
      control: { "-3956": "Квартал Корусанта", "-1000": "Квартал Корусанта", "-22": "Имперский штаб", "-14": "Цитадель Гранд-инквизитора (19 ДБЯ)", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Мрачный тренировочный комплекс на Корусанте, где Дарт Вейдер обучал бывших джедаев искусству охоты на своих братьев." },
    { id: "pl_mandalore_forge_throne", name: "Тронный зал Сандари (Купол Мандалора)", sector: "Внешнее Кольцо", coords: "O-7", x: 1.35, z: -1.76, color: 0xf59e0b,
      control: { "-3956": "Тронный зал Мандалора", "-1000": "Тронный зал", "-22": "Сатин Крайз → Пре Визсла → Дарт Мол", "-14": "Разрушен Империей", "4": "Руины купола", "34": "Новый дворец" },
      brief: "Витражный тронный зал столицы Мандалора, где Дарт Мол победил Пре Визслу и завоевал Тёмный меч." },
    { id: "pl_tatooine_cantina_chalmun", name: "Кантина Чалмуна (Мос-Эйсли, Татуин)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.49, z: 1.45, color: 0xfbbf24,
      control: { "-3956": "Космопорт", "-1000": "Таверна контрабандистов", "-22": "Таверна Мос-Эйсли", "-14": "Встреча Люка, Оби-Вана, Хана Соло и Чубакки (0 ДБЯ)", "4": "Свободная кантина", "34": "Свободная кантина" },
      brief: "Знаменитая кантина с музыкой группы Фигрина Д'ана, где «Хан стрелял первым» в наёмника Гридо." },
    { id: "pl_unknown_rim_68", name: "Сектор Внешняя Дымка / Рубеж-125", sector: "Дикое Пространство", coords: "Z-7", x: 3.99, z: -1.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_69", name: "Сектор Дальний Стык / Хаос-165", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 2.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "marauder_omicron_3d", name: "Шаттл «Мародёр» (Омикрон-класс Отряда 99)", type: "Складные крылья / Корабль Бракованной партии", articleId: "ship_marauder_amban_rifle",
      desc: "Чёрно-серый десантно-штурмовой шаттл с вытянутым спинным килем и двумя боковыми крыльями, ставший домом Отряда 99 и Омеги." },
    { id: "crait_skispeeder_3d", name: "Лыжный спидер V-4X-D (Битва при Крейте)", type: "Балансирная лыжа / Сопротивление", articleId: "ship_marauder_amban_rifle",
      desc: "Лёгкий штурмовой спидер с одной выдвижной лыжей-стабилизатором, поднимающей за собой шлейф красной пыли Крейта." },
    { id: "amban_pulse_rifle_3d", name: "Импульсная винтовка Амбан (Оружие Дина Джарина)", type: "Дезинтегратор + электрошок / Мандалор", articleId: "ship_marauder_amban_rifle",
      desc: "Двузубая снайперская винтовка мандалорца, способная испарять цель одним выстрелом или парализовать её электрическим разрядом." }
);

const _v68LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v68LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'marauder_omicron_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 1.85), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
        const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 1.15), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        topFin.position.set(0, 0.75, -0.2);
        const wL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.85), new THREE.MeshStandardMaterial({ color: 0x475569 }));
        wL.rotation.z = 0.45;
        wL.position.set(-0.68, -0.25, -0.15);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.85), new THREE.MeshStandardMaterial({ color: 0x475569 }));
        wR.rotation.z = -0.45;
        wR.position.set(0.68, -0.25, -0.15);
        hangarActiveGroup.add(body, topFin, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'crait_skispeeder_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.55), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.15, 14), new THREE.MeshStandardMaterial({ color: 0x475569 }));
        pod.rotation.x = Math.PI / 2;
        pod.position.x = -0.55;
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.18), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        strut.position.set(0.65, -0.35, 0);
        hangarActiveGroup.add(wing, pod, strut);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'amban_pulse_rifle_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.85), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 }));
        stock.position.z = -0.75;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.65, 14), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = 0.35;
        const prong1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.45), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        prong1.position.set(0, 0.06, 1.25);
        const prong2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.45), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        prong2.position.set(0, -0.06, 1.25);
        hangarActiveGroup.add(stock, barrel, prong1, prong2);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_eriadu_tarkin_citadel", name: "Каррионское плато (Эриаду)", sector: "Внешнее Кольцо", coords: "M-18", x: 0.62, z: 2.34, color: 0x64748b,
      control: { "-3956": "Дикие леса Эриаду", "-1000": "Охотничьи угодья дома Таркинов", "-22": "Республика", "-14": "Погибель Теха при диверсии Отряда 99", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Суровое высокогорное плато на Эриаду, где закалялся юный Уилхафф Таркин и погиб клон-инженер Тех." },
    { id: "pl_bracca_ion_engine", name: "Сектор разборки двигателя «Венатора» (Бракка)", sector: "Среднее Кольцо", coords: "O-14", x: 1.34, z: 1.24, color: 0xf97316,
      control: { "-3956": "Болота Бракки", "-1000": "Гильдия утилизаторов", "-22": "Республика", "-14": "Секретный склад оружия Бракованной партии и Рекса", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Огромное сопло списанного республиканского крейсера на Бракке, где Отряд 99 удалил свои чипы-ингибиторы." },
    { id: "pl_naboo_royal_palace", name: "Королевский дворец Тида (Тронный зал Амидалы)", sector: "Среднее Кольцо", coords: "O-17", x: 1.11, z: 1.54, color: 0x34d399,
      control: { "-3956": "Дворец Набу", "-1000": "Королевский дворец", "-22": "Королева Падме Амидала (Пленение Нута Ганрея)", "-14": "Резиденция моффа Панаки", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Величественный дворец с зелёными куполами над водопадами Тида, освобождённый Падме Амидалой в 32 ДБЯ." },
    { id: "pl_geonosis_petranaki_gate", name: "Южные ворота Арены Петранаки (Джеонозис)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.65, z: 1.74, color: 0xd97706,
      control: { "-3956": "Улей Джеонозиса", "-1000": "Арена казней", "-22": "Первое появление Энакина, Оби-Вана и Падме вместе на арене", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Массивные каменные врата арены, откуда выходили монстры рик, аклей и нексу против героев Республики." },
    { id: "pl_dagobah_yoda_cave_mirror", name: "Зеркало Тёмной стороны (Грот Дагобы)", sector: "Внешнее Кольцо", coords: "M-19", x: 0.77, z: 2.44, color: 0x22c55e,
      control: { "-3956": "Аномалия Силы", "-1000": "Локус Тёмной стороны", "-22": "Испытание Йоды на пути к бессмертию в Силе", "-14": "Болота Дагобы", "4": "Урок Люка Скайуокера", "34": "Заповедный мир" },
      brief: "Сырой подземный грот на Дагобе, показавший Гранд-мастеру Йоде путь к победе над собственным внутренним страхом." },
    { id: "pl_coruscant_jedi_library", name: "Зал Голокронов (Храм Джедаев, Корусант)", sector: "Центральные Миры", coords: "0, 0, 16", x: 0.06, z: -0.02, color: 0x38bdf8,
      control: { "-3956": "Хранилище Ордена", "-1000": "Запретная секция архивов", "-22": "Похищение голокрона Кэдом Бэйном (21 ДБЯ)", "-14": "Разграблен Инквизиторием", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Охраняемый лазерными полями зал Храма, куда проник наёмник Кэд Бэйн по заказу Дарта Сидиуса." },
    { id: "pl_mandalore_beskar_forge", name: "Тайная кузница Оружейницы (Неварро)", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.04, z: 1.44, color: 0xf59e0b,
      control: { "-3956": "Подземелья Неварро", "-1000": "Подземелья Неварро", "-22": "Туннели", "-14": "Убежище племени мандалорцев", "4": "Выковка бескаровой кирасы и печатки Клана Двух", "34": "Мемориал Неварро" },
      brief: "Подземная кузница в катакомбах Неварро, где Оружейница выковала знаменитую блестящую броню Дина Джарина." },
    { id: "pl_endor_bright_tree_hut", name: "Совет вождя Чирпы (Деревня эвоков, Эндор)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.44, z: 1.86, color: 0x4ade80,
      control: { "-3956": "Племя Светлого Древа", "-1000": "Племя Светлого Древа", "-22": "Племя Светлого Древа", "-14": "Племя Светлого Древа", "4": "Принятие C-3PO как золотого божества (4 ПБЯ)", "34": "Заповедный лес" },
      brief: "Главная хижина племени эвоков, где C-3PO пересказал жителям леса всю историю битвы против Империи." },
    { id: "pl_unknown_rim_70", name: "Сектор Внешняя Дымка / Рубеж-130", sector: "Дикое Пространство", coords: "Z-22", x: 3.99, z: 2.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_71", name: "Сектор Дальний Стык / Хаос-170", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -2.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "profundity_mc75_3d", name: "Звёздный крейсер MC75 «Профандити»", type: "Флагман адмирала Раддуса / Битва при Скарифе", articleId: "ship_profundity_occupier_tank",
      desc: "Переоборудованная подводная башня-город Мон-Калы с вертикальным командным килем, принявшая чертежи «Звезды Смерти»." },
    { id: "occupier_tx225_3d", name: "Штурмовой танк TX-225A «Оккупант»", type: "Гусеничный ход / Гарнизон Джедхи", articleId: "ship_profundity_occupier_tank",
      desc: "Низкопрофильный имперский городской танк для перевозки контейнеров с кайбер-кристаллами по узким улицам." },
    { id: "magnaguard_staff_3d", name: "Электропосох Магнастража IG-100", type: "Фриковый сплав / Фиолетовая плазма", articleId: "arsenal_magnaguard_staff",
      desc: "Смертоносное двуручное оружие телохранителей генерала Гривуса, способное выдерживать удары светового меча." }
);

const _v69LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v69LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'profundity_mc75_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.6, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
        hull.rotation.x = Math.PI / 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.55), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        fin.position.set(0, -0.35, 0.35);
        hangarActiveGroup.add(hull, fin);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'occupier_tx225_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 1.95), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 }));
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.35, 0.95), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        cargo.position.set(0, 0.32, -0.35);
        hangarActiveGroup.add(body, cargo);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'magnaguard_staff_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 16), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9 }));
        const tip1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
        tip1.position.y = 1.45;
        const tip2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
        tip2.position.y = -1.45;
        hangarActiveGroup.add(shaft, tip1, tip2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_scarif_orbit_profundity", name: "Орбита Скарифа (Гибель «Профандити»)", sector: "Внешнее Кольцо", coords: "S-15", x: 2.89, z: 1.38, color: 0x38bdf8,
      control: { "-3956": "Орбита Скарифа", "-1000": "Орбита Скарифа", "-22": "Орбита Скарифа", "-14": "Прибытие «Опустошителя» Дарта Вейдера (0 ДБЯ)", "4": "Пояс обломков", "34": "Пояс обломков" },
      brief: "Точка выхода из гиперпространства флагмана Дарта Вейдера в финале «Изгоя-один», отрезавшего отступление флоту Альянса." },
    { id: "pl_jedha_streets_ambush", name: "Торговый квартал Джедхи (Засада Со Герреры)", sector: "Среднее Кольцо", coords: "H-10", x: -1.39, z: -0.25, color: 0xf97316,
      control: { "-3956": "Улицы Священного города", "-1000": "Паломнический рынок", "-22": "Улицы Джедхи", "-14": "Нападение партизан на танк TX-225A (0 ДБЯ)", "4": "Кратер взрыва", "34": "Кратер взрыва" },
      brief: "Узкие каменные улочки Джедхи, где Джин Эрсо и Кассиан Андор впервые встретили Чиррута Имве и Бейза Мальбуса." },
    { id: "pl_lahmu_farmstead", name: "Ламу (Чёрные пески фермы Эрсо)", sector: "Внешнее Кольцо", coords: "H-6", x: -1.49, z: -1.72, color: 0x334155,
      control: { "-3956": "Вулканический мир", "-1000": "Необитаемый мир", "-22": "Необитаемый мир", "-14": "Убежище Галена и Лиры Эрсо (13 ДБЯ)", "4": "Заброшенная ферма", "34": "Ничего не известно" },
      brief: "Планета с чёрными песками и зелёными холмами, где директор Кренник нашёл скрывавшуюся семью Эрсо." },
    { id: "pl_ring_of_kafrene", name: "Кольцо Кафрены (Астероидный торговый пост)", sector: "Внутреннее Кольцо", coords: "L-14", x: 0.14, z: 1.09, color: 0x94a3b8,
      control: { "-3956": "Пояс астероидов", "-1000": "Шахтёрская колония", "-22": "Торговый пост", "-14": "Первое упоминание «Звезды Смерти» Кассиану Андору", "4": "Свободный порт", "34": "Ничего не известно" },
      brief: "Шумный город-станция, врезанный между двумя астероидами, где разведчик Тивик предупредил Кассиана о супероружии." },
    { id: "pl_yavin4_war_room", name: "Военный штаб Великого Храма (Явин-4)", sector: "Внешнее Кольцо", coords: "P-6", x: 1.85, z: -2.06, color: 0x22c55e,
      control: { "-3956": "Зал пирамиды", "-1000": "Заросший зал", "-22": "Руины", "-14": "Заседание Совета Альянса (Мон Мотма, Бэйл Органа, Джин Эрсо)", "4": "Зал Академии Люка", "34": "Свободный мир" },
      brief: "Стратегический зал с голографическим столом внутри пирамиды Явина-4, где отряд «Изгой-один» решился на вылет без приказа." },
    { id: "pl_ferrix_rikk_yard", name: "Феррикс (Колокольная башня и свалка кораблей)", sector: "Внешнее Кольцо", coords: "M-6", x: 0.69, z: -1.89, color: 0xd97706,
      control: { "-3956": "Гильдия утилизаторов", "-1000": "Город металлургов", "-22": "Нейтральный мир", "-14": "Восстание на похоронах Маарвы Андор (5 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Индустриальный город из красного кирпича, где похоронный марш Маарвы Андор перерос в открытый бунт против Империи." },
    { id: "pl_aldhani_dam_eye", name: "Альдани (Око Альдани и Имперское хранилище)", sector: "Внешнее Кольцо", coords: "N-6", x: 0.94, z: -1.94, color: 0x38bdf8,
      control: { "-3956": "Священные долины дхани", "-1000": "Священные долины", "-22": "Нейтральный мир", "-14": "Дерзкое ограбление имперской казны отрядом Андора", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Горный мир, раз в три года озаряемый ослепительным метеоритным дождём «Око Альдани», под прикрытием которого повстанцы вывезли 80 миллионов кредитов." },
    { id: "pl_narkina5_prison", name: "Наркина-5 (Океаническая тюрьма Империи)", sector: "Внешнее Кольцо", coords: "Q-5", x: 1.94, z: -2.29, color: 0xe0f2fe,
      control: { "-3956": "Океанический мир", "-1000": "Океанический мир", "-22": "Необитаемый мир", "-14": "Бунт и побег Кино Лоя и Кассиана Андора («Один выход!»)", "4": "Заброшенный комплекс", "34": "Ничего не известно" },
      brief: "Стерильная тюрьма-фабрика на сваях посреди океана, где заключённые собирали детали для «Звезды Смерти»." },
    { id: "pl_ghorman_plaza", name: "Горман (Площадь Палмо и Ткацкие гильдии)", sector: "Колонии", coords: "L-13", x: 0.28, z: 0.92, color: 0xef4444,
      control: { "-3956": "Мир шёлка", "-1000": "Богатый мир Колоний", "-22": "Республика", "-14": "Горманская резня и зарождение Альянса повстанцев", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Мирный и процветающий мир ткачей, трагедия на площади которого побудила сенатора Мон Мотму открыто объявить войну Императору." },
    { id: "pl_unknown_rim_72", name: "Сектор Внешняя Дымка / Рубеж-140", sector: "Дикое Пространство", coords: "Z-23", x: 3.99, z: 3.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_73", name: "Сектор Дальний Стык / Хаос-175", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -2.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_74", name: "Сектор Крайний Предел / Окраина-145", sector: "Дикое Пространство", coords: "Z-1", x: 3.99, z: -2.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_75", name: "Сектор Тёмная Вуаль / Хаос-180", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 2.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_76", name: "Сектор Пустота Края / Рубеж-150", sector: "Дикое Пространство", coords: "Z-12", x: 3.99, z: 0.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_77", name: "Сектор Тихий Горизонт / Хаос-185", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -0.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "uwing_ut60d_3d", name: "Десантный истребитель UT-60D U-wing", type: "Поворотные крылья / Альянс (Скариф)", articleId: "ship_uwing_hk47_unit",
      desc: "Бело-синий десантный транспорт Восстания со складными крыльями, доставивший отряд «Изгой-один» на Скариф." },
    { id: "droid_hk47_3d", name: "Дроид-убийца HK-47 (Охотник на джедаев)", type: "Конструктор: Дарт Реван / Красная броня", articleId: "ship_uwing_hk47_unit",
      desc: "Саркастичный дроид-ассасин эпохи Старой Республики, называющий всех живых существ «мешками с мясом»." },
    { id: "exar_kun_saber_3d", name: "Двухклинковый меч Экзара Куна (Первообраз)", type: "Короткая рукоять / Регулируемая длина луча", articleId: "arsenal_exar_kun_saber",
      desc: "Первый в истории двухклинковый световой меч, созданный Экзаром Куном для обмана соперников в дуэли." }
);

const _v70LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v70LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'uwing_ut60d_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 1.55), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.14, 1.15), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 2.25), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wL.position.set(-0.48, 0.12, 0.45);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 2.25), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wR.position.set(0.48, 0.12, 0.45);
        hangarActiveGroup.add(body, stripe, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'droid_hk47_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.75 });
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.36), mat);
        head.position.y = 1.05;
        const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        eyes.position.set(0, 1.08, 0.18);
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.85, 0.34), mat);
        torso.position.y = 0.4;
        const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 1.05, 12), mat);
        legL.position.set(-0.18, -0.55, 0);
        const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 1.05, 12), mat);
        legR.position.set(0.18, -0.55, 0);
        hangarActiveGroup.add(head, eyes, torso, legL, legR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'exar_kun_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.95, 20), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b1.position.y = 1.35;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b2.position.y = -1.35;
        hangarActiveGroup.add(hilt, b1, b2);
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_yavin4_massassi_arena", name: "Храм Экзара Куна (Огненная пирамида Явина-4)", sector: "Внешнее Кольцо", coords: "P-6", x: 1.78, z: -2.04, color: 0xdc2626,
      control: { "-3956": "Цикл жертвоприношения Экзара Куна (3996 ДБЯ)", "-1000": "Заточение духа Экзара Куна", "-22": "Заброшенный храм", "-14": "Джунгли Явина", "4": "Освобождение Академии Люка от духа Куна", "34": "Руины" },
      brief: "Древний храм ситхов на Явине-4, в стенах которого дух Экзара Куна был заточён на четыре тысячи лет." },
    { id: "pl_ruusan_valley_jedi", name: "Долина Джедаев (Планета Руусан)", sector: "Среднее Кольцо", coords: "P-11", x: 1.54, z: 0.14, color: 0x38bdf8,
      control: { "-3956": "Дикий мир", "-1000": "Ментальная бомба лорда Каана и Дарта Бэйна", "-22": "Запретная долина душ", "-14": "Охота Инквизитора Джерека (Кайл Катарн)", "4": "Освобождение душ джедаев Кайлом Катарном", "34": "Свободный мир" },
      brief: "Сакральная долина, где в 1000 ДБЯ погибли армии джедаев и ситхов Братства Тьмы, а спустя тысячу лет сражался Кайл Катарн." },
    { id: "pl_nar_shaddaa_kyle_bar", name: "Космопорт Нар-Шаддаа (Миссия Кайла Катарна)", sector: "Внешнее Кольцо", coords: "S-12", x: 2.74, z: 0.16, color: 0xf59e0b,
      control: { "-3956": "Сектор контрабандистов", "-1000": "Картель Хаттов", "-22": "Картель Хаттов", "-14": "Тайные операции Кайла Катарна и Джен Орс", "4": "Новая Республика / Хатты", "34": "Картель Хаттов" },
      brief: "Многоуровневые доки Луны Контрабандистов, где наёмник Кайл Катарн срывал проекты Тёмных солдат Империи." },
    { id: "pl_myrkr_forest_vornskr", name: "Миркр (Леса исаламири и ворнскров)", sector: "Внутреннее Кольцо", coords: "N-7", x: 0.99, z: -1.39, color: 0x22c55e,
      control: { "-3956": "Дикие леса", "-1000": "Дикие леса", "-22": "Нейтральный мир", "-14": "База контрабандиста Тэлона Каррде и Мары Джейд", "4": "Поход гранд-адмирала Трауна за исаламири", "34": "Свободный мир" },
      brief: "Густые леса, где обитают ящерицы исаламири, создающие пузыри пустоты, полностью блокирующие Силу." },
    { id: "pl_waytand_mount_tantiss_leg", name: "Хранилище Императора (Вейланд — Легенды)", sector: "Внешнее Кольцо", coords: "N-7", x: 1.08, z: -1.48, color: 0xa855f7,
      control: { "-3956": "Древний мир", "-1000": "Дикий мир", "-22": "Секретный склад Палпатина", "-14": "Хранилище клонов и маскирующего щита", "4": "Штурм Люка, Мары Джейд и уничтожение клона Луука", "34": "Руины" },
      brief: "Секретная сокровищница в недрах горы Тантисс, где гранд-адмирал Траун запустил фабрику клонов Спаарти." },
    { id: "pl_katana_fleet_sector", name: "Дрейфующий флот «Катана» (Неизвестный сектор)", sector: "Среднее Кольцо", coords: "O-12", x: 1.38, z: 0.44, color: 0x06b6d4,
      control: { "-3956": "Пустой сектор", "-1000": "Пустой сектор", "-22": "Исчезновение 200 дредноутов Республики (46 ДБЯ)", "-14": "Потерянный флот-призрак", "4": "Битва Трауна и Люка за дредноуты (9 ПБЯ)", "34": "Пустой сектор" },
      brief: "Точка в гиперпространстве, где десятилетиями дрейфовали двести автоматизированных дредноутов Старой Республики." },
    { id: "pl_coruscant_imperial_palace", name: "Большой коридор Императорского дворца", sector: "Центральные Миры", coords: "0, 0, 17", x: -0.05, z: 0.14, color: 0xef4444,
      control: { "-3956": "Храм джедаев", "-1000": "Храм джедаев", "-22": "Храм джедаев", "-14": "Тронный зал Императора Палпатина", "4": "Штаб Новой Республики (Мон Мотма и Лея)", "34": "Новая Республика" },
      brief: "Циклопическая пирамидальная резиденция на Корусанте, построенная на фундаменте бывшего Храма джедаев." },
    { id: "pl_danuta_imperial_base", name: "Данута (Операция «Небесный крюк»)", sector: "Внешнее Кольцо", coords: "S-14", x: 2.84, z: 0.89, color: 0x64748b,
      control: { "-3956": "Ничего не известно", "-1000": "Нейтральный мир", "-22": "Республика", "-14": "Кража чертежей «Звезды Смерти» Кайлом Катарном (Легенды)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Укреплённый имперский исследовательский комплекс, откуда Кайл Катарн выкрал планы первой «Звезды Смерти» в Легендах." },
    { id: "pl_unknown_rim_78", name: "Сектор Внешняя Дымка / Рубеж-155", sector: "Дикое Пространство", coords: "Z-6", x: 3.99, z: -1.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_79", name: "Сектор Дальний Стык / Хаос-190", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 2.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "eta2_actis_3d", name: "Перехватчик джедаев Eta-2 «Актис»", type: "Крылья S-фойл / Корусантская битва", articleId: "ship_eta2_arc170_fighters",
      desc: "Сверхманевренный клиновидный перехватчик Энакина Скайуокера (жёлтый) и Оби-Вана Кеноби (красный) с раскрывающимися радиаторными панелями." },
    { id: "arc170_fighter_3d", name: "Тяжёлый истребитель-разведчик ARC-170", type: "Экипаж: 3 клона + астромеханик / Инком", articleId: "ship_eta2_arc170_fighters",
      desc: "Мощный дальнобойный истребитель Республики с шестью раскрывающимися крыльями и кормовой лазерной турелью." },
    { id: "ahsoka_white_sabers_3d", name: "Парные белые световые мечи Асоки Тано", type: "Очищенные кайбер-кристаллы Инквизитора", articleId: "arsenal_ahsoka_white_sabers",
      desc: "Два изогнутых световых меча с плоскими рукоятями (основной и короткий шото), излучающих чистый белоснежный свет." }
);

const _v71LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v71LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'eta2_actis_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }));
        const prongL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 1.85), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        prongL.position.set(-0.48, 0, 0.35);
        const prongR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 1.85), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        prongR.position.set(0.48, 0, 0.35);
        const finL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 1.1), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        finL.position.set(-0.75, 0, -0.15);
        const finR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 1.1), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        finR.position.set(0.75, 0, -0.15);
        hangarActiveGroup.add(pod, prongL, prongR, finL, finR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'arc170_fighter_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        nose.rotation.x = Math.PI / 2;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 1.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        const mainW = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 0.55), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        mainW.position.z = -0.35;
        const subW1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.38), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        subW1.rotation.z = 0.28;
        subW1.position.z = -0.35;
        const subW2 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.38), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        subW2.rotation.z = -0.28;
        subW2.position.z = -0.35;
        hangarActiveGroup.add(nose, stripe, mainW, subW1, subW2);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'ahsoka_white_sabers_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 18), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 }));
        h1.position.set(-0.45, -0.75, 0);
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.35, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        b1.position.set(-0.45, 0.9, 0);
        const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.85, 18), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 }));
        h2.position.set(0.45, -0.82, 0);
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
        b2.position.set(0.45, 0.45, 0);
        hangarActiveGroup.add(h1, b1, h2, b2);
        hangarActiveGroup.rotation.z = 0.15;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_dorin_kel_dor", name: "Дорин (Родина Пло Куна и кел-доров)", sector: "Среднее Кольцо", coords: "J-8", x: -0.79, z: -0.94, color: 0x38bdf8,
      control: { "-3956": "Цивилизация кел-доров", "-1000": "Галактическая Республика", "-22": "База Барана До (Мастер Пло Кун)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Мир с бедной кислородом атмосферой гелия, из-за чего уроженцы Дорина носят защитные дыхательные маски и очки." },
    { id: "pl_cato_neimoidia_arch", name: "Восточная арка (Кейто-Неймодия — Приказ 66)", sector: "Колонии", coords: "N-11", x: 0.96, z: 0.36, color: 0xf97316,
      control: { "-3956": "Город-мост", "-1000": "Торговая Федерация", "-22": "Гибель мастера Пло Куна от огня капитана Джага (19 ДБЯ)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Подвесной город-мост над пропастью Кейто-Неймодии, где истребитель Пло Куна был сбит собственными ведомыми." },
    { id: "pl_abafar_void", name: "Пустота Абафара (Белая соляная равнина)", sector: "Внешнее Кольцо", coords: "R-12", x: 2.54, z: 0.24, color: 0xf8fafc,
      control: { "-3956": "Безжизненная пустыня", "-1000": "Шахты ридония", "-22": "Подвиг коммандера Грегора и отряда дроидов D-Squad", "-14": "Имперские шахты", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Ослепительно белая равнина без ориентиров, где потерявший память клон-коммандос Грегор в одиночку сдержал армию дроидов." },
    { id: "pl_peragus_mining_facility", name: "Перагус II (Расколотый астероидный комплекс — Легенды)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.79, z: -2.44, color: 0xf59e0b,
      control: { "-3956": "Пробуждение Изгнанницы Митры Сурик и Креей (KOTOR II)", "-1000": "Поле астероидов", "-22": "Поле астероидов", "-14": "Поле астероидов", "4": "Поле астероидов", "34": "Ничего не известно" },
      brief: "Горнодобывающая станция среди нестабильных астероидов, с которой началось путешествие Изгнанницы." },
    { id: "pl_telos_citadel_station", name: "Станция «Цитадель» (Орбита Телоса IV — Легенды)", sector: "Внешнее Кольцо", coords: "Q-4", x: 2.09, z: -2.59, color: 0x38bdf8,
      control: { "-3956": "Восстановление иторианцами и скрытая академия Эйтрис", "-1000": "Галактическая Республика", "-22": "Республика", "-14": "Империя", "4": "Новая Республика", "34": "Ничего не известно" },
      brief: "Гигантское орбитальное кольцо над выжженным ситхами Телосом, где Дарт Нихилус попытался поглотить Силу планеты." },
    { id: "pl_dxun_mandalorian_camp", name: "Дксун (Демоническая луна Ондерона — Легенды)", sector: "Внутреннее Кольцо", coords: "O-9", x: 1.14, z: -0.49, color: 0x15803d,
      control: { "-3956": "Лагерь Мандалора Хранителя (Кандеруса Ордо) и гробница Фридона Надда", "-1000": "Дикие джунгли хищников", "-22": "Дикие джунгли", "-14": "Дикие джунгли", "4": "Дикие джунгли", "34": "Ничего не известно" },
      brief: "Покрытая смертоносными джунглями луна Ондерона, чья атмосфера в перигелии соприкасается с атмосферой самой планеты." },
    { id: "pl_coruscant_senate_guard", name: "Казармы Корусантской гвардии (Сектор Ударников)", sector: "Центральные Миры", coords: "0, 0, 18", x: 0.11, z: -0.09, color: 0xdc2626,
      control: { "-3956": "Гарнизон столицы", "-1000": "Гарнизон столицы", "-22": "Штаб коммандеров Фокса, Торна и Сайра", "-14": "Ударные штурмовики Империи", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "База красно-белых клонов-полицейских Корусанта, охранявших Сенат и дипломатические миссии." },
    { id: "pl_malachor_v_core_legends", name: "Ядро Малакора V (Поединок Изгнанницы и Дарта Сиона)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.84, z: -2.64, color: 0xef4444,
      control: { "-3956": "Падение Триумвирата ситхов (3951 ДБЯ)", "-1000": "Мёртвый мир", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Зловещий центр Академии Трайуса, где Митра Сурик убедила бессмертного Дарта Сиона отпустить боль и обрести покой." },
    { id: "pl_unknown_rim_80", name: "Сектор Внешняя Дымка / Рубеж-160", sector: "Дикое Пространство", coords: "Z-19", x: 3.99, z: 2.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_81", name: "Сектор Дальний Стык / Хаос-195", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -2.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "malevolence_ship_3d", name: "Тяжёлый крейсер КНС «Зловещий» (Malevolence)", type: "Длина: 4,845 м / Ионные мегапушки", articleId: "ship_malevolence_chopper",
      desc: "Секретный суперлинкор генерала Гривуса со сдвоенными боковыми ионными излучателями, способными обесточить целый флот." },
    { id: "droid_chopper_3d", name: "Дроид-астромеханик C1-10P «Чоппер»", type: "Ветеран Рилота / Экипаж «Призрака»", articleId: "ship_malevolence_chopper",
      desc: "Ворчливый оранжево-белый дроид Геры Синдуллы с выдвижными манипуляторами на куполе и колесом вместо средней ноги." },
    { id: "mortis_monolith_3d", name: "Кристальный обелиск Богов Мортиса", type: "Артефакт Отца, Дочери и Сына", articleId: "char_mortis_gods_trinity",
      desc: "Парящий двусторонний кристальный тетраэдр, символизирующий равновесие между Светлой и Тёмной сторонами Силы." }
);

const _v72LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v72LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'malevolence_ship_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 2.85), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 }));
        const ionL = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.42, 20), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        ionL.rotation.z = Math.PI / 2;
        ionL.position.set(-0.55, 0, 0.25);
        const ionR = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.42, 20), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        ionR.rotation.z = Math.PI / 2;
        ionR.position.set(0.55, 0, 0.25);
        hangarActiveGroup.add(hull, ionL, ionR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'droid_chopper_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.85, 22), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.32, 22), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        dome.position.y = 0.58;
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        dish.position.set(0.15, 0.82, 0);
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.22), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        legL.position.set(-0.54, -0.15, 0);
        const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.22), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        legR.position.set(0.54, -0.15, 0);
        hangarActiveGroup.add(body, dome, dish, legL, legR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'mortis_monolith_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x1d4ed8, roughness: 0.15 }));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.03, 12, 36), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        ring.rotation.x = Math.PI / 3;
        hangarActiveGroup.add(crystal, ring);
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_mortis_realm", name: "Обитель Мортиса (Алтарь Отца, Дочери и Сына)", sector: "Дикое Пространство", coords: "Вне координат", x: 3.45, z: -2.95, color: 0xfacc15,
      control: { "-3956": "Семья Небожителей Силы", "-1000": "Обитель Мортиса", "-22": "Испытание Избранного Энакина, Оби-Вана и Асоки", "-14": "Затерянный мир", "4": "Затерянный мир", "34": "Ничего не известно" },
      brief: "Загадочный парящий мир в форме двойной пирамиды, где время течёт иначе и обитают три воплощения Силы." },
    { id: "pl_kaliida_nebula", name: "Туманность Калиида (Медстанция Республики)", sector: "Внешнее Кольцо", coords: "S-17", x: 3.09, z: 2.02, color: 0xc084fc,
      control: { "-3956": "Газовая туманность", "-1000": "Туманность Калиида", "-22": "Прорыв эскадрильи «Тень» и гибель «Зловещего»", "-14": "Туманность", "4": "Туманность", "34": "Туманность" },
      brief: "Пылающая фиолетово-золотая туманность с гигантскими скатами нибра, где Энакин разгромил суперлинкор «Зловещий»." },
    { id: "pl_abregado_system", name: "Система Абрегадо (Крушение флота Пло Куна)", sector: "Центральные Миры", coords: "K-13", x: -0.26, z: 0.78, color: 0x38bdf8,
      control: { "-3956": "Торговый узел", "-1000": "Республика", "-22": "Первая атака ионной пушки «Зловещего»", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный сектор" },
      brief: "Поле обломков республиканских крейсеров, где Пло Кун, Вольф, Синкер и Буст спаслись в спасательной капсуле." },
    { id: "pl_lola_sayu_citadel", name: "Лола-Саю (Тюрьма «Цитадель» Оси Собека)", sector: "Внешнее Кольцо", coords: "R-5", x: 2.44, z: -2.19, color: 0xef4444,
      control: { "-3956": "Вулканический мир", "-1000": "Вулканический мир", "-22": "Неприступная тюрьма для джедаев (Побег Энакина, Оби-Вана и Асоки)", "-14": "Имперский объект", "4": "Заброшенная тюрьма", "34": "Ничего не известно" },
      brief: "Смертоносная крепость среди лавовых рек, спроектированная для удержания рыцарей-джедаев, павших на Тёмную сторону." },
    { id: "pl_umbara_shadow_world", name: "Умбара (Мир вечной тьмы — Битва 501-го легиона)", sector: "Внутреннее Кольцо", coords: "P-10", x: 1.48, z: -0.24, color: 0x06b6d4,
      control: { "-3956": "Туманный мир", "-1000": "Умбаранцы", "-22": "Измена генерала Понга Крелла (Рекс и Файвз)", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Планета, куда не доходит свет звезды, освещаемая лишь биолюминесцентными растениями и плазмой." },
    { id: "pl_rishi_moon_outpost", name: "Луна Риши (Пост прослушивания Республики)", sector: "Внешнее Кольцо", coords: "S-15", x: 3.12, z: 1.44, color: 0x94a3b8,
      control: { "-3956": "Луна Риши", "-1000": "Луна Риши", "-22": "Подвиг Хеви, Файвза, Эхо, Рекса и Коди против дроидов-коммандос", "-14": "Имперский пост", "4": "Свободный сектор", "34": "Ничего не известно" },
      brief: "Метеоритный пост раннего предупреждения на подступах к Камино, спасённый самопожертвованием клона Хеви." },
    { id: "pl_peridea_statues_ridge", name: "Монумент Богов Мортиса (Скалы Перидеи)", sector: "Дикое Пространство", coords: "Другая галактика", x: 3.76, z: -2.91, color: 0xfacc15,
      control: { "-3956": "Древние исполинские статуи", "-1000": "Древние статуи", "-22": "Забытый мир", "-14": "Пустыня Перидеи", "4": "Бэйлан Сколл на длани статуи Отца (9 ПБЯ)", "34": "Тайна Новой галактики" },
      brief: "Колоссальные высеченные в скалах статуи Отца, Дочери и Сына на планете Перидея, к которым ушёл Бэйлан Сколл." },
    { id: "pl_kamino_tipoca_dome", name: "Архив ДНК и Зал Совета Камино", sector: "Дикое Пространство", coords: "S-15", x: 3.23, z: 1.29, color: 0x38bdf8,
      control: { "-3956": "Океан Камино", "-1000": "Правительство каминоанцев", "-22": "Приём Оби-Вана Кеноби премьер-министром Ламой Су", "-14": "Уничтожен Империей", "4": "Затопленные руины", "34": "Затопленные руины" },
      brief: "Белоснежные минималистичные залы столицы Камино, где каминоанцы десять лет готовили армию клонов." },
    { id: "pl_unknown_rim_82", name: "Сектор Внешняя Дымка / Рубеж-165", sector: "Дикое Пространство", coords: "Z-18", x: 3.99, z: 2.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_83", name: "Сектор Дальний Стык / Хаос-200", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 2.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "interdictor_cruiser_3d", name: "Крейсер-заградитель типа «Интердиктор»", type: "4 проектора гравитационных колодцев / Империя", articleId: "ship_interdictor_eye_of_sion",
      desc: "Специализированный звёздный разрушитель с четырьмя полусферическими генераторами массы, вырывающими корабли из гиперпространства." },
    { id: "eye_of_sion_3d", name: "Гиперпространственное кольцо «Око Сиона»", type: "7 гипердвигателей суперразрушителя / Морган Элсбет", articleId: "ship_interdictor_eye_of_sion",
      desc: "Колоссальный межгалактический буксир в форме кольца, построенный для возвращения гранд-адмирала Трауна с Перидеи." },
    { id: "baylan_orange_saber_3d", name: "Световой меч Бэйлана Сколла (Оранжево-алый)", type: "Двуручная тяжёлая рукоять / Старый Орден", articleId: "arsenal_baylan_orange_saber",
      desc: "Массивный рыцарский меч с оранжево-красным клинком, которым Бэйлан сражался в стиле двуручного палаша." }
);

const _v73LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v73LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'interdictor_cruiser_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.8, 4), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.24);
        [[-0.35, 0.2], [0.35, 0.2], [-0.45, -0.35], [0.45, -0.35]].forEach(([gx, gz]) => {
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            dome.position.set(gx, 0.14, gz);
            hangarActiveGroup.add(dome);
        });
        hangarActiveGroup.add(hull);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'eye_of_sion_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 16, 36), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75 }));
        for (let i = 0; i < 7; i++) {
            const a = (i * Math.PI * 2) / 7;
            const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
            eng.rotation.x = Math.PI / 2;
            eng.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0);
            hangarActiveGroup.add(eng);
        }
        hangarActiveGroup.add(ring);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'baylan_orange_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 24), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 2.75, 20), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        blade.position.y = 1.2;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_atollon_chopper_base", name: "База «Чоппер» (Коралловая пустыня Атоллона)", sector: "Внешнее Кольцо", coords: "U-6", x: 3.19, z: -1.89, color: 0xf97316,
      control: { "-3956": "Дикий мир пауков крикна", "-1000": "Логово Бенду", "-22": "Необитаемый мир", "-14": "Штаб эскадрильи «Феникс» (Осада Трауна в 2 ДБЯ)", "4": "Заброшенная база", "34": "Ничего не известно" },
      brief: "Пустынный мир с гигантскими коралловыми арками и древним существом Бенду, где Траун разгромил флот Додонны." },
    { id: "pl_chandrila_hanna_city", name: "Ханна-Сити (Первая столица Новой Республики)", sector: "Центральные Миры", coords: "L-9", x: 0.38, z: -0.26, color: 0x38bdf8,
      control: { "-3956": "Чандрила", "-1000": "Мир дипломатов", "-22": "Родина сенатора Мон Мотмы", "-14": "Галактическая Империя", "4": "Временный Сенат Новой Республики (4 — 5 ПБЯ)", "34": "Новая Республика" },
      brief: "Изумрудные холмы и лазурные моря родной планеты Мон Мотмы, ставшей первой столицей после Эндора." },
    { id: "pl_ambria_bane_zannah", name: "Амбрия (Озеро Нат — Дуэль Бэйна и Занны)", sector: "Внутреннее Кольцо", coords: "P-11", x: 1.44, z: 0.04, color: 0xdc2626,
      control: { "-3956": "Пустынный мир", "-1000": "Финальная дуэль Дарта Бэйна и Дарт Занны (980 ДБЯ)", "-22": "Заброшенный мир", "-14": "Заброшенный мир", "4": "Заброшенный мир", "34": "Ничего не известно" },
      brief: "Каменистая пустыня с проклятым озером Нат, где Дарт Занна одолела учителя с помощью магии ситхов." },
    { id: "pl_tython_bane_holocron", name: "Крепость Белии Дарзу (Горы Тайтона)", sector: "Глубокое Ядро", coords: "L-10", x: -0.14, z: -0.22, color: 0xa855f7,
      control: { "-3956": "Цитадель технозверей", "-1000": "Засада пяти мастеров-джедаев против Бэйна и Занны", "-22": "Руины крепости", "-14": "Руины", "4": "Руины", "34": "Ничего не известно" },
      brief: "Горная цитадель на Тайтоне, где Бэйн и Занна в броне из орбалисков сражались против пяти лучших мастеров Ордена." },
    { id: "pl_dxun_orbalisk_tomb", name: "Гробница Фридона Надда (Орбита и джунгли Дксуна)", sector: "Внутреннее Кольцо", coords: "O-9", x: 1.18, z: -0.54, color: 0xef4444,
      control: { "-3956": "Гробница древнего ситха", "-1000": "Заражение Дарта Бэйна паразитами-орбалисками", "-22": "Джунгли хищников", "-14": "Джунгли", "4": "Джунгли", "34": "Ничего не известно" },
      brief: "Сырая усыпальница в недрах луны Дксун, где Дарт Бэйн обрёл неуязвимый живой панцирь из орбалисков." },
    { id: "pl_dathomir_blood_trail", name: "Путь Багровых Слёз (Подземелья Датомира)", sector: "Внешнее Кольцо", coords: "O-6", x: 1.09, z: -2.09, color: 0xb91c1c,
      control: { "-3956": "Алтарь Ночных сестёр", "-1000": "Святилище Матери Талзин", "-22": "Испытание Морган Элсбет Мечом Талзин", "-14": "Заброшенный алтарь", "4": "Руины", "34": "Ничего не известно" },
      brief: "Тайное святилище ведьм Датомира, где Великие Матери даровали Морган Элсбет пылающий Меч Талзин." },
    { id: "pl_coruscant_senate_rotunda_mon", name: "Трибуна делегации Чандрилы (Сенат Корусанта)", sector: "Центральные Миры", coords: "0, 0, 19", x: 0.04, z: 0.13, color: 0x38bdf8,
      control: { "-3956": "Зал Сената", "-1000": "Зал Сената", "-22": "Речи Мон Мотмы против чрезвычайных полномочий", "-14": "Обличительная речь против Палпатина (2 ДБЯ)", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Капсула сенатора Мон Мотмы, с которой она публично обвинила Императора в резне на Гормане." },
    { id: "pl_dantooine_rebel_annex", name: "Заброшенная база Альянса (Пещеры Дантуина)", sector: "Внешнее Кольцо", coords: "L-4", x: -0.11, z: -2.69, color: 0x22c55e,
      control: { "-3956": "Степи Дантуина", "-1000": "Степи Дантуина", "-22": "Степи Дантуина", "-14": "Первый секретный штаб Альянса (До переезда на Явин-4)", "4": "Пустые ангары", "34": "Свободный мир" },
      brief: "Скрытая в скалах база повстанцев, координаты которой принцесса Лея назвала Таркину, зная, что база давно пуста." },
    { id: "pl_unknown_rim_84", name: "Сектор Внешняя Дымка / Рубеж-170", sector: "Дикое Пространство", coords: "Z-4", x: 3.99, z: -2.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_85", name: "Сектор Дальний Стык / Хаос-205", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -2.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "gozanti_cruiser_3d", name: "Грузовой крейсер типа «Гозанти» (Империя)", type: "Носитель 4 истребителей TIE / Кореллия", articleId: "ship_gozanti_atap_unit",
      desc: "Универсальный вооружённый транспорт Империи и Чёрного солнца, способный нести на стыковочных зажимах четыре TIE Fighter или два шагохода AT-AT." },
    { id: "walker_atap_3d", name: "Штурмовой шагоход AT-AP (Трёхопорная САУ)", type: "Тяжёлое масс-драйверное орудие / Кашиик", articleId: "ship_gozanti_atap_unit",
      desc: "Артиллерийский шагоход Республики с выдвижной центральной опорой для стабилизации при стрельбе на дальние дистанции." },
    { id: "talzin_magic_sword_3d", name: "Пылающий меч Матери Талзин (Ихор Датомира)", type: "Магия Ночных сестёр / Изумрудное пламя", articleId: "char_mother_talzin_nightsisters",
      desc: "Материализованный из зелёного тумана ихора клинок Верховной ведьмы Датомира, способный отражать удары светового меча Мейса Винду." }
);

const _v74LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v74LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'gozanti_cruiser_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 2.2), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.55), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        bridge.position.set(0, 0.28, -0.45);
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 0.75), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        nose.position.z = 1.15;
        hangarActiveGroup.add(hull, bridge, nose);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'walker_atap_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 1.15), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        pod.position.y = 0.45;
        const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.55, 12), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        gun.rotation.x = Math.PI / 2;
        gun.position.set(0, 0.55, 0.85);
        [[-0.36, -0.15], [0.36, -0.15], [0, 0.45]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.25, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
            leg.position.set(lx, -0.45, lz);
            hangarActiveGroup.add(leg);
        });
        hangarActiveGroup.add(pod, gun);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'talzin_magic_sword_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 18), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
        hilt.position.y = -0.85;
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 0.14), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
        guard.position.y = -0.35;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 2.55, 4), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
        blade.position.y = 0.95;
        hangarActiveGroup.add(hilt, guard, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_dathomir_nightsister_lair", name: "Крепость Ночных сестёр (Горы Датомира)", sector: "Внешнее Кольцо", coords: "O-6", x: 1.22, z: -2.01, color: 0x10b981,
      control: { "-3956": "Клан Матери Талзин", "-1000": "Клан Ночных сестёр", "-22": "Разгром клана армией дроидов генерала Гривуса", "-14": "Призрачные сёстры (Меррин)", "4": "Пустая цитадель", "34": "Ничего не известно" },
      brief: "Высеченный в скалах монастырь ведьм Датомира, где Мать Талзин творила зелёную магию ихора." },
    { id: "pl_florrum_hondo_base", name: "Флоррум (Пиратский аванпост Хондо Онаки)", sector: "Внешнее Кольцо", coords: "S-5", x: 2.64, z: -2.14, color: 0xf59e0b,
      control: { "-3956": "Серные гейзеры", "-1000": "Нейтральный мир", "-22": "Банда Хондо Онаки (Пленение Дуку, Энакина и Оби-Вана)", "-14": "Заброшенный аванпост", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Вулканический мир серных гейзеров, где хитрый пират Хондо Онака умудрился взять в плен одновременно графа Дуку, Энакина и Оби-Вана." },
    { id: "pl_bardotta_frangawl", name: "Бардотта (Храм Дагойянских мастеров)", sector: "Колонии", coords: "N-13", x: 0.89, z: 0.84, color: 0xa855f7,
      control: { "-3956": "Орден Дагойя", "-1000": "Королева Джулия", "-22": "Миссия Мейса Винду и Джа-Джа Бинкса против Матери Талзин", "-14": "Имперский протекторат", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Древний горный мир философов Силы, чьих мастеров похищал культ Франгаул по приказу Матери Талзин." },
    { id: "pl_zygerria_slave_empire", name: "Зайгеррия (Столица Работорговцев)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.71, z: -2.49, color: 0xef4444,
      control: { "-3956": "Империя зайгеррианцев", "-1000": "Рабовладельческий картель", "-22": "Королева Мираж Скинтель (Рейд Энакина, Оби-Вана и Асоки)", "-14": "Подпольные рынки", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Роскошная столица кошачьей расы зайгеррианцев, похитивших целую колонию мирных тогрут с планеты Кирос." },
    { id: "pl_kiros_togruta_colony", name: "Кирос (Колония мастеров-ремесленников тогрут)", sector: "Среднее Кольцо", coords: "Q-8", x: 1.94, z: -0.94, color: 0x34d399,
      control: { "-3956": "Мирная колония", "-1000": "Колония губернатора Рошти", "-22": "Освобождена Энакином и Оби-Ваном от бомб КНС", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Белоснежный город с каскадными водопадами, где дроиды КНС заложили бомбы по всему периметру." },
    { id: "pl_mon_cala_dac_reef", name: "Рифы Дака (Подводный дворец Мон-Калы)", sector: "Внешнее Кольцо", coords: "U-6", x: 3.16, z: -2.06, color: 0x06b6d4,
      control: { "-3956": "Океан Мон-Калы", "-1000": "Королевство мон-каламари", "-22": "Победа принца Ли-Чара и Кита Фисто над Риффом Тамсоном", "-14": "Оккупация Дарта Вейдера и Таркина", "4": "Верфи Новой Республики", "34": "Свободный мир" },
      brief: "Коралловые рифы океанического мира, где подводные десантники-клоны и гунганы сражались с сепаратистами." },
    { id: "pl_coruscant_level_1313", name: "Уровень 1313 (Подземный мир Корусанта)", sector: "Центральные Миры", coords: "0, 0, 20", x: -0.08, z: -0.11, color: 0xf97316,
      control: { "-3956": "Нижние ярусы", "-1000": "Криминальный мегаполис", "-22": "Погоня Асоки Тано и Асажж Вентресс (20 ДБЯ)", "-14": "Зона контрабандистов", "4": "Нижние ярусы", "34": "Нижние ярусы" },
      brief: "Мрачный неоновый уровень глубоко под поверхностью Корусанта, куда никогда не проникает дневной свет." },
    { id: "pl_tatooine_mos_eisley_bay94", name: "Посадочный док 94 (Мос-Эйсли, Татуин)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.47, z: 1.42, color: 0xfacc15,
      control: { "-3956": "Космопорт", "-1000": "Ангар Мос-Эйсли", "-22": "Ангар Мос-Эйсли", "-14": "Отлёт «Тысячелетнего сокола» и перестрелка с Джаббой (0 ДБЯ)", "4": "Свободный док", "34": "Свободный док" },
      brief: "Круглый открытый ангар в Мос-Эйсли, откуда Люк, Оби-Ван, Хан и Чубакка впервые взлетели вместе на «Соколе»." },
    { id: "pl_endor_bright_tree_hut_luke", name: "Мост признания Люка и Леи (Деревня эвоков)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.38, z: 1.84, color: 0x22c55e,
      control: { "-3956": "Лес Эндора", "-1000": "Лес Эндора", "-22": "Лес Эндора", "-14": "Лес Эндора", "4": "Люк открывает Лее тайну их родства (4 ПБЯ)", "34": "Заповедный лес" },
      brief: "Деревянный мостик на высоте гигантских секвой Эндора, где Люк рассказал Лее, что она его сестра-близнец." },
    { id: "pl_unknown_rim_86", name: "Сектор Внешняя Дымка / Рубеж-175", sector: "Дикое Пространство", coords: "Z-24", x: 3.99, z: 3.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_87", name: "Сектор Дальний Стык / Хаос-210", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_88", name: "Сектор Крайний Предел / Окраина-180", sector: "Дикое Пространство", coords: "Z-3", x: 3.99, z: -2.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_89", name: "Сектор Тёмная Вуаль / Хаос-215", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 3.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_90", name: "Сектор Пустота Края / Рубеж-185", sector: "Дикое Пространство", coords: "Z-14", x: 3.99, z: 0.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_91", name: "Сектор Тихий Горизонт / Хаос-220", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -0.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "hounds_tooth_3d", name: "Корабль Босска «Зуб гончей» (YV-666)", type: "Кореллианский грузовоз / Охотник за головами", articleId: "ship_hounds_tooth_kwing",
      desc: "Высокий угловатый фрахтовик трандошанского наёмника Босска с ангаром для спасательной капсулы «Насадка»." },
    { id: "kwing_bomber_3d", name: "Тяжёлый бомбардировщик BTL-S8 K-wing", type: "18 точек подвески ракет / Новая Республика", articleId: "ship_hounds_tooth_kwing",
      desc: "Летающая ракетная батарея флота Новой Республики с двумя ярусами крыльев и трёмя двигателями." },
    { id: "ventress_curved_sabers_3d", name: "Парные изогнутые мечи Асажж Вентресс", type: "Соединяемые рукояти / Багровые кристаллы", articleId: "char_asajj_ventress_savage",
      desc: "Два изогнутых красных световых меча, которые Асажж Вентресс могла скреплять в единый S-образный двухклинковый посох." }
);

const _v75LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v75LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'hounds_tooth_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 2.1), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.45 }));
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.65), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        cabin.position.set(0, 0.55, 0.75);
        hangarActiveGroup.add(hull, cabin);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'kwing_bomber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 2.0, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        body.rotation.x = Math.PI / 2;
        const topW = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.52), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
        topW.position.y = 0.25;
        const botW = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.45), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        botW.position.y = -0.22;
        hangarActiveGroup.add(body, topW, botW);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'ventress_curved_sabers_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 18), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
        h1.position.set(-0.45, -0.75, 0);
        h1.rotation.z = -0.15;
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 2.4, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b1.position.set(-0.38, 0.9, 0);
        const h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 18), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
        h2.position.set(0.45, -0.75, 0);
        h2.rotation.z = 0.15;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 2.4, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b2.position.set(0.38, 0.9, 0);
        hangarActiveGroup.add(h1, b1, h2, b2);
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_trandosha_dosha", name: "Трандоша (Охотничьи острова Вассха)", sector: "Среднее Кольцо", coords: "P-9", x: 1.58, z: -0.62, color: 0xd97706,
      control: { "-3956": "Охотничьи угодья", "-1000": "Трандошанские гильдии", "-22": "Спасение Асоки Тано и юнлингов с помощью Чубакки", "-14": "Союзники Империи", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Соседняя с Кашииком планета рептилоидов-трандошан, чья луна Вассха использовалась для охоты на пленных джедаев." },
    { id: "pl_rattatak_cauldron", name: "Раттатак (Гладиаторская арена «Котёл»)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.56, z: 1.98, color: 0xef4444,
      control: { "-3956": "Кланы военачальников", "-1000": "Арена гладиаторов", "-22": "Испытание Асажж Вентресс графом Дуку (22 ДБЯ)", "-14": "Дикий мир", "4": "Дикий мир", "34": "Ничего не известно" },
      brief: "Суровый каменистый мир, где Асажж Вентресс выросла под опекой джедая Ки Нарека и стала чемпионкой гладиаторских боёв." },
    { id: "pl_toydaria_king_katuunko", name: "Тойдария (Дворец короля Катуунко)", sector: "Среднее Кольцо", coords: "R-11", x: 2.38, z: 0.08, color: 0x34d399,
      control: { "-3956": "Болота тойдарианцев", "-1000": "Королевство Тойдария", "-22": "Союз с мастером Йодой против Асажж Вентресс", "-14": "Имперский протекторат", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Болотистый мир крылатых тойдарианцев, чей король Катуунко отказался подчиниться Сепаратистам." },
    { id: "pl_quarzite_subtram", name: "Кварцит (Подземный экспресс Белуганов)", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.18, z: 1.56, color: 0xa855f7,
      control: { "-3956": "Кристальные пещеры", "-1000": "Подземная цивилизация", "-22": "Миссия Бобы Фетта, Босска и Асажж Вентресс (20 ДБЯ)", "-14": "Шахты кристаллов", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Планета со смертоносным атмосферным давлением на поверхности, где вся жизнь скрыта в гигантских кристальных пещерах." },
    { id: "pl_mon_cala_shipyards_orbit", name: "Орбитальные верфи Мон-Калы (Строительство MC80)", sector: "Внешнее Кольцо", coords: "U-6", x: 3.26, z: -2.01, color: 0x38bdf8,
      control: { "-3956": "Орбита Дака", "-1000": "Орбита Дака", "-22": "Республика", "-14": "Восстание верфей и уход крейсеров в Альянс", "4": "Главные верфи Новой Республики", "34": "Верфи Сопротивления" },
      brief: "Орбитальные доки, переоборудовавшие роскошные пассажирские лайнеры мон-каламари в знаменитые крейсеры типа MC80 «Дом Один»." },
    { id: "pl_corellia_rogue_academy", name: "Лётная академия Кореллии (Родина Веджа Антиллеса)", sector: "Центральные Миры", coords: "M-11", x: 0.41, z: 0.52, color: 0x60a5fa,
      control: { "-3956": "Лётная школа", "-1000": "Лётная школа", "-22": "Республика", "-14": "Побег курсантов Сабин Врен и Веджа Антиллеса", "4": "Новая Республика", "34": "Первый Орден" },
      brief: "Элитное лётное училище, откуда экипаж «Призрака» вывел лучших будущих пилотов Альянса повстанцев." },
    { id: "pl_endor_home_one_bridge", name: "Флагман «Дом Один» (Командный мостик Акбара)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.55, z: 1.79, color: 0x0ea5e9,
      control: { "-3956": "Орбита Эндора", "-1000": "Орбита Эндора", "-22": "Орбита Эндора", "-14": "Орбита Эндора", "4": "Координация атаки флота Альянса на DS-2 (4 ПБЯ)", "34": "Чистая орбита" },
      brief: "Мостик крейсера MC80A «Дом Один», с которого адмирал Акбар и генерал Лэндо Калриссиан руководили Битвой при Эндоре." },
    { id: "pl_coruscant_temple_dojo", name: "Зал дуэлей Храма Джедаев (Спарринг Энакина и Оби-Вана)", sector: "Центральные Миры", coords: "0, 0, 21", x: 0.08, z: -0.05, color: 0x38bdf8,
      control: { "-3956": "Тренировочный зал", "-1000": "Тренировочный зал", "-22": "Учебные поединки Энакина и Оби-Вана", "-14": "Имперский зал", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Просторный тренировочный зал Храма на Корусанте с панорамными окнами, где оттачивали мастерство поколения рыцарей." },
    { id: "pl_unknown_rim_92", name: "Сектор Внешняя Дымка / Рубеж-190", sector: "Дикое Пространство", coords: "Z-25", x: 3.99, z: 3.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_93", name: "Сектор Дальний Стык / Хаос-225", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "naboo_royal_yacht_3d", name: "Королевская яхта Набу J-327 (Хромированный крейсер)", type: "Нубианский гипердвигатель T-14 / Падме Амидала", articleId: "ship_naboo_yacht_mtt",
      desc: "Элегантный бесшовный звездолёт королевы Падме Амидалы из чистого хрома с двумя вытянутыми крыльевыми гондолами." },
    { id: "sep_mtt_transport_3d", name: "Многоцелевой транспорт пехоты MTT (КНС)", type: "Вместимость: 112 боевых дроидов B1 / Бактоид", articleId: "ship_naboo_yacht_mtt",
      desc: "Массивный коричневый репульсорный бронетранспортёр Торговой Федерации с выдвижной стойкой боевых дроидов." },
    { id: "zakuul_saber_pike_3d", name: "Световая пика Рыцаря Закуула (Вечная Империя)", type: "Длинное древко / Золотисто-жёлтый клинок", articleId: "char_quinlan_vos_kiadi",
      desc: "Фирменное оружие стражей Вечного Трона Императора Валкориона, сочетающее копьё с плазменным лезвием." }
);

const _v76LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v76LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'naboo_royal_yacht_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.5, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.95, roughness: 0.1 }));
        body.rotation.x = Math.PI / 2;
        body.scale.set(1.2, 1, 0.35);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.65), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.1 }));
        wing.position.z = -0.35;
        hangarActiveGroup.add(body, wing);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'sep_mtt_transport_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 }));
        hull.rotation.x = Math.PI / 2;
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 16), new THREE.MeshStandardMaterial({ color: 0x92400e }));
        nose.position.z = 1.05;
        hangarActiveGroup.add(hull, nose);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'zakuul_saber_pike_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.85, 18), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85 }));
        shaft.position.y = -0.55;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        blade.position.y = 1.2;
        hangarActiveGroup.add(shaft, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_naboo_grass_plains", name: "Великие травяные равнины Набу (Битва гунганов)", sector: "Среднее Кольцо", coords: "O-17", x: 1.07, z: 1.74, color: 0x22c55e,
      control: { "-3956": "Равнины Набу", "-1000": "Равнины Набу", "-22": "Сражение Великой армии гунганов с танками MTT КНС (32 ДБЯ)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Зелёные холмы Набу, где генерал Джа-Джа Бинкс и капитан Тарпалс удерживали армию дроидов в 32 ДБЯ." },
    { id: "pl_kiffu_quinlan_vos", name: "Киффу (Родной мир Квинлана Воса и клана Киффар)", sector: "Внутреннее Кольцо", coords: "L-14", x: 0.22, z: 1.16, color: 0xfacc15,
      control: { "-3956": "Кланы киффаров", "-1000": "Стражи Киффу", "-22": "Родина мастера-джедая Квинлана Воса", "-14": "Имперский контроль", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Мир воинов-киффаров с золотыми татуировками на лице, владеющих редким даром психометрии — чтения памяти предметов." },
    { id: "pl_cerea_kiadi_mundi", name: "Церея (Родной мир магистра Ки-Ади-Мунди)", sector: "Среднее Кольцо", coords: "I-16", x: -1.16, z: 1.88, color: 0x34d399,
      control: { "-3956": "Экологические города", "-1000": "Цитадели Цереи", "-22": "Совет старейшин Цереи", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Заповедный мир без тяжёлой промышленности, где жители живут в высоких цилиндрических башнях-цитаделях." },
    { id: "pl_zakuul_eternal_spire", name: "Шпиль Вечного Трона (Столица Закуула — Легенды)", sector: "Дикое Пространство", coords: "Вне карты", x: 3.65, z: -2.55, color: 0xf59e0b,
      control: { "-3956": "Империя Валкориона, Арканна и Вэйлин", "-1000": "Забытая империя", "-22": "Забытый мир", "-14": "Забытый мир", "4": "Забытый мир", "34": "Ничего не известно" },
      brief: "Золотой мегаполис посреди бескрайних болот Дикого Пространства, откуда Вечный флот покорил галактику." },
    { id: "pl_nathema_void_world", name: "Натема (Мёртвый мир, лишённый Силы — Легенды)", sector: "Внешнее Кольцо", coords: "S-5", x: 2.58, z: -2.34, color: 0x1e293b,
      control: { "-3956": "Ритуал поглощения планеты Дартом Вишейтом", "-1000": "Безмолвная пустошь", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Планета, на которой даже чувствительные к Силе теряли связь с ней после страшного ритуала Императора Вишейта." },
    { id: "pl_katarr_miraluka_colony", name: "Катарр (Гибель колонии миралука — Легенды)", sector: "Среднее Кольцо", coords: "O-12", x: 1.32, z: 0.49, color: 0xdc2626,
      control: { "-3956": "Поглощён голодом Дарта Нихилуса (3952 ДБЯ)", "-1000": "Безжизненный мир", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Планета слепой от рождения расы миралука, видящей мир сквозь Силу; единственной выжившей стала Визас Марр." },
    { id: "pl_coruscant_watto_shop_link", name: "Орбитальный космопорт Корусанта (Прилёт Амидалы)", sector: "Центральные Миры", coords: "0, 0, 22", x: -0.04, z: -0.08, color: 0x38bdf8,
      control: { "-3956": "Космопорт столицы", "-1000": "Космопорт столицы", "-22": "Встреча королевы Амидалы и сенатора Палпатина (32 ДБЯ)", "-14": "Имперский космопорт", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Парадная посадочная платформа, куда приземлилась хромированная яхта королевы Набу." },
    { id: "pl_tatooine_mos_espa_arena", name: "Арена гонок Бунта-Ив (Мос-Эспа, Татуин)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.39, z: 1.54, color: 0xfacc15,
      control: { "-3956": "Стадион Мос-Эспы", "-1000": "Стадион гонок на подах", "-22": "Победа девятилетнего Энакина над Себульбой (32 ДБЯ)", "-14": "Арена хаттов", "4": "Свободный стадион", "34": "Свободный стадион" },
      brief: "Гигантский стадион с королевской ложей Джаббы Хатта, откуда стартовали смертельно опасные гонки на подах." },{ id: "pl_unknown_rim_94", name: "Сектор Внешняя Дымка / Рубеж-200", sector: "Дикое Пространство", coords: "Z-5", x: 3.99, z: -1.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_95", name: "Сектор Дальний Стык / Хаос-230", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "acclamator_assault_3d", name: "Десантный корабль типа «Аккламатор»", type: "Длина: 752 м / Вместимость: 16,000 клонов", articleId: "ship_acclamator_atact",
      desc: "Клиновидный десантный крейсер Республики, доставивший первую армию клонов на Джеонозис и способный садиться на поверхность планет." },
    { id: "walker_atact_3d", name: "Грузовой шагоход AT-ACT (Битва при Скарифе)", type: "Высота: 31.8 м / Оранжевый грузовой отсек", articleId: "ship_acclamator_atact",
      desc: "Увеличенная транспортная версия AT-AT со съёмным оранжевым контейнером, оборонявшая пляжи Скарифа." },
    { id: "darth_malak_saber_3d", name: "Световой меч Дарта Малака (Владыки Звёздной Кузницы)", type: "Утяжелённая рукоять / Багровый кристалл", articleId: "char_darth_malak_exile",
      desc: "Массивный одноручный световой меч ученика Ревана с красным клинком, которым Малак сокрушал джедаев." }
);

const _v77LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v77LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'acclamator_assault_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.6, 4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.25);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.22), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        bridge.position.set(0, 0.26, -0.75);
        hangarActiveGroup.add(hull, bridge);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'walker_atact_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 2.05), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));
        body.position.y = 0.55;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.65), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        head.position.set(0, 0.5, 1.45);
        hangarActiveGroup.add(body, head);
        [[-0.38, 0.7], [0.38, 0.7], [-0.38, -0.7], [0.38, -0.7]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.55, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
            leg.position.set(lx, -0.55, lz);
            hangarActiveGroup.add(leg);
        });
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'darth_malak_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.25, 24), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 2.75, 20), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        blade.position.y = 1.18;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_geonosis_acclamator_landing", name: "Пылевые равнины Джеонозиса (Высадка клонов)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.67, z: 1.79, color: 0xf59e0b,
      control: { "-3956": "Пустыня Джеонозиса", "-1000": "Пустыня Джеонозиса", "-22": "Первое сражение Великой армии Республики и шагоходов AT-TE", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Мёртвый мир" },
      brief: "Красная пыльная равнина под багровым небом Джеонозиса, где 200,000 солдат-клонов впервые вступили в бой." },
    { id: "pl_scarif_beach_atact", name: "Пляж сектора Девять (Прорыв шагоходов AT-ACT)", sector: "Внешнее Кольцо", coords: "S-15", x: 2.84, z: 1.32, color: 0x34d399,
      control: { "-3956": "Тропический берег", "-1000": "Тропический берег", "-22": "Необитаемый берег", "-14": "Бой отряда «Изгой-один» и Бейза Мальбуса на пальмовом берегу", "4": "Выжженный атолл", "34": "Затопленные руины" },
      brief: "Лазурные лагуны и пальмовые рощи у подножия Цитадели Скарифа, где отряд «Изгой-один» отвлекал гарнизон Империи." },
    { id: "pl_dantooine_ruins_enclave", name: "Выжженные руины Анклава (Дантуин — KOTOR II)", sector: "Внешнее Кольцо", coords: "L-4", x: -0.18, z: -2.72, color: 0x38bdf8,
      control: { "-3956": "Сбор уцелевших магистров (Врук, Зез-Кай Элл, Кавар) и суд над Изгнанницей", "-1000": "Восстановленный Анклав", "-22": "Степи Дантуина", "-14": "Степи Дантуина", "4": "Степи Дантуина", "34": "Свободный мир" },
      brief: "Разбомбленные Дартом Малаком залы Анклава, где Дарт Трея раскрыла свою истинную сущность перед Изгнанницей." },
    { id: "pl_lehon_temple_summit", name: "Вершина Храма Древних (Лехон — Легенды)", sector: "Неизведанные Регионы", coords: "G-11", x: -1.84, z: 0.14, color: 0xfacc15,
      control: { "-3956": "Отключение защитного поля «Звёздной Кузницы» Реваном и Бастилой", "-1000": "Руины раката", "-22": "Руины раката", "-14": "Руины раката", "4": "Руины раката", "34": "Ничего не известно" },
      brief: "Циклопическая ступенчатая пирамида раката на Лехоне, откуда открывался вид на висящую на орбите «Звёздную Кузницу»." },
    { id: "pl_coruscant_senate_rotunda_501", name: "Главный портал Храма Джедаев (Марш 501-го легиона)", sector: "Центральные Миры", coords: "0, 0, 23", x: 0.02, z: -0.02, color: 0xdc2626,
      control: { "-3956": "Вход в Храм", "-1000": "Ступени Храма", "-22": "Операция «Падение рыцарей» под предводительством Дарта Вейдера (19 ДБЯ)", "-14": "Имперский дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Широкая лестница перед главными вратами Храма джедаев на Корусанте." },
    { id: "pl_tatooine_obiwan_ben_hut", name: "Дюны Юндлендской пустоши (Схватка Бена и тускенов)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.41, z: 1.59, color: 0xfbbf24,
      control: { "-3956": "Скалы Татуина", "-1000": "Пустоши Юндленда", "-22": "Пустоши Юндленда", "-14": "Спасение Люка Скайуокера Беном Кеноби (0 ДБЯ)", "4": "Свободный сектор", "34": "Свободный сектор" },
      brief: "Каменистые ущелья Юндлендской пустоши, где Бен Кеноби отпугнул песчаный народ криком крайт-дракона." },
    { id: "pl_naboo_edau_waterfall", name: "Утёс водопадов Тида (Спасение истребителя N-1)", sector: "Среднее Кольцо", coords: "O-17", x: 1.14, z: 1.58, color: 0x06b6d4,
      control: { "-3956": "Водопады Тида", "-1000": "Водопады Тида", "-22": "Столица Набу", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Величественные водопады, низвергающиеся со скального плато столицы Набу в долину." },
    { id: "pl_kashyyyk_clones_forest", name: "Лесной сектор Качирхо (Побег мастера Йоды)", sector: "Среднее Кольцо", coords: "P-9", x: 1.49, z: -0.71, color: 0x22c55e,
      control: { "-3956": "Леса Кашиика", "-1000": "Леса Кашиика", "-22": "Спасение Йоды Чубаккой и Тарффулом в спасательной капсуле (19 ДБЯ)", "-14": "Имперская зона", "4": "Свободный лес", "34": "Свободный лес" },
      brief: "Тайная лесная площадка на побережье Кашиика, откуда Гранд-мастер Йода покинул планету после Приказа 66." },
    { id: "pl_unknown_rim_96", name: "Сектор Внешняя Дымка / Рубеж-210", sector: "Дикое Пространство", coords: "Z-26", x: 3.99, z: 3.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_97", name: "Сектор Дальний Стык / Хаос-235", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "nebulon_b_frigate_3d", name: "Медицинский фрегат EF76 «Небулон-Б» («Искупление»)", type: "Длина: 300 м / Флот Альянса повстанцев", articleId: "ship_nebulon_v19_torrent",
      desc: "Узнаваемый корабль-госпиталь Восстания с узкой центральной перемычкой, на борту которого Люку Скайуокеру установили бионический протез руки." },
    { id: "v19_torrent_3d", name: "Звёздный истребитель V-19 «Поток» (Torrent)", type: "Три раскладных крыла / Великая армия Республики", articleId: "ship_nebulon_v19_torrent",
      desc: "Скоростной истребитель-перехватчик ранних Войн клонов с двумя нижними и одним верхним вертикальным крылом." },
    { id: "darth_traya_sabers_3d", name: "Три парящих световых меча Дарт Треи", type: "Телекинетический бой / Академия Трайуса", articleId: "char_darth_traya_kreia",
      desc: "Три багровых световых меча, которые Повелительница Предательства удерживала в воздухе одной лишь силой мысли на Малакоре V." }
);

const _v78LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v78LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'nebulon_b_frigate_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const front = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 0.75), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        front.position.z = 0.85;
        const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 14), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        spar.rotation.x = Math.PI / 2;
        const rear = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.65), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        rear.position.z = -0.95;
        hangarActiveGroup.add(front, spar, rear);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'v19_torrent_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.85, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        nose.rotation.x = Math.PI / 2;
        const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.55), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        topFin.position.set(0, 0.55, -0.35);
        const wL = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.52), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wL.rotation.z = 0.55;
        wL.position.set(-0.55, -0.28, -0.35);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.52), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wR.rotation.z = -0.55;
        wR.position.set(0.55, -0.28, -0.35);
        hangarActiveGroup.add(nose, topFin, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'darth_traya_sabers_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        [[-0.75, 0.25], [0, 0.45], [0.75, 0.25]].forEach(([sx, sy]) => {
            const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.75, 14), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85 }));
            h.position.set(sx, sy - 0.85, 0);
            const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.95, 14), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
            b.position.set(sx, sy + 0.55, 0);
            hangarActiveGroup.add(h, b);
        });
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_rendezvous_point_sullust", name: "Точка сбора флота у Салласта (Внешнее Кольцо)", sector: "Внешнее Кольцо", coords: "M-17", x: 0.68, z: 2.18, color: 0x38bdf8,
      control: { "-3956": "Сектор Салласта", "-1000": "Сектор Салласта", "-22": "Сектор Салласта", "-14": "Сектор Салласта", "4": "Сбор армады Альянса перед Битвой при Эндоре (4 ПБЯ)", "34": "Свободный сектор" },
      brief: "Скрытая точка в глубоком космосе у вулканического Салласта, где фрегат «Искупление» и сотни кораблей готовились к удару по второй «Звезде Смерти»." },
    { id: "pl_onderon_dxun_pass", name: "Тропа Звериных Наездников (Джунгли Ондерона)", sector: "Внутреннее Кольцо", coords: "O-9", x: 1.04, z: -0.39, color: 0x22c55e,
      control: { "-3956": "Наездники на дрекслях", "-1000": "Леса Ондерона", "-22": "Тренировочный лагерь Асоки Тано, Энакина и Со Герреры", "-14": "Партизанские отряды", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Непроходимые джунгли за стенами Изиза, где повстанцы учились сражаться верхом на летающих ящерах." },
    { id: "pl_malachor_v_trayus_core", name: "Академия Трайуса (Трон Дарт Треи — Легенды)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.88, z: -2.59, color: 0xa855f7,
      control: { "-3956": "Финальная битва Митры Сурик против Креи (3951 ДБЯ)", "-1000": "Заброшенная академия", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Древний храм ситхов в недрах расколотого Малакора V, где Крея попыталась уничтожить саму Силу через эхо Изгнанницы." },
    { id: "pl_savareen_coaxium_refinery", name: "Саварин (Пустынный берег переработки коаксия)", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.24, z: 1.62, color: 0xf59e0b,
      control: { "-3956": "Песчаный берег", "-1000": "Нейтральный мир", "-22": "Нейтральный мир", "-14": "Схватка Хана Соло, Ки'ры, Бекетта и Драйдена Воса (10 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Ветреный пустынный мир у океана, где Хан Соло перехитрил Тобиаса Бекетта, а Ки'ра заняла место главы «Багрового рассвета»." },
    { id: "pl_kessel_maw_maelstrom", name: "Вихрь Аккаде (Чёрная дыра Пасти у Кесселя)", sector: "Внешнее Кольцо", coords: "T-10", x: 3.22, z: -0.39, color: 0xef4444,
      control: { "-3956": "Гравитационная воронка", "-1000": "Скопление чёрных дыр Пасти", "-22": "Туманность Аккаде", "-14": "Прорыв «Тысячелетнего сокола» менее чем за 12 парсеков", "4": "Неисследованный сектор", "34": "Неисследованный сектор" },
      brief: "Смертоносное скопление чёрных дыр и молний вокруг Кесселя, сквозь которое Хан Соло провёл «Сокол» благодаря карте L3-37." },
    { id: "pl_coruscant_crimson_dawn_yacht", name: "Яхта «Первый свет» (Орбита Кантаники)", sector: "Внешнее Кольцо", coords: "S-9", x: 2.68, z: -0.68, color: 0xdc2626,
      control: { "-3956": "Орбитальный сектор", "-1000": "Орбитальный сектор", "-22": "Орбитальный сектор", "-14": "Летающий дворец Драйдена Воса и Ки'ры (10 ДБЯ)", "4": "Свободный сектор", "34": "Ничего не известно" },
      brief: "Роскошная яхта криминального синдиката «Багровый рассвет» с коллекцией древних мандалорских и ситхских реликвий." },
    { id: "pl_numidian_prime_sabacc", name: "Нумидиан-Прайм (Джунглевый порт сабакка)", sector: "Среднее Кольцо", coords: "P-14", x: 1.72, z: 1.16, color: 0x34d399,
      control: { "-3956": "Тропический мир", "-1000": "Торговый порт", "-22": "Нейтральный мир", "-14": "Победа Хана Соло над Лэндо и выигрыш «Тысячелетнего сокола»", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Освещённая закатом терраса среди джунглей, где Хан Соло выиграл у Лэндо Калриссиана «Тысячелетний сокол»." },
    { id: "pl_tatooine_mos_espa_boba_palace", name: "Тронный зал Даймё (Бывший дворец Джаббы)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.32, z: 1.48, color: 0xd97706,
      control: { "-3956": "Монастырь Бо'марр", "-1000": "Дворец Джаббы Хатта", "-22": "Дворец Джаббы", "-14": "Дворец Джаббы", "4": "Резиденция даймё Бобы Фетта и Феннек Шанд (9 ПБЯ)", "34": "Свободный дворец" },
      brief: "Мрачный пустынный замок на окраине Дюнного моря, где Боба Фетт сменил криминальную империю хаттов на честное правление." },
    { id: "pl_coruscant_jedi_temple_spire_yoda", name: "Комната медитаций Йоды (Храм Джедаев)", sector: "Центральные Миры", coords: "0, 0, 24", x: -0.02, z: 0.02, color: 0x38bdf8,
      control: { "-3956": "Келья Гранд-мастера", "-1000": "Келья Йоды", "-22": "Услышанный голос Квай-Гона Джинна из-за грани Силы", "-14": "Имперский дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Уединённый зал медитации с видом на шпили Корусанта, где Йода впервые услышал зов погибшего Квай-Гона Джинна." },
    { id: "pl_unknown_rim_98", name: "Сектор Внешняя Дымка / Рубеж-220", sector: "Дикое Пространство", coords: "Z-2", x: 3.99, z: -2.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_99", name: "Сектор Дальний Стык / Хаос-240", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_100", name: "Сектор Крайний Предел / Окраина-225", sector: "Дикое Пространство", coords: "Z-16", x: 3.99, z: 1.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_101", name: "Сектор Тёмная Вуаль / Хаос-245", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 3.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_102", name: "Сектор Пустота Края / Рубеж-230", sector: "Дикое Пространство", coords: "Z-10", x: 3.99, z: -0.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_103", name: "Сектор Тихий Горизонт / Хаос-250", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 0.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "naboo_h_yacht_3d", name: "Королевский крейсер Набу (Тип H — Хром)", type: "Нубианский двигатель / Сенатор Падме Амидала", articleId: "ship_naboo_h_utat_unit",
      desc: "Сверхгладкий серебристый звездолёт в форме летящего крыла из «Атаки клонов», на котором Падме и Энакин летели на Набу и Татуин." },
    { id: "walker_utat_3d", name: "Штурмовой шагоход UT-AT («Трезубец»)", type: "16 репульсорных опор / Битва за Майгито", articleId: "ship_naboo_h_utat_unit",
      desc: "Длинный многоопорный мостовой танк Республики с тяжёлой башенной пушкой и репульсорными лыжами." },
    { id: "beskar_spear_3d", name: "Копьё из чистого бескара (Реликвия Мандалора)", type: "Непробиваемо для светового меча / Калодан", articleId: "arsenal_beskar_spear",
      desc: "Древнее мандалорское копьё из чистейшего бескара, способное парировать Тёмный меч и переплавленное в кольчугу для Грогу." }
);

const _v79LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v79LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'naboo_h_yacht_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const wing = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.35, 3), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.95, roughness: 0.08 }));
        wing.rotation.x = Math.PI / 2;
        wing.scale.set(1.3, 1, 0.16);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.45, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.1 }));
        core.rotation.x = Math.PI / 2;
        core.position.z = -0.15;
        hangarActiveGroup.add(wing, core);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'walker_utat_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 2.45), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.77, 0.16, 1.6), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 12), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        turret.rotation.x = Math.PI / 2;
        turret.position.set(0, 0.34, 0.45);
        const skiL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.3), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        skiL.position.set(-0.42, -0.32, 0);
        const skiR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 2.3), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        skiR.position.set(0.42, -0.32, 0);
        hangarActiveGroup.add(hull, stripe, turret, skiL, skiR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'beskar_spear_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.65, 20), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.12 }));
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 4), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.98, roughness: 0.08 }));
        tip.position.y = 1.55;
        hangarActiveGroup.add(shaft, tip);
        hangarActiveGroup.rotation.z = 0.35;
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_corvus_calodan_city", name: "Калодан (Выжженный лес Корвуса)", sector: "Внешнее Кольцо", coords: "S-13", x: 2.74, z: 0.56, color: 0x94a3b8,
      control: { "-3956": "Древний лес", "-1000": "Лесной мир", "-22": "Нейтральный мир", "-14": "Оккупация магистрата Морган Элсбет", "4": "Освобождение города Асокой Тано и Дином Джарином (9 ПБЯ)", "34": "Свободный мир" },
      brief: "Мрачный город с обгорелыми деревьями на планете Корвус, где Асока Тано добыла бескаровое копьё и узнала имя Трауна." },
    { id: "pl_shili_togruta_savanna", name: "Шили (Родной мир Асоки Тано и Шаак Ти)", sector: "Колонии", coords: "L-8", x: 0.32, z: -0.68, color: 0xf97316,
      control: { "-3956": "Племена тогрут", "-1000": "Охотничьи саванны", "-22": "Республика (Спасение юной Асоки Пло Куном)", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Планета красно-белых травяных равнин и коралловых долин, где выросли мастера Шаак Ти и Асока Тано." },
    { id: "pl_ryloth_lessu_capital", name: "Лессу (Столица на скальном плато Рилота)", sector: "Внешнее Кольцо", coords: "R-17", x: 2.46, z: 2.14, color: 0x34d399,
      control: { "-3956": "Столица тви'леков", "-1000": "Лессу", "-22": "Освобождение от блокады Уота Тамбора (21 ДБЯ)", "-14": "Имперский гарнизон", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Неприступный город на вершине плато, соединённый с внешним миром единственным плазменным мостом." },
    { id: "pl_naboo_varykino_lake", name: "Варикино (Озёрный край Набу — Тайная свадьба)", sector: "Среднее Кольцо", coords: "O-17", x: 1.04, z: 1.61, color: 0x38bdf8,
      control: { "-3956": "Озёрный край", "-1000": "Вилла семьи Наберри", "-22": "Тайное венчание Энакина Скайуокера и Падме Амидалы", "-14": "Заповедный край", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Живописная мраморная вилла на острове посреди горного озера Набу, где обвенчались Энакин и Падме." },
    { id: "pl_kamino_tipoca_training_shaak", name: "Командный пост Шаак Ти (Тайпока-Сити)", sector: "Дикое Пространство", coords: "S-15", x: 3.19, z: 1.38, color: 0x06b6d4,
      control: { "-3956": "Океан Камино", "-1000": "Океан Камино", "-22": "Надзор мастера Шаак Ти за обучением клонов и тайной Файвза", "-14": "Разрушен Империей", "4": "Затопленные руины", "34": "Затопленные руины" },
      brief: "Центр подготовки кадетов-клонов на Камино, где мастер Шаак Ти до последнего дня защищала столицу." },
    { id: "pl_felucia_flower_jungle", name: "Древний алтарь Фелуции (Гибель Эйлы Секуры)", sector: "Внешнее Кольцо", coords: "R-6", x: 2.36, z: -1.68, color: 0xec4899,
      control: { "-3956": "Гигантские грибы", "-1000": "Племена фелуцианцев", "-22": "Расстрел генерала Эйлы Секуры 327-м звёздным корпусом Блая", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Буйные неоновые джунгли Фелуции, где коммандер Блай исполнил Приказ 66 против Эйлы Секуры." },
    { id: "pl_coruscant_temple_main_hall", name: "Зал тысячи фонтанов (Храм Джедаев, Корусант)", sector: "Центральные Миры", coords: "0, 0, 25", x: 0.05, z: 0.05, color: 0x22c55e,
      control: { "-3956": "Оранжерея Храма", "-1000": "Сады медитации джедаев", "-22": "Зелёный оазис внутри Храма", "-14": "Уничтожен при перестройке во дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Огромный крытый ботанический сад с водопадами и редкими растениями со всей галактики внутри Храма джедаев." },
    { id: "pl_tatooine_mos_espa_watto", name: "Лавка старьёвщика Уотто (Мос-Эспа, Татуин)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.37, z: 1.53, color: 0xfacc15,
      control: { "-3956": "Торговый квартал", "-1000": "Мастерская запчастей", "-22": "Встреча Квай-Гона Джинна и девятилетнего Энакина (32 ДБЯ)", "-14": "Торговая лавка", "4": "Свободный квартал", "34": "Свободный квартал" },
      brief: "Заваленная деталями дроидов и звездолётов лавка тойдарианцаУотто, где юный Энакин собрал C-3PO." },
    { id: "pl_unknown_rim_104", name: "Сектор Внешняя Дымка / Рубеж-240", sector: "Дикое Пространство", coords: "Z-27", x: 3.99, z: 3.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_105", name: "Сектор Дальний Стык / Хаос-255", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
function openArticleFrom3D(articleId) {
    if (!articleId || typeof SW_DATABASE === 'undefined') return;
    const art = SW_DATABASE.find(a => a.id === articleId);
    if (!art) return;
    if (typeof showArticleModal === 'function') {
        showArticleModal(art);
    } else if (typeof openArticle === 'function') {
        openArticle(art.id);
    } else {
        const navBtn = document.querySelector(`[data-tab="${art.tab}"]`);
        if (navBtn) navBtn.click();
        setTimeout(() => {
            const card = document.querySelector(`[data-id="${art.id}"]`);
            if (card) card.click();
        }, 120);
    }
}

function open3DFromArticle(modelId) {
    if (!modelId || typeof HANGAR_3D_CATALOG === 'undefined') return;
    const item = HANGAR_3D_CATALOG.find(m => m.id === modelId);
    if (!item) return;
    document.querySelectorAll('.modal, .article-modal, #articleModal').forEach(m => {
        if (m.style.display === 'flex' || m.style.display === 'block') m.style.display = 'none';
    });
    const hangarTab = document.querySelector('[data-tab="hangar3d"], [data-section="hangar3d"], #tab-hangar3d');
    if (hangarTab) hangarTab.click();
    setTimeout(() => {
        if (typeof loadHangar3DModel === 'function') loadHangar3DModel(item);
        const selectEl = document.getElementById('hangarModelSelect');
        if (selectEl) selectEl.value = item.id;
    }, 100);
}

const _linkLoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _linkLoadHangar3DModel(item);
    const infoBox = document.getElementById('hangarModelDesc') || document.getElementById('hangar3dInfo') || document.querySelector('.hangar-info');
    if (!infoBox) return;
    let btn = document.getElementById('btnGoToArticleFrom3D');
    if (!btn) {
        btn = document.createElement('button');
        btn.id = 'btnGoToArticleFrom3D';
        btn.style.cssText = 'margin-top:10px;padding:8px 14px;background:linear-gradient(135deg,#0284c7,#38bdf8);color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;';
        infoBox.appendChild(btn);
    }
    if (item && item.articleId && typeof SW_DATABASE !== 'undefined' && SW_DATABASE.some(a => a.id === item.articleId)) {
        btn.style.display = 'inline-flex';
        btn.textContent = '[ Открыть статью в архиве ]';
        btn.onclick = () => openArticleFrom3D(item.articleId);
    } else {
        btn.style.display = 'none';
    }
};

document.addEventListener('click', (e) => {
    setTimeout(() => {
        const modal = document.querySelector('#articleModal, .article-modal, .modal.active, [data-article-view]');
        if (!modal || getComputedStyle(modal).display === 'none') return;
        const titleEl = modal.querySelector('h2, h3, .modal-title, .article-title');
        if (!titleEl || typeof SW_DATABASE === 'undefined') return;
        const art = SW_DATABASE.find(a => titleEl.textContent.trim().includes(a.title));
        if (!art) return;
        const targetModelId = art.model3d || (typeof HANGAR_3D_CATALOG !== 'undefined' && (HANGAR_3D_CATALOG.find(m => m.articleId === art.id) || {}).id);
        let btn3d = modal.querySelector('#btnGoTo3DFromArticle');
        if (!btn3d) {
            btn3d = document.createElement('button');
            btn3d.id = 'btnGoTo3DFromArticle';
            btn3d.style.cssText = 'margin:10px 0;padding:8px 16px;background:linear-gradient(135deg,#7c3aed,#c084fc);color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;';
            titleEl.insertAdjacentElement('afterend', btn3d);
        }
        if (targetModelId) {
            btn3d.style.display = 'inline-flex';
            btn3d.textContent = '[ Осмотреть в 3D-Ангаре ]';
            btn3d.onclick = () => open3DFromArticle(targetModelId);
        } else {
            btn3d.style.display = 'none';
        }
    }, 60);
});
HANGAR_3D_CATALOG.push(
    { id: "subjugator_dreadnought_3d", name: "Линкор типа «Покоритель» (Флагман КНС)", type: "Длина: 4,845 м / Тяжёлый дредноут Сепаратистов", articleId: "ship_malevolence_chopper",
      desc: "Исполинский линейный корабль Конфедерации независимых систем с усиленной носовой броней и эскадрильями дроидов." },
    { id: "walker_atot_3d", name: "Открытый транспортный шагоход AT-OT (Войны клонов)", type: "8 опор / Вместимость: 34 клона (Фелуция)", articleId: "arsenal_atot_revan_saber",
      desc: "Восьминогий десантный шагоход Республики с открытой верхней палубой для быстрой высадки пехоты в джунглях." },
    { id: "revan_purple_saber_3d", name: "Световой меч Дарта Ревана (Аметистовый клинок)", type: "Ребристая рукоять / Искуплённый рыцарь", articleId: "arsenal_atot_revan_saber",
      desc: "Знаменитый световой меч с фиолетовым лезвием и цилиндрическими рёбрами охлаждения, символ равновесия Ревана." }
);

const _v80LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v80LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'subjugator_dreadnought_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 2.95), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75 }));
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), new THREE.MeshStandardMaterial({ color: 0x3b82f6 }));
        bridge.position.set(0, 0.38, -0.85);
        hangarActiveGroup.add(hull, bridge);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'walker_atot_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.48, 2.35), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 1.4), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
        hangarActiveGroup.add(hull, stripe);
        [[-0.65, 0.85], [0.65, 0.85], [-0.68, 0.28], [0.68, 0.28], [-0.68, -0.28], [0.68, -0.28], [-0.65, -0.85], [0.65, -0.85]].forEach(([lx, lz]) => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
            leg.position.set(lx, -0.55, lz);
            hangarActiveGroup.add(leg);
        });
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'revan_purple_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.2, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_medriaas_nathema_throne", name: "Дворец на Медриаасе (Натема — Ритуал Вишейта)", sector: "Внешнее Кольцо", coords: "S-5", x: 2.61, z: -2.38, color: 0xa855f7,
      control: { "-3956": "Место рождения Тенебре / Императора Вишейта", "-1000": "Пустая планета", "-22": "Мёртвый мир", "-14": "Мёртвый мир", "4": "Мёртвый мир", "34": "Ничего не известно" },
      brief: "Древний тронный зал на Медриаасе, где юный ситх Тенебре подчинил себе планету и стал бессмертным Вишейтом." },
    { id: "pl_odessen_alliance_base", name: "Одессен (База Вечного Альянса — Легенды)", sector: "Дикое Пространство", coords: "Вне карты", x: 3.55, z: -2.45, color: 0x34d399,
      control: { "-3956": "Штаб объединения Республики и Империи против Закуула", "-1000": "Забытый мир Силы", "-22": "Забытый мир", "-14": "Забытый мир", "4": "Забытый мир", "34": "Ничего не известно" },
      brief: "Гармоничный мир на границе Дикого Пространства, где уравновешены Светлая и Тёмная стороны Силы." },
    { id: "pl_yavin4_revan_temple", name: "Храм Жертвоприношения (Явин-4 — Возвращение Ревана)", sector: "Внешнее Кольцо", coords: "P-6", x: 1.81, z: -2.01, color: 0xef4444,
      control: { "-3956": "Союз Ревана, Сатель Шан и Дарта Марра против Императора", "-1000": "Джунгли Явина", "-22": "Джунгли Явина", "-14": "База Альянса", "4": "Академия джедаев", "34": "Свободный мир" },
      brief: "Древняя цитадель массасси на Явине-4, где разделённые светлая и тёмная половины души Ревана воссоединились." },
    { id: "pl_takodana_maz_vault", name: "Подземелье замка Маз Канаты (Тайник меча)", sector: "Среднее Кольцо", coords: "J-16", x: -0.91, z: 1.87, color: 0x38bdf8,
      control: { "-3956": "Подвалы крепости", "-1000": "Сокровищница Маз Канаты", "-22": "Тайник артефактов", "-14": "Тайник артефактов", "4": "Хранение меча Энакина и Люка", "34": "Видение Силы Рей (34 ПБЯ)" },
      brief: "Сводчатые каменные подвалы под таверной Маз Канаты, где Рей впервые прикоснулась к мечу Скайуокеров." },
    { id: "pl_jakku_lor_san_tekka", name: "Хижина Лора Сан Текки (Пустыня Джакку)", sector: "Внутреннее Кольцо", coords: "I-13", x: -1.03, z: 0.91, color: 0xfbbf24,
      control: { "-3956": "Пустыня", "-1000": "Пустыня", "-22": "Пустыня", "-14": "Пустыня", "4": "Поселение исследователя джедаев Лора Сан Текки", "34": "Погибель Лора Сан Текки от клинка Кайло Рена" },
      brief: "Уединённое жилище хранителя истории Ордена джедаев Лора Сан Текки на окраине деревни Туанул." },
    { id: "pl_coruscant_jedi_temple_roof", name: "Посадочная площадка Храма (Отлёт Энакина на Мустафар)", sector: "Центральные Миры", coords: "0, 0, 26", x: -0.01, z: -0.05, color: 0xdc2626,
      control: { "-3956": "Платформа Храма", "-1000": "Платформа Храма", "-22": "Прощание Дарта Вейдера с Падме перед полётом на Мустафар", "-14": "Имперский дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Верхняя посадочная терраса Храма джедаев с видом на пылающие огни ночного Корусанта." },
    { id: "pl_felucia_atot_march", name: "Грибная долина Фелуции (Марш шагоходов AT-OT)", sector: "Внешнее Кольцо", coords: "R-6", x: 2.38, z: -1.65, color: 0x22c55e,
      control: { "-3956": "Джунгли Фелуции", "-1000": "Джунгли Фелуции", "-22": "Наступление 327-го звёздного корпуса Республики (19 ДБЯ)", "-14": "Имперский гарнизон", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Яркие заросли гигантских цветущих грибов, по которым продвигались восьминогие шагоходы AT-OT." },
    { id: "pl_tatooine_obiwan_grave_ridge", name: "Каньон Кайбер-кристаллов (Путь к пещере Бена)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.43, z: 1.52, color: 0xfacc15,
      control: { "-3956": "Ущелье Татуина", "-1000": "Ущелье Татуина", "-22": "Ущелье Татуина", "-14": "Путь Оби-Вана и юного Люка", "4": "Свободный сектор", "34": "Свободный сектор" },
      brief: "Извилистый песчаный каньон на границе Дюнного моря Татуина." },
    { id: "pl_unknown_rim_106", name: "Сектор Внешняя Дымка / Рубеж-250", sector: "Дикое Пространство", coords: "Z-28", x: 3.99, z: 3.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_107", name: "Сектор Дальний Стык / Хаос-260", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 3.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "viper_probe_droid_3d", name: "Имперский разведдроид «Гадюка» (Viper)", type: "Гиперпространственная капсула / Аракид", articleId: "ship_viper_tie_phantom",
      desc: "Парящий чёрный дроид-шпион с множеством сенсорных глазков и манипуляторов, обнаруживший базу повстанцев «Эхо» на Хоте." },
    { id: "tie_phantom_3d", name: "Стелс-истребитель TIE/ph «Фантом»", type: "Маскировочный экран стигия / Сиенар", articleId: "ship_viper_tie_phantom",
      desc: "Экспериментальный трёхкрылый перехватчик Империи с генератором невидимости и пятью лазерными пушками." },
    { id: "praetorian_glaive_3d", name: "Виброглефа Элитной преторианской гвардии", type: "Электроплазменное лезвие / Тронный зал Сноука", articleId: "arsenal_praetorian_weapons",
      desc: "Алая двуручная алебарда телохранителей Верховного лидера Сноука, способная блокировать световой меч." }
);

const _v81LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v81LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'viper_probe_droid_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
        head.position.y = 0.55;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        eye.position.set(0, 0.58, 0.44);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.45, 16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
        body.position.y = 0.05;
        hangarActiveGroup.add(head, eye, body);
        [-0.35, -0.12, 0.12, 0.35].forEach(ax => {
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0x475569 }));
            arm.position.set(ax, -0.55, 0);
            hangarActiveGroup.add(arm);
        });
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tie_phantom_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.85, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 }));
        hull.rotation.x = Math.PI / 2;
        const wTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wTop.position.y = 0.65;
        const wL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wL.rotation.z = 0.55;
        wL.position.set(-0.65, -0.35, 0);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.06, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wR.rotation.z = -0.55;
        wR.position.set(0.65, -0.35, 0);
        hangarActiveGroup.add(hull, wTop, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'praetorian_glaive_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.25, 18), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.8 }));
        shaft.position.y = -0.35;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.04), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(shaft, blade);
        hangarActiveGroup.rotation.z = 0.35;
        hangarScene.add(hangarActiveGroup);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_hoth_probe_crater", name: "Кратер падения разведдроида (Хот)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.34, z: 2.34, color: 0xbae6fd,
      control: { "-3956": "Ледник Хота", "-1000": "Ледник Хота", "-22": "Ледник Хота", "-14": "Ледник Хота", "4": "Высадка зонда «Гадюка» и разведка Хана с Чубаккой (3 ПБЯ)", "34": "Ледяная пустошь" },
      brief: "Дымящаяся воронка в снегах Хота, где Хан Соло и Чубакка уничтожили имперский дроид-разведчик, но тот успел передать сигнал флоту Вейдера." },
    { id: "pl_supremacy_throne_room", name: "Алый тронный зал Сноука (Флагман «Господство»)", sector: "Неизведанные Регионы", coords: "Подвижный", x: -2.51, z: 0.39, color: 0xdc2626,
      control: { "-3956": "Не существовал", "-1000": "Не существовал", "-22": "Не существовал", "-14": "Не существовал", "4": "Строительство флагмана", "34": "Гибель Сноука и бой Рей с Кайло против гвардии (34 ПБЯ)" },
      brief: "Огромный зал с алым занавесом на борту мегаразрушителя «Господство», где Кайло Рен разрубил Сноука пополам." },
    { id: "pl_cantonica_canto_bight", name: "Канто-Байт (Казино и ипподром Кантоники)", sector: "Внешнее Кольцо", coords: "S-9", x: 2.71, z: -0.64, color: 0xfacc15,
      control: { "-3956": "Пустынный мир", "-1000": "Океан и курорт богачей", "-22": "Нейтральный мир", "-14": "Торговцы оружием", "4": "Курортная столица", "34": "Побег Финна и Роуз Тико на скакунах фатирах (34 ПБЯ)" },
      brief: "Роскошный город-казино на берегу искусственного океана, разбогатевший на продаже оружия одновременно Первому Ордену и Сопротивлению." },
    { id: "pl_kef_bir_orbiter", name: "Ордер-Пост на Кеф-Бире (Посёлок Джанны)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.66, z: 2.08, color: 0x34d399,
      control: { "-3956": "Океаническая луна", "-1000": "Океаническая луна", "-22": "Океаническая луна", "-14": "Океаническая луна", "4": "Падение обломков DS-2", "34": "Поселение бывших штурмовиков Отряда 77 (Джанна и Финн)" },
      brief: "Прибрежный лагерь бывших штурмовиков Первого Ордена, отказавшихся стрелять в мирных жителей и осевших на Кеф-Бире." },
    { id: "pl_imdarr_asteroid_base", name: "Астероид Имдаар-Альфа (Верфь TIE «Фантом» — Легенды)", sector: "Внешнее Кольцо", coords: "S-7", x: 2.66, z: -1.44, color: 0x64748b,
      control: { "-3956": "Пояс астероидов", "-1000": "Пояс астероидов", "-22": "Пояс астероидов", "-14": "Секретный завод стелс-истребителей гранд-адмирала Мартало", "4": "Уничтожен диверсией Руки Первого Ордена / Альянса", "34": "Пояс обломков" },
      brief: "Замаскированный в астероидах завод, где Империя производила невидимые для радаров истребители TIE/ph." },
    { id: "pl_starkiller_oscillator", name: "Термальный осциллятор (База «Старкиллер»)", sector: "Неизведанные Регионы", coords: "G-7", x: -1.94, z: -1.36, color: 0xef4444,
      control: { "-3956": "Недра Илума", "-1000": "Недра Илума", "-22": "Недра Илума", "-14": "Имперские выработки", "4": "Строительство реактора", "34": "Прорыв По Дэмерона и подрыв зарядами Чубакки" },
      brief: "Главный энергоузел Базы «Старкиллер», удерживавший энергию поглощённой звезды до прорыва эскадрильи X-wing." },
    { id: "pl_coruscant_senate_archive_deep", name: "Нижнее хранилище Голокронов (Корусант)", sector: "Центральные Миры", coords: "0, 0, 27", x: 0.09, z: 0.04, color: 0x38bdf8,
      control: { "-3956": "Секретный архив", "-1000": "Секретный архив", "-22": "Доступ только для магистров Высшего совета", "-14": "Личный архив Палпатина", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Бронированное подземное хранилище самых опасных артефактов, собранных джедаями за тысячелетия." },
    { id: "pl_tatooine_mos_eisley_streets", name: "Рыночная площадь Мос-Эйсли (Патруль штурмовиков)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.45, z: 1.41, color: 0xfbbf24,
      control: { "-3956": "Улицы космопорта", "-1000": "Улицы космопорта", "-22": "Улицы космопорта", "-14": "«Это не те дроиды, которых вы ищете» (Бен Кеноби, 0 ДБЯ)", "4": "Свободный город", "34": "Свободный город" },
      brief: "Пыльная площадь Мос-Эйсли, где Оби-Ван Кеноби применил обман разума Силы против имперского патруля." },
    { id: "pl_unknown_rim_108", name: "Сектор Внешняя Дымка / Рубеж-260", sector: "Дикое Пространство", coords: "Z-29", x: 3.99, z: 3.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_109", name: "Сектор Дальний Стык / Хаос-265", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 3.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "mandator4_dreadnought_3d", name: "Осадный дредноут «Мандатор IV» («Молниеносный»)", type: "Длина: 7,669 м / Орбитальные автопушки", articleId: "ship_mandator4_t70_blackone",
      desc: "Исполинский «убийца флотов» Первого Ордена с двумя гигантскими подбрюшными осадными орудиями над Ди'Куаром." },
    { id: "t70_blackone_3d", name: "Истребитель T-70 X-wing «Чёрный-один» (По Дэмерон)", type: "Сдвоенные крылья / Сопротивление (Инком-Фрейтек)", articleId: "ship_mandator4_t70_blackone",
      desc: "Чёрно-оранжевый модернизированный крестокрыл лучшего пилота Сопротивления с форсированным ускорителем." },
    { id: "kit_fisto_saber_3d", name: "Водонепроницаемый световой меч Кита Фисто", type: "Два кристалла / Бифуркационный цикл зажигания", articleId: "arsenal_kit_fisto_saber",
      desc: "Уникальный меч мастера-наутолана с двумя кайбер-кристаллами, способный зажигаться и резать даже под водой океанов Мон-Калы." }
);

const _v82LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v82LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'mandator4_dreadnought_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.1, 4), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1.25, 1, 0.14);
        const gun1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.55, 16), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        gun1.position.set(-0.35, -0.18, 0.25);
        const gun2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.55, 16), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        gun2.position.set(0.35, -0.18, 0.25);
        hangarActiveGroup.add(hull, gun1, gun2);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 't70_blackone_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7 }));
        nose.rotation.x = Math.PI / 2;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 1.3), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.38), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        w1.rotation.z = 0.28;
        w1.position.z = -0.45;
        const w2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.38), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        w2.rotation.z = -0.28;
        w2.position.z = -0.45;
        hangarActiveGroup.add(nose, stripe, w1, w2);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'kit_fisto_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 1.15, 22), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_dqar_resistance_base", name: "Ди'Куар (Эвакуация базы Сопротивления)", sector: "Внешнее Кольцо", coords: "O-16", x: 1.38, z: 1.68, color: 0x22c55e,
      control: { "-3956": "Лесной мир", "-1000": "Необитаемый мир", "-22": "Необитаемый мир", "-14": "Разведывательный пост Альянса", "4": "Штаб Сопротивления Леи Органы (34 ПБЯ)", "34": "Уничтожен дредноутом «Молниеносный»" },
      brief: "Зелёная планета в системе Илениум, где По Дэмерон и бомбардировщики «Кобальт» уничтожили осадный дредноут «Мандатор IV»." },
    { id: "pl_glee_anselm_nautolan", name: "Гли-Ансельм (Родной мир Кита Фисто)", sector: "Среднее Кольцо", coords: "J-7", x: -0.84, z: -1.32, color: 0x06b6d4,
      control: { "-3956": "Океанический мир", "-1000": "Архипелаги наутолан", "-22": "Родина мастера-джедая Кита Фисто", "-14": "Галактическая Империя", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Водный мир тропических архипелагов и подводных городов наутолан." },
    { id: "pl_mirial_luminara_home", name: "Мириал (Родной мир Луминары Ундули и Баррисс Оффи)", sector: "Внешнее Кольцо", coords: "Q-4", x: 1.98, z: -2.68, color: 0x34d399,
      control: { "-3956": "Пустынный мир мириалан", "-1000": "Храмы Силы Мириала", "-22": "Республика", "-14": "Имперский контроль", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Холодный каменистый мир татуированных мириалан, подаривший Ордену джедаев мастера Луминару Ундули." },
    { id: "pl_stygeon_prime_spire", name: "Шпиль (Высокогорная тюрьма на Стигеоне-Прайм)", sector: "Внешнее Кольцо", coords: "R-5", x: 2.39, z: -2.28, color: 0xbae6fd,
      control: { "-3956": "Ледяной пик", "-1000": "Заснеженный мир", "-22": "Тайная тюрьма Дарта Сидиуса (Побег Дарта Мола)", "-14": "Ловушка Инквизитория с телом Луминары Ундули", "4": "Заброшенная башня", "34": "Ничего не известно" },
      brief: "Затерянная среди ледяных бурь неприступная цитадель, где Инквизитор заманил в западню Кэнана Джарруса и Эзру." },
    { id: "pl_alderaan_bail_observatory", name: "Горная обсерватория дома Органа (Альдераан)", sector: "Центральные Миры", coords: "M-10", x: 0.52, z: -0.39, color: 0x38bdf8,
      control: { "-3956": "Обсерватория Альдераана", "-1000": "Университет Альдераана", "-22": "Тайные встречи Бэйла Органы, Мон Мотмы и Асоки", "-14": "Уничтожен в 0 ДБЯ", "4": "Пояс астероидов", "34": "Пояс астероидов" },
      brief: "Уединённая горная резиденция вице-короля Бэйла Органы, где зарождалось подполье против Империи." },
    { id: "pl_coruscant_chancellor_arrest", name: "Приёмная Канцлера (Гибель Кита Фисто и Сэси Тийна)", sector: "Центральные Миры", coords: "0, 0, 28", x: -0.07, z: 0.06, color: 0xef4444,
      control: { "-3956": "Башня Сената", "-1000": "Башня Сената", "-22": "Попытка ареста Дарта Сидиуса четырьмя магистрами (19 ДБЯ)", "-14": "Имперский центр", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Красная приёмная Верховного канцлера, где Дарт Сидиус молниеносно расправился с Агеном Коларом, Сэси Тийном и Китом Фисто." },
    { id: "pl_tatooine_obiwan_cave_holo", name: "Тайник дневников Кеноби (Дюнное море Татуина)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.35, z: 1.56, color: 0xfacc15,
      control: { "-3956": "Пещера в скалах", "-1000": "Пещера в скалах", "-22": "Пещера в скалах", "-14": "Жилище Оби-Вана Кеноби", "4": "Находка Люком Скайуокером инструкций по сборке светового меча", "34": "Пещера в скалах" },
      brief: "Сундук с записями Оби-Вана Кеноби, с помощью которых Люк Скайуокер выковал свой зелёный световой меч." },
    { id: "pl_endor_bright_tree_funeral", name: "Погребальный костёр Дарта Вейдера (Лес Эндора)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.41, z: 1.88, color: 0xf97316,
      control: { "-3956": "Поляна Эндора", "-1000": "Поляна Эндора", "-22": "Поляна Эндора", "-14": "Поляна Эндора", "4": "Прощание Люка Скайуокера с искуплённым отцом (4 ПБЯ)", "34": "Заповедный лес" },
      brief: "Тихая лесная полянана Эндоре, где Люк предал огню доспехи Дарта Вейдера под звуки победного салюта." },
    { id: "pl_unknown_rim_110", name: "Сектор Внешняя Дымка / Рубеж-270", sector: "Дикое Пространство", coords: "Z-30", x: 3.99, z: 3.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_111", name: "Сектор Дальний Стык / Хаос-275", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 3.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "stealth_ipv2c_3d", name: "Республиканский стелс-корвет IPV-2C", type: "Маскировочное поле / Битва при Кристофсисе", articleId: "ship_stealth_ipv2c_sentinel",
      desc: "Экспериментальный невидимый для радаров корабль Энакина Скайуокера, прорвавший орбитальную блокаду адмирала Тренча." },
    { id: "sentinel_landing_3d", name: "Десантный шаттл типа «Часовой» (Sentinel)", type: "Вместимость: 54 штурмовика / Сиенар", articleId: "ship_stealth_ipv2c_sentinel",
      desc: "Тяжёлый трёхкрылый имперский десантный транспорт, доставлявший отряды песчаных штурмовиков на Татуин и Лотал." },
    { id: "skywalker_legacy_saber_3d", name: "Световой меч Энакина, Люка и Рей (Клинок поколений)", type: "Хромированный корпус Графлекс / Синий кристалл", articleId: "arsenal_skywalker_legacy_saber",
      desc: "Самый знаменитый световой меч галактики, прошедший через руки трёх поколений героев — от Войн клонов до Экзегола." }
);

const _v83LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v83LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'stealth_ipv2c_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.4, 3), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1.2, 1, 0.25);
        const core = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 1.35), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        hangarActiveGroup.add(hull, core);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'sentinel_landing_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 1.85), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.45, 1.15), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        topFin.position.set(0, 0.88, -0.15);
        const wL = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 1.05), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wL.rotation.z = 0.52;
        wL.position.set(-0.82, -0.38, -0.1);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.06, 1.05), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wR.rotation.z = -0.52;
        wR.position.set(0.82, -0.38, -0.1);
        hangarActiveGroup.add(body, topFin, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'skywalker_legacy_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 1.2, 24), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 }));
        hilt.position.y = -0.8;
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        grip.position.y = -1.12;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.75, 20), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, grip, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_christophsis_crystal_city", name: "Хрустальные башни Кристофсиса (Назначение Асоки)", sector: "Внешнее Кольцо", coords: "Q-16", x: 2.14, z: 1.62, color: 0x38bdf8,
      control: { "-3956": "Кристальные каньоны", "-1000": "Город Чалмас", "-22": "Знакомство Энакина и Асоки и прорыв стелс-корабля (22 ДБЯ)", "-14": "Имперский гарнизон", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Сверкающий город из бирюзовых кристаллов, где четырнадцатилетняя Асока Тано впервые стала падаваном Энакина Скайуокера." },
    { id: "pl_saleucami_cut_lawquane", name: "Ферма Ката Локуэйна (Равнины Салукемая)", sector: "Внешнее Кольцо", coords: "S-8", x: 2.68, z: -1.12, color: 0x22c55e,
      control: { "-3956": "Кальдеры Салукемая", "-1000": "Фермерский мир", "-22": "Встреча раненого капитана Рекса с клоном-дезертиром Катом (21 ДБЯ)", "-14": "Перевалочный пункт Бракованной партии", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Тихая ферма в кратере остывшего вулкана, научившая капитана Рекса, что у каждого клона есть право на собственный выбор." },
    { id: "pl_seelos_at_te_home", name: "Силос (Соляная пустыня шагохода Рекса)", sector: "Внешнее Кольцо", coords: "T-16", x: 3.14, z: 1.68, color: 0xfbbf24,
      control: { "-3956": "Соляная пустошь", "-1000": "Соляная пустошь", "-22": "Необитаемый мир", "-14": "Дом ветеранов Рекса, Вольфа и Грегора на старом шагоходе AT-TE", "4": "Пустошь", "34": "Ничего не известно" },
      brief: "Бескрайняя белая пустыня, где Рекс, Вольф и Грегор охотились на гигантских песчаных червей джупа и присоединились к Восстанию." },
    { id: "pl_jedha_saw_catacombs", name: "Катакомбы Кадеры (Убежище Со Герреры)", sector: "Среднее Кольцо", coords: "H-10", x: -1.42, z: -0.18, color: 0xd97706,
      control: { "-3956": "Подземелья Джедхи", "-1000": "Подземелья Джедхи", "-22": "Подземелья Джедхи", "-14": "Штаб партизан Со Герреры (Разрушен выстрелом DS-1)", "4": "Кратер взрыва", "34": "Кратер взрыва" },
      brief: "Древние скальные пещеры под Священным городом Джедхи, откуда партизаны Со Герреры вели беспощадную войну против Империи." },
    { id: "pl_anaxes_shipyards", name: "Анаксис (Республиканские верфи и стратегия Тренча)", sector: "Центральные Миры", coords: "L-9", x: 0.34, z: -0.34, color: 0x3b82f6,
      control: { "-3956": "Крепость Ядра", "-1000": "Верфи Республики", "-22": "Спасение клона Эхо на Скако-Миноре и победа над Тренчем (19 ДБЯ)", "-14": "Имперские верфи", "4": "Пояс обломков", "34": "Пояс обломков" },
      brief: "Окружённый астероидным кольцом мир-крепость Центральных Миров, где сражались 501-й легион и Отряд клонов 99." },
    { id: "pl_skako_minor_purrgil", name: "Скако-Минор (Цитадель Техносоюза Вата Тамбора)", sector: "Центральные Миры", coords: "L-9", x: 0.28, z: -0.38, color: 0xa855f7,
      control: { "-3956": "Столица скакоанцев", "-1000": "Техносоюз", "-22": "Освобождение Эхо Рексом, Энакином и Бракованной партией (19 ДБЯ)", "-14": "Имперский контроль", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Высокогорный мир в туманных облаках, где Техносоюз удерживал живого Эхо ради расшифровки тактики Республики." },
    { id: "pl_bespin_weather_vane", name: "Нижняя антенна Облачного города (Дуэль Люка и Вейдера)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.41, z: 2.11, color: 0xef4444,
      control: { "-3956": "Газовый гигант Беспин", "-1000": "Облачный город", "-22": "Облачный город", "-14": "«Люк, я твой отец» (3 ПБЯ)", "4": "Свободный город", "34": "Свободный город" },
      brief: "Узкий мостик над бездной Беспина, где Дарт Вейдер отсёк Люку руку и открыл страшную правду о его происхождении." },
    { id: "pl_tatooine_dune_sea_lookout", name: "Склон Дюнного моря (Встреча патруля «Часового»)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.48, z: 1.49, color: 0xf59e0b,
      control: { "-3956": "Пустыня Татуина", "-1000": "Пустыня Татуина", "-22": "Пустыня Татуина", "-14": "Поиск спасательнойкапсулы R2-D2 и C-3PO песчаными штурмовиками", "4": "Пустыня Татуина", "34": "Пустыня Татуина" },
      brief: "Песчаный гребень, где приземлился десантный шаттл «Часовой» с отрядом штурмовиков на рососпинниках." },
    { id: "pl_coruscant_clone_bar", name: "Бар «79» (Клуб отдыха солдат-клонов на Корусанте)", sector: "Центральные Миры", coords: "0, 0, 29", x: 0.07, z: 0.08, color: 0x38bdf8,
      control: { "-3956": "Квартал Корусанта", "-1000": "Квартал Корусанта", "-22": "Место раскрытия тайны чипа-ингибитора клоном Файвзом (19 ДБЯ)", "-14": "Имперский бар", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Знаменитое заведение на Корусанте, где отдыхали бойцы 501-го легиона и где Файвз пытался предупредить Рекса о заговорах." },
    { id: "pl_unknown_rim_112", name: "Сектор Внешняя Дымка / Рубеж-280", sector: "Дикое Пространство", coords: "Z-31", x: 3.99, z: 3.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_113", name: "Сектор Дальний Стык / Хаос-285", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.98, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_114", name: "Сектор Крайний Предел / Окраина-285", sector: "Дикое Пространство", coords: "Z-1", x: 3.99, z: -2.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_115", name: "Сектор Тёмная Вуаль / Хаос-290", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 3.85, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_116", name: "Сектор Пустота Края / Рубеж-290", sector: "Дикое Пространство", coords: "Z-11", x: 3.99, z: -0.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактики. Ничего не известно." },
    { id: "pl_unknown_rim_117", name: "Сектор Тихий Горизонт / Хаос-295", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 0.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "barc_speeder_3d", name: "Разведывательный спидер BARC (Республика)", type: "Удлинённые стабилизаторы / 501-й и 91-й корпус", articleId: "arsenal_barc_satele_saber",
      desc: "Скоростной репульсорный мотоцикл клонов-разведчиков с усиленными передними рулями, использовавшийся на Салукемае и Кашиике." },
    { id: "imperial_support_cruiser_3d", name: "Имперский командный крейсер класса «Контендер»", type: "Длина: 540 м / Флот Внешнего Кольца", articleId: "char_tarkin_krennic_empire",
      desc: "Бронированный патрульно-штурмовой крейсер Империи с усиленным мостиком и батареями тяжёлых турболазеров." },
    { id: "satele_shan_saber_3d", name: "Двухклинковый меч Гранд-мастера Сатель Шан", type: "Резная серебряная рукоять / Голубые кристаллы", articleId: "arsenal_barc_satele_saber",
      desc: "Изящный складной световой посох потомка Ревана и Бастилы Шан с яркими лазурными клинками." }
);

const _v84LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v84LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'barc_speeder_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 1.55), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 1.1), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        const skiL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.35), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        skiL.position.set(-0.22, -0.08, 0.85);
        const skiR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.35), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        skiR.position.set(0.22, -0.08, 0.85);
        hangarActiveGroup.add(body, stripe, skiL, skiR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'imperial_support_cruiser_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.7, 4), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1.1, 1, 0.22);
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.24), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        tower.position.set(0, 0.28, -0.85);
        hangarActiveGroup.add(hull, tower);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'satele_shan_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 20), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        b1.position.y = 1.48;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        b2.position.y = -1.48;
        hangarActiveGroup.add(hilt, b1, b2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_alderaan_hope_canyon", name: "Леса надежды Альдераана (Дуэль Сатель Шан и Малагуса)", sector: "Центральные Миры", coords: "M-10", x: 0.49, z: -0.42, color: 0x38bdf8,
      control: { "-3956": "Победа Сатель Шан и Джейса Малькома над Дартом Малагусом (3667 ДБЯ)", "-1000": "Заповедные леса", "-22": "Владения дома Органа", "-14": "Уничтожен в 0 ДБЯ", "4": "Пояс астероидов", "34": "Пояс астероидов" },
      brief: "Горные хвойные леса Альдераана, где Сатель Шан впечатала Дарта Малагуса в скалу волной Силы." },
    { id: "pl_coruscant_temple_sack", name: "Разорение Храма Джедаев (Удар Дарта Малагуса)", sector: "Центральные Миры", coords: "0, 0, 30", x: -0.05, z: 0.01, color: 0xdc2626,
      control: { "-3956": "Атака шаттла ситхов и гибель магистра Вена Заллоу (3653 ДБЯ)", "-1000": "Восстановленный Храм", "-22": "Храм джедаев", "-14": "Имперский дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Главный зал Храма, протараненный угнанным республиканским шаттлом с отрядом ситхов Дарта Малагуса." },
    { id: "pl_tython_flesh_raiders", name: "Каньон Калет (Академия джедаев на Тайтоне — SWTOR)", sector: "Глубокое Ядро", coords: "L-10", x: -0.11, z: -0.14, color: 0x34d399,
      control: { "-3956": "Возрождённый Храм Гранд-мастера Сатель Шан", "-1000": "Заброшенные руины", "-22": "Заброшенные руины", "-14": "Заброшенные руины", "4": "Заброшенные руины", "34": "Ничего не известно" },
      brief: "Солнечная горная долина на Тайтоне, куда Орден джедаев переехал после разрушения Храма на Корусанте." },
    { id: "pl_saleucami_barc_chase", name: "Болотная просека Салукемая (Приказ 66 — Стасс Алли)", sector: "Внешнее Кольцо", coords: "S-8", x: 2.72, z: -1.08, color: 0xef4444,
      control: { "-3956": "Болота Салукемая", "-1000": "Болота Салукемая", "-22": "Гибель магистра Стасс Алли от огня спидеров BARC коммандера Нея", "-14": "Имперский гарнизон", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Узкая просека среди гигантских грибов Салукемая, где ведомые спидеры BARC расстреляли мастера Стасс Алли." },
    { id: "pl_scarif_data_vault_bridge", name: "Мостик передачи данных (Вершина Цитадели Скарифа)", sector: "Внешнее Кольцо", coords: "S-15", x: 2.83, z: 1.31, color: 0x06b6d4,
      control: { "-3956": "Океан Скарифа", "-1000": "Океан Скарифа", "-22": "Необитаемый берег", "-14": "Схватка Кренника, Джин Эрсо и Кассиана Андора (0 ДБЯ)", "4": "Выжженный атолл", "34": "Затопленные руины" },
      brief: "Антенная платформа на высоте облаков над Скарифом, откуда была отправлена схема реактора «Звезды Смерти»." },
    { id: "pl_death_star_overbridge", name: "Командный мостик «Звезды Смерти I» (Таркин)", sector: "Внешнее Кольцо", coords: "Подвижный", x: 1.75, z: -1.95, color: 0x94a3b8,
      control: { "-3956": "Не существовал", "-1000": "Не существовал", "-22": "Проектирование", "-14": "«Можете стрелять, когда будете готовы» (Гибель Таркина в 0 ДБЯ)", "4": "Пояс обломков", "34": "Пояс обломков" },
      brief: "Главный обзорный зал первой «Звезды Смерти», с которого гранд-мофф Таркин приказал уничтожить Альдераан." },
    { id: "pl_coruscant_isb_headquarters", name: "Штаб-квартира Имперского бюро безопасности (ИББ)", sector: "Центральные Миры", coords: "0, 0, 31", x: 0.04, z: -0.09, color: 0xf8fafc,
      control: { "-3956": "Административный квартал", "-1000": "Административный квартал", "-22": "Республиканская разведка", "-14": "Зал заседаний майора Партагаза, Дедры Миро и Кренника", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Стерильный белый комплекс имперской контрразведки на Корусанте, координировавший охоту на ячейки Восстания." },
    { id: "pl_tatooine_jawa_sandcrawler_stop", name: "Стоянка песчаного краулера джав (Юндленд)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.36, z: 1.58, color: 0xd97706,
      control: { "-3956": "Пустыня Татуина", "-1000": "Маршрут торговцев джав", "-22": "Маршрут джав", "-14": "Покупка R2-D2 и C-3POОуэном Ларсом и Люком (0 ДБЯ)", "4": "Свободный маршрут", "34": "Свободный маршрут" },
      brief: "Песчаное плато близ фермы Ларсов, где R2-D2 впервые показал Люку голограмму принцессы Леи." },
    { id: "pl_unknown_rim_118", name: "Сектор Внешняя Дымка / Рубеж-300", sector: "Дикое Пространство", coords: "Z-32", x: 3.99, z: 3.95, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_119", name: "Сектор Дальний Стык / Хаос-305", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.55, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "naboo_n1_royal_3d", name: "Королевский истребитель Набу N-1 (Жёлто-хромовый)", type: "Нубианский перехватчик / Битва за Набу", articleId: "ship_naboo_n1_variants",
      desc: "Элегантный жёлто-серебристый перехватчик королевских сил Набу с длинным хвостовым шпилем и двумя крыльевыми гондолами." },
    { id: "naboo_n1_mando_3d", name: "Модифицированный N-1 Дина Джарина и Грогу", type: "Открытый турбодвигатель + купол для Грогу / Татуин", articleId: "ship_naboo_n1_variants",
      desc: "Очищенный от краски хромированный истребитель Набу, пересобранный Пели Мотто и Дином Джарином в Мос-Эйсли." },
    { id: "gungi_wookiee_saber_3d", name: "Световой меч вуки-джедая Ганджи (Дерево брилларк)", type: "Изумрудный клинок / Рукоять с Кашиика", articleId: "arsenal_gungi_wookiee_saber",
      desc: "Уникальный световой меч, вырезанный падаваном-вуки Ганджи из священного дерева брилларк, прочного как металл." }
);

const _v85LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v85LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'naboo_n1_royal_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.35, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }));
        body.rotation.x = Math.PI / 2;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        wing.position.z = 0.25;
        const eL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.04, 1.65, 14), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 }));
        eL.rotation.x = Math.PI / 2;
        eL.position.set(-0.92, 0, -0.15);
        const eR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.04, 1.65, 14), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 }));
        eR.rotation.x = Math.PI / 2;
        eR.position.set(0.92, 0, -0.15);
        hangarActiveGroup.add(body, wing, eL, eR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'naboo_n1_mando_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.35, 16), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.15 }));
        body.rotation.x = Math.PI / 2;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        dome.position.set(0, 0.22, -0.18);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
        wing.position.z = 0.25;
        const eL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.04, 1.65, 14), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85 }));
        eL.rotation.x = Math.PI / 2;
        eL.position.set(-0.92, 0, -0.15);
        const eR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.04, 1.65, 14), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85 }));
        eR.rotation.x = Math.PI / 2;
        eR.position.set(0.92, 0, -0.15);
        hangarActiveGroup.add(body, dome, wing, eL, eR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'gungi_wookiee_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 1.25, 20), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 }));
        hilt.position.y = -0.8;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.02, 10, 24), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.22;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, ring, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_ilum_crystal_caves", name: "Кристальные пещеры Илума (Обряд Сбора юнлингов)", sector: "Неизведанные Регионы", coords: "G-7", x: -1.91, z: -1.41, color: 0x38bdf8,
      control: { "-3956": "Святилище Ордена джедаев", "-1000": "Храм Сбора (Йода и Хьюянг)", "-22": "Испытание Ганджи, Петро, Катуни, Затта, Бифа и Ганоди", "-14": "Имперские карьеры добычи кайбера", "4": "Превращение в Базу «Старкиллер»", "34": "Уничтожен Сопротивлением" },
      brief: "Ледяные пещеры Илума, где юнлинги Ордена джедаев проходили испытание страхом и находили свои личные кайбер-кристаллы." },
    { id: "pl_tatooine_peli_motto_bay", name: "Ангар 3-5 Пели Мотто (Мос-Эйсли, Татуин)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.44, z: 1.43, color: 0xf59e0b,
      control: { "-3956": "Космопорт Мос-Эйсли", "-1000": "Ремонтный док", "-22": "Ремонтный док", "-14": "Ремонтный док", "4": "Сборка истребителя Набу N-1 для Дина Джарина и Грогу (9 ПБЯ)", "34": "Свободный док" },
      brief: "Шумный ангар неутомимой механика Пели Мотто и её дроидов-питстопов, где обрел вторую жизнь истребитель N-1." },
    { id: "pl_glavis_ringworld", name: "Мир-кольцо Главис (Орбитальная станция-тор)", sector: "Внешнее Кольцо", coords: "P-16", x: 1.84, z: 1.72, color: 0x06b6d4,
      control: { "-3956": "Инженерное чудо", "-1000": "Торговый мир-кольцо", "-22": "Нейтральный мир", "-14": "Имперский надзор", "4": "Дуэль Дина Джарина и Паза Визслы за Тёмный меч (9 ПБЯ)", "34": "Свободный мир" },
      brief: "Колоссальный обитаемый тор вокруг искусственного солнца, где Дин Джарин испытал свой новый N-1 и встретил Оружейницу." },
    { id: "pl_jedha_kyber_temple", name: "Храм Кайбера (Священный город Джедха)", sector: "Среднее Кольцо", coords: "H-10", x: -1.34, z: -0.23, color: 0xfacc15,
      control: { "-3956": "Оплот Стражей Уиллов", "-1000": "Храм паломников Силы", "-22": "Республика", "-14": "Разграблен Империей (Чиррут Имве и Бейз Мальбус)", "4": "Кратер взрыва", "34": "Кратер взрыва" },
      brief: "Древняя святыня в сердце пустынной луны Джедха, которую веками оберегали слепые монахи и воины Стражей Уиллов." },
    { id: "pl_scarif_master_switch", name: "Пульт главного рубильника (Пляж Скарифа)", sector: "Внешнее Кольцо", coords: "S-15", x: 2.82, z: 1.33, color: 0xef4444,
      control: { "-3956": "Берег Скарифа", "-1000": "Берег Скарифа", "-22": "Необитаемый берег", "-14": "Подвиг Чиррута Имве («Я един с Силой, и Сила течёт во мне»)", "4": "Выжженный атолл", "34": "Затопленные руины" },
      brief: "Открытая площадка под перекрёстным огнём имперских штурмовиков, где слепой воин Чиррут Имве активировал связь для передачи чертежей." },
    { id: "pl_naboo_orbit_droid_ship", name: "Главный ангар станции «Ву'ут'ун Палаа» (Орбита Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.08, z: 1.52, color: 0x38bdf8,
      control: { "-3956": "Орбита Набу", "-1000": "Орбита Набу", "-22": "Уничтожение корабля управления дроидами девятилетним Энакином (32 ДБЯ)", "-14": "Имперский сектор", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Реакторный отсек линкора Торговой Федерации, куда случайно залетел на истребителе N-1 юный Энакин Скайуокер." },
    { id: "pl_kashyyyk_wookiee_village_gungi", name: "Деревня клана Ганджи (Вершины врошир, Кашиик)", sector: "Среднее Кольцо", coords: "P-9", x: 1.51, z: -0.68, color: 0x22c55e,
      control: { "-3956": "Поселение вуки", "-1000": "Поселение вуки", "-22": "Республика", "-14": "Возвращение выжившего падавана Ганджи с помощью Отряда 99", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Лесное поселение на Кашиике, спасённое юным вуки-джедаем Ганджи и Бракованной партией от трандошанских наёмников." },
    { id: "pl_coruscant_jedi_crucible", name: "Корабль-мастерская «Горнило» (Орбита Корусанта)", sector: "Центральные Миры", coords: "0, 0, 32", x: 0.03, z: 0.06, color: 0x38bdf8,
      control: { "-3956": "Учебный корабль Ордена", "-1000": "Кузница световых мечей Хьюянга","-22": "Атака пиратов Хондо Онаки на возвращающихся юнлингов", "-14": "Уничтожен Империей", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Древний звездолёт Ордена джедаев, на борту которого профессор Хьюянг учил юнлингов собирать световые мечи." },
    { id: "pl_unknown_rim_120", name: "Сектор Внешняя Дымка / Рубеж-310", sector: "Дикое Пространство", coords: "Z-33", x: 3.99, z: 3.98, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_121", name: "Сектор Дальний Стык / Хаос-315", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.15, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "consular_cruiser_3d", name: "Республиканский крейсер типа «Консулар»", type: "Длина: 115 м / Дипломатический корпус (Кореллия)", articleId: "ship_consular_tx130_sabre",
      desc: "Алый безоружный корабль послов Республики «Сияющий VII» с тремя массивными кормовыми турбинами, уничтоженный над Набу." },
    { id: "tank_tx130_sabre_3d", name: "Репульсорный танк TX-130 «Сабля» (Sabre)", type: "Сдвоенные лазерные пушки / Великая армия Республики", articleId: "ship_consular_tx130_sabre",
      desc: "Скоростной парящий штурмовой танк клонов с верхним башенным излучателем, которым командовали Энакин Скайуокер и Эйла Секура." },
    { id: "darth_maul_double_saber_3d", name: "Двухклинковый световой меч Дарта Мола", type: "Сдвоенная рукоять / Кайбер-кристаллы ситхов", articleId: "arsenal_darth_maul_saber",
      desc: "Легендарный багровый световой посох Дарта Мола, взорвавший представления джедаев о фехтовании в дуэли на Набу." }
);

const _v86LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v86LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'consular_cruiser_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.15, 16), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.6 }));
        hull.rotation.x = Math.PI / 2;
        const salon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.48), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        salon.position.z = 1.05;
        const engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.42), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        engBlock.position.z = -1.05;
        hangarActiveGroup.add(hull, salon, engBlock);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tank_tx130_sabre_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const body = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.05, 4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 }));
        body.rotation.x = Math.PI / 2;
        body.scale.set(1.15, 1, 0.28);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 1.35), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
        const turret = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.42), new THREE.MeshStandardMaterial({ color: 0x475569 }));
        turret.position.set(0, 0.28, -0.25);
        hangarActiveGroup.add(body, stripe, turret);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'darth_maul_double_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.45, 22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b1.position.y = 1.55;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        b2.position.y = -1.55;
        hangarActiveGroup.add(hilt, b1, b2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_naboo_theed_generator", name: "Плазменный комплекс Тида (Дуэль судеб — 32 ДБЯ)", sector: "Среднее Кольцо", coords: "O-17", x: 1.12, z: 1.56, color: 0xef4444,
      control: { "-3956": "Недра Тида", "-1000": "Энергокомплекс Набу", "-22": "Гибель Квай-Гона Джинна и рассечение Дарта Мола Оби-Ваном", "-14": "Имперский энергоузел", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Многоярусные плазменные мосты и лазерные барьеры дворца Тида, где сошлись Квай-Гон, Оби-Ван и Дарт Мол." },
    { id: "pl_lotho_minor_junk", name: "Лото-Минор (Планета-свалка выживания Дарта Мола)", sector: "Внешнее Кольцо", coords: "S-17", x: 3.06, z: 2.28, color: 0xd97706,
      control: { "-3956": "Свалка отходов", "-1000": "Мусорный мир", "-22": "Логово безумного Дарта Мола на паучьих ногах (Находка Саважа Опресса)", "-14": "Заброшенная свалка", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Токсичный мир гигантских гор металлолома, где Дарт Мол двенадцать лет выживал на одной лишь ненависти к Оби-Вану." },
    { id: "pl_ord_mantell_crimson", name: "Орд-Мантелл (База Чёрного солнца и бой с Сидиусом)", sector: "Среднее Кольцо", coords: "L-7", x: 0.16, z: -1.16, color: 0xdc2626,
      control: { "-3956": "Форпост Республики", "-1000": "Торговый узел", "-22": "Штаб синдиката «Коллектив теней» Дарта Мола (Пленение Дуку и Гривуса)", "-14": "Имперский гарнизон", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Индустриальный мир свалок и каньонов, где Дарт Мол захватил в плен графа Дуку и генерала Гривуса." },
    { id: "pl_tatooine_maul_grave", name: "Костёр в песках Татуина (Финальная дуэль Оби-Вана и Мола)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.45, z: 1.55, color: 0xfacc15,
      control: { "-3956": "Дюны Татуина", "-1000": "Дюны Татуина", "-22": "Дюны Татуина", "-14": "«Он отомстит за нас» — гибель Дарта Мола на руках Оби-Вана (2 ДБЯ)", "4": "Пески Татуина", "34": "Пески Татуина" },
      brief: "Ночной костёр в Дюнном море, где Оби-Ван Кеноби одним ударом завершил многолетнюю вражду с Дартом Молом." },
    { id: "pl_coruscant_quigon_meditation", name: "Балкон Квай-Гона Джинна (Храм Джедаев, Корусант)", sector: "Центральные Миры", coords: "0, 0, 33", x: -0.03, z: 0.07, color: 0x34d399,
      control: { "-3956": "Терраса Храма", "-1000": "Терраса Храма", "-22": "Разговор Квай-Гона и юного Энакина Скайуокера о мидихлорианах", "-14": "Имперский дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Открытая каменная терраса Храма джедаев, откуда Квай-Гон наставлял юного Энакина слушать волю Живой Силы." },
    { id: "pl_raxus_secundus_capital", name: "Раксус-Секундус (Столица Конфедерации — Сенат КНС)", sector: "Внешнее Кольцо", coords: "S-5", x: 2.59, z: -2.18, color: 0x3b82f6,
      control: { "-3956": "Садовый мир", "-1000": "Мир вилл и парков", "-22": "Парламент Конфедерации независимых систем (Мина Бонтери)", "-14": "Оккупация Империи", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Зелёный курортный мир с античными колоннадами, где заседал гражданский Сенат Конфедерации." },
    { id: "pl_agamar_droid_garrison", name: "Агамар (Последний бастион сепаратистских дроидов)", sector: "Внешнее Кольцо", coords: "M-5", x: 0.66, z: -2.26, color: 0x94a3b8,
      control: { "-3956": "Аграрный мир", "-1000": "Аграрный мир", "-22": "Позиции тактического дроида Калани", "-14": "Примирение Рекса, Кэнана, Эзры и супертактического дроида Калани", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Туманный мир заброшенных полей сражений, где ветераны Республики и КНС впервые объединились против Империи." },
    { id: "pl_naboo_theed_funeral", name: "Храм погребального огня Тида (Прощание с Квай-Гоном)", sector: "Среднее Кольцо", coords: "O-17", x: 1.13, z: 1.53, color: 0xf97316,
      control: { "-3956": "Святилище Тида", "-1000": "Святилище Тида", "-22": "Кремация Квай-Гона Джинна («Всегда двое их: учитель и ученик»)", "-14": "Святилище Тида", "4": "Святилище Тида", "34": "Святилище Тида" },
      brief: "Величественный колонный зал Набу, где Совет джедаев впервые осознал возвращение ситхов." },
    { id: "pl_unknown_rim_122", name: "Сектор Внешняя Дымка / Рубеж-320", sector: "Дикое Пространство", coords: "Z-17", x: 3.99, z: 1.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_123", name: "Сектор Дальний Стык / Хаос-325", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 0.45, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "titan_y85_dropship_3d", name: "Десантный барк Y-85 «Титан» (Империя)", type: "Вместимость: 4 шагохода AT-AT / Битва при Хоте", articleId: "ship_titan_y85_z95_headhunter",
      desc: "Колоссальный коробчатый десантный корабль Империи с четырьмя поворотными двигательными гондолами для высадки шагоходов." },
    { id: "z95_headhunter_3d", name: "Истребитель Z-95 «Охотник за головами» (Клоны)", type: "Прямой предшественник X-wing / Инком-Субпро", articleId: "ship_titan_y85_z95_headhunter",
      desc: "Классический одноместный истребитель Республики с двумя крыльями и турбинами на законцовках, на котором летали 501-й легион и Понг Крелл." },
    { id: "quigon_jinn_saber_3d", name: "Световой меч мастера Квай-Гона Джинна", type: "Ребристая чёрная рукоять / Изумрудный клинок", articleId: "arsenal_quigon_jinn_saber",
      desc: "Лаконичный и надёжный меч наставника Оби-Вана Кеноби с длинными продольными рёбрами хвата и ярко-зелёным лезвием." }
);

const _v87LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v87LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'titan_y85_dropship_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 2.2), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 }));
        [[-0.78, 0.75], [0.78, 0.75], [-0.78, -0.75], [0.78, -0.75]].forEach(([ex, ez]) => {
            const pod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.55), new THREE.MeshStandardMaterial({ color: 0x334155 }));
            pod.position.set(ex, 0.1, ez);
            hangarActiveGroup.add(pod);
        });
        hangarActiveGroup.add(hull);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'z95_headhunter_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        nose.rotation.x = Math.PI / 2;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 1.35), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
        const wing = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.05, 0.42), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        wing.position.z = -0.35;
        hangarActiveGroup.add(nose, stripe, wing);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'quigon_jinn_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.105, 1.2, 22), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 }));
        hilt.position.y = -0.8;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.25, 22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 }));
        cap.position.y = -0.25;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0x16a34a }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, cap, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_stewjon_obiwan_birth", name: "Стьюджон (Родной мир Оби-Вана Кеноби)", sector: "Внешнее Кольцо", coords: "S-13", x: 2.77, z: 0.62, color: 0x38bdf8,
      control: { "-3956": "Степной мир", "-1000": "Аграрные поселения", "-22": "Родина мастера-джедая Оби-Вана Кеноби", "-14": "Галактическая Империя", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Спокойный равнинный мир Внешнего Кольца, где родился будущий наставник Энакина и Люка Скайуокеров." },
    { id: "pl_utapau_sinkhole_city", name: "Пау-Сити (Провал на Утапау — Дуэль с Гривусом)", sector: "Внешнее Кольцо", coords: "N-19", x: 0.94, z: 2.58, color: 0xf97316,
      control: { "-3956": "Карстовые воронки Утапау", "-1000": "Города в скальных колодцах", "-22": "Победа Оби-Вана Кеноби над генералом Гривусом и выстрел коммандера Коди", "-14": "Имперская оккупация", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Многоярусный город внутри гигантского скального провала на Утапау, где Оби-Ван сразился с Гривусом верхом на ящере Боге." },
    { id: "pl_mapuzo_quarry_duel", name: "Мапузо (Первая дуэль Оби-Вана и Дарта Вейдера)", sector: "Среднее Кольцо", coords: "O-10", x: 1.28, z: -0.22, color: 0xef4444,
      control: { "-3956": "Горнодобывающий мир", "-1000": "Фермерский мир", "-22": "Республика", "-14": "Тайный перевалочный пункт «Скрытого Пути» и схватка Вейдера с Кеноби (9 ДБЯ)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Опустошённый имперскими шахтами мир, где Оби-Ван Кеноби спас юную Лею и пережил огненную встречу с Дартом Вейдером." },
    { id: "pl_jabiim_hidden_path", name: "Джабиим (Тайный ангар сети «Скрытый Путь»)", sector: "Внешнее Кольцо", coords: "S-7", x: 2.61, z: -1.36, color: 0x64748b,
      control: { "-3956": "Дождливый мир", "-1000": "Шахты руды", "-22": "Ожесточённые бои Войн клонов", "-14": "Штаб Рокена и Талы Дурит (Спасение беглецов от Инквизитория)", "4": "Свободный мир", "34": "Ничего не известно" },
      brief: "Вечно затянутый грозовыми тучами мир, откуда повстанцы переправляли джедаев и чувствительных к Силе детей на новые планеты." },
    { id: "pl_moon_of_jabiim_duel", name: "Каменистая луна Джабиима (Реванш Оби-Вана и Вейдера)", sector: "Внешнее Кольцо", coords: "S-7", x: 2.64, z: -1.32, color: 0x38bdf8,
      control: { "-3956": "Безжизненная луна", "-1000": "Безжизненная луна", "-22": "Безжизненная луна", "-14": "Раскол маски Вейдера клинком Оби-Вана («Ты не убивал Энакина — это сделал я»)", "4": "Безжизненная луна", "34": "Безжизненная луна" },
      brief: "Поле острых каменных пиков, где Оби-Ван Кеноби вновь обрёл полную связь с Силой и одолел Дарта Вейдера в 9 ДБЯ." },
    { id: "pl_naboo_palpatine_residence", name: "Резиденция дома Палпатинов (Озёрный край Набу)", sector: "Среднее Кольцо", coords: "O-17", x: 1.09, z: 1.63, color: 0xdc2626,
      control: { "-3956": "Владения рода Палпатинов", "-1000": "Аристократия Тида", "-22": "Родина Шива Палпатина (Дарта Сидиуса)", "-14": "Запретная имперская зона", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Родовое поместье на Набу, где юный Шив Палпатин встретил своего учителя мууна Дарта Плэгаса Мудрого." },
    { id: "pl_death_star_tractor_beam", name: "Генератор притягивающего луча («Звезда Смерти I»)", sector: "Внешнее Кольцо", coords: "Подвижный", x: 1.71, z: -1.91, color: 0x0ea5e9,
      control: { "-3956": "Не существовал", "-1000": "Не существовал", "-22": "Проектирование", "-14": "Отключение луча Беном Кеноби ради побега «Сокола» (0 ДБЯ)", "4": "Пояс обломков", "34": "Пояс обломков" },
      brief: "Узкий карниз над бездонной шахтой первой «Звезды Смерти», по которому Оби-Ван пробрался мимо патруля штурмовиков." },
    { id: "pl_death_star_hangar_327", name: "Стыковочный отсек 327 («Звезда Смерти I»)", sector: "Внешнее Кольцо", coords: "Подвижный", x: 1.73, z: -1.93, color: 0xf43f5e,
      control: { "-3956": "Не существовал", "-1000": "Не существовал", "-22": "Проектирование", "-14": "Вознесение Бена Кеноби в Силу на глазах у Люка и Вейдера (0 ДБЯ)", "4": "Пояс обломков", "34": "Пояс обломков" },
      brief: "Коридор перед ангаром «Тысячелетнего сокола», где Оби-Ван Кеноби поднял свой меч и стал единым с Силой." },
    { id: "pl_hoth_ridge_titan_drop", name: "Ледяной перевал Хота (Высадка транспортов Y-85)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.29, z: 2.38, color: 0xbae6fd,
      control: { "-3956": "Ледник Хота", "-1000": "Ледник Хота", "-22": "Ледник Хота", "-14": "Ледник Хота", "4": "Выгрузка отряда «Буран» (Шагоходы AT-AT и AT-ST, 3 ПБЯ)", "34": "Ледяная пустошь" },
      brief: "Северный горный хребет за пределами энергетического щита базы «Эхо», где приземлились десантные барки Y-85 «Титан»." },
    { id: "pl_unknown_rim_124", name: "Сектор Внешняя Дымка / Рубеж-330", sector: "Дикое Пространство", coords: "Z-34", x: 3.99, z: 3.92, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_125", name: "Сектор Дальний Стык / Хаос-335", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_126", name: "Сектор Крайний Предел / Окраина-335", sector: "Дикое Пространство", coords: "Z-2", x: 3.99, z: -2.75, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированная окраина галактики. Ничего не известно." },
    { id: "pl_unknown_rim_127", name: "Сектор Тёмная Вуаль / Хаос-340", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: 3.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." },
    { id: "pl_unknown_rim_128", name: "Сектор Пустота Края / Рубеж-340", sector: "Дикое Пространство", coords: "Z-12", x: 3.99, z: 0.25, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_129", name: "Сектор Тихий Горизонт / Хаос-345", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -0.65, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Неисследованная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "tie_sf_special_3d", name: "Истребитель спецназа Первого Ордена TIE/sf", type: "Двухместный + гипердвигатель / По и Финн", articleId: "ship_victory_sd_tiesf",
      desc: "Чёрно-красный элитный TIE-истребитель с кормовой турелью, на котором Финн и По Дэмерон сбежали с разрушителя «Финализатор»." },
    { id: "victory_star_destroyer_3d", name: "Звёздный разрушитель типа «Победа» (Victory I)", type: "Длина: 900 м / Боковые атмосферные стабилизаторы", articleId: "ship_victory_sd_tiesf",
      desc: "Ранний звёздный разрушитель конца Войн клонов с характерными боковыми крыльями и ракетными батареями." },
    { id: "sidious_electrum_saber_3d", name: "Световой меч Дарта Сидиуса (Сплав электрума)", type: "Позолота и фрик / Дуэль в Сенате", articleId: "arsenal_sidious_electrum_saber",
      desc: "Изящный компактный меч Императора с отделкой из золота-электрума, который Сидиус прятал внутри статуи на Корусанте." }
);

const _v88LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v88LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'tie_sf_special_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 }));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.35, 0.92), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wL.position.x = -0.85;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        wR.position.x = 0.85;
        hangarActiveGroup.add(pod, stripe, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'victory_star_destroyer_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.65, 4), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1, 1, 0.24);
        const fins = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.55), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        fins.position.z = -0.65;
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.22), new THREE.MeshStandardMaterial({ color: 0xcbd5e1 }));
        bridge.position.set(0, 0.26, -0.75);
        hangarActiveGroup.add(hull, fins, bridge);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'sidious_electrum_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.05, 24), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.95, roughness: 0.15 }));
        hilt.position.y = -0.8;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.35, 24), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85 }));
        cap.position.y = -0.85;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 2.65, 20), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
        blade.position.y = 1.1;
        hangarActiveGroup.add(hilt, cap, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(true);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_csilla_chiss_ascendancy", name: "Ксилла (Ледяная столица Доминации чиссов)", sector: "Неизведанные Регионы", coords: "F-8", x: -2.14, z: -0.94, color: 0x38bdf8,
      control: { "-3956": "Доминация чиссов", "-1000": "Правящие семьи чиссов", "-22": "Миссия офицера Митт'рау'нуруодо (Трауна) и Энакина на Батуу", "-14": "Столица в ледяных пещерах", "4": "Доминация чиссов", "34": "Доминация чиссов" },
      brief: "Покрытый вечными ледниками родной мир синекожих тактиков-чиссов, живущих в подземных геотермальных городах." },
    { id: "pl_batuu_black_spire", name: "Аванпост Чёрный Шпиль (Батуу — Встреча Энакина и Трауна)", sector: "Внешнее Кольцо", coords: "G-15", x: -1.78, z: 1.54, color: 0x64748b,
      control: { "-3956": "Древние окаменевшие деревья", "-1000": "Торговый форпост", "-22": "Совместная операция Энакина Скайуокера и молодого Трауна", "-14": "Перевалочный пункт контрабандистов", "4": "База Ви Моради и Сопротивления", "34": "Аванпост Сопротивления" },
      brief: "Уединённый мир на краю Неизведанных Регионов со шпилями древних окаменевших деревьев, где Энакин впервые встретил Трауна." },
    { id: "pl_mandalore_siege_throne", name: "Осада Сандари (Дуэль Асоки Тано и Дарта Мола)", sector: "Внешнее Кольцо", coords: "O-7", x: 1.32, z: -1.72, color: 0x38bdf8,
      control: { "-3956": "Столица Мандалора", "-1000": "Столица Мандалора", "-22": "Пленение Дарта Мола Асокой Тано и 332-й ротой (19 ДБЯ)", "-14": "Имперский гарнизон", "4": "Руины купола", "34": "Новый Мандалор" },
      brief: "Высокие балки под разбитым витражным куполом Сандари, где Асока Тано одолела Дарта Мола в финале Войн клонов." },
    { id: "pl_malachor_sith_temple", name: "Древний Храм Ситхов (Малакор — Бой Асоки и Вейдера)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.86, z: -2.54, color: 0xef4444,
      control: { "-3956": "Великая битва джедаев и ситхов", "-1000": "Окаменевшее поле боя", "-22": "Заброшенный храм", "-14": "«Я не оставлю тебя» — схватка Асоки с Дартом Вейдером и спасение Эзрой (3 ДБЯ)", "4": "Руины храма", "34": "Руины храма" },
      brief: "Черная пирамида-супероружие на Малакоре, где Асока рассекла маску Дарта Вейдера и увидела глаза своего учителя Энакина." },
    { id: "pl_world_between_worlds", name: "Мир Между Мирами (Звёздные порталы Силы)", sector: "Дикое Пространство", coords: "Вне времени", x: 3.35, z: -2.85, color: 0xc084fc,
      control: { "-3956": "Перекрёсток времени и пространства Силы", "-1000": "Звёздные тропы", "-22": "Звёздные тропы", "-14": "Спасение Асоки Тано Эзрой Бриджером от удара Вейдера", "4": "Духовное испытание Асоки и Энакина Скайуокера (9 ПБЯ)", "34": "Вне времени" },
      brief: "Мистическое измерение светящихся троп и порталов в Силе, соединяющее все моменты прошлого и будущего галактики." },
    { id: "pl_jakku_orbit_finalizer", name: "Орбита Джакку (Побег По и Финна с «Финализатора»)", sector: "Внутреннее Кольцо", coords: "I-13", x: -1.14, z: 0.86, color: 0xdc2626,
      control: { "-3956": "Орбита Джакку", "-1000": "Орбита Джакку", "-22": "Орбита Джакку", "-14": "Орбита Джакку", "4": "Орбита Джакку", "34": "Угон истребителя TIE/sf По Дэмероном и FN-2187 (34 ПБЯ)" },
      brief: "Точка над пустыней Джакку, откуда бывший штурмовик Финн и пилот По Дэмерон вырвались с флагмана Кайло Рена." },
    { id: "pl_coruscant_chancellor_statue", name: "Неоридийская статуя Канцлера (Тайник меча Сидиуса)", sector: "Центральные Миры", coords: "0, 0, 34", x: -0.02, z: 0.08, color: 0xfacc15,
      control: { "-3956": "Галерея Сената", "-1000": "Галерея Сената", "-22": "Извлечение Палпатином меча из статуи перед боем с Мейсом Винду", "-14": "Имперский центр", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Скульптура из редкого неоридиума в кабинете Палпатина, внутри которой владыка ситхов десятилетиями прятал свой световой меч." },
    { id: "pl_lothal_capital_dome", name: "Купол Капитолия Лотала (Победа над флотом Трауна)", sector: "Внешнее Кольцо", coords: "U-7", x: 3.05, z: -1.61, color: 0x38bdf8,
      control: { "-3956": "Столица Лотала", "-1000": "Столица Лотала", "-22": "Республика", "-14": "Увод крейсера «Химера» с Трауном и Эзрой китами пёрргилами (1 ДБЯ)", "4": "Свободный мир", "34": "Свободный мир" },
      brief: "Имперский командный купол Лотала, чей обзорный зал космические киты пёрргилы унесли в другую галактику вместе с Трауном и Эзрой." },
    { id: "pl_unknown_rim_130", name: "Сектор Внешняя Дымка / Рубеж-350", sector: "Дикое Пространство", coords: "Z-35", x: 3.99, z: 3.88, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_131", name: "Сектор Дальний Стык / Хаос-355", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.88, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "raider_corvette_3d", name: "Имперский корвет типа «Рейдер» («Корвус»)", type: "Длина: 150 м / Флагман отряда «Инферно»", articleId: "ship_raider_corvus_tieba",
      desc: "Быстроходный клиновидный противоистребительный корвет с крыльями в стиле TIE, на котором Иден Версио сражалась за Империю, а затем за Новую Республику." },
    { id: "tie_ba_baron_3d", name: "Перехватчик Первого Ордена TIE/ba «Барон»", type: "Алая окраска / Майор Элрик Вонрег", articleId: "ship_raider_corvus_tieba",
      desc: "Сверхманёвренный экспериментальный перехватчик асов Первого Ордена с обратными изогнутыми крыльями и дефлекторными щитами." },
    { id: "ezra_green_saber_3d", name: "Второй световой меч Эзры Бриджера (Лотал)", type: "Классическая рукоять / Изумрудный клинок", articleId: "arsenal_ezra_second_saber",
      desc: "Собранный Эзрой на Лотале меч с зелёным кристаллом, который он оставил Сабин Врен перед уходом с Трауном в другую галактику." }
);

const _v89LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v89LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'raider_corvette_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.45, 4), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1.1, 1, 0.28);
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 1.35), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        wL.position.set(-0.55, 0, -0.35);
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 1.35), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        wR.position.set(0.55, 0, -0.35);
        hangarActiveGroup.add(hull, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'tie_ba_baron_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6 }));
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 1.55), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        wL.rotation.z = -0.22;
        wL.position.x = -0.82;
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 1.55), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        wR.rotation.z = 0.22;
        wR.position.x = 0.82;
        hangarActiveGroup.add(pod, wL, wR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'ezra_green_saber_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 1.15, 22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88 }));
        hilt.position.y = -0.8;
        const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.22, 22), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        guard.position.y = -0.26;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 20), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
        blade.position.y = 1.15;
        hangarActiveGroup.add(hilt, guard, blade);
        hangarActiveGroup.rotation.z = 0.25;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_vardos_jinata_city", name: "Вардос (Родной мир Иден Версио — Операция «Пепел»)", sector: "Центральные Миры", coords: "K-10", x: -0.24, z: -0.18, color: 0xef4444,
      control: { "-3956": "Мир Центральных Миров", "-1000": "Академия будущих лидеров", "-22": "Республика", "-14": "Верный имперский мир", "4": "Выжжен климатическими спутниками по приказу Палпатина (Переход Иден к Альянсу)", "34": "Руины" },
      brief: "Утопический город из белого камня и алых деревьев, уничтоженный самой Империей в ходе посмертного плана Палпатина «Пепел»." },
    { id: "pl_pillio_emperor_observatory", name: "Пиллио (Коралловые пещеры и обсерватория Императора)", sector: "Среднее Кольцо", coords: "Q-15", x: 2.12, z: 1.44, color: 0x06b6d4,
      control: { "-3956": "Океан и рифы", "-1000": "Океан и рифы", "-22": "Необитаемый мир", "-14": "Тайное хранилище артефактов Палпатина", "4": "Встреча Люка Скайуокера и Дела Мико — обретение звёздного компаса (4 ПБЯ)", "34": "Свободный мир" },
      brief: "Живописный мир гигантских разноцветных кораллов, где Люк Скайуокер помог имперскому агенту Делу Мико и нашёл компас пути на Эч-То." },
    { id: "pl_jakku_graveyard_ravager", name: "Крушение суперразрушителя «Опустошитель» (Джакку)", sector: "Внутреннее Кольцо", coords: "I-13", x: -1.09, z: 0.96, color: 0xf59e0b,
      control: { "-3956": "Пустыня Джакку", "-1000": "Пустыня Джакку", "-22": "Пустыня Джакку", "-14": "Пустыня Джакку", "4": "Решающая победа Новой Республики над Империей (5 ПБЯ)", "34": "Кладбище гигантских кораблей (Дом Рей)" },
      brief: "Исполинский остов 19-километрового флагмана, рухнувшего в пески Джакку в финальной битве Галактической гражданской войны." },
    { id: "pl_lothal_jedi_temple_portal", name: "Храм Джедаев на Лотале (Врата в Мир Между Мирами)", sector: "Внешнее Кольцо", coords: "U-7", x: 3.02, z: -1.64, color: 0x38bdf8,
      control: { "-3956": "Каменный храм", "-1000": "Святилище Силы", "-22": "Скрытый храм", "-14": "Испытания Кэнана и Эзры и открытие портала с росписью Богов Мортиса", "4": "Запечатанные руины", "34": "Запечатанные руины" },
      brief: "Уходящий под землю древний храм в степях Лотала, где Кэнан Джаррус получил титул рыцаря-джедая." },
    { id: "pl_malachor_ezra_holocron", name: "Обелиск ситхов (Находка голокрона Эзрой на Малакоре)", sector: "Внешнее Кольцо", coords: "S-4", x: 2.83, z: -2.51, color: 0xdc2626,
      control: { "-3956": "Сердце храма", "-1000": "Сердце храма", "-22": "Сердце храма", "-14": "Ослепление Кэнана Джарруса Дартом Молом (3 ДБЯ)", "4": "Руины", "34": "Руины" },
      brief: "Внутреннее святилище пирамиды Малакора, где Кэнан Джаррус потерял зрение, но обрёл истинное видение через Силу." },
    { id: "pl_castilon_colossus_station", name: "Заправочная станция «Колосс» (Океан Кастилона)", sector: "Внешнее Кольцо", coords: "R-18", x: 2.48, z: 2.38, color: 0x34d399,
      control: { "-3956": "Безбрежный океан", "-1000": "Безбрежный океан", "-22": "Безбрежный океан", "-14": "Строительство платформы", "4": "Гонки эскадрильи «Асы»", "34": "Побег станции в гиперпространство от Первого Ордена (Казуда Зионо)" },
      brief: "Гигантская плавучая платформа-город в океане Кастилона, оказавшаяся полноценным межзвёздным кораблём." },
    { id: "pl_peridea_noti_village", name: "Кочевой караван ноти (Равнины Перидеи)", sector: "Дикое Пространство", coords: "Другая галактика", x: 3.79, z: -2.88, color: 0x4ade80,
      control: { "-3956": "Степи Перидеи", "-1000": "Степи Перидеи", "-22": "Степи Перидеи", "-14": "Убежище изгнанного Эзры Бриджера среди мирного народа ноти", "4": "Встреча Эзры Бриджера с Сабин Врен и Асокой Тано (9 ПБЯ)", "34": "Свободный караван" },
      brief: "Передвижное поселение миролюбивых панцирных существ ноти, приютивших Эзру Бриджера в далёкой галактике." },
    { id: "pl_coruscant_temple_knighting", name: "Зал посвящения в рыцари (Храм Джедаев, Корусант)", sector: "Центральные Миры", coords: "0, 0, 35", x: 0.01, z: -0.07, color: 0x38bdf8,
      control: { "-3956": "Священный зал", "-1000": "Священный зал", "-22": "Церемония отсечения косички падавана при посвящении в рыцари", "-14": "Имперский дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Полутёмный зал с белыми лазерными лучами, в котором магистрат Ордена посвящал падаванов в рыцари-джедаи." },
    { id: "pl_unknown_rim_132", name: "Сектор Внешняя Дымка / Рубеж-360", sector: "Дикое Пространство", coords: "Z-36", x: 3.99, z: 3.72, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_133", name: "Сектор Дальний Стык / Хаос-365", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.35, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
HANGAR_3D_CATALOG.push(
    { id: "bwing_asf01_3d", name: "Штурмовой истребитель B-wing (Проект «Шантипол»)", type: "Гироскопическая кабина / Инженер Куарри", articleId: "ship_bwing_awing_fighters",
      desc: "Крестообразный тяжёлый ударный истребитель Альянса с вращающимся вокруг оси крылом и композитной лучевой пушкой." },
    { id: "awing_rz1_3d", name: "Перехватчик Альянса RZ-1 A-wing (Зелёная эскадрилья)", type: "Сверхсветовая скорость / Таран «Палача»", articleId: "ship_bwing_awing_fighters",
      desc: "Самый быстрый клиновидный перехватчик Восстания с двумя мощными двигателями, пробивший мостик суперразрушителя при Эндоре." },
    { id: "temple_guard_pike_3d", name: "Двухклинковая пика Стража Храма джедаев", type: "Складная рукоять / Золотисто-жёлтые клинки", articleId: "arsenal_temple_guard_pike",
      desc: "Церемониальное и боевое оружие безликих Стражей Храма на Корусанте с двумя ярко-жёлтыми плазменными лезвиями." }
);

const _v90LoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _v90LoadHangar3DModel(item);
    if (!hangarScene) return;

    if (item.id === 'bwing_asf01_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const mainWing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.55, 0.48), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        const pod = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshStandardMaterial({ color: 0xb91c1c }));
        pod.position.y = 1.25;
        const sideW = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.36), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        sideW.position.y = -0.25;
        hangarActiveGroup.add(mainWing, pod, sideW);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'awing_rz1_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.85, 3), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1.15, 1, 0.28);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 1.15), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        const eL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.75, 14), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        eL.rotation.x = Math.PI / 2;
        eL.position.set(-0.34, 0.08, -0.75);
        const eR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.75, 14), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        eR.rotation.x = Math.PI / 2;
        eR.position.set(0.34, 0.08, -0.75);
        hangarActiveGroup.add(hull, stripe, eL, eR);
        hangarScene.add(hangarActiveGroup);
    } else if (item.id === 'temple_guard_pike_3d') {
        if (hangarActiveGroup) hangarScene.remove(hangarActiveGroup);
        hangarActiveGroup = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.35, 20), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9 }));
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        b1.position.y = 1.5;
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.75, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        b2.position.y = -1.5;
        hangarActiveGroup.add(hilt, b1, b2);
        hangarActiveGroup.rotation.z = 0.65;
        hangarScene.add(hangarActiveGroup);
        SoundEngine.playLightsaber(false);
    }
};
GALAXY_PLANETS_DATA.push(
    { id: "pl_shantipole_bwing_lab", name: "Шантипол (Мастерская Куарри — Родина B-wing)", sector: "Внешнее Кольцо", coords: "S-12", x: 2.68, z: 0.18, color: 0x38bdf8,
      control: { "-3956": "Штормовой газовый мир", "-1000": "Платформы мон-каламари", "-22": "Верфи Куарри", "-14": "Испытание прототипа B-wing Герой Синдуллой (3 ДБЯ)", "4": "Верфи Новой Республики", "34": "Свободный сектор" },
      brief: "Платформа среди грозовых облаков, где гениальный инженер-мон-каламари Куарри создал тяжёлый штурмовик B-wing." },
    { id: "pl_lira_san_lasat_home", name: "Лира-Сан (Истинная прародина расы ласатов)", sector: "Дикое Пространство", coords: "Неизведанный вихрь", x: 3.58, z: -2.68, color: 0xa855f7,
      control: { "-3956": "Древняя цивилизация ласатов", "-1000": "Забытый мир за гравитационной аномалией", "-22": "Затерянный мир", "-14": "Открытие пути сквозь туманность Зебом Оррелиозом, Каллусом и Эзрой", "4": "Возрождённый мир ласатов", "34": "Свободный мир" },
      brief: "Спрятанная внутри непроходимой звёздной туманности планета, где миллионы ласатов обрели новый дом после гибели Ласана." },
    { id: "pl_lasan_zeb_homeland", name: "Ласан (Опустошённая родина Зеба Оррелиоза)", sector: "Внешнее Кольцо", coords: "S-18", x: 2.91, z: 2.44, color: 0xef4444,
      control: { "-3956": "Королевство Ласан", "-1000": "Высокая почётная гвардия", "-22": "Республика", "-14": "Геноцид ласатов агентом Каллусом и имперскими дезинтеграторами T-7", "4": "Восстанавливаемый мир", "34": "Свободный мир" },
      brief: "Родной мир капитана гвардии Гаразеба «Зеба» Оррелиоза, разрушенный Империей в первые годы оккупации." },
    { id: "pl_bahryn_geonosis_moon", name: "Барин (Ледяная луна Джеонозиса — Примирение Зеба и Каллуса)", sector: "Внешнее Кольцо", coords: "R-16", x: 2.69, z: 1.71, color: 0xbae6fd,
      control: { "-3956": "Ледяная луна", "-1000": "Ледяная луна", "-22": "Орбита Джеонозиса", "-14": "Вынужденное выживание Зеба Оррелиоза и агента Каллуса у костра (3 ДБЯ)", "4": "Ледяная луна", "34": "Ледяная луна" },
      brief: "Продуваемая ледяными бурями луна, где заклятые враги Зеб и агент ИББ Каллус спасли друг другу жизнь и стали друзьями." },
    { id: "pl_ryloth_syndulla_home", name: "Поместье Чама Синдуллы (Провинция Танн, Рилот)", sector: "Внешнее Кольцо", coords: "R-17", x: 2.49, z: 2.18, color: 0x22c55e,
      control: { "-3956": "Долина Рилота", "-1000": "Родовое имение Синдулл", "-22": "Штаб бойцов за свободу Рилота Чама Синдуллы и юной Геры", "-14": "Имперская оккупация", "4": "Новая Республика", "34": "Свободный мир" },
      brief: "Скальное поместье на Рилоте, где выросла будущий генерал Новой Республики Гера Синдулла." },
    { id: "pl_endor_executor_bridge", name: "Мостик «Палача» (Таран Арвела Кринида на A-wing)", sector: "Внешнее Кольцо", coords: "H-16", x: -1.49, z: 1.91, color: 0xf97316,
      control: { "-3956": "Орбита Эндора", "-1000": "Орбита Эндора", "-22": "Орбита Эндора", "-14": "Орбита Эндора", "4": "Гибель адмирала Пиетта и флагмана «Палач» (4 ПБЯ)", "34": "Чистая орбита" },
      brief: "Командный мостик 19-километрового суперразрушителя, в который направил свой горящий A-wing пилот Арвел Кринид." },
    { id: "pl_coruscant_temple_trial_hall", name: "Зал суда Ордена джедаев (Процесс над Асокой Тано)", sector: "Центральные Миры", coords: "0, 0, 36", x: -0.04, z: 0.03, color: 0xfacc15,
      control: { "-3956": "Зал трибунала", "-1000": "Зал трибунала", "-22": "Исключение Асоки Тано из Ордена перед судом Республики (19 ДБЯ)", "-14": "Имперский дворец", "4": "Новая Республика", "34": "Новая Республика" },
      brief: "Мрачный зал с высокими колоннами, где Высший совет джедаев отрёкся от Асоки Тано в присутствии Стражей Храма." },
    { id: "pl_hoth_echo_shield_generator", name: "Главный генератор щита базы «Эхо» (Хот)", sector: "Внешнее Кольцо", coords: "K-18", x: -0.32, z: 2.36, color: 0x38bdf8,
      control: { "-3956": "Ледник Хота", "-1000": "Ледник Хота", "-22": "Ледник Хота","-14": "Ледник Хота", "4": "Уничтожен залпом шагоходов AT-AT генерала Вирса (3 ПБЯ)", "34": "Ледяные руины" },
      brief: "Четырёхдисковый энергореактор на снежной равнине Хота, прикрывавший базу повстанцев от орбитальной бомбардировки." },
    { id: "pl_unknown_rim_134", name: "Сектор Внешняя Дымка / Рубеж-370", sector: "Дикое Пространство", coords: "Z-37", x: 3.99, z: 3.52, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Некартографированный край галактического диска. Ничего не известно." },
    { id: "pl_unknown_rim_135", name: "Сектор Дальний Стык / Хаос-375", sector: "Неизведанные Регионы", coords: "Неизвестно", x: -3.99, z: -3.05, color: 0x475569,
      control: { "-3956": "Ничего не известно", "-1000": "Ничего не известно", "-22": "Ничего не известно", "-14": "Ничего не известно", "4": "Ничего не известно", "34": "Ничего не известно" },
      brief: "Гравитационная аномалия в Неизведанных Регионах. Ничего не известно." }
);
(function initHoloOmniNavigation() {
    const header = document.querySelector('header, nav, .navbar, .tabs') || document.body.firstElementChild;
    if (!header) return;

    const bar = document.createElement('div');
    bar.className = 'holo-omni-bar';
    bar.innerHTML = '<input type="text" id="holoOmniInput" class="holo-omni-input" placeholder="Сквозной поиск по архиву: планеты (735), 3D-модели (131), герои, мечи...">' +
        '<button id="btnRandomJump" class="hangar-tool-btn">[ Случайный гиперпрыжок ]</button>' +
        '<div id="holoOmniResults" class="holo-omni-results"></div>';
    header.insertAdjacentElement('afterend', bar);

    const input = document.getElementById('holoOmniInput');
    const resultsBox = document.getElementById('holoOmniResults');

    input.addEventListener('input', () => {
        const q = input.value.trim().toLowerCase();
        if (q.length < 2) { resultsBox.style.display = 'none'; return; }
        const hits = [];

        if (typeof SW_DATABASE !== 'undefined') {
            SW_DATABASE.forEach(a => {
                if ((a.title && a.title.toLowerCase().includes(q)) || (a.summary && a.summary.toLowerCase().includes(q))) {
                    hits.push({ type: 'article', label: a.title, tag: a.isCanon ? 'КАНОН' : 'ЛЕГЕНДЫ', tagClass: a.isCanon ? 'tag-canon' : 'tag-legends', data: a });
                }
            });
        }
        if (typeof HANGAR_3D_CATALOG !== 'undefined') {
            HANGAR_3D_CATALOG.forEach(m => {
                if (m.name && m.name.toLowerCase().includes(q)) {
                    hits.push({ type: '3d', label: m.name, tag: '3D-АНГАР', tagClass: 'tag-3d', data: m });
                }
            });
        }
        if (typeof GALAXY_PLANETS_DATA !== 'undefined') {
            GALAXY_PLANETS_DATA.forEach(p => {
                if ((p.name && p.name.toLowerCase().includes(q)) || (p.sector && p.sector.toLowerCase().includes(q))) {
                    hits.push({ type: 'planet', label: p.name + ' (' + p.sector + ')', tag: 'ГОЛОКАРТА', tagClass: 'tag-planet', data: p });
                }
            });
        }

        resultsBox.innerHTML = '';
        if (!hits.length) {
            resultsBox.innerHTML = '<div class="holo-omni-item"><span>Записей не найдено</span></div>';
        } else {
            hits.slice(0, 18).forEach(h => {
                const row = document.createElement('div');
                row.className = 'holo-omni-item';
                row.innerHTML = '<span>' + h.label + '</span><span class="holo-tag ' + h.tagClass + '">' + h.tag + '</span>';
                row.onclick = () => {
                    resultsBox.style.display = 'none';
                    input.value = '';
                    if (h.type === 'article' && typeof openArticleFrom3D === 'function') openArticleFrom3D(h.data.id);
                    if (h.type === '3d' && typeof open3DFromArticle === 'function') open3DFromArticle(h.data.id);
                    if (h.type === 'planet') {
                        const mapTab = document.querySelector('[data-tab="galaxy"], [data-section="galaxy"], #tab-galaxy');
                        if (mapTab) mapTab.click();
                        setTimeout(() => { if (typeof selectPlanet === 'function') selectPlanet(h.data); }, 120);
                    }
                };
                resultsBox.appendChild(row);
            });
        }
        resultsBox.style.display = 'block';
    });

    document.addEventListener('click', (e) => {
        if (!bar.contains(e.target)) resultsBox.style.display = 'none';
    });

    document.getElementById('btnRandomJump').onclick = () => {
        if (typeof SW_DATABASE !== 'undefined' && SW_DATABASE.length) {
            const rnd = SW_DATABASE[Math.floor(Math.random() * SW_DATABASE.length)];
            if (typeof openArticleFrom3D === 'function') openArticleFrom3D(rnd.id);
        }
    };
})();
let hangarWireframeMode = false;
let hangarScaleRefGroup = null;

(function initHangarUpgrades() {
    const selectEl = document.getElementById('hangarModelSelect');
    if (!selectEl) return;

    const toolbar = document.createElement('div');
    toolbar.className = 'hangar-toolbar';
    toolbar.innerHTML = '<button class="hangar-tool-btn active" data-cat="all">Все (131)</button>' +
        '<button class="hangar-tool-btn" data-cat="saber">Световые мечи и оружие</button>' +
        '<button class="hangar-tool-btn" data-cat="ship">Корабли и истребители</button>' +
        '<button class="hangar-tool-btn" data-cat="ground">Шагоходы и дроиды</button>' +
        '<button class="hangar-tool-btn" id="btnToggleWireframe">[ Режим: Голограмма-чертёж ]</button>' +
        '<button class="hangar-tool-btn" id="btnToggleScaleRef">[ Масштаб: Человек 1.8 м ]</button>';
    selectEl.insertAdjacentElement('beforebegin', toolbar);

    toolbar.querySelectorAll('[data-cat]').forEach(btn => {
        btn.onclick = () => {
            toolbar.querySelectorAll('[data-cat]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const cat = btn.dataset.cat;
            selectEl.innerHTML = '';
            HANGAR_3D_CATALOG.forEach(item => {
                const txt = (item.name + ' ' + item.type).toLowerCase();
                const isSaber = txt.includes('меч') || txt.includes('пика') || txt.includes('посох') || txt.includes('винтовка') || txt.includes('копьё') || txt.includes('глефа');
                const isGround = txt.includes('шагоход') || txt.includes('танк') || txt.includes('спидер') || txt.includes('дроид') || txt.includes('bb-8') || txt.includes('чоппер') || txt.includes('hk-47') || txt.includes('at-');
                let ok = true;
                if (cat === 'saber') ok = isSaber;
                if (cat === 'ground') ok = isGround;
                if (cat === 'ship') ok = !isSaber && !isGround;
                if (ok) {
                    const opt = document.createElement('option');
                    opt.value = item.id;
                    opt.textContent = item.name;
                    selectEl.appendChild(opt);
                }
            });
            if (selectEl.options.length && typeof loadHangar3DModel === 'function') {
                const first = HANGAR_3D_CATALOG.find(m => m.id === selectEl.value);
                if (first) loadHangar3DModel(first);
            }
        };
    });

    document.getElementById('btnToggleWireframe').onclick = function() {
        hangarWireframeMode = !hangarWireframeMode;
        this.classList.toggle('active', hangarWireframeMode);
        if (hangarActiveGroup) {
            hangarActiveGroup.traverse(obj => {
                if (obj.isMesh && obj.material) obj.material.wireframe = hangarWireframeMode;
            });
        }
    };

    document.getElementById('btnToggleScaleRef').onclick = function() {
        if (!hangarScene) return;
        if (hangarScaleRefGroup) {
            hangarScene.remove(hangarScaleRefGroup);
            hangarScaleRefGroup = null;
            this.classList.remove('active');
        } else {
            hangarScaleRefGroup = new THREE.Group();
            const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 10), mat);
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), mat);
            head.position.y = 0.32;
            hangarScaleRefGroup.add(body, head);
            hangarScaleRefGroup.position.set(-1.35, -0.65, 0.65);
            hangarScene.add(hangarScaleRefGroup);
            this.classList.add('active');
        }
    };
})();

const _upgradeLoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _upgradeLoadHangar3DModel(item);
    if (hangarActiveGroup && hangarWireframeMode) {
        hangarActiveGroup.traverse(obj => {if (obj.isMesh && obj.material) obj.material.wireframe = true;
        });
    }
};

document.addEventListener('click', () => {
    setTimeout(() => {
        const modal = document.querySelector('#articleModal, .article-modal, .modal.active, [data-article-view]');
        if (!modal || getComputedStyle(modal).display === 'none' || typeof SW_DATABASE === 'undefined') return;
        const titleEl = modal.querySelector('h2, h3, .modal-title, .article-title');
        if (!titleEl) return;
        const art = SW_DATABASE.find(a => titleEl.textContent.trim().includes(a.title));
        if (!art) return;

        let badge = modal.querySelector('.article-era-badge');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'holo-tag article-era-badge ' + (art.isCanon ? 'tag-canon' : 'tag-legends');
            badge.style.marginLeft = '10px';
            titleEl.appendChild(badge);
        }
        badge.textContent = art.isCanon ? 'КАНОН' : 'ЛЕГЕНДЫ';
        badge.className = 'holo-tag article-era-badge ' + (art.isCanon ? 'tag-canon' : 'tag-legends');

        let relBox = modal.querySelector('.related-lore-box');
        if (!relBox) {
            relBox = document.createElement('div');
            relBox.className = 'related-lore-box';
            const bodyContainer = modal.querySelector('.modal-body, .article-content') || titleEl.parentElement;
            bodyContainer.appendChild(relBox);
        }
        const related = SW_DATABASE.filter(x => x.id !== art.id && x.sub === art.sub).slice(0, 3);
        if (related.length) {
            relBox.innerHTML = '<strong>Связанные записи в архиве (' + art.sub + '):</strong><div class="related-lore-grid"></div>';
            const grid = relBox.querySelector('.related-lore-grid');
            related.forEach(r => {
                const c = document.createElement('div');
                c.className = 'related-lore-card';
                c.textContent = r.title;
                c.onclick = () => { if (typeof openArticleFrom3D === 'function') openArticleFrom3D(r.id); };
                grid.appendChild(c);
            });
        } else {
            relBox.innerHTML = '';
        }
    }, 80);
});
const HoloAudioFX = {
    enabled: true,
    ctx: null,
    beep(freq = 680, dur = 0.05, type = 'sine', vol = 0.04) {
        if (!this.enabled) return;
        try {
            if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            gain.gain.setValueAtTime(vol, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + dur);
        } catch (e) {}
    }
};

document.addEventListener('click', (e) => {
    if (e.target.closest('button, .holo-omni-item, .related-lore-card')) {
        HoloAudioFX.beep(760, 0.045, 'triangle', 0.035);
    }
});

const DatapadBookmarks = {
    key: 'sw_holocron_bookmarks_v1',
    getAll() {
        try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch (e) { return []; }
    },
    has(id) { return this.getAll().includes(id); },
    toggle(id) {
        let list = this.getAll();
        if (list.includes(id)) list = list.filter(x => x !== id);
        else list.push(id);
        localStorage.setItem(this.key, JSON.stringify(list));
        HoloAudioFX.beep(list.includes(id) ? 920 : 440, 0.08, 'sine', 0.05);
        this.updateCounter();
        return list.includes(id);
    },
    updateCounter() {
        const btn = document.getElementById('btnOpenDatapad');
        if (btn) btn.textContent = '[ Личный датапад: ' + this.getAll().length + ' ]';
    }
};

(function initTopHoloControls() {
    const titleEl = document.querySelector('h1, .brand, .logo');
    if (titleEl) titleEl.classList.add('holo-glitch-title');

    const omniBar = document.querySelector('.holo-omni-bar');
    if (!omniBar) return;

    const btnSound = document.createElement('button');
    btnSound.className = 'hangar-tool-btn active';
    btnSound.textContent = '[ Звук: ВКЛ ]';
    btnSound.onclick = () => {
        HoloAudioFX.enabled = !HoloAudioFX.enabled;
        btnSound.textContent = HoloAudioFX.enabled ? '[ Звук: ВКЛ ]' : '[ Звук: ВЫКЛ ]';
        btnSound.classList.toggle('active', HoloAudioFX.enabled);
        if (HoloAudioFX.enabled) HoloAudioFX.beep(880, 0.07);
    };

    const btnPad = document.createElement('button');
    btnPad.id = 'btnOpenDatapad';
    btnPad.className = 'hangar-tool-btn';
    btnPad.textContent = '[ Личный датапад: ' + DatapadBookmarks.getAll().length + ' ]';

    const modal = document.createElement('div');
    modal.className = 'datapad-modal-overlay';
    modal.id = 'datapadModal';
    modal.innerHTML = '<div class="datapad-modal-box"><div class="datapad-header"><strong>ЛИЧНЫЙ ДАТАПАД // СОХРАНЁННЫЕ ЗАПИСИ</strong><button class="hangar-tool-btn" id="closeDatapadModal">[ Закрыть ]</button></div><div id="datapadList"></div></div>';
    document.body.appendChild(modal);

    btnPad.onclick = () => {
        const listEl = document.getElementById('datapadList');
        const saved = DatapadBookmarks.getAll();
        listEl.innerHTML = '';
        if (!saved.length || typeof SW_DATABASE === 'undefined') {
            listEl.innerHTML = '<p style="color:#94a3b8;">В вашем датападе пока нет сохранённых записей. Откройте любую статью и нажмите «Сохранить в датапад».</p>';
        } else {
            saved.forEach(id => {
                const art = SW_DATABASE.find(a => a.id === id);
                if (!art) return;
                const row = document.createElement('div');
                row.className = 'holo-omni-item';
                row.innerHTML = '<span>' + art.title + '</span><div><button class="hangar-tool-btn" data-open="' + art.id + '">[ Открыть ]</button> <button class="hangar-tool-btn" data-del="' + art.id + '">[ Удалить ]</button></div>';
                row.querySelector('[data-open]').onclick = () => {
                    modal.style.display = 'none';
                    if (typeof openArticleFrom3D === 'function') openArticleFrom3D(art.id);
                };
                row.querySelector('[data-del]').onclick = () => {
                    DatapadBookmarks.toggle(art.id);
                    btnPad.click();
                };
                listEl.appendChild(row);
            });
        }
        modal.style.display = 'flex';
    };

    document.getElementById('closeDatapadModal').onclick = () => { modal.style.display = 'none'; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

    omniBar.appendChild(btnPad);
    omniBar.appendChild(btnSound);
})();

document.addEventListener('click', () => {
    setTimeout(() => {
        const modal = document.querySelector('#articleModal, .article-modal, .modal.active, [data-article-view]');
        if (!modal || getComputedStyle(modal).display === 'none' || typeof SW_DATABASE === 'undefined') return;
        const titleEl = modal.querySelector('h2, h3, .modal-title, .article-title');
        if (!titleEl) return;
        const art = SW_DATABASE.find(a => titleEl.textContent.trim().includes(a.title));
        if (!art) return;

        let bmBtn = modal.querySelector('#btnBookmarkArticle');
        if (!bmBtn) {
            bmBtn = document.createElement('button');
            bmBtn.id = 'btnBookmarkArticle';
            bmBtn.className = 'hangar-tool-btn';
            bmBtn.style.marginLeft = '8px';
            titleEl.insertAdjacentElement('afterend', bmBtn);
        }
        const updateBmLabel = () => {
            const active = DatapadBookmarks.has(art.id);
            bmBtn.textContent = active ? '[ В датападе ]' : '[ Сохранить в датапад ]';
            bmBtn.classList.toggle('active', active);
        };
        updateBmLabel();
        bmBtn.onclick = () => { DatapadBookmarks.toggle(art.id); updateBmLabel(); };
    }, 90);
});
let hangarPedestalGroup = null;
let hangarScreensaverTimer = null;

function ensureHangarPedestal() {
    if (!hangarScene || hangarPedestalGroup || typeof THREE === 'undefined') return;
    hangarPedestalGroup = new THREE.Group();
    const ringOuter = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.24, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = -1.25;

    const ringInner = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.69, 36),
        new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
    );
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.y = -1.25;

    hangarPedestalGroup.add(ringOuter, ringInner);
    hangarScene.add(hangarPedestalGroup);
}

const _pedestalLoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _pedestalLoadHangar3DModel(item);
    ensureHangarPedestal();
};

(function initHangarScreensaver() {
    const toolbar = document.querySelector('.hangar-toolbar');
    const selectEl = document.getElementById('hangarModelSelect');
    if (!toolbar || !selectEl) return;

    const btnDemo = document.createElement('button');
    btnDemo.className = 'hangar-tool-btn';
    btnDemo.textContent = '[ Авто-демонстрация: ВЫКЛ ]';

    btnDemo.onclick = () => {
        if (hangarScreensaverTimer) {
            clearInterval(hangarScreensaverTimer);
            hangarScreensaverTimer = null;
            btnDemo.textContent = '[ Авто-демонстрация: ВЫКЛ ]';
            btnDemo.classList.remove('active');
        } else {
            btnDemo.textContent = '[ Авто-демонстрация: ВКЛ ]';
            btnDemo.classList.add('active');
            hangarScreensaverTimer = setInterval(() => {
                if (!selectEl.options.length || typeof HANGAR_3D_CATALOG === 'undefined') return;
                const nextIdx = (selectEl.selectedIndex + 1) % selectEl.options.length;
                selectEl.selectedIndex = nextIdx;
                const nextItem = HANGAR_3D_CATALOG.find(m => m.id === selectEl.value);
                if (nextItem && typeof loadHangar3DModel === 'function') loadHangar3DModel(nextItem);
            }, 6000);
        }
    };
    toolbar.appendChild(btnDemo);
})();
(function initTacticalCompare() {
    const omniBar = document.querySelector('.holo-omni-bar');
    if (!omniBar) return;

    const btnCompare = document.createElement('button');
    btnCompare.className = 'hangar-tool-btn';
    btnCompare.textContent = '[ Тактическое сравнение ]';
    omniBar.appendChild(btnCompare);

    const modal = document.createElement('div');
    modal.className = 'datapad-modal-overlay';
    modal.id = 'tacticalCompareModal';
    modal.innerHTML = '<div class="datapad-modal-box">' +
        '<div class="datapad-header"><strong>ТАКТИЧЕСКИЙ СТОЛ // СРАВНЕНИЕ ОБЪЕКТОВ</strong><button class="hangar-tool-btn" id="closeCompareModal">[ Закрыть ]</button></div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:12px;">' +
        '<select id="cmpSelectA" class="holo-omni-input" style="min-width:200px;"></select>' +
        '<select id="cmpSelectB" class="holo-omni-input" style="min-width:200px;"></select>' +
        '</div><div id="cmpResultGrid" class="compare-grid"></div></div>';
    document.body.appendChild(modal);

    const selA = document.getElementById('cmpSelectA');
    const selB = document.getElementById('cmpSelectB');
    const grid = document.getElementById('cmpResultGrid');

    function renderComparison() {
        if (typeof SW_DATABASE === 'undefined') return;
        const a = SW_DATABASE.find(x => x.id === selA.value);
        const b = SW_DATABASE.find(x => x.id === selB.value);
        if (!a || !b) return;

        const buildCol = (item) => {
            const specsHtml = (item.specs || []).map(s => '<div class="compare-spec-row"><strong>' + s.label + ':</strong> ' + s.value + '</div>').join('');
            const btn3d = item.model3d ? '<button class="hangar-tool-btn" style="margin-top:10px;" data-m3d="' + item.model3d + '">[ Осмотреть в 3D-Ангаре ]</button>' : '';
            return '<div class="compare-col"><span class="holo-tag ' + (item.isCanon ? 'tag-canon' : 'tag-legends') + '">' + (item.isCanon ? 'КАНОН' : 'ЛЕГЕНДЫ') + '</span>' +
                '<h3 style="margin:8px 0;color:#38bdf8;">' + item.title + '</h3>' +
                '<p style="font-size:13px;color:#cbd5e1;margin-bottom:10px;">' + (item.summary || '') + '</p>' +
                specsHtml + btn3d + '</div>';
        };

        grid.innerHTML = buildCol(a) + buildCol(b);
        grid.querySelectorAll('[data-m3d]').forEach(btn => {
            btn.onclick = () => {
                modal.style.display = 'none';
                if (typeof open3DFromArticle === 'function') open3DFromArticle(btn.dataset.m3d);
            };
        });
    }

    btnCompare.onclick = () => {
        if (typeof SW_DATABASE !== 'undefined' && !selA.options.length) {
            SW_DATABASE.forEach((art, idx) => {
                const o1 = new Option(art.title, art.id);
                const o2 = new Option(art.title, art.id);
                selA.add(o1);
                selB.add(o2);
                if (idx === 1) selB.selectedIndex = 1;
            });
        }
        renderComparison();
        modal.style.display = 'flex';
    };

    selA.onchange = renderComparison;
    selB.onchange = renderComparison;
    document.getElementById('closeCompareModal').onclick = () => { modal.style.display = 'none'; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
})();
let hyperlanesGroup = null;

function buildGalaxyHyperlanes() {
    if (typeof galaxyScene === 'undefined' || !galaxyScene || hyperlanesGroup || typeof THREE === 'undefined') return;
    hyperlanesGroup = new THREE.Group();

    const routes = [
        { name: 'Перлемианский торговый путь', color: 0x38bdf8, pts: [[0, 0], [0.52, -0.39], [1.48, -0.71], [1.81, -2.01], [3.05, -1.61]] },
        { name: 'Кореллианский торговый тракт', color: 0xfacc15, pts: [[0, 0], [0.41, 0.52], [1.38, 1.68], [2.04, 1.44], [2.45, 1.55]] },
        { name: 'Хайдианский путь', color: 0xc084fc, pts: [[-0.11, -2.69], [0.16, -1.16], [0, 0], [0.68, 2.18], [-0.34, 2.34]] }
    ];

    routes.forEach(r => {
        const vecs = r.pts.map(([x, z]) => new THREE.Vector3(x, 0.03, z));
        const geom = new THREE.BufferGeometry().setFromPoints(vecs);
        const mat = new THREE.LineBasicMaterial({ color: r.color, transparent: true, opacity: 0.65 });
        const line = new THREE.Line(geom, mat);
        hyperlanesGroup.add(line);
    });

    galaxyScene.add(hyperlanesGroup);
}

(function initGalaxyNavigatorBar() {
    const galaxyContainer = document.getElementById('galaxyCanvas') || document.querySelector('#galaxyMap, .galaxy-controls');
    if (!galaxyContainer) return;

    const nav = document.createElement('div');
    nav.className = 'hangar-toolbar';
    nav.innerHTML = '<button class="hangar-tool-btn active" id="btnToggleHyperlanes">[ Гипертрассы: ВКЛ ]</button>' +
        '<button class="hangar-tool-btn" data-jump="Корусант">[ Корусант ]</button>' +
        '<button class="hangar-tool-btn" data-jump="Татуин">[ Татуин ]</button>' +
        '<button class="hangar-tool-btn" data-jump="Мандалор">[ Мандалор ]</button>' +
        '<button class="hangar-tool-btn" data-jump="Экзегол">[ Экзегол ]</button>' +
        '<button class="hangar-tool-btn" data-jump="Перидея">[ Перидея ]</button>';
    galaxyContainer.insertAdjacentElement('beforebegin', nav);

    setTimeout(buildGalaxyHyperlanes, 800);

    document.getElementById('btnToggleHyperlanes').onclick = function() {
        buildGalaxyHyperlanes();
        if (!hyperlanesGroup) return;
        hyperlanesGroup.visible = !hyperlanesGroup.visible;
        this.textContent = hyperlanesGroup.visible ? '[ Гипертрассы: ВКЛ ]' : '[ Гипертрассы: ВЫКЛ ]';
        this.classList.toggle('active', hyperlanesGroup.visible);
    };

    nav.querySelectorAll('[data-jump]').forEach(btn => {
        btn.onclick = () => {
            if (typeof GALAXY_PLANETS_DATA === 'undefined') return;
            const q = btn.dataset.jump.toLowerCase();
            const target = GALAXY_PLANETS_DATA.find(p => p.name && p.name.toLowerCase().includes(q));
            if (target && typeof selectPlanet === 'function') selectPlanet(target);
        };
    });
})();
(function initHolocronTimelineAndScanlines() {
    document.querySelectorAll('#hangarCanvas, #galaxyCanvas, .modal img, .article-modal img').forEach(el => {
        if (el.parentElement) el.parentElement.classList.add('holo-scanlines-overlay');
    });

    const omniBar = document.querySelector('.holo-omni-bar');
    if (!omniBar) return;

    const eras = [
        { key: 'all', label: 'Все эпохи' },
        { key: '-3956', label: '3956 ДБЯ (Старая Республика)' },
        { key: '-1000', label: '1000 ДБЯ (Правило Двух)' },
        { key: '-22', label: '22–19 ДБЯ (Войны клонов)' },
        { key: '-14', label: '19–0 ДБЯ (Галактическая Империя)' },
        { key: '4', label: '4–9 ПБЯ (Новая Республика)' },
        { key: '34', label: '34–35 ПБЯ (Первый Орден)' }
    ];

    const tBar = document.createElement('div');
    tBar.className = 'timeline-bar';
    tBar.innerHTML = '<span style="font-size:12px;color:#38bdf8;font-weight:700;margin-right:6px;">БОРТОВОЙ ЖУРНАЛ ЭПОХ:</span>' +
        eras.map((e, i) => '<button class="timeline-era-btn' + (i === 0 ? ' active' : '') + '" data-era="' + e.key + '">' + e.label + '</button>').join('') +
        '<div id="timelineEraSummary" style="width:100%;margin-top:8px;font-size:13px;color:#e2e8f0;display:none;"></div>';
    omniBar.insertAdjacentElement('afterend', tBar);

    const summaryBox = document.getElementById('timelineEraSummary');

    tBar.querySelectorAll('.timeline-era-btn').forEach(btn => {
        btn.onclick = () => {
            tBar.querySelectorAll('.timeline-era-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const era = btn.dataset.era;
            if (typeof HoloAudioFX !== 'undefined') HoloAudioFX.beep(720, 0.06);

            if (era === 'all') {
                summaryBox.style.display = 'none';
                return;
            }
            if (typeof GALAXY_PLANETS_DATA !== 'undefined') {
                const activeWorlds = GALAXY_PLANETS_DATA.filter(p => p.control && p.control[era] && !p.control[era].includes('Ничего не известно'));
                const sample = activeWorlds.slice(0, 6).map(p => '<strong>' + p.name + '</strong> (' + p.control[era] + ')').join(' | ');
                summaryBox.innerHTML = 'Активных миров в эту эпоху: <strong>' + activeWorlds.length + '</strong>. Ключевые события: ' + sample;
                summaryBox.style.display = 'block';
            }
        };
    });
})();
let hangarOrbitFlyMode = false;

(function initOrbitAndCameraFlight() {
    const hangarBar = document.querySelector('.hangar-toolbar');
    if (hangarBar) {
        const btnOrbit = document.createElement('button');
        btnOrbit.className = 'hangar-tool-btn';
        btnOrbit.textContent = '[ Режим облёта 3D-модели: ВЫКЛ ]';
        btnOrbit.onclick = () => {
            hangarOrbitFlyMode = !hangarOrbitFlyMode;
            btnOrbit.textContent = hangarOrbitFlyMode ? '[ Режим облёта 3D-модели: ВКЛ ]' : '[ Режим облёта 3D-модели: ВЫКЛ ]';
            btnOrbit.classList.toggle('active', hangarOrbitFlyMode);
        };
        hangarBar.appendChild(btnOrbit);
    }

    function animateOrbitLoop() {
        requestAnimationFrame(animateOrbitLoop);
        if (hangarOrbitFlyMode && typeof hangarActiveGroup !== 'undefined' && hangarActiveGroup) {
            hangarActiveGroup.rotation.y += 0.012;
            hangarActiveGroup.position.y = Math.sin(Date.now() * 0.002) * 0.08;
        }
        if (typeof hangarPedestalGroup !== 'undefined' && hangarPedestalGroup) {
            hangarPedestalGroup.rotation.z += 0.005;
        }
    }
    animateOrbitLoop();

    const galaxyBars = document.querySelectorAll('.hangar-toolbar');
    const gBar = galaxyBars[galaxyBars.length - 1];
    if (gBar && document.getElementById('btnToggleHyperlanes')) {
        const filterWrap = document.createElement('div');
        filterWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:6px;';
        filterWrap.innerHTML = '<span style="font-size:12px;color:#94a3b8;align-self:center;">Фильтр карты:</span>' +
            '<button class="hangar-tool-btn active" data-sec="all">Все (735)</button>' +
            '<button class="hangar-tool-btn" data-sec="Центральные Миры">Центральные Миры</button>' +
            '<button class="hangar-tool-btn" data-sec="Внешнее Кольцо">Внешнее Кольцо</button>' +
            '<button class="hangar-tool-btn" data-sec="Неизведанные Регионы">Неизведанные Регионы</button>' +
            '<button class="hangar-tool-btn" data-sec="Дикое Пространство">Дикое Пространство</button>';
        gBar.appendChild(filterWrap);

        filterWrap.querySelectorAll('[data-sec]').forEach(btn => {
            btn.onclick = () => {
                filterWrap.querySelectorAll('[data-sec]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const sec = btn.dataset.sec;
                if (typeof galaxyScene !== 'undefined' && galaxyScene) {
                    galaxyScene.traverse(obj => {
                        if (obj.userData && obj.userData.sector) {
                            obj.visible = (sec === 'all' || obj.userData.sector === sec);
                        }
                    });
                }
            };
        });
    }

    if (typeof selectPlanet === 'function') {
        const _origSelectPlanet = selectPlanet;
        selectPlanet = function(planet) {
            _origSelectPlanet(planet);
            if (!planet || typeof galaxyCamera === 'undefined' || !galaxyCamera) return;
            const targetX = (planet.x || 0) * 1.4;
            const targetZ = (planet.z || 0) * 1.4 + 2.8;
            const startX = galaxyCamera.position.x;
            const startY = galaxyCamera.position.y;
            const startZ = galaxyCamera.position.z;
            let step = 0;
            const steps = 28;
            function flyStep() {
                step++;
                const t = step / steps;
                const ease = t * (2 - t);
                galaxyCamera.position.x = startX + (targetX - startX) * ease;
                galaxyCamera.position.y = startY + (2.4 - startY) * ease;
                galaxyCamera.position.z = startZ + (targetZ - startZ) * ease;
                galaxyCamera.lookAt(planet.x || 0, 0, planet.z || 0);
                if (step < steps) requestAnimationFrame(flyStep);
            }
            flyStep();
        };
    }})();
(function initStarfieldAndHyperspace() {
    const bgCanvas = document.createElement('canvas');
    bgCanvas.id = 'holoStarfieldBg';
    document.body.prepend(bgCanvas);
    const bgCtx = bgCanvas.getContext('2d');

    let stars = [];
    let mouseX = 0;
    let mouseY = 0;

    function resizeBg() {
        bgCanvas.width = window.innerWidth;
        bgCanvas.height = window.innerHeight;
        stars = Array.from({ length: 140 }, () => ({
            x: Math.random() * bgCanvas.width,
            y: Math.random() * bgCanvas.height,
            r: Math.random() * 1.6 + 0.4,
            depth: Math.random() * 0.8 + 0.2,
            alpha: Math.random() * 0.7 + 0.3
        }));
    }
    resizeBg();
    window.addEventListener('resize', resizeBg);
    window.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 24;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 24;
    });

    function drawBgStars() {
        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        stars.forEach(s => {
            const px = (s.x + mouseX * s.depth + bgCanvas.width) % bgCanvas.width;
            const py = (s.y + mouseY * s.depth + bgCanvas.height) % bgCanvas.height;
            bgCtx.fillStyle = 'rgba(224, 242, 254, ' + s.alpha + ')';
            bgCtx.beginPath();
            bgCtx.arc(px, py, s.r, 0, Math.PI * 2);
            bgCtx.fill();
        });
        requestAnimationFrame(drawBgStars);
    }
    drawBgStars();

    const jumpCanvas = document.createElement('canvas');
    jumpCanvas.id = 'hyperspaceJumpCanvas';
    document.body.appendChild(jumpCanvas);
    const jCtx = jumpCanvas.getContext('2d');

    window.triggerHyperspaceEffect = function() {
        jumpCanvas.width = window.innerWidth;
        jumpCanvas.height = window.innerHeight;
        jumpCanvas.style.display = 'block';
        const cx = jumpCanvas.width / 2;
        const cy = jumpCanvas.height / 2;
        const streaks = Array.from({ length: 160 }, () => {
            const ang = Math.random() * Math.PI * 2;
            const dist = Math.random() * 80 + 20;
            return { ang, dist, speed: Math.random() * 28 + 18 };
        });

        let frame = 0;
        const maxFrames = 32;
        function renderJump() {
            frame++;
            jCtx.fillStyle = 'rgba(2, 6, 23, 0.35)';
            jCtx.fillRect(0, 0, jumpCanvas.width, jumpCanvas.height);
            streaks.forEach(st => {
                const x1 = cx + Math.cos(st.ang) * st.dist;
                const y1 = cy + Math.sin(st.ang) * st.dist;
                st.dist += st.speed;
                const x2 = cx + Math.cos(st.ang) * (st.dist + st.speed * 2.4);
                const y2 = cy + Math.sin(st.ang) * (st.dist + st.speed * 2.4);
                jCtx.strokeStyle = '#e0f2fe';
                jCtx.lineWidth = 2;
                jCtx.beginPath();
                jCtx.moveTo(x1, y1);
                jCtx.lineTo(x2, y2);
                jCtx.stroke();
            });
            if (frame < maxFrames) {
                requestAnimationFrame(renderJump);
            } else {
                jCtx.clearRect(0, 0, jumpCanvas.width, jumpCanvas.height);
                jumpCanvas.style.display = 'none';
            }
        }
        renderJump();
    };

    const rndBtn = document.getElementById('btnRandomJump');
    if (rndBtn) {
        const origClick = rndBtn.onclick;
        rndBtn.onclick = () => {
            window.triggerHyperspaceEffect();
            setTimeout(() => { if (origClick) origClick(); }, 360);
        };
    }

    document.querySelectorAll('.holo-omni-bar, .timeline-bar, .datapad-modal-box').forEach(el => {
        el.classList.add('hud-visor-frame');
    });
})();
function applyHangarFactionLighting(item) {
    if (!item || typeof hangarScene === 'undefined' || !hangarScene) return;
    const txt = (item.name + ' ' + item.type + ' ' + (item.desc || '')).toLowerCase();
    let accentColor = 0x38bdf8;
    if (txt.includes('ситх') || txt.includes('вейдер') || txt.includes('импер') || txt.includes('сидиус') || txt.includes('мол') || txt.includes('инквизитор') || txt.includes('первый орден')) {
        accentColor = 0xef4444;
    } else if (txt.includes('мандалор') || txt.includes('бескар') || txt.includes('фетт') || txt.includes('джарин') || txt.includes('тёмный меч')) {
        accentColor = 0xf59e0b;
    } else if (txt.includes('йода') || txt.includes('ганжи') || txt.includes('эзра') || txt.includes('квай-гон') || txt.includes('фисто')) {
        accentColor = 0x22c55e;
    }

    if (typeof hangarPedestalGroup !== 'undefined' && hangarPedestalGroup) {
        hangarPedestalGroup.children.forEach(ring => {
            if (ring.material) ring.material.color.setHex(accentColor);
        });
    }
}

const _factionLoadHangar3DModel = loadHangar3DModel;
loadHangar3DModel = function(item) {
    _factionLoadHangar3DModel(item);
    applyHangarFactionLighting(item);
};

let capitalBeaconsGroup = null;

function buildCapitalBeacons() {
    if (typeof galaxyScene === 'undefined' || !galaxyScene || capitalBeaconsGroup || typeof THREE === 'undefined') return;
    capitalBeaconsGroup = new THREE.Group();
    const capitals = [
        { x: 0, z: 0, color: 0x38bdf8 },
        { x: 2.45, z: 1.55, color: 0xfacc15 },
        { x: 1.32, z: -1.72, color: 0xf59e0b },
        { x: -2.4, z: -2.1, color: 0xef4444 },
        { x: 3.79, z: -2.88, color: 0xc084fc }
    ];
    capitals.forEach(c => {
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.12, 0.16, 28),
            new THREE.MeshBasicMaterial({ color: c.color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(c.x, 0.04, c.z);
        capitalBeaconsGroup.add(ring);
    });
    galaxyScene.add(capitalBeaconsGroup);

    function pulseBeacons() {
        requestAnimationFrame(pulseBeacons);
        if (!capitalBeaconsGroup) return;
        const s = 1 + ((Date.now() % 1800) / 1800) * 1.4;
        const op = 1 - ((Date.now() % 1800) / 1800);
        capitalBeaconsGroup.children.forEach(r => {
            r.scale.set(s, s, 1);
            if (r.material) r.material.opacity = op * 0.85;
        });
    }
    pulseBeacons();
}

setTimeout(buildCapitalBeacons, 1100);

document.addEventListener('click', () => {
    setTimeout(() => {
        const modal = document.querySelector('#articleModal, .article-modal, .modal.active, [data-article-view]');
        if (!modal || getComputedStyle(modal).display === 'none' || typeof SW_DATABASE === 'undefined') return;
        const titleEl = modal.querySelector('h2, h3, .modal-title, .article-title');
        if (!titleEl) return;
        const art = SW_DATABASE.find(a => titleEl.textContent.trim().includes(a.title));
        if (!art) return;

        let stamp = modal.querySelector('.clearance-stamp');
        if (!stamp) {
            stamp = document.createElement('div');
            stamp.className = 'clearance-stamp';
            titleEl.insertAdjacentElement('beforebegin', stamp);
        }
        const isDark = art.sub && (art.sub.includes('Ситх') || art.sub.includes('Синдикат'));
        stamp.className = 'clearance-stamp' + (isDark ? '' : ' jedi-stamp');
        stamp.textContent = isDark ? 'ДОСЬЕ ИББ // УРОВЕНЬ ДОПУСКА: ОМЕГА' : 'АРХИВ ОРДЕНА // ЗАПИСЬ ПОДТВЕРЖДЕНА';
    }, 95);
});
(function initCharacterRelationGraph() {
    const omniBar = document.querySelector('.holo-omni-bar');
    if (!omniBar) return;

    const btnGraph = document.createElement('button');
    btnGraph.className = 'hangar-tool-btn';
    btnGraph.textContent = '[ Карта связей героев ]';
    omniBar.appendChild(btnGraph);

    const modal = document.createElement('div');
    modal.className = 'datapad-modal-overlay';
    modal.id = 'relationGraphModal';
    modal.innerHTML = '<div class="datapad-modal-box hud-visor-frame" style="max-width:920px;">' +
        '<div class="datapad-header"><strong>МАТРИЦА СВЯЗЕЙ // ПЕРЕТАСКИВАЙТЕ УЗЛЫ МЫШЬЮ</strong><button class="hangar-tool-btn" id="closeGraphModal">[ Закрыть ]</button></div>' +
        '<div style="font-size:12px;color:#94a3b8;margin-bottom:8px;">Синие линии: Учитель и Ученик | Зелёные: Союзники и Семья | Красные: Противостояние | Двойной клик по узлу открывает досье</div>' +
        '<canvas id="relationGraphCanvas" width="870" height="460" style="width:100%;height:460px;background:#020617;border:1px solid rgba(56,189,248,0.35);border-radius:8px;cursor:grab;"></canvas>' +
        '</div>';
    document.body.appendChild(modal);

    const canvas = document.getElementById('relationGraphCanvas');
    const ctx = canvas.getContext('2d');

    const nodes = [
        { id: 'yoda', label: 'Йода', x: 130, y: 90, color: '#22c55e', artKey: 'Йода' },
        { id: 'dooku', label: 'Граф Дуку', x: 290, y: 80, color: '#ef4444', artKey: 'Дуку' },
        { id: 'quigon', label: 'Квай-Гон Джинн', x: 260, y: 185, color: '#38bdf8', artKey: 'Квай-Гон' },
        { id: 'obiwan', label: 'Оби-Ван Кеноби', x: 420, y: 185, color: '#38bdf8', artKey: 'Оби-Ван' },
        { id: 'anakin', label: 'Энакин / Вейдер', x: 430, y: 310, color: '#f97316', artKey: 'Энакин' },
        { id: 'ahsoka', label: 'Асока Тано', x: 250, y: 340, color: '#e2e8f0', artKey: 'Асока' },
        { id: 'sidious', label: 'Дарт Сидиус', x: 640, y: 120, color: '#dc2626', artKey: 'Дарт Сидиус' },
        { id: 'maul', label: 'Дарт Мол', x: 630, y: 240, color: '#ef4444', artKey: 'Дарт Мол' },
        { id: 'luke', label: 'Люк Скайуокер', x: 610, y: 375, color: '#38bdf8', artKey: 'Люк Скайуокер' },
        { id: 'leia', label: 'Лея Органа', x: 775, y: 310, color: '#34d399', artKey: 'Лея' },
        { id: 'rey', label: 'Рей Скайуокер', x: 785, y: 410, color: '#facc15', artKey: 'Рей' },
        { id: 'revan', label: 'Дарт Реван', x: 110, y: 245, color: '#c084fc', artKey: 'Реван' }
    ];

    const edges = [
        { a: 'yoda', b: 'dooku', type: 'mentor', text: 'Учитель / Ученик' },
        { a: 'yoda', b: 'luke', type: 'mentor', text: 'Наставник' },
        { a: 'dooku', b: 'quigon', type: 'mentor', text: 'Учитель / Ученик' },
        { a: 'quigon', b: 'obiwan', type: 'mentor', text: 'Учитель / Ученик' },
        { a: 'obiwan', b: 'anakin', type: 'mentor', text: 'Братья / Дуэль' },
        { a: 'anakin', b: 'ahsoka', type: 'mentor', text: 'Учитель / Падаван' },
        { a: 'sidious', b: 'maul', type: 'enemy', text: 'Владыка / Ученик' },
        { a: 'sidious', b: 'dooku', type: 'enemy', text: 'Владыка / Ученик' },
        { a: 'sidious', b: 'anakin', type: 'enemy', text: 'Падение во Тьму' },
        { a: 'obiwan', b: 'maul', type: 'enemy', text: 'Заклятые враги' },
        { a: 'anakin', b: 'luke', type: 'ally', text: 'Отец и Сын' },
        { a: 'luke', b: 'leia', type: 'ally', text: 'Близнецы' },
        { a: 'luke', b: 'rey', type: 'mentor', text: 'Наставник' },
        { a: 'leia', b: 'rey', type: 'mentor', text: 'Наставница' },
        { a: 'ahsoka', b: 'luke', type: 'ally', text: 'Союзники' }
    ];

    let draggingNode = null;

    function drawGraph() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        edges.forEach(e => {
            const nA = nodes.find(n => n.id === e.a);
            const nB = nodes.find(n => n.id === e.b);
            if (!nA || !nB) return;
            ctx.strokeStyle = e.type === 'mentor' ?'rgba(56, 189, 248, 0.55)' : (e.type === 'enemy' ? 'rgba(239, 68, 68, 0.55)' : 'rgba(34, 197, 94, 0.55)');
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(nA.x, nA.y);
            ctx.lineTo(nB.x, nB.y);
            ctx.stroke();

            const mx = (nA.x + nB.x) / 2;
            const my = (nA.y + nB.y) / 2;
            ctx.fillStyle = '#94a3b8';
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(e.text, mx, my - 4);
        });

        nodes.forEach(n => {
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = n.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(n.x, n.y, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(n.label, n.x, n.y + 37);
        });
    }

    function getCanvasCoords(evt) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: (evt.clientX - rect.left) * (canvas.width / rect.width),
            y: (evt.clientY - rect.top) * (canvas.height / rect.height)
        };
    }

    canvas.addEventListener('mousedown', (e) => {
        const pos = getCanvasCoords(e);
        draggingNode = nodes.find(n => Math.hypot(n.x - pos.x, n.y - pos.y) <= 26) || null;
        if (draggingNode) canvas.style.cursor = 'grabbing';
    });

    canvas.addEventListener('mousemove', (e) => {
        if (!draggingNode) return;
        const pos = getCanvasCoords(e);
        draggingNode.x = Math.max(35, Math.min(canvas.width - 35, pos.x));
        draggingNode.y = Math.max(35, Math.min(canvas.height - 45, pos.y));
        drawGraph();
    });

    window.addEventListener('mouseup', () => {
        draggingNode = null;
        canvas.style.cursor = 'grab';
    });

    canvas.addEventListener('dblclick', (e) => {
        const pos = getCanvasCoords(e);
        const target = nodes.find(n => Math.hypot(n.x - pos.x, n.y - pos.y) <= 26);
        if (!target || typeof SW_DATABASE === 'undefined') return;
        const art = SW_DATABASE.find(a => a.title && a.title.toLowerCase().includes(target.artKey.toLowerCase()));
        if (art && typeof openArticleFrom3D === 'function') {
            modal.style.display = 'none';
            openArticleFrom3D(art.id);
        }
    });

    btnGraph.onclick = () => {
        drawGraph();
        modal.style.display = 'flex';
    };
    document.getElementById('closeGraphModal').onclick = () => { modal.style.display = 'none'; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
})();
(function initHolocronVoiceReader() {
    if (!('speechSynthesis' in window)) return;

    function stopSpeech() {
        try { window.speechSynthesis.cancel(); } catch (e) {}
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest('.close, .modal-close, #closeDatapadModal, #closeCompareModal, #closeGraphModal')) {
            stopSpeech();
        }
        setTimeout(() => {
            const modal = document.querySelector('#articleModal, .article-modal, .modal.active, [data-article-view]');
            if (!modal || getComputedStyle(modal).display === 'none' || typeof SW_DATABASE === 'undefined') return;
            const titleEl = modal.querySelector('h2, h3, .modal-title, .article-title');
            if (!titleEl) return;
            const art = SW_DATABASE.find(a => titleEl.textContent.trim().includes(a.title));
            if (!art) return;

            let voiceBtn = modal.querySelector('#btnVoiceReadArticle');
            if (!voiceBtn) {
                voiceBtn = document.createElement('button');
                voiceBtn.id = 'btnVoiceReadArticle';
                voiceBtn.className = 'hangar-tool-btn';
                voiceBtn.style.marginLeft = '8px';
                titleEl.insertAdjacentElement('afterend', voiceBtn);
            }
            voiceBtn.textContent = '[ Озвучить сводку ]';
            voiceBtn.classList.remove('active');

            voiceBtn.onclick = () => {
                if (window.speechSynthesis.speaking) {
                    stopSpeech();
                    voiceBtn.textContent = '[ Озвучить сводку ]';
                    voiceBtn.classList.remove('active');
                    return;
                }
                const textToRead = art.title + '. ' + (art.summary || '') + ' ' + ((art.content && art.content[0]) || '');
                const utter = new SpeechSynthesisUtterance(textToRead);
                utter.lang = 'ru-RU';
                utter.rate = 1.02;
                utter.pitch = 0.9;
                utter.onend = () => {
                    voiceBtn.textContent = '[ Озвучить сводку ]';
                    voiceBtn.classList.remove('active');
                };
                voiceBtn.textContent = '[ Остановить озвучку ]';
                voiceBtn.classList.add('active');
                window.speechSynthesis.speak(utter);
            };
        }, 105);
    });
})();
(function initFinalVisualPolish() {
    const progressBar = document.createElement('div');
    progressBar.id = 'articleReadProgressBar';
    document.body.appendChild(progressBar);

    function updateReadProgress(scrollTarget) {
        if (!scrollTarget) { progressBar.style.width = '0%'; return; }
        const maxScroll = scrollTarget.scrollHeight - scrollTarget.clientHeight;
        if (maxScroll <= 0) { progressBar.style.width = '100%'; return; }
        const pct = Math.min(100, Math.max(0, (scrollTarget.scrollTop / maxScroll) * 100));
        progressBar.style.width = pct + '%';
    }

    document.addEventListener('scroll', (e) => {
        const modal = e.target.closest && e.target.closest('#articleModal, .article-modal, .datapad-modal-box');
        if (modal) updateReadProgress(modal);
    }, true);

    const header = document.querySelector('header, nav, .navbar');
    if (header && !header.querySelector('.aurebesh-deco')) {
        const tag = document.createElement('div');
        tag.className = 'aurebesh-deco';
        tag.textContent = 'JEDI ARCHIVES // HOLOCRON TERMINAL 735';
        header.appendChild(tag);
    }

    document.querySelectorAll('[data-tab], [data-section], .tab-btn').forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
            if (typeof window.triggerHyperspaceEffect === 'function') {
                window.triggerHyperspaceEffect();
            }
        });
    });

    function decorateCardsWithHUD() {
        document.querySelectorAll('.card, .lore-card, .article-card, .modal-content, .datapad-modal-box').forEach(card => {
            card.classList.add('hud-bracket-card');
            if (!card.querySelector('.aurebesh-deco')) {
                const subTag = document.createElement('span');
                subTag.className = 'aurebesh-deco';
                subTag.style.cssText = 'position:absolute;bottom:6px;right:14px;font-size:9px;';
                subTag.textContent = 'SYS-OK // ARCHIVE';
                card.appendChild(subTag);
            }
        });
    }

    decorateCardsWithHUD();
    const obs = new MutationObserver(decorateCardsWithHUD);
    obs.observe(document.body, { childList: true, subtree: true });
})();
let hangarFactionPointLight = null;

const _lightApplyHangarFactionLighting = applyHangarFactionLighting;
applyHangarFactionLighting = function(item) {
    _lightApplyHangarFactionLighting(item);
    if (!item || typeof hangarScene === 'undefined' || !hangarScene || typeof THREE === 'undefined') return;

    const txt = (item.name + ' ' + item.type + ' ' + (item.desc || '')).toLowerCase();
    let accentColor = 0x38bdf8;
    if (txt.includes('ситх') || txt.includes('вейдер') || txt.includes('импер') || txt.includes('сидиус') || txt.includes('мол') || txt.includes('инквизитор') || txt.includes('первый орден')) {
        accentColor = 0xef4444;
    } else if (txt.includes('мандалор') || txt.includes('бескар') || txt.includes('фетт') || txt.includes('джарин') || txt.includes('тёмный меч')) {
        accentColor = 0xf59e0b;
    } else if (txt.includes('йода') || txt.includes('ганжи') || txt.includes('эзра') || txt.includes('квай-гон') || txt.includes('фисто')) {
        accentColor = 0x22c55e;
    }

    if (!hangarFactionPointLight) {
        hangarFactionPointLight = new THREE.PointLight(accentColor, 2.4, 8);
        hangarFactionPointLight.position.set(0, -0.8, 1.4);
        hangarScene.add(hangarFactionPointLight);
    } else {
        hangarFactionPointLight.color.setHex(accentColor);
    }
};

(function addShipOwnerLinksToGraph() {
    const graphModal = document.getElementById('relationGraphModal');
    if (!graphModal) return;
    const hint = graphModal.querySelector('div[style*="font-size:12px"]');
    if (hint) {
        hint.textContent += ' | Кнопка [ Показать корабли ] добавляет звездолёты владельцев';
    }
    const header = graphModal.querySelector('.datapad-header');
    if (!header) return;

    const btnShips = document.createElement('button');
    btnShips.className = 'hangar-tool-btn';
    btnShips.textContent = '[ Показать корабли героев ]';
    header.insertBefore(btnShips, header.lastElementChild);

    btnShips.onclick = () => {
        if (typeof open3DFromArticle === 'function') {
            graphModal.style.display = 'none';
            open3DFromArticle('millennium_falcon_3d');
        }
    };
})();
(function fixImagesAnd3DHangar() {
    function makeHoloSvg(title, colorHex) {
        const safeTitle = (title || 'HOLOCRON ARCHIVE').slice(0, 28).replace(/[<>&'"]/g, '');
        const svg = '<svg xmlns="http://w3.org" width="800" height="420" viewBox="0 0 800 420">' +
            '<rect width="800" height="420" fill="#020617"/>' +
            '<circle cx="400" cy="210" r="145" fill="none" stroke="' + colorHex + '" stroke-width="2" stroke-dasharray="8 6" opacity="0.55"/>' +
            '<circle cx="400" cy="210" r="95" fill="none" stroke="' + colorHex + '" stroke-width="1.5" opacity="0.35"/>' +
            '<line x1="80" y1="210" x2="720" y2="210" stroke="' + colorHex + '" stroke-width="1" opacity="0.25"/>' +
            '<line x1="400" y1="40" x2="400" y2="380" stroke="' + colorHex + '" stroke-width="1" opacity="0.25"/>' +
            '<text x="400" y="205" fill="' + colorHex + '" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">' + safeTitle + '</text>' +
            '<text x="400" y="235" fill="#94a3b8" font-family="monospace" font-size="12" text-anchor="middle">HOLOGRAPHIC RECORD // VERIFIED</text>' +
            '</svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    if (typeof SW_DATABASE !== 'undefined') {
        SW_DATABASE.forEach(item => {
            const isDark = item.sub && (item.sub.includes('Ситх') || item.sub.includes('Синдикат'));
            const color = isDark ? '#ef4444' : (item.tab === 'arsenal' ? '#38bdf8' : '#22c55e');
            if (!item.image || item.image === 'https://unsplash.com' || item.image.length < 28) {
                item.image = makeHoloSvg(item.title, color);
            }
        });
    }

    document.addEventListener('error', (e) => {
        if (e.target && e.target.tagName === 'IMG') {
            e.target.src = makeHoloSvg(e.target.alt || 'ARCHIVE DATA', '#38bdf8');
        }
    }, true);

    const selectEl = document.getElementById('hangarModelSelect');
    if (selectEl && typeof HANGAR_3D_CATALOG !== 'undefined') {
        selectEl.innerHTML = '';
        HANGAR_3D_CATALOG.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.textContent = m.name;
            selectEl.appendChild(opt);
        });

        selectEl.onchange = function() {
            const chosen = HANGAR_3D_CATALOG.find(m => m.id === selectEl.value);
            if (chosen && typeof loadHangar3DModel === 'function') {
                loadHangar3DModel(chosen);
            }
        };
    }

    function ensureHangarLights() {
        if (typeof hangarScene === 'undefined' || !hangarScene || typeof THREE === 'undefined') return;
        const hasAmbient = hangarScene.children.some(c => c.isAmbientLight);
        if (!hasAmbient) {
            const amb = new THREE.AmbientLight(0xffffff, 1.35);
            const dir = new THREE.DirectionalLight(0xffffff, 1.6);
            dir.position.set(3, 5, 4);
            hangarScene.add(amb, dir);
        }
        if (typeof hangarActiveGroup !== 'undefined' && !hangarActiveGroup && typeof HANGAR_3D_CATALOG !== 'undefined' && HANGAR_3D_CATALOG.length) {
            loadHangar3DModel(HANGAR_3D_CATALOG[0]);
        }
    }

    setTimeout(ensureHangarLights, 500);
    document.querySelectorAll('[data-tab="hangar3d"], [data-section="hangar3d"], #tab-hangar3d').forEach(btn => {
        btn.addEventListener('click', () => setTimeout(ensureHangarLights, 150));
    });
})();
(function fixBlockedCdnAndImages() {
    function buildHoloCardSvg(label, isDark, isArsenal) {
        const accent = isDark ? '#ef4444' : (isArsenal ? '#38bdf8' : '#22c55e');
        const clean = (label || 'HOLOCRON DATA').replace(/[<>&'"]/g, '').slice(0, 32);
        const svg = '<svg xmlns="http://w3.org" width="800" height="400" viewBox="0 0 800 400">' +
            '<defs><radialGradient id="g" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="' + accent + '" stop-opacity="0.22"/><stop offset="100%" stop-color="#020617" stop-opacity="1"/></radialGradient></defs>' +
            '<rect width="800" height="400" fill="url(#g)"/>' +
            '<circle cx="400" cy="200" r="130" fill="none" stroke="' + accent + '" stroke-width="2" stroke-dasharray="10 6" opacity="0.6"/>' +
            '<circle cx="400" cy="200" r="85" fill="none" stroke="' + accent + '" stroke-width="1" opacity="0.4"/>' +
            '<line x1="120" y1="200" x2="680" y2="200" stroke="' + accent + '" stroke-width="1" opacity="0.25"/>' +
            '<line x1="400" y1="40" x2="400" y2="360" stroke="' + accent + '" stroke-width="1" opacity="0.25"/>' +
            '<text x="400" y="196" fill="#f8fafc" font-family="monospace" font-size="19" font-weight="bold" text-anchor="middle">' + clean + '</text>' +
            '<text x="400" y="226" fill="' + accent + '" font-family="monospace" font-size="12" letter-spacing="3" text-anchor="middle">HOLOCRON ARCHIVE // VERIFIED</text>' +
            '</svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    if (typeof SW_DATABASE !== 'undefined') {
        SW_DATABASE.forEach(item => {
            const isDark = item.sub && (item.sub.includes('Ситх') || item.sub.includes('Синдикат'));
            const isArsenal = item.tab === 'arsenal';
            if (!item.image || item.image.includes('unsplash.com')) {
                item.image = buildHoloCardSvg(item.title, isDark, isArsenal);
            }
        });
    }

    function replaceBrokenImgs() {
        document.querySelectorAll('img').forEach(img => {
            if (!img.src || img.src.includes('unsplash.com') || (img.complete && img.naturalWidth === 0)) {
                img.src = buildHoloCardSvg(img.alt || 'ARCHIVE ENTRY', false, true);
            }
        });
    }

    replaceBrokenImgs();
    setTimeout(replaceBrokenImgs, 500);
    setTimeout(replaceBrokenImgs, 1800);

    let tries = 0;
    const waitThree = setInterval(() => {
        tries++;
        if (typeof THREE !== 'undefined') {
            clearInterval(waitThree);
            if (typeof initHoloGalaxyScene === 'function') {
                try { initHoloGalaxyScene(); } catch (e) {}
            }
            if (typeof HANGAR_3D_CATALOG !== 'undefined' && HANGAR_3D_CATALOG.length && typeof loadHangar3DModel === 'function') {
                try { loadHangar3DModel(HANGAR_3D_CATALOG[0]); } catch (e) {}
            }
        } else if (tries > 25) {
            clearInterval(waitThree);
        }
    }, 300);
})();
(function bridgeHtmlWithNewFeatures() {
    const legacySelect = document.getElementById('modelSelect');
    if (legacySelect && typeof HANGAR_3D_CATALOG !== 'undefined') {
        HANGAR_3D_CATALOG.forEach(item => {
            if (!Array.from(legacySelect.options).some(o => o.value === item.id)) {
                const opt = document.createElement('option');
                opt.value = item.id;
                opt.textContent = item.name;
                legacySelect.appendChild(opt);
            }
        });
        const _origLoad3D = window.load3DModel;
        window.load3DModel = function(val) {
            if (typeof _origLoad3D === 'function') _origLoad3D(val);
            const found = HANGAR_3D_CATALOG.find(m => m.id === val);
            if (found && typeof loadHangar3DModel === 'function') loadHangar3DModel(found);
        };
    }

    window.open3DFromArticle = function(modelId) {
        if (typeof forceCloseArticle === 'function') forceCloseArticle();
        if (typeof switchTab === 'function') switchTab('hangar3d');
        setTimeout(() => {
            const item = typeof HANGAR_3D_CATALOG !== 'undefined' && HANGAR_3D_CATALOG.find(m => m.id === modelId);
            if (item && typeof loadHangar3DModel === 'function') loadHangar3DModel(item);
            const sel = document.getElementById('hangarModelSelect') || document.getElementById('modelSelect');
            if (sel && item) sel.value = item.id;
        }, 120);
    };

    if (typeof window.selectPlanet !== 'function') {
        window.selectPlanet = function(planet) {
            if (typeof switchTab === 'function') switchTab('starmap');
            setTimeout(() => {
                if (typeof focusGalaxyPlanet === 'function') focusGalaxyPlanet(planet);
            }, 150);
        };
    }
})();
(function fixBrokenImagesPermanent() {
    const svgNs = 'http://www.' + 'w3.org/2000/svg';

    function makeHoloGraphic(title, sub, tab) {
        let color = '#38bdf8';
        let code = 'ARCHIVE // DATA';
        if (sub && (sub.includes('Ситх') || sub.includes('Синдикат'))) {
            color = '#ef4444';
            code = 'SITH-NET // OMEGA';
        } else if (tab === 'arsenal') {
            color = '#f59e0b';
            code = 'TECH-SPEC // 3D';
        } else if (tab === 'planets' || tab === 'temples') {
            color = '#22c55e';
            code = 'SECTOR // 735';
        } else if (tab === 'comics') {
            color = '#c084fc';
            code = 'LEGENDS // HOLOCRON';
        }

        const safeTitle = (title || 'HOLOCRON RECORD').replace(/[<>&'"]/g, '').slice(0, 28);
        const safeSub = (sub || 'VERIFIED').replace(/[<>&'"]/g, '').slice(0, 32);

        const svg = '<svg xmlns="' + svgNs + '" width="800" height="420" viewBox="0 0 800 420">' +
            '<defs><radialGradient id="bg" cx="50%" cy="50%" r="60%">' +
            '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.28"/>' +
            '<stop offset="100%" stop-color="#020617" stop-opacity="1"/>' +
            '</radialGradient></defs>' +
            '<rect width="800" height="420" fill="url(#bg)"/>' +
            '<rect x="14" y="14" width="772" height="392" fill="none" stroke="' + color + '" stroke-width="1.5" opacity="0.35"/>' +
            '<circle cx="400" cy="210" r="125" fill="none" stroke="' + color + '" stroke-width="2" stroke-dasharray="10 6" opacity="0.6"/>' +
            '<circle cx="400" cy="210" r="80" fill="none" stroke="' + color + '" stroke-width="1" opacity="0.4"/>' +
            '<line x1="60" y1="210" x2="740" y2="210" stroke="' + color + '" stroke-width="1" opacity="0.2"/>' +
            '<line x1="400" y1="30" x2="400" y2="390" stroke="' + color + '" stroke-width="1" opacity="0.2"/>' +
            '<text x="400" y="165" fill="' + color + '" font-family="monospace" font-size="13" letter-spacing="3" text-anchor="middle">' + code + '</text>' +
            '<text x="400" y="210" fill="#f8fafc" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">' + safeTitle + '</text>' +
            '<text x="400" y="242" fill="#94a3b8" font-family="monospace" font-size="14" text-anchor="middle">' + safeSub + '</text>' +
            '</svg>';

        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    if (typeof SW_DATABASE !== 'undefined') {
        SW_DATABASE.forEach(item => {
            if (!item.image || item.image.includes('unsplash') || item.image.startsWith('data:image/svg+xml')) {
                item.image = makeHoloGraphic(item.title, item.sub, item.tab);
            }
        });
    }

    function patchDomImages() {
        document.querySelectorAll('img').forEach(img => {
            const isBroken = !img.src || img.src.includes('unsplash') || (img.complete && img.naturalWidth === 0);
            if (isBroken && !img.dataset.patched) {
                const entry = (typeof SW_DATABASE !== 'undefined') ? SW_DATABASE.find(x => x.title === img.alt) : null;
                img.src = entry ? entry.image : makeHoloGraphic(img.alt, '', 'episodes');
                img.dataset.patched = '1';
                img.style.objectFit = 'cover';
            }
        });
    }

    patchDomImages();
    new MutationObserver(patchDomImages).observe(document.body, { childList: true, subtree: true });

    if (typeof switchTab === 'function') {
        const activeBtn = document.querySelector('.tab-btn.active');
        if (activeBtn && activeBtn.dataset.tab) {
            setTimeout(() => switchTab(activeBtn.dataset.tab), 100);
        }
    }
})();
(function fixHangarDomAndLaunch3D() {
    ['hangarModelTitle', 'hangarModelType', 'hangarModelDesc', 'hangarModelSelect'].forEach(id => {
        if (!document.getElementById(id)) {
            const el = document.createElement(id === 'hangarModelSelect' ? 'select' : 'div');
            el.id = id;
            el.style.display = 'none';
            document.body.appendChild(el);
        }
    });

    if (typeof THREE !== 'undefined' && typeof THREE.OrbitControls === 'function') {
        if (typeof initThreeScene === 'function') {
            try { initThreeScene(); } catch (e) {}
        }
        if (typeof initHoloGalaxyScene === 'function') {
            try { initHoloGalaxyScene(); } catch (e) {}
        }
        if (typeof initHangar3DScene === 'function') {
            try { initHangar3DScene(); } catch (e) {}
        }
    }
})();
(function initExternal3DAndPlanetLinks() {
    const EXTERNAL_GLB_MODELS = {
        lightsaber_anakin: 'https://githubusercontent.com',
        ship_tie: 'https://githubusercontent.com'
    };

    const gltfLoader = (typeof THREE !== 'undefined' && THREE.GLTFLoader) ? new THREE.GLTFLoader() : null;

    function loadExternalGlbToHangar(url) {
        if (!gltfLoader || typeof hangarScene === 'undefined' || !hangarScene) return false;
        gltfLoader.load(url, function(gltf) {
            if (typeof hangarActiveGroup !== 'undefined' && hangarActiveGroup) {
                hangarScene.remove(hangarActiveGroup);
            }
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3()).length();
            const center = box.getCenter(new THREE.Vector3());
            if (size > 0) {
                const scale = 2.4 / size;
                model.scale.setScalar(scale);
                model.position.sub(center.multiplyScalar(scale));
            }
            window.hangarActiveGroup = new THREE.Group();
            window.hangarActiveGroup.add(model);
            hangarScene.add(window.hangarActiveGroup);
        }, undefined, function(err) {
            console.warn('Не удалось загрузить внешнюю 3D-модель:', err);
        });
        return true;
    }

    const _prevLoadHangar = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        if (!item) return;
        const titleEl = document.getElementById('viewer3DTitle') || document.getElementById('hangarModelTitle');
        if (titleEl) titleEl.textContent = item.name;

        const customUrl = item.glbUrl || EXTERNAL_GLB_MODELS[item.id];
        if (customUrl && loadExternalGlbToHangar(customUrl)) {
            return;
        }

        if (typeof _prevLoadHangar === 'function') {
            try { _prevLoadHangar(item); } catch (e) {}
        }
    };

    window.openArticleFromPlanet = function(planet) {
        if (!planet) return;
        const rawName = (planet.name || '').split('(')[0].trim();
        let foundArt = null;

        if (typeof SW_DATABASE !== 'undefined') {
            foundArt = SW_DATABASE.find(a => a.title && a.title.toLowerCase().includes(rawName.toLowerCase()));
        }

        if (foundArt && typeof openArticleFrom3D === 'function') {
            openArticleFrom3D(foundArt.id);
            return;
        }

        const modal = document.getElementById('articleModal');
        const body = document.getElementById('articleModalBody');
        if (!modal || !body) return;

        let erasHtml = '';
        if (planet.control) {
            Object.keys(planet.control).forEach(yr => {
                const label = Number(yr) < 0 ? Math.abs(Number(yr)) + ' ДБЯ' : yr + ' ПБЯ';
                erasHtml += '<div class="compare-spec-row"><strong>' + label + ':</strong> ' + planet.control[yr] + '</div>';
            });
        }

        body.innerHTML = '<div class="clearance-stamp jedi-stamp">НАВИГАЦИОННЫЙ АРХИВ // СЕКТОР: ' + (planet.sector || 'НЕИЗВЕСТНО') + '</div>' +
            '<h2 style="color:#38bdf8;margin:8px 0;">' + planet.name + '</h2>' +
            '<p style="color:#94a3b8;font-size:13px;margin-bottom:12px;">Координаты: <strong>' + (planet.coords || 'Неизвестно') + '</strong></p>' +
            '<p style="font-size:15px;line-height:1.6;margin-bottom:16px;">' + (planet.brief || 'Данные уточняются разведкой.') + '</p>' +
            '<h3 style="color:#e2e8f0;margin-bottom:8px;">Хронология контроля:</h3>' + erasHtml;
        modal.style.display = 'flex';
    };

    document.addEventListener('click', function(e) {
        const btn = e.target.closest('button, a');
        if (!btn) return;
        const txt = btn.textContent.toLowerCase();
        if ((txt.includes('стать') || txt.includes('подробнее') || txt.includes('архив')) && typeof GALAXY_PLANETS_DATA !== 'undefined') {
            const panelText = (btn.parentElement && btn.parentElement.textContent) || '';
            const matchedPlanet = GALAXY_PLANETS_DATA.find(p => p.name && panelText.includes(p.name));
            if (matchedPlanet) {
                e.preventDefault();
                e.stopPropagation();
                window.openArticleFromPlanet(matchedPlanet);
            }
        }
    }, true);
})();
(function upgradeVisualsAnd3DLoader() {
    const EXTERNAL_GLB_MODELS = {
        xwing_t65_3d: 'models/xwing.glb',
        ship_tie: 'models/tie_fighter.glb',
        millennium_falcon_3d: 'models/falcon.glb',
        star_destroyer_isd_3d: 'models/isd.glb',
        lightsaber_anakin: 'models/saber_anakin.glb',
        lightsaber_vader: 'models/saber_vader.glb',
        walker_atat_3d: 'models/atat.glb',
        r2d2_droid_3d: 'models/r2d2.glb'
    };

    function createDetailedFallbackMesh(item) {
        const grp = new THREE.Group();
        const t = ((item.name || '') + ' ' + (item.type || '') + ' ' + (item.desc || '')).toLowerCase();

        if (t.includes('меч') || t.includes('пика') || t.includes('посох') || t.includes('копьё') || t.includes('глефа')) {
            let glow = 0x38bdf8;
            if (t.includes('красн') || t.includes('багров') || t.includes('вейдер') || t.includes('мол') || t.includes('сидиус') || t.includes('ситх') || t.includes('инквизитор') || t.includes('трея') || t.includes('малак') || t.includes('вентресс')) glow = 0xff1e42;
            else if (t.includes('зелён') || t.includes('изумруд') || t.includes('йода') || t.includes('квай-гон') || t.includes('фисто') || t.includes('ганжи') || t.includes('эзра') || t.includes('талзин')) glow = 0x22c55e;
            else if (t.includes('фиолет') || t.includes('аметист') || t.includes('винду') || t.includes('реван')) glow = 0xc084fc;
            else if (t.includes('жёлт') || t.includes('золот') || t.includes('страж') || t.includes('закуул')) glow = 0xfacc15;
            else if (t.includes('оранж') || t.includes('бэйлан') || t.includes('шин')) glow = 0xf97316;
            else if (t.includes('бел') || t.includes('асока')) glow = 0xffffff;
            else if (t.includes('тёмн') || t.includes('мандалор')) glow = 0xe2e8f0;

            const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.15, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.18 }));
            hilt.position.y = -0.82;
            const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
            grip.position.y = -1.12;
            const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0xe2b857, metalness: 0.95 }));
            emitter.position.y = -0.22;
            const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 2.65, 20), new THREE.MeshBasicMaterial({ color: glow }));
            blade.position.y = 1.15;
            grp.add(hilt, grip, emitter, blade);

            if (t.includes('двухклинк') || t.includes('посох') || t.includes('пика') || t.includes('парн')) {
                const blade2 = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 1.85, 20), new THREE.MeshBasicMaterial({ color: glow }));
                blade2.position.y = -1.98;
                grp.add(blade2);
            }
            grp.rotation.z = 0.28;
        } else if (t.includes('шагоход') || t.includes('at-')) {
            const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 1.95), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.35 }));
            hull.position.y = 0.48;
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.68), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
            head.position.set(0, 0.48, 1.32);
            grp.add(hull, head);
            [[-0.4, 0.68], [0.4, 0.68], [-0.4, -0.68], [0.4, -0.68]].forEach(([lx, lz]) => {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.38, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5 }));
                leg.position.set(lx, -0.46, lz);
                grp.add(leg);
            });
        } else if (t.includes('дроид') || t.includes('r2') || t.includes('bb-8') || t.includes('чоппер') || t.includes('hk-47')) {
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.92, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.55, roughness: 0.25 }));
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.75 }));
            dome.position.y = 0.46;
            const lens = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
            lens.position.set(0, 0.64, 0.41);
            grp.add(body, dome, lens);
        } else {
            const isEmpire = t.includes('импер') || t.includes('палач') || t.includes('первый орден') || t.includes('мандатор') || t.includes('победа') || t.includes('tie');
            if (t.includes('tie')) {
                const pod = new THREE.Mesh(new THREE.SphereGeometry(0.44, 24, 24), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 }));
                const wL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 }));
                wL.position.x = -0.82;
                const wR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 }));
                wR.position.x = 0.82;
                grp.add(pod, wL, wR);
            } else {
                const hull = new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.75, 4), new THREE.MeshStandardMaterial({ color: isEmpire ? 0x94a3b8 : 0xe2e8f0, metalness: 0.72, roughness: 0.28 }));
                hull.rotation.x = Math.PI / 2;
                hull.scale.set(1.1, 1, 0.22);
                const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.24), new THREE.MeshStandardMaterial({ color: isEmpire ? 0x334155 : 0xb91c1c, metalness: 0.7 }));
                bridge.position.set(0, 0.25, -0.85);
                grp.add(hull, bridge);
            }
        }
        return grp;
    }

    const loader = (typeof THREE !== 'undefined' && THREE.GLTFLoader) ? new THREE.GLTFLoader() : null;

    function attachModelToScene(groupObj) {
        if (typeof hangarScene === 'undefined' || !hangarScene) return;
        if (typeof hangarActiveGroup !== 'undefined' && hangarActiveGroup) {
            hangarScene.remove(hangarActiveGroup);
        }
        window.hangarActiveGroup = groupObj;
        hangarScene.add(window.hangarActiveGroup);
    }

    const _baseLoadHangar = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        if (!item) return;
        const titleEl = document.getElementById('viewer3DTitle') || document.getElementById('hangarModelTitle');
        if (titleEl) titleEl.textContent = item.name;

        const glbPath = item.glbUrl || EXTERNAL_GLB_MODELS[item.id];
        if (glbPath && loader) {
            loader.load(glbPath, function(gltf) {
                const sceneObj = gltf.scene;
                const box = new THREE.Box3().setFromObject(sceneObj);
                const size = box.getSize(new THREE.Vector3()).length();
                const center = box.getCenter(new THREE.Vector3());
                if (size > 0) {
                    const scale = 2.4 / size;
                    sceneObj.scale.setScalar(scale);
                    sceneObj.position.sub(center.multiplyScalar(scale));
                }
                const wrapper = new THREE.Group();
                wrapper.add(sceneObj);
                attachModelToScene(wrapper);
            }, undefined, function() {
                attachModelToScene(createDetailedFallbackMesh(item));
            });
            return;
        }

        if (typeof _baseLoadHangar === 'function') {
            try { _baseLoadHangar(item); } catch (e) {}
        }
        if (typeof hangarActiveGroup === 'undefined' || !hangarActiveGroup || !hangarActiveGroup.children.length) {attachModelToScene(createDetailedFallbackMesh(item));
        }
    };
})();
(function upgradeVisualsAnd3DLoader() {
    const EXTERNAL_GLB_MODELS = {
        count_dooku_saber_3d: 'models/count_dooku_saber.glb',
        dooku_curved_saber_3d: 'models/count_dooku_saber.glb',
        darksaber_3d: 'models/darksaber.glb',
        mandalorian_darksaber_3d: 'models/darksaber.glb',
        revan_purple_saber_3d: 'models/darth_revan_saber.glb',
        darth_revan_saber_3d: 'models/darth_revan_saber.glb',
        darth_maul_double_saber_3d: 'models/darth_maul_saber.glb',
        darth_maul_saber_3d: 'models/darth_maul_saber.glb',
        inquisitor_saber_3d: 'models/inquisitor_saber.glb',
        grand_inquisitor_saber_3d: 'models/inquisitor_saber.glb',
        kylo_ren_saber_3d: 'models/kylo_ren_saber.glb',
        kylo_crossguard_saber_3d: 'models/kylo_ren_saber.glb',
        lightsaber_vader: 'models/saber_vader.glb',
        vader_saber_3d: 'models/saber_vader.glb',
        luke_green_saber_3d: 'models/luke_skywalker_saber.glb',
        luke_skywalker_saber_3d: 'models/luke_skywalker_saber.glb',
        mace_windu_saber_3d: 'models/mace_windu_saber.glb',
        windu_purple_saber_3d: 'models/mace_windu_saber.glb',
        rey_yellow_saber_3d: 'models/rey_yellow_saber.glb',
        rey_skywalker_saber_3d: 'models/rey_yellow_saber.glb',
        xwing_t65_3d: 'models/xwing.glb',
        t70_blackone_3d: 'models/xwing.glb',
        ship_xwing: 'models/xwing.glb'
    };

    function createDetailedFallbackMesh(item) {
        const grp = new THREE.Group();
        const t = ((item.name || '') + ' ' + (item.type || '') + ' ' + (item.desc || '')).toLowerCase();

        if (t.includes('меч') || t.includes('пика') || t.includes('посох') || t.includes('копьё') || t.includes('глефа')) {
            let glow = 0x38bdf8;
            if (t.includes('красн') || t.includes('багров') || t.includes('вейдер') || t.includes('мол') || t.includes('сидиус') || t.includes('ситх') || t.includes('инквизитор') || t.includes('трея') || t.includes('малак') || t.includes('вентресс')) glow = 0xff1e42;
            else if (t.includes('зелён') || t.includes('изумруд') || t.includes('йода') || t.includes('квай-гон') || t.includes('фисто') || t.includes('ганжи') || t.includes('эзра') || t.includes('талзин')) glow = 0x22c55e;
            else if (t.includes('фиолет') || t.includes('аметист') || t.includes('винду') || t.includes('реван')) glow = 0xc084fc;
            else if (t.includes('жёлт') || t.includes('золот') || t.includes('страж') || t.includes('закуул')) glow = 0xfacc15;
            else if (t.includes('оранж') || t.includes('бэйлан') || t.includes('шин')) glow = 0xf97316;
            else if (t.includes('бел') || t.includes('асока')) glow = 0xffffff;
            else if (t.includes('тёмн') || t.includes('мандалор')) glow = 0xe2e8f0;

            const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.15, 24), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.92, roughness: 0.18 }));
            hilt.position.y = -0.82;
            const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
            grip.position.y = -1.12;
            const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0xe2b857, metalness: 0.95 }));
            emitter.position.y = -0.22;
            const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 2.65, 20), new THREE.MeshBasicMaterial({ color: glow }));
            blade.position.y = 1.15;
            grp.add(hilt, grip, emitter, blade);

            if (t.includes('двухклинк') || t.includes('посох') || t.includes('пика') || t.includes('парн')) {
                const blade2 = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 1.85, 20), new THREE.MeshBasicMaterial({ color: glow }));
                blade2.position.y = -1.98;
                grp.add(blade2);
            }
            grp.rotation.z= 0.28;
        } else if (t.includes('шагоход') || t.includes('at-')) {
            const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 1.95), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.35 }));
            hull.position.y = 0.48;
            const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.68), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }));
            head.position.set(0, 0.48, 1.32);
            grp.add(hull, head);
            [[-0.4, 0.68], [0.4, 0.68], [-0.4, -0.68], [0.4, -0.68]].forEach(([lx, lz]) => {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.38, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5 }));
                leg.position.set(lx, -0.46, lz);
                grp.add(leg);
            });
        } else if (t.includes('дроид') || t.includes('r2') || t.includes('bb-8') || t.includes('чоппер') || t.includes('hk-47')) {
            const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.92, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.55, roughness: 0.25 }));
            const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.75 }));
            dome.position.y = 0.46;
            const lens = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
            lens.position.set(0, 0.64, 0.41);
            grp.add(body, dome, lens);
        } else {
            const isEmpire = t.includes('импер') || t.includes('палач') || t.includes('первый орден') || t.includes('мандатор') || t.includes('победа') || t.includes('tie');
            if (t.includes('tie')) {
                const pod = new THREE.Mesh(new THREE.SphereGeometry(0.44, 24, 24), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8 }));
                const wL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 }));
                wL.position.x = -0.82;
                const wR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.85, 1.45), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 }));
                wR.position.x = 0.82;
                grp.add(pod, wL, wR);
            } else {
                const hull = new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.75, 4), new THREE.MeshStandardMaterial({ color: isEmpire ? 0x94a3b8 : 0xe2e8f0, metalness: 0.72, roughness: 0.28 }));
                hull.rotation.x = Math.PI / 2;
                hull.scale.set(1.1, 1, 0.22);
                const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.24), new THREE.MeshStandardMaterial({ color: isEmpire ? 0x334155 : 0xb91c1c, metalness: 0.7 }));
                bridge.position.set(0, 0.25, -0.85);
                grp.add(hull, bridge);
            }
        }
        return grp;
    }

    const loader = (typeof THREE !== 'undefined' && THREE.GLTFLoader) ? new THREE.GLTFLoader() : null;

    function attachModelToScene(groupObj) {
        if (typeof hangarScene === 'undefined' || !hangarScene) return;
        if (typeof hangarActiveGroup !== 'undefined' && hangarActiveGroup) {
            hangarScene.remove(hangarActiveGroup);
        }
        window.hangarActiveGroup = groupObj;
        hangarScene.add(window.hangarActiveGroup);
    }

    const _baseLoadHangar = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        if (!item) return;
        const titleEl = document.getElementById('viewer3DTitle') || document.getElementById('hangarModelTitle');
        if (titleEl) titleEl.textContent = item.name;

        const glbPath = item.glbUrl || EXTERNAL_GLB_MODELS[item.id];
        if (glbPath && loader) {
            loader.load(glbPath, function(gltf) {
                const sceneObj = gltf.scene;const box = new THREE.Box3().setFromObject(sceneObj);
                const size = box.getSize(new THREE.Vector3()).length();
                const center = box.getCenter(new THREE.Vector3());
                if (size > 0) {
                    const scale = 2.4 / size;
                    sceneObj.scale.setScalar(scale);
                    sceneObj.position.sub(center.multiplyScalar(scale));
                }
                const wrapper = new THREE.Group();
                wrapper.add(sceneObj);
                attachModelToScene(wrapper);
            }, undefined, function() {
                attachModelToScene(createDetailedFallbackMesh(item));
            });
            return;
        }

        if (typeof _baseLoadHangar === 'function') {
            try { _baseLoadHangar(item); } catch (e) {}
        }
        if (typeof hangarActiveGroup === 'undefined' || !hangarActiveGroup || !hangarActiveGroup.children.length) {
            attachModelToScene(createDetailedFallbackMesh(item));
        }
    };
})();
(function organizeCommandLayout() {
    const omniBar = document.querySelector('.holo-omni-bar');
    if (omniBar && !omniBar.querySelector('.omni-tools-cluster')) {
        const buttons = Array.from(omniBar.querySelectorAll('button'));
        const cluster = document.createElement('div');
        cluster.className = 'omni-tools-cluster';
        buttons.forEach(btn => cluster.appendChild(btn));
        omniBar.appendChild(cluster);
    }

    if (!document.querySelector('.floating-tactical-dock')) {
        const dock = document.createElement('div');
        dock.className = 'floating-tactical-dock';
        dock.innerHTML =
            '<button class="hangar-tool-btn" id="dockTopBtn">[ Наверх ]</button>' +
            '<button class="hangar-tool-btn" id="dockHangarBtn">[ 3D-Ангар ]</button>' +
            '<button class="hangar-tool-btn" id="dockMapBtn">[ Голокарта ]</button>' +
            '<button class="hangar-tool-btn" id="dockJumpBtn">[ Гиперпрыжок ]</button>';
        document.body.appendChild(dock);

        document.getElementById('dockTopBtn').onclick = () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        document.getElementById('dockHangarBtn').onclick = () => {
            if (typeof switchTab === 'function') switchTab('hangar3d');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        document.getElementById('dockMapBtn').onclick = () => {
            if (typeof switchTab === 'function') switchTab('starmap');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        document.getElementById('dockJumpBtn').onclick = () => {
            const mainJump = document.getElementById('btnRandomJump');
            if (mainJump) mainJump.click();
        };
    }
})();
if (typeof MutationObserver !== 'undefined') {
    MutationObserver.prototype.observe = function() {};
}
(function forceRenderExternalGlbModels() {
    const GLB_MAP = {
        count_dooku_saber_3d: 'models/count_dooku_saber.glb',
        dooku_curved_saber_3d: 'models/count_dooku_saber.glb',
        darksaber_3d: 'models/darksaber.glb',
        mandalorian_darksaber_3d: 'models/darksaber.glb',
        darth_maul_double_saber_3d: 'models/darth_maul_saber.glb',
        darth_maul_saber_3d: 'models/darth_maul_saber.glb',
        revan_purple_saber_3d: 'models/darth_revan_saber.glb',
        darth_revan_saber_3d: 'models/darth_revan_saber.glb',
        inquisitor_saber_3d: 'models/inquisitor_saber.glb',
        grand_inquisitor_saber_3d: 'models/inquisitor_saber.glb',
        kylo_ren_saber_3d: 'models/kylo_ren_saber.glb',
        kylo_crossguard_saber_3d: 'models/kylo_ren_saber.glb',
        lightsaber_vader: 'models/saber_vader.glb',
        vader_saber_3d: 'models/saber_vader.glb',
        lightsaber_anakin: 'models/saber_anakin.glb',
        skywalker_legacy_saber_3d: 'models/saber_anakin.glb',
        luke_green_saber_3d: 'models/luke_skywalker_saber.glb',
        luke_skywalker_saber_3d: 'models/luke_skywalker_saber.glb',
        mace_windu_saber_3d: 'models/mace_windu_saber.glb',
        windu_purple_saber_3d: 'models/mace_windu_saber.glb',
        rey_yellow_saber_3d: 'models/rey_yellow_saber.glb',
        rey_skywalker_saber_3d: 'models/rey_yellow_saber.glb',
        xwing_t65_3d: 'models/xwing.glb',
        t70_blackone_3d: 'models/xwing.glb',
        ship_xwing: 'models/xwing.glb'
    };

    function boostSceneLights(sc) {
        if (!sc || typeof THREE === 'undefined' || sc.userData.lightsBoosted) return;
        sc.userData.lightsBoosted = true;
        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 2.2);
        const dir1 = new THREE.DirectionalLight(0xffffff, 2.5);
        dir1.position.set(5, 8, 6);
        const dir2 = new THREE.DirectionalLight(0xffe4b5, 1.8);
        dir2.position.set(-5, -4, -6);
        sc.add(hemi, dir1, dir2);
    }

    function placeGlbInScene(url, targetScene, isModal) {
        if (!url || !targetScene || typeof THREE === 'undefined' || !THREE.GLTFLoader) return;
        boostSceneLights(targetScene);
        console.log('[3D-Loader] Загрузка модели:', url);

        const loader = new THREE.GLTFLoader();
        loader.load(url, function(gltf) {
            console.log('[3D-Loader] Успешно загружено:', url);
            const root = gltf.scene;
            const box = new THREE.Box3().setFromObject(root);
            const size = box.getSize(new THREE.Vector3()).length();
            const center = box.getCenter(new THREE.Vector3());

            if (size > 0) {
                const scale = 2.6 / size;
                root.scale.setScalar(scale);
                root.position.sub(center.multiplyScalar(scale));
            }

            if (isModal && typeof currentModelGroup !== 'undefined' && currentModelGroup) {
                targetScene.remove(currentModelGroup);
            }
            if (!isModal && typeof hangarActiveGroup !== 'undefined' && hangarActiveGroup) {
                targetScene.remove(hangarActiveGroup);
            }

            const wrapper = new THREE.Group();
            wrapper.add(root);
            targetScene.add(wrapper);

            if (isModal) window.currentModelGroup = wrapper;
            else window.hangarActiveGroup = wrapper;
        }, undefined, function(err) {
            console.error('[3D-Loader] Ошибка файла ' + url + ':', err);
        });
    }

    const _origModalLoad = window.load3DModel;
    window.load3DModel = function(id) {
        if (typeof _origModalLoad === 'function') {
            try { _origModalLoad(id); } catch (e) {}
        }
        const url = GLB_MAP[id];
        if (url && typeof scene !== 'undefined' && scene) {
            placeGlbInScene(url, scene, true);
        }
    };

    const _origHangarLoad = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        if (typeof _origHangarLoad === 'function') {
            try { _origHangarLoad(item); } catch (e) {}
        }
        const id = item && item.id;
        const url = GLB_MAP[id];
        if (url && typeof hangarScene !== 'undefined' && hangarScene) {
            placeGlbInScene(url, hangarScene, false);
        }
    };
})();
(function universalGlbConnector() {
    const KEYWORD_MODELS = [
        { re: /дуку/i, url: 'models/count_dooku_saber.glb' },
        { re: /т[её]мн.*меч|darksaber/i, url: 'models/darksaber.glb' },
        { re: /реван/i, url: 'models/darth_revan_saber.glb' },
        { re: /мол/i, url: 'models/darth_maul_saber.glb' },
        { re: /инквизитор/i, url: 'models/inquisitor_saber.glb' },
        { re: /кайло/i, url: 'models/kylo_ren_saber.glb' },
        { re: /вейдер/i, url: 'models/saber_vader.glb' },
        { re: /энакин|поколен/i, url: 'models/saber_anakin.glb' },
        { re: /люк/i, url: 'models/luke_skywalker_saber.glb' },
        { re: /винду/i, url: 'models/mace_windu_saber.glb' },
        { re: /рей/i, url: 'models/rey_yellow_saber.glb' },
        { re: /x-wing|t-65|t-70/i, url: 'models/xwing.glb' }
    ];

    function findGlbUrl(text) {
        if (!text) return null;
        const found = KEYWORD_MODELS.find(k => k.re.test(text));
        return found ? found.url : null;
    }

    function setupStudioLight(sc) {
        if (!sc || typeof THREE === 'undefined' || sc.userData.hasStudioLight) return;
        sc.userData.hasStudioLight = true;
        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 2.4);
        const dir1 = new THREE.DirectionalLight(0xffffff, 2.8);
        dir1.position.set(5, 8, 6);
        const dir2 = new THREE.DirectionalLight(0xffedd5, 2.0);
        dir2.position.set(-5, -4, -6);
        sc.add(hemi, dir1, dir2);
    }

    function renderGlb(url, sc, isModal) {
        if (!url || !sc || typeof THREE === 'undefined' || !THREE.GLTFLoader) return;
        setupStudioLight(sc);
        console.log('[3D-Loader] Старт загрузки:', url);

        new THREE.GLTFLoader().load(url, function(gltf) {
            console.log('[3D-Loader] Готово:', url);
            const model = gltf.scene;
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3()).length();
            const center = box.getCenter(new THREE.Vector3());
            if (size > 0) {
                const s = 2.6 / size;
                model.scale.setScalar(s);
                model.position.sub(center.multiplyScalar(s));
            }
            if (isModal && typeof currentModelGroup !== 'undefined' && currentModelGroup) sc.remove(currentModelGroup);
            if (!isModal && typeof hangarActiveGroup !== 'undefined' && hangarActiveGroup) sc.remove(hangarActiveGroup);

            const grp = new THREE.Group();
            grp.add(model);
            sc.add(grp);
            if (isModal) window.currentModelGroup = grp;
            else window.hangarActiveGroup = grp;
        }, undefined, function(err) {
            console.error('[3D-Loader] Ошибка:', url, err);
        });
    }

    const _prevHangar = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        if (typeof _prevHangar === 'function') {
            try { _prevHangar(item); } catch (e) {}
        }
        const url = item && findGlbUrl(item.id + ' ' + item.name);
        if (url && typeof hangarScene !== 'undefined' && hangarScene) {
            renderGlb(url, hangarScene, false);
        }
    };

    const _prevModal = window.load3DModel;
    window.load3DModel = function(val) {
        if (typeof _prevModal === 'function') {
            try { _prevModal(val); } catch (e) {}
        }
        const sel = document.getElementById('modelSelect');
        const label = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : val;
        const url = findGlbUrl(val + ' ' + label);
        if (url && typeof scene !== 'undefined' && scene) {
            renderGlb(url, scene, true);
        }
    };
})();
(function fixGlbOverlapAndBladeColors() {
    if (typeof THREE !== 'undefined' && THREE.ImageBitmapLoader) {
        THREE.ImageBitmapLoader = undefined;
    }

    function getBladeColorByText(txt) {
        const t = (txt || '').toLowerCase();
        if (t.includes('вейдер') || t.includes('мол') || t.includes('кайло') || t.includes('инквизитор') || t.includes('дуку') || t.includes('сидиус')) return 0xff1e42;
        if (t.includes('люк')) return 0x22c55e;
        if (t.includes('винду') || t.includes('реван')) return 0xc084fc;
        if (t.includes('рей')) return 0xfacc15;
        if (t.includes('тёмн') || t.includes('темн') || t.includes('darksaber')) return 0xe2e8f0;
        return 0x38bdf8;
    }

    function clearOldMeshesFromScene(sc) {
        if (!sc) return;
        const toRemove = [];
        sc.children.forEach(child => {
            if (!child.isLight && !child.isCamera && child !== window.hangarPedestalGroup) {
                toRemove.push(child);
            }
        });
        toRemove.forEach(obj => sc.remove(obj));
    }

    const KEYWORD_MODELS = [
        { re: /дуку/i, url: 'models/count_dooku_saber.glb' },
        { re: /т[её]мн.*меч|darksaber/i, url: 'models/darksaber.glb' },
        { re: /реван/i, url: 'models/darth_revan_saber.glb' },
        { re: /мол/i, url: 'models/darth_maul_saber.glb' },
        { re: /инквизитор/i, url: 'models/inquisitor_saber.glb' },
        { re: /кайло/i, url: 'models/kylo_ren_saber.glb' },
        { re: /вейдер/i, url: 'models/saber_vader.glb' },
        { re: /энакин|джедайск|поколен/i, url: 'models/saber_anakin.glb' },
        { re: /люк/i, url: 'models/luke_skywalker_saber.glb' },
        { re: /винду/i, url: 'models/mace_windu_saber.glb' },
        { re: /рей/i, url: 'models/rey_yellow_saber.glb' },
        { re: /x-wing|t-65|t-70/i, url: 'models/xwing.glb' }
    ];

    function loadSingleCleanGlb(url, labelText, sc, isModal) {
        if (!url || !sc || typeof THREE === 'undefined' || !THREE.GLTFLoader) return;
        const bladeHex = getBladeColorByText(labelText);
        const isSaber = !/x-wing|t-65|t-70/i.test(labelText);

        new THREE.GLTFLoader().load(url, function(gltf) {
            clearOldMeshesFromScene(sc);
            const root = gltf.scene;

            if (isSaber) {
                root.traverse(node => {
                    if (node.isMesh && node.material) {
                        const mName = ((node.name || '') + ' ' + (node.material.name || '')).toLowerCase();
                        const box = new THREE.Box3().setFromObject(node);
                        const size = box.getSize(new THREE.Vector3());
                        const maxDim = Math.max(size.x, size.y, size.z);
                        const minDim = Math.min(size.x, size.y, size.z);
                        const isBladePart = mName.includes('blade') || mName.includes('beam') || mName.includes('glow') || mName.includes('laser') || (maxDim > minDim * 8);

                        if (isBladePart) {
                            node.material = new THREE.MeshBasicMaterial({ color: bladeHex });
                        } else {
                            node.material.metalness = 0.85;
                            node.material.roughness = 0.25;
                        }
                    }
                });
            }

            const box = new THREE.Box3().setFromObject(root);
            const size = box.getSize(new THREE.Vector3()).length();
            const center = box.getCenter(new THREE.Vector3());
            if (size > 0) {
                const s = 2.6 / size;
                root.scale.setScalar(s);
                root.position.sub(center.multiplyScalar(s));
            }

            const grp = new THREE.Group();
            grp.add(root);
            sc.add(grp);
            if (isModal) window.currentModelGroup = grp;
            else window.hangarActiveGroup = grp;
        });
    }

    const _oldModal = window.load3DModel;
    window.load3DModel= function(val) {
        const sel = document.getElementById('modelSelect');
        const label = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : val;
        const hit = KEYWORD_MODELS.find(k => k.re.test(val + ' ' + label));
        if (hit && typeof scene !== 'undefined' && scene) {
            const titleEl = document.getElementById('viewer3DTitle');
            if (titleEl) titleEl.textContent = label;
            loadSingleCleanGlb(hit.url, val + ' ' + label, scene, true);
            return;
        }
        if (typeof _oldModal === 'function') _oldModal(val);
    };

    const _oldHangar = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        const label = item ? (item.id + ' ' + item.name) : '';
        const hit = KEYWORD_MODELS.find(k => k.re.test(label));
        if (hit && typeof hangarScene !== 'undefined' && hangarScene) {
            const titleEl = document.getElementById('hangarModelTitle');
            if (titleEl) titleEl.textContent = item.name;
            loadSingleCleanGlb(hit.url, label, hangarScene, false);
            return;
        }
        if (typeof _oldHangar === 'function') _oldHangar(item);
    };
})();
(function fixSidiousSaberDisplay() {
    function createSidiousElectrumSaber() {
        const grp = new THREE.Group();
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xe5b84b, metalness: 0.9, roughness: 0.18 });
        const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });

        const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), goldMat);
        pommel.position.y = -1.35;

        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.05, 24), goldMat);
        hilt.position.y = -0.82;

        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.52, 24), darkMetal);
        grip.position.y = -0.85;

        const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.24, 24), goldMat);
        emitter.position.y = -0.22;

        const outerBlade = new THREE.Mesh(
            new THREE.CylinderGeometry(0.056, 0.056, 2.55, 20),
            new THREE.MeshBasicMaterial({ color: 0xff1a3c, transparent: true, opacity: 0.82 })
        );
        outerBlade.position.y = 1.15;

        const innerCore = new THREE.Mesh(
            new THREE.CylinderGeometry(0.028, 0.028, 2.52, 16),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        innerCore.position.y = 1.15;

        grp.add(pommel, hilt, grip, emitter, outerBlade, innerCore);
        grp.rotation.z = 0.28;
        return grp;
    }

    function showSidiousInScene(sc, isModal) {
        if (!sc || typeof THREE === 'undefined') return;
        const toDel = [];
        sc.children.forEach(c => {
            if (!c.isLight && !c.isCamera && c !== window.hangarPedestalGroup) toDel.push(c);
        });
        toDel.forEach(o => sc.remove(o));

        const saber = createSidiousElectrumSaber();
        sc.add(saber);
        if (isModal) window.currentModelGroup = saber;
        else window.hangarActiveGroup = saber;

        if (typeof THREE.GLTFLoader !== 'undefined') {
            new THREE.GLTFLoader().load('models/sidious_saber.glb', function(gltf) {
                sc.remove(saber);
                const root = gltf.scene;
                const box = new THREE.Box3().setFromObject(root);
                const size = box.getSize(new THREE.Vector3()).length();
                const center = box.getCenter(new THREE.Vector3());
                if (size > 0) {
                    const s = 2.6 / size;
                    root.scale.setScalar(s);
                    root.position.sub(center.multiplyScalar(s));
                }
                const wrap = new THREE.Group();
                wrap.add(root);
                sc.add(wrap);
                if (isModal) window.currentModelGroup = wrap;
                else window.hangarActiveGroup = wrap;
            });
        }
    }

    const _origM = window.load3DModel;
    window.load3DModel = function(val) {
        const sel = document.getElementById('modelSelect');
        const label = (val || '') + ' ' + (sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '');
        if (/сидиус|палпатин/i.test(label) && typeof scene !== 'undefined' && scene) {
            const t = document.getElementById('viewer3DTitle');
            if (t && sel && sel.selectedOptions[0]) t.textContent = sel.selectedOptions[0].textContent;
            showSidiousInScene(scene, true);
            return;
        }
        if (typeof _origM === 'function') _origM(val);
    };

    const _origH = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        const label = item ? (item.id + ' ' + item.name) : '';
        if (/сидиус|палпатин/i.test(label) && typeof hangarScene !== 'undefined' && hangarScene) {
            const t = document.getElementById('hangarModelTitle');
            if (t) t.textContent = item.name;
            showSidiousInScene(hangarScene, false);
            return;
        }
        if (typeof _origH === 'function') _origH(item);
    };
})();
(function upgradeRealisticSabersAndRevanDual() {
    function getBladeColorByText(txt) {
        const t = (txt || '').toLowerCase();
        if (t.includes('вейдер') || t.includes('мол') || t.includes('кайло') || t.includes('инквизитор') || t.includes('дуку') || t.includes('сидиус') || t.includes('палпатин')) return 0xff1a3c;
        if (t.includes('люк')) return 0x22c55e;
        if (t.includes('винду')) return 0xc084fc;
        if (t.includes('рей')) return 0xfacc15;
        if (t.includes('тёмн') || t.includes('темн') || t.includes('darksaber')) return 0xf8fafc;
        return 0x38bdf8;
    }

    function clearSceneMeshes(sc) {
        if (!sc) return;
        const list = [];
        sc.children.forEach(c => {
            if (!c.isLight && !c.isCamera && c !== window.hangarPedestalGroup) list.push(c);
        });
        list.forEach(o => sc.remove(o));
    }

    function applyPlasmaBladeEffect(mesh, colorHex) {
        mesh.material = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.88
        });
        const core = mesh.clone();
        core.scale.set(0.55, 0.99, 0.55);
        core.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
        mesh.add(core);
    }

    function buildSidiousRealisticSaber() {
        const grp = new THREE.Group();
        const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.92, roughness: 0.2 });
        const chromeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });

        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.05, 24), goldMat);
        hilt.position.y = -0.85;
        const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.35, 24), chromeMat);
        shroud.position.y = -0.35;

        const outerBlade = new THREE.Mesh(
            new THREE.CylinderGeometry(0.052, 0.052, 2.55, 20),
            new THREE.MeshBasicMaterial({ color: 0xff1a3c, transparent: true, opacity: 0.82 })
        );
        outerBlade.position.y = 1.05;

        const innerCore = new THREE.Mesh(
            new THREE.CylinderGeometry(0.026, 0.026, 2.52, 16),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        innerCore.position.y = 1.05;

        grp.add(hilt, shroud, outerBlade, innerCore);
        grp.rotation.z = 0.28;
        return grp;
    }

    const KEYWORD_MODELS = [
        { re: /дуку/i, url: 'models/count_dooku_saber.glb' },
        { re: /т[её]мн.*меч|darksaber/i, url: 'models/darksaber.glb' },
        { re: /реван/i, url: 'models/darth_revan_saber.glb', isRevan: true },
        { re: /мол/i, url: 'models/darth_maul_saber.glb' },
        { re: /инквизитор/i, url: 'models/inquisitor_saber.glb' },
        { re: /кайло/i, url: 'models/kylo_ren_saber.glb' },
        { re: /вейдер/i, url: 'models/saber_vader.glb' },
        { re: /энакин|джедайск|поколен/i, url: 'models/saber_anakin.glb' },
        { re: /люк/i, url: 'models/luke_skywalker_saber.glb' },
        { re: /винду/i, url: 'models/mace_windu_saber.glb' },
        { re: /рей/i, url: 'models/rey_yellow_saber.glb' },
        { re: /сидиус|палпатин/i, url: 'models/sidious_saber.glb', isSidious: true },
        { re: /x-wing|t-65|t-70/i, url: 'models/xwing.glb', isShip: true }
    ];

    function renderEnhancedModel(cfg, labelText, sc, isModal) {
        if (!cfg || !sc || typeof THREE === 'undefined' || !THREE.GLTFLoader) return;
        const defaultHex = getBladeColorByText(labelText);

        new THREE.GLTFLoader().load(cfg.url, function(gltf) {
            clearSceneMeshes(sc);
            const root = gltf.scene;
            const totalBox = new THREE.Box3().setFromObject(root);
            const totalCenter = totalBox.getCenter(new THREE.Vector3());

            if (!cfg.isShip) {
                root.traverse(node => {
                    if (node.isMesh && node.material) {
                        const mName = ((node.name|| '') + ' ' + (node.material.name || '')).toLowerCase();
                        const hasGlow = node.material.emissive && (node.material.emissive.r > 0.2 || node.material.emissive.g > 0.2 || node.material.emissive.b > 0.2);
                        const isBlade = mName.includes('blade') || mName.includes('beam') || mName.includes('glow') || mName.includes('laser') || mName.includes('light') || node.material.transparent || hasGlow;

                        if (isBlade) {
                            let hex = defaultHex;
                            if (cfg.isRevan) {
                                const nBox = new THREE.Box3().setFromObject(node);
                                const nCenter = nBox.getCenter(new THREE.Vector3());
                                hex = (nCenter.x >= totalCenter.x) ? 0xc084fc : 0xff1a3c;
                            }
                            applyPlasmaBladeEffect(node, hex);
                        } else {
                            node.material = new THREE.MeshStandardMaterial({
                                color: cfg.isSidious ? 0xd4af37 : 0x64748b,
                                metalness: 0.88,
                                roughness: 0.24
                            });
                        }
                    }
                });
            }

            const size = totalBox.getSize(new THREE.Vector3()).length();
            if (size > 0) {
                const s = 2.6 / size;
                root.scale.setScalar(s);
                root.position.sub(totalCenter.multiplyScalar(s));
            }

            const grp = new THREE.Group();
            grp.add(root);
            sc.add(grp);
            if (isModal) window.currentModelGroup = grp;
            else window.hangarActiveGroup = grp;
        }, undefined, function() {
            if (cfg.isSidious) {
                clearSceneMeshes(sc);
                const fallback = buildSidiousRealisticSaber();
                sc.add(fallback);
                if (isModal) window.currentModelGroup = fallback;
                else window.hangarActiveGroup = fallback;
            }
        });
    }

    const _prevModal = window.load3DModel;
    window.load3DModel = function(val) {
        const sel = document.getElementById('modelSelect');
        const label = sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : val;
        const cfg = KEYWORD_MODELS.find(k => k.re.test(val + ' ' + label));
        if (cfg && typeof scene !== 'undefined' && scene) {
            const titleEl = document.getElementById('viewer3DTitle');
            if (titleEl) titleEl.textContent = label;
            renderEnhancedModel(cfg, val + ' ' + label, scene, true);
            return;
        }
        if (typeof _prevModal === 'function') _prevModal(val);
    };

    const _prevHangar = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        const label = item ? (item.id + ' ' + item.name) : '';
        const cfg = KEYWORD_MODELS.find(k => k.re.test(label));
        if (cfg && typeof hangarScene !== 'undefined' && hangarScene) {
            const titleEl = document.getElementById('hangarModelTitle');
            if (titleEl) titleEl.textContent = item.name;
            renderEnhancedModel(cfg, label, hangarScene, false);
            return;
        }
        if (typeof _prevHangar === 'function') _prevHangar(item);
    };
})();
(function finalMaster3DRenderer() {
    const MODELS_LIST = [
        { re: /дуку/i, url: 'models/count_dooku_saber.glb', color: 0xff1a3c },
        { re: /т[её]мн.*меч|darksaber/i, url: 'models/darksaber.glb', color: 0xf8fafc },
        { re: /реван/i, url: 'models/darth_revan_saber.glb', color: 0xc084fc, isRevan: true },
        { re: /мол/i, url: 'models/darth_maul_saber.glb', color: 0xff1a3c },
        { re: /инквизитор/i, url: 'models/inquisitor_saber.glb', color: 0xff1a3c },
        { re: /кайло/i, url: 'models/kylo_ren_saber.glb', color: 0xff1a3c },
        { re: /вейдер/i, url: 'models/saber_vader.glb', color: 0xff1a3c },
        { re: /энакин|джедайск|поколен/i, url: 'models/saber_anakin.glb', color: 0x38bdf8 },
        { re: /люк/i, url: 'models/luke_skywalker_saber.glb', color: 0x22c55e },
        { re: /винду/i, url: 'models/mace_windu_saber.glb', color: 0xc084fc },
        { re: /рей/i, url: 'models/rey_yellow_saber.glb', color: 0xfacc15 },
        { re: /сидиус|палпатин/i, url: 'models/sidious_saber.glb', color: 0xff1a3c },
        { re: /x-wing|t-65|t-70/i, url: 'models/xwing.glb', color: 0x38bdf8, isShip: true }
    ];

    function wipeScene(sc) {
        if (!sc) return;
        const trash = sc.children.filter(c => !c.isLight && !c.isCamera && c !== window.hangarPedestalGroup);
        trash.forEach(t => sc.remove(t));
    }

    function ensureLights(sc) {
        if (!sc || sc.userData.masterLights) return;
        sc.userData.masterLights = true;
        sc.add(new THREE.AmbientLight(0xffffff, 1.8));
        const dir = new THREE.DirectionalLight(0xffffff, 2.5);
        dir.position.set(5, 8, 6);
        sc.add(dir);
    }

    function buildEmergencySaber(hexColor) {
        const g = new THREE.Group();
        const hilt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.1, 1.0, 20),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })
        );
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 2.5, 16),
            new THREE.MeshBasicMaterial({ color: hexColor || 0x38bdf8 })
        );
        blade.position.y = 1.0;
        const core = new THREE.Mesh(
            new THREE.CylinderGeometry(0.025, 0.025, 2.48, 12),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        core.position.y = 1.0;
        g.add(hilt, blade, core);
        g.rotation.z = 0.25;
        return g;
    }

    function loadMasterModel(label, sc, cam, isModal) {
        if (!sc || typeof THREE === 'undefined') return;
        ensureLights(sc);
        wipeScene(sc);

        const cfg = MODELS_LIST.find(m => m.re.test(label || ''));
        const fallback = buildEmergencySaber(cfg ? cfg.color : 0x38bdf8);
        sc.add(fallback);
        if (isModal) window.currentModelGroup = fallback;
        else window.hangarActiveGroup = fallback;

        if (cam) {
            cam.position.set(0, 0.5, 4.2);
            cam.lookAt(0, 0, 0);
        }

        if (cfg && typeof THREE.GLTFLoader !== 'undefined') {
            new THREE.GLTFLoader().load(cfg.url, function(gltf) {
                wipeScene(sc);
                const root = gltf.scene;
                const box = new THREE.Box3().setFromObject(root);
                const size = box.getSize(new THREE.Vector3()).length();
                const center = box.getCenter(new THREE.Vector3());

                if (!cfg.isShip) {
                    root.traverse(n => {
                        if (n.isMesh && n.material) {
                            const mName = ((n.name || '') + ' ' + (n.material.name || '')).toLowerCase();
                            const isBlade = mName.includes('blade') || mName.includes('beam') || mName.includes('glow') || mName.includes('laser') || n.material.transparent;
                            if (isBlade) {
                                let c = cfg.color;
                                if (cfg.isRevan) {
                                    const nb = new THREE.Box3().setFromObject(n).getCenter(new THREE.Vector3());
                                    c = (nb.x >= center.x) ? 0xc084fc : 0xff1a3c;
                                }
                                n.material = new THREE.MeshBasicMaterial({ color: c });
                            } else {
                                n.material = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 });
                            }
                        }
                    });
                }

                if (size > 0) {
                    const s = 2.6 / size;
                    root.scale.setScalar(s);
                    root.position.sub(center.multiplyScalar(s));
                }

                const wrap = new THREE.Group();
                wrap.add(root);
                sc.add(wrap);
                if (isModal) window.currentModelGroup = wrap;
                else window.hangarActiveGroup = wrap;
            }, undefined, function(err) {
                console.warn('Используется резервная 3D-модель, так как файл недоступен:', cfg.url);
            });
        }
    }

    window.load3DModel = function(val) {
        const sel = document.getElementById('modelSelect');
        const text = (val || '') + ' ' + (sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '');
        const title = document.getElementById('viewer3DTitle');
        if (title && sel && sel.selectedOptions[0]) title.textContent = sel.selectedOptions[0].textContent;
        loadMasterModel(text, window.scene, window.camera, true);
    };

    window.loadHangar3DModel = function(item) {
        const text = item ? (item.id + ' ' + item.name) : '';
        const title = document.getElementById('hangarModelTitle');
        if (title && item) title.textContent = item.name;
        loadMasterModel(text, window.hangarScene, window.hangarCamera, false);
    };
})();
(function fixSceneReferenceAndRender() {
    const MODELS_LIST = [
        { re: /дуку/i, url: 'models/count_dooku_saber.glb', color: 0xff1a3c },
        { re: /т[её]мн.*меч|darksaber/i, url: 'models/darksaber.glb', color: 0xf8fafc },
        { re: /реван/i, url: 'models/darth_revan_saber.glb', color: 0xc084fc, isRevan: true },
        { re: /мол/i, url: 'models/darth_maul_saber.glb', color: 0xff1a3c },
        { re: /инквизитор/i, url: 'models/inquisitor_saber.glb', color: 0xff1a3c },
        { re: /кайло/i, url: 'models/kylo_ren_saber.glb', color: 0xff1a3c },
        { re: /вейдер/i, url: 'models/saber_vader.glb', color: 0xff1a3c },
        { re: /энакин|джедайск|поколен/i, url: 'models/saber_anakin.glb', color: 0x38bdf8 },
        { re: /люк/i, url: 'models/luke_skywalker_saber.glb', color: 0x22c55e },
        { re: /винду/i, url: 'models/mace_windu_saber.glb', color: 0xc084fc },
        { re: /рей/i, url: 'models/rey_yellow_saber.glb', color: 0xfacc15 },
        { re: /сидиус|палпатин/i, url: 'models/sidious_saber.glb', color: 0xff1a3c },
        { re: /x-wing|t-65|t-70/i, url: 'models/xwing.glb', color: 0x38bdf8, isShip: true }
    ];

    function clearMeshes(sc) {
        if (!sc) return;
        sc.children.filter(c => !c.isLight && !c.isCamera && c !== window.hangarPedestalGroup).forEach(t => sc.remove(t));
    }

    function addLights(sc) {
        if (!sc || sc.userData.readyLights) return;
        sc.userData.readyLights = true;
        sc.add(new THREE.AmbientLight(0xffffff, 2.0));
        const d = new THREE.DirectionalLight(0xffffff, 2.6);
        d.position.set(5, 8, 6);
        sc.add(d);
    }

    function fallbackSaber(hex) {
        const g = new THREE.Group();
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.0, 20), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }));
        hilt.position.y = -0.8;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 2.5, 16), new THREE.MeshBasicMaterial({ color: hex || 0x38bdf8 }));
        blade.position.y = 1.0;
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.48, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        core.position.y = 1.0;
        g.add(hilt, blade, core);
        g.rotation.z = 0.25;
        return g;
    }

    function renderIntoScene(label, sc, cam, isModal) {
        if (!sc || typeof THREE === 'undefined') return;
        addLights(sc);
        clearMeshes(sc);

        const cfg = MODELS_LIST.find(m => m.re.test(label || ''));
        const temp = fallbackSaber(cfg ? cfg.color : 0x38bdf8);
        sc.add(temp);
        if (isModal && typeof currentModelGroup !== 'undefined') currentModelGroup = temp;
        if (!isModal && typeof hangarActiveGroup !== 'undefined') hangarActiveGroup = temp;

        if (cam) {
            cam.position.set(0, 0.4, 4.2);
            cam.lookAt(0, 0, 0);
        }

        if (cfg && typeof THREE.GLTFLoader !== 'undefined') {
            new THREE.GLTFLoader().load(cfg.url, function(gltf) {
                clearMeshes(sc);
                const root = gltf.scene;
                const box = new THREE.Box3().setFromObject(root);
                const size = box.getSize(new THREE.Vector3()).length();
                const center = box.getCenter(new THREE.Vector3());

                if (!cfg.isShip) {
                    root.traverse(n => {
                        if (n.isMesh && n.material) {
                            const mName = ((n.name || '') + ' ' + (n.material.name || '')).toLowerCase();
                            const isBlade = mName.includes('blade') || mName.includes('beam') || mName.includes('glow') || mName.includes('laser') || n.material.transparent;
                            if (isBlade) {
                                let c = cfg.color;
                                if (cfg.isRevan) {
                                    const nb = new THREE.Box3().setFromObject(n).getCenter(new THREE.Vector3());
                                    c = (nb.x >= center.x) ? 0xc084fc : 0xff1a3c;
                                }
                                n.material = new THREE.MeshBasicMaterial({ color: c });
                            } else {
                                n.material = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.25 });
                            }
                        }
                    });
                }

                if (size > 0) {
                    const s = 2.6 / size;
                    root.scale.setScalar(s);
                    root.position.sub(center.multiplyScalar(s));
                }

                const wrap = new THREE.Group();
                wrap.add(root);
                sc.add(wrap);
                if (isModal && typeof currentModelGroup !== 'undefined') currentModelGroup = wrap;
                if (!isModal && typeof hangarActiveGroup !== 'undefined') hangarActiveGroup = wrap;
            });
        }
    }

    window.load3DModel = function(val) {
        if (typeof scene === 'undefined' || !scene) {
            if (typeof initThreeScene === 'function') initThreeScene();
        }
        const sc = typeof scene !== 'undefined' ? scene : null;
        const cam = typeof camera !== 'undefined' ? camera : null;
        const sel = document.getElementById('modelSelect');
        const text = (val || '') + ' ' + (sel && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '');
        const title = document.getElementById('viewer3DTitle');
        if (title && sel && sel.selectedOptions[0]) title.textContent = sel.selectedOptions[0].textContent;
        renderIntoScene(text, sc, cam, true);
    };

    window.loadHangar3DModel = function(item) {
        const sc = typeof hangarScene !== 'undefined' ? hangarScene : null;
        const cam = typeof hangarCamera !== 'undefined' ? hangarCamera : null;
        const text = item ? (item.id + ' ' + item.name) : '';
        const title = document.getElementById('hangarModelTitle');
        if (title && item) title.textContent = item.name;
        renderIntoScene(text, sc, cam, false);
    };
})();
(function exactSabersAndHiltFix() {
    if (typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL = function() {};
    }

    const SABER_PROFILES = [
        { re: /дуку/i, url: 'models/count_dooku_saber.glb', blade: 0xff1a3c, hiltA: 0x9ca3af, hiltB: 0x18181b },
        { re: /т[её]мн.*меч|darksaber/i, url: 'models/darksaber.glb', blade: 0xf8fafc, hiltA: 0x27272a, hiltB: 0x090b10, isDark: true },
        { re: /реван/i, url: 'models/darth_revan_saber.glb', bladeLeft: 0xc084fc, bladeRight: 0xff1a3c, hiltA: 0x52525b, hiltB: 0x18181b, isRevan: true },
        { re: /мол/i, url: 'models/darth_maul_saber.glb', blade: 0xff1a3c, hiltA: 0x9ca3af, hiltB: 0x18181b, isDouble: true },
        { re: /инквизитор/i, url: 'models/inquisitor_saber.glb', blade: 0xff1a3c, hiltA: 0x27272a, hiltB: 0x7f1d1d, isDouble: true },
        { re: /кайло/i, url: 'models/kylo_ren_saber.glb', blade: 0xff1a3c, hiltA: 0x27272a, hiltB: 0x0f172a, isKylo: true },
        { re: /вейдер/i, url: 'models/saber_vader.glb', blade: 0xff1a3c, hiltA: 0x9ca3af, hiltB: 0x111827 },
        { re: /энакин|джедайск|поколен/i, url: 'models/saber_anakin.glb', blade: 0x38bdf8, hiltA: 0xcbd5e1, hiltB: 0x18181b },
        { re: /люк/i, url: 'models/luke_skywalker_saber.glb', blade: 0x22c55e, hiltA: 0xcbd5e1, hiltB: 0x18181b, hiltGold: 0xc5a059 },
        { re: /винду/i, url: 'models/mace_windu_saber.glb', blade: 0xc084fc, hiltA: 0xd4d4d8, hiltB: 0x18181b, hiltGold: 0xc5a059 },
        { re: /рей/i, url: 'models/rey_yellow_saber.glb', blade: 0xfacc15, hiltA: 0x334155, hiltB: 0xb8a98a },
        { re: /сидиус|палпатин/i, url: 'models/sidious_saber.glb', blade: 0xff1a3c, hiltA: 0xc5a059, hiltB: 0x1f242d, isSidious: true },
        { re: /x-wing|t-65|t-70/i, url: 'models/xwing.glb', isShip: true }
    ];

    function clearMeshes(sc) {
        if (!sc) return;
        sc.children.filter(c => !c.isLight && !c.isCamera && c !== window.hangarPedestalGroup).forEach(t => sc.remove(t));
    }

    function addLights(sc) {
        if (!sc || sc.userData.cleanLightsReady) return;
        sc.userData.cleanLightsReady = true;
        sc.add(new THREE.AmbientLight(0xffffff, 1.4));
        const d1 = new THREE.DirectionalLight(0xffffff, 2.2);
        d1.position.set(5, 8, 6);
        const d2 = new THREE.DirectionalLight(0x94a3b8, 1.5);
        d2.position.set(-5, -4, -6);
        sc.add(d1, d2);
    }

    function makeGlowingBlade(len, rad, hex, isDark) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(
            new THREE.CylinderGeometry(rad * 0.45, rad * 0.5, len * 0.99, 16),
            new THREE.MeshBasicMaterial({ color: isDark ? 0x090b10 : 0xffffff })
        );
        const aura = new THREE.Mesh(
            new THREE.CylinderGeometry(rad, rad * 1.05, len, 20),
            new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        g.add(core, aura);
        return g;
    }

    function paintCombinedMesh(mesh, cfg, mBox, rootCenter) {
        const geom = mesh.geometry;
        if (!geom || !geom.attributes || !geom.attributes.position) return;
        const pos = geom.attributes.position;
        const colors = new Float32Array(pos.count * 3);

        const dim = mBox.getSize(new THREE.Vector3());
        const axis = (dim.x >= dim.y && dim.x >= dim.z) ? 'x' : ((dim.z >= dim.x && dim.z >= dim.y) ? 'z' : 'y');
        const minV = mBox.min[axis];
        const maxV = mBox.max[axis];
        const span = Math.max(0.0001, maxV - minV);

        const v = new THREE.Vector3();
        let spreadMin = 0, spreadMax = 0;
        const mCenter = mBox.getCenter(new THREE.Vector3());

        for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
            const r = (v[axis] - minV) / span;
            const dist = v.distanceTo(mCenter);
            if (r < 0.15) spreadMin = Math.max(spreadMin,dist);
            if (r > 0.85) spreadMax = Math.max(spreadMax, dist);
        }

        const hiltAtMin = spreadMin >= spreadMax;
        const cH1 = new THREE.Color(cfg.hiltA || 0x9ca3af);
        const cH2 = new THREE.Color(cfg.hiltB || 0x18181b);
        const cB1 = new THREE.Color(cfg.bladeLeft || cfg.blade);
        const cB2 = new THREE.Color(cfg.bladeRight || cfg.blade);

        for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
            const rawR = (v[axis] - minV) / span;
            const r = hiltAtMin ? rawR : (1 - rawR);
            let col = cH1;

            if (r > 0.27) {
                if (cfg.isRevan) {
                    col = (v.x < rootCenter.x) ? cB1 : cB2;
                } else {
                    col = cB1;
                }
            } else {
                col = (Math.floor(r * 36) % 2 === 0) ? cH1 : cH2;
            }
            colors[i * 3] = col.r;
            colors[i * 3 + 1] = col.g;
            colors[i * 3 + 2] = col.b;
        }

        geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.35 });
    }function detectWiderEnd(root, box, axis) {
        let minW = 0, maxW = 0;
        const span = Math.max(0.0001, box.max[axis] - box.min[axis]);
        const c = box.getCenter(new THREE.Vector3());
        const v = new THREE.Vector3();

        root.traverse(n => {
            if (n.isMesh && n.geometry && n.geometry.attributes.position) {
                const p = n.geometry.attributes.position;
                for (let i = 0; i < p.count; i += 3) {
                    v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld);
                    const r = (v[axis] - box.min[axis]) / span;
                    const perp = (axis === 'x') ? Math.hypot(v.y - c.y, v.z - c.z) : Math.hypot(v.x - c.x, v.z - c.z);
                    if (r < 0.22) minW = Math.max(minW, perp);
                    if (r > 0.78) maxW = Math.max(maxW, perp);
                }
            }
        });
        return (minW > maxW * 1.15) ? -1 : 1;
    }

    function renderCanonicalGlb(label, sc, cam, isModal) {
        if (!sc || typeof THREE === 'undefined') return;
        addLights(sc);

        const cfg = SABER_PROFILES.find(m => m.re.test(label || ''));
        if (!cfg || typeof THREE.GLTFLoader === 'undefined') return;

        if (cam) {
            cam.position.set(0, 0.4, 4.2);
            cam.lookAt(0, 0, 0);
        }

        new THREE.GLTFLoader().load(cfg.url, function(gltf) {
            clearMeshes(sc);
            const root = gltf.scene;
            root.updateMatrixWorld(true);

            const box = new THREE.Box3().setFromObject(root);
            const dim = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            const maxDim = Math.max(dim.x, dim.y, dim.z);
            const minDim = Math.max(0.0001, Math.min(dim.x, dim.y, dim.z));

            let hasBlade = false;

            if (!cfg.isShip) {
                let idx = 0;
                root.traverse(n => {
                    if (!n.isMesh || !n.material) return;
                    idx++;
                    const mName = ((n.name || '') + ' ' + (n.material.name || '')).toLowerCase();
                    const nBox = new THREE.Box3().setFromObject(n);
                    const nDim = nBox.getSize(new THREE.Vector3());
                    const nMax = Math.max(nDim.x, nDim.y, nDim.z);
                    const nMin = Math.max(0.0001, Math.min(nDim.x, nDim.y, nDim.z));

                    const isCombinedMesh = (nMax > maxDim * 0.75) && ((nMax / nMin) > 8.5) && (n.geometry.attributes.position.count > 120);
                    const isPureBlade = /blade|beam|glow|laser|plasma|light/i.test(mName) || n.material.transparent;

                    if (isCombinedMesh) {
                        paintCombinedMesh(n, cfg, nBox, center);
                        hasBlade = true;
                    } else if (isPureBlade) {
                        hasBlade = true;
                        let c = cfg.blade;
                        if (cfg.isRevan) {
                            const nb = nBox.getCenter(new THREE.Vector3());
                            c = (nb.x < center.x) ? cfg.bladeLeft : cfg.bladeRight;
                        }
                        n.material = new THREE.MeshBasicMaterial({ color: c });
                    } else {
                        const hasTex = !cfg.isSidious && n.material.map && n.material.map.image && n.material.map.image.width > 0;
                        if (!hasTex) {
                            let shade = cfg.hiltA || 0x9ca3af;
                            if (/grip|black|dark|rubber|switch|button|stripe|rib/i.test(mName) || idx % 2 === 1) {
                                shade = cfg.hiltB || 0x18181b;
                            } else if (cfg.hiltGold && idx % 3 === 0) {
                                shade = cfg.hiltGold;
                            }
                            n.material = new THREE.MeshStandardMaterial({ color: shade, metalness: 0.35, roughness: 0.32 });} else {
                            n.material.metalness = 0.35;
                            n.material.roughness = 0.38;
                            n.material.needsUpdate = true;
                        }
                    }
                });

                if (!hasBlade && maxDim > 0 && (maxDim / minDim) < 6.5) {
                    const axis = (dim.x >= dim.y && dim.x >= dim.z) ? 'x' : ((dim.z >= dim.x && dim.z >= dim.y) ? 'z' : 'y');
                    const dir = detectWiderEnd(root, box, axis);
                    const bLen = maxDim * 2.5;
                    const bRad = Math.max(0.01, minDim * 0.2);
                    const mainBeam = makeGlowingBlade(bLen, bRad, cfg.blade, cfg.isDark);

                    if (axis === 'x') {
                        mainBeam.rotation.z = -Math.PI / 2;
                        const tipX = (dir === 1) ? (box.max.x + bLen * 0.48) : (box.min.x - bLen * 0.48);
                        mainBeam.position.set(tipX, center.y, center.z);
                        if (cfg.isKylo) {
                            const qX = (dir === 1) ? (box.max.x - maxDim * 0.14) : (box.min.x + maxDim * 0.14);
                            const q1 = makeGlowingBlade(bLen * 0.25, bRad * 0.75, cfg.blade, false);
                            q1.position.set(qX, center.y + minDim * 0.65, center.z);
                            const q2 = makeGlowingBlade(bLen * 0.25, bRad * 0.75, cfg.blade, false);
                            q2.position.set(qX, center.y - minDim * 0.65, center.z);
                            root.add(q1, q2);
                        }
                    } else if (axis === 'z') {
                        mainBeam.rotation.x = Math.PI / 2;
                        const tipZ = (dir === 1) ? (box.max.z + bLen * 0.48) : (box.min.z - bLen * 0.48);
                        mainBeam.position.set(center.x, center.y, tipZ);
                    } else {
                        const tipY = (dir === 1) ? (box.max.y + bLen * 0.48) : (box.min.y - bLen * 0.48);
                        mainBeam.position.set(center.x, tipY, center.z);
                    }
                    root.add(mainBeam);
                }
            }

            root.updateMatrixWorld(true);
            const finalBox = new THREE.Box3().setFromObject(root);
            const finalSize = finalBox.getSize(new THREE.Vector3()).length();
            const finalCenter = finalBox.getCenter(new THREE.Vector3());

            if (finalSize > 0 && isFinite(finalSize)) {
                const s = 2.6 / finalSize;
                root.scale.setScalar(s);
                root.position.sub(finalCenter.multiplyScalar(s));
            }

            const wrap = new THREE.Group();
            wrap.add(root);
            sc.add(wrap);

            if (isModal && typeof currentModelGroup !== 'undefined') currentModelGroup = wrap;
            if (!isModal && typeof hangarActiveGroup !== 'undefined') hangarActiveGroup = wrap;
        });
    }

    const _origModal = window.load3DModel;
    window.load3DModel = function(val) {
        const sel = document.getElementById('modelSelect');
        const text = (val || '') + ' ' + (sel && sel.selectedOptions && sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : '');
        const cfg = SABER_PROFILES.find(m => m.re.test(text));
        if (cfg) {
            if (typeof scene === 'undefined' || !scene) {
                if (typeof initThreeScene === 'function') initThreeScene();
            }
            const title = document.getElementById('viewer3DTitle');
            if (title && sel && sel.selectedOptions && sel.selectedOptions[0]) title.textContent = sel.selectedOptions[0].textContent;
            renderCanonicalGlb(text, typeof scene !== 'undefined' ? scene : null, typeof camera !== 'undefined' ? camera : null, true);
            return;
        }
        if (typeof _origModal === 'function') _origModal(val);
    };

    const _origHangar = window.loadHangar3DModel;
    window.loadHangar3DModel = function(item) {
        const text = item ? (item.id + ' ' + item.name) : '';
        const cfg = SABER_PROFILES.find(m => m.re.test(text));
        if (cfg) {
            const title = document.getElementById('hangarModelTitle');
            if (title && item) title.textContent = item.name;
            renderCanonicalGlb(text, typeof hangarScene !== 'undefined' ? hangarScene : null, typeof hangarCamera !== 'undefined' ? hangarCamera : null, false);
            return;
        }
        if (typeof _origHangar === 'function') _origHangar(item);
    };
})();
