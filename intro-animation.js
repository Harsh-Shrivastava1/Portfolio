/* ==========================================================================
   Neural Network Portfolio Intro Animation
   Pure Vanilla JS + HTML5 Canvas 2D — zero dependencies, zero DOM particles.
   Plays once per browser session, respects prefers-reduced-motion, and leaves
   the existing portfolio completely untouched once dissolved.
   ========================================================================== */

(function () {
    'use strict';

    var STORAGE_KEY = 'portfolio_neural_intro_seen';
    var ACTIVE_CLASS = 'neural-intro-active';
    var MOUNTED_ATTR = 'data-neural-intro-mounted';

    // Timeline choreography (milliseconds)
    var TIMELINE = {
        PHASE1_END: 550,        // Gentle first emergence
        PHASE2_END: 1550,       // Network formation complete
        LINE_FADE_START: 2940,  // Connections begin dissolving
        LINE_FADE_END: 3500,
        NODE_FADE_START: 3040,  // Particles exhale & dissolve
        NODE_FADE_END: 3680,
        BG_FADE_START: 3160,    // Backdrop fades cleanly to portfolio
        BG_FADE_END: 3860,      // Total intro duration (~3.86s)
        SKIP_FADE_MS: 200
    };

    var PALETTE = {
        blue: [49, 95, 234],      // #315FEA
        indigo: [81, 73, 217],    // #5149D9
        line: [85, 117, 217],     // #5575D9
        lavender: [122, 110, 230] // Soft ambient lavender accent
    };

    // Guard: reduced motion or already seen this session
    function shouldPlayIntro() {
        try {
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                return false;
            }
            if (sessionStorage.getItem(STORAGE_KEY)) {
                return false;
            }
        } catch (err) {
            // If storage is restricted, fail gracefully and still play once per load
        }
        return true;
    }

    function markIntroSeen() {
        try {
            sessionStorage.setItem(STORAGE_KEY, '1');
        } catch (err) {
            // Ignore storage exceptions (private/sandboxed contexts)
        }
    }

    function removeRootGuard() {
        var root = document.documentElement;
        root.classList.remove(ACTIVE_CLASS);
        root.removeAttribute(MOUNTED_ATTR);
    }

    if (!shouldPlayIntro()) {
        removeRootGuard();
        return;
    }

    // Easing utilities (branchless, allocation-free)
    function clamp01(v) {
        return v <= 0 ? 0 : (v >= 1 ? 1 : v);
    }

    function easeOutCubic(t) {
        var f = 1 - t;
        return 1 - f * f * f;
    }

    function easeInOutSine(t) {
        return -(Math.cos(Math.PI * t) - 1) * 0.5;
    }

    function smoothstep(t) {
        return t * t * (3 - 2 * t);
    }

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    // Box-Muller normal sample for organic constellation hubs
    function randGauss() {
        var u = 0;
        var v = 0;
        while (u === 0) u = Math.random();
        while (v === 0) v = Math.random();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }

    // Pre-render silky radial sprites once — replaces expensive shadowBlur / filter
    function createSprite(size, stops) {
        var c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        var g = c.getContext('2d');
        var half = size * 0.5;
        var grad = g.createRadialGradient(half, half, 0, half, half, half);
        for (var i = 0; i < stops.length; i++) {
            grad.addColorStop(stops[i][0], stops[i][1]);
        }
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
        return c;
    }

    function buildSpriteAtlas() {
        // Pre-rendered radial sprites: solid luminous jewel cores (no donut holes!)
        // + wide silky halos + soft optical bokeh for depth layer 0.
        var coreBlue = createSprite(64, [
            [0.0, 'rgba(130, 166, 255, 1.0)'],
            [0.24, 'rgba(56, 102, 240, 1.0)'],
            [0.52, 'rgba(49, 95, 234, 0.96)'],
            [0.72, 'rgba(49, 95, 234, 0.24)'],
            [1.0, 'rgba(49, 95, 234, 0)']
        ]);
        var coreIndigo = createSprite(64, [
            [0.0, 'rgba(156, 146, 248, 1.0)'],
            [0.24, 'rgba(92, 82, 224, 1.0)'],
            [0.52, 'rgba(81, 73, 217, 0.96)'],
            [0.72, 'rgba(81, 73, 217, 0.24)'],
            [1.0, 'rgba(81, 73, 217, 0)']
        ]);
        var fgCoreBlue = createSprite(64, [
            [0.0, 'rgba(204, 220, 255, 1.0)'],
            [0.16, 'rgba(88, 128, 246, 1.0)'],
            [0.48, 'rgba(49, 95, 234, 0.98)'],
            [0.68, 'rgba(49, 95, 234, 0.30)'],
            [1.0, 'rgba(49, 95, 234, 0)']
        ]);
        var fgCoreIndigo = createSprite(64, [
            [0.0, 'rgba(218, 214, 255, 1.0)'],
            [0.16, 'rgba(116, 106, 234, 1.0)'],
            [0.48, 'rgba(81, 73, 217, 0.98)'],
            [0.68, 'rgba(81, 73, 217, 0.28)'],
            [1.0, 'rgba(81, 73, 217, 0)']
        ]);

        return {
            glowBlue: createSprite(128, [
                [0.0, 'rgba(49, 95, 234, 0.56)'],
                [0.18, 'rgba(65, 108, 238, 0.28)'],
                [0.42, 'rgba(85, 117, 217, 0.10)'],
                [0.70, 'rgba(120, 142, 238, 0.022)'],
                [1.0, 'rgba(120, 142, 238, 0)']
            ]),
            glowIndigo: createSprite(128, [
                [0.0, 'rgba(81, 73, 217, 0.52)'],
                [0.2, 'rgba(98, 88, 226, 0.26)'],
                [0.45, 'rgba(124, 114, 232, 0.09)'],
                [0.72, 'rgba(150, 140, 242, 0.02)'],
                [1.0, 'rgba(150, 140, 242, 0)']
            ]),
            glowLavender: createSprite(128, [
                [0.0, 'rgba(122, 110, 230, 0.48)'],
                [0.22, 'rgba(136, 126, 238, 0.21)'],
                [0.48, 'rgba(160, 152, 244, 0.072)'],
                [0.76, 'rgba(186, 180, 250, 0.015)'],
                [1.0, 'rgba(186, 180, 250, 0)']
            ]),
            bokehBlue: createSprite(96, [
                [0.0, 'rgba(49, 95, 234, 0.40)'],
                [0.36, 'rgba(78, 116, 236, 0.24)'],
                [0.66, 'rgba(104, 134, 230, 0.08)'],
                [1.0, 'rgba(104, 134, 230, 0)']
            ]),
            bokehIndigo: createSprite(96, [
                [0.0, 'rgba(81, 73, 217, 0.36)'],
                [0.36, 'rgba(108, 98, 226, 0.21)'],
                [0.66, 'rgba(134, 124, 236, 0.068)'],
                [1.0, 'rgba(134, 124, 236, 0)']
            ]),
            coreBlue: coreBlue,
            coreIndigo: coreIndigo,
            fgCoreBlue: fgCoreBlue,
            fgCoreIndigo: fgCoreIndigo,
            pulseCore: createSprite(48, [
                [0.0, 'rgba(255, 255, 255, 0.98)'],
                [0.26, 'rgba(92, 134, 248, 0.85)'],
                [0.58, 'rgba(85, 117, 217, 0.24)'],
                [1.0, 'rgba(85, 117, 217, 0)']
            ])
        };
    }

    function getViewportConfig(width, height) {
        var isPortrait = height > width;
        if (width >= 1440) {
            return {
                bgCount: 15,
                midCount: 46,
                fgCount: 10,
                linkDist: Math.min(258, Math.max(185, width * 0.165)),
                bgLinkDist: 215,
                maxDegree: 6,
                maxPulses: 6,
                isPortrait: isPortrait
            };
        }
        if (width >= 1024) {
            return {
                bgCount: 13,
                midCount: 40,
                fgCount: 9,
                linkDist: Math.min(244, Math.max(178, width * 0.188)),
                bgLinkDist: 198,
                maxDegree: 6,
                maxPulses: 5,
                isPortrait: isPortrait
            };
        }
        if (width >= 640) {
            return {
                bgCount: 10,
                midCount: 31,
                fgCount: 7,
                linkDist: Math.min(212, Math.max(152, width * 0.245)),
                bgLinkDist: 175,
                maxDegree: 5,
                maxPulses: 4,
                isPortrait: isPortrait
            };
        }
        return {
            bgCount: 8,
            midCount: 24,
            fgCount: 5,
            linkDist: Math.min(186, Math.max(134, width * 0.365)),
            bgLinkDist: 150,
            maxDegree: 5,
            maxPulses: 3,
            isPortrait: isPortrait
        };
    }

    function getHubs(isPortrait) {
        if (isPortrait) {
            return [
                { x: 0.28, y: 0.25, sx: 0.19, sy: 0.11, w: 0.30 },
                { x: 0.68, y: 0.49, sx: 0.20, sy: 0.13, w: 0.38 },
                { x: 0.34, y: 0.74, sx: 0.21, sy: 0.12, w: 0.32 }
            ];
        }
        return [
            { x: 0.21, y: 0.34, sx: 0.12, sy: 0.15, w: 0.28 },
            { x: 0.67, y: 0.44, sx: 0.14, sy: 0.17, w: 0.36 },
            { x: 0.42, y: 0.73, sx: 0.13, sy: 0.12, w: 0.20 },
            { x: 0.85, y: 0.23, sx: 0.10, sy: 0.12, w: 0.16 }
        ];
    }

    function pickHub(hubs) {
        var r = Math.random();
        var acc = 0;
        for (var i = 0; i < hubs.length; i++) {
            acc += hubs[i].w;
            if (r <= acc) return hubs[i];
        }
        return hubs[0];
    }

    function NeuralIntro() {
        this.width = window.innerWidth || 1280;
        this.height = window.innerHeight || 720;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.config = getViewportConfig(this.width, this.height);
        this.sprites = buildSpriteAtlas();

        this.particles = [];
        this.fgMidIndices = [];
        this.bgIndices = [];
        this.activeLinks = [];
        this.pulses = [];
        this.connBirthMap = Object.create(null);

        // Pre-allocated neighbor buffer to avoid per-frame GC allocations
        this.neighborPool = [];
        this.degreeCount = [];

        // Lifecycle state
        this.rafId = null;
        this.startTime = 0;
        this.lastFrameTime = 0;
        this.elapsed = 0;
        this.isFinished = false;
        this.isSkipping = false;
        this.isLeaving = false;
        this.nextPulseAt = 780;
        this.cleanupTimer = null;
        this.skipBtnTimer = null;

        // Scroll lock restoration snapshot
        this.scrollLocked = false;
        this.prevHtmlOverflow = '';
        this.prevHtmlOverscroll = '';
        this.prevBodyOverflow = '';
        this.prevBodyPaddingRight = '';

        // Pointer / autonomous parallax state
        this.isFinePointer = window.matchMedia
            ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
            : true;
        this.hasMovedPointer = false;
        this.pointerX = this.width * 0.5;
        this.pointerY = this.height * 0.5;
        this.smoothPointerX = this.pointerX;
        this.smoothPointerY = this.pointerY;
        this.normMouseX = 0;
        this.normMouseY = 0;
        this.smoothNormX = 0;
        this.smoothNormY = 0;

        // Bind handlers once for clean teardown
        this.onFrame = this.renderFrame.bind(this);
        this.onResize = this.handleResize.bind(this);
        this.onPointerMove = this.handlePointerMove.bind(this);
        this.onPointerLeave = this.handlePointerLeave.bind(this);
        this.onSkipClick = this.skip.bind(this);
        this.onKeyDown = this.handleKeyDown.bind(this);
        this.onBlockScroll = this.blockScroll.bind(this);
        this.onVisibilityChange = this.handleVisibilityChange.bind(this);

        this.init();
    }

    NeuralIntro.prototype.init = function () {
        markIntroSeen();
        this.mountDOM();
        this.lockScroll();
        this.resizeCanvas();
        this.createParticles();
        this.attachListeners();

        this.startTime = performance.now();
        this.lastFrameTime = this.startTime;
        this.rafId = window.requestAnimationFrame(this.onFrame);
    };

    NeuralIntro.prototype.mountDOM = function () {
        var root = document.documentElement;
        root.classList.add(ACTIVE_CLASS);

        var overlay = document.createElement('div');
        overlay.id = 'neural-intro-overlay';
        overlay.setAttribute('role', 'presentation');
        overlay.setAttribute('aria-label', 'Introductory neural network animation');

        // Ambient soft-lighting backdrop (GPU-composited divs)
        var ambient = document.createElement('div');
        ambient.className = 'neural-intro-ambient';
        ambient.setAttribute('aria-hidden', 'true');

        var orbBlue = document.createElement('div');
        orbBlue.className = 'neural-intro-orb neural-intro-orb--blue';
        var orbIndigo = document.createElement('div');
        orbIndigo.className = 'neural-intro-orb neural-intro-orb--indigo';
        var orbLavender = document.createElement('div');
        orbLavender.className = 'neural-intro-orb neural-intro-orb--lavender';
        ambient.appendChild(orbBlue);
        ambient.appendChild(orbIndigo);
        ambient.appendChild(orbLavender);

        var vignette = document.createElement('div');
        vignette.className = 'neural-intro-vignette';
        vignette.setAttribute('aria-hidden', 'true');

        var canvas = document.createElement('canvas');
        canvas.id = 'neural-intro-canvas';
        canvas.setAttribute('aria-hidden', 'true');

        // Minimal Skip Intro control
        var skipBtn = document.createElement('button');
        skipBtn.type = 'button';
        skipBtn.className = 'neural-intro-skip';
        skipBtn.setAttribute('aria-label', 'Skip intro animation');
        skipBtn.innerHTML =
            '<span>Skip Intro</span>' +
            '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M5.5 3.5L10 8l-4.5 4.5"/>' +
            '</svg>';

        overlay.appendChild(ambient);
        overlay.appendChild(vignette);
        overlay.appendChild(canvas);
        overlay.appendChild(skipBtn);

        document.body.appendChild(overlay);
        root.setAttribute(MOUNTED_ATTR, '1');

        this.overlay = overlay;
        this.ambient = ambient;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: true });
        this.skipBtn = skipBtn;

        // Gentle delayed entrance for the Skip button so opening frame stays pure
        var self = this;
        this.skipBtnTimer = window.setTimeout(function () {
            if (!self.isFinished && !self.isLeaving && self.skipBtn) {
                self.skipBtn.classList.add('is-visible');
            }
        }, 160);
    };

    NeuralIntro.prototype.lockScroll = function () {
        if (this.scrollLocked) return;
        var html = document.documentElement;
        var body = document.body;

        this.prevHtmlOverflow = html.style.overflow;
        this.prevHtmlOverscroll = html.style.overscrollBehavior;
        this.prevBodyOverflow = body.style.overflow;
        this.prevBodyPaddingRight = body.style.paddingRight;

        // Compensate classic desktop scrollbar width so revealing the page never shifts horizontally
        var scrollbarWidth = window.innerWidth - html.clientWidth;
        if (scrollbarWidth > 0) {
            var currentPad = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
            body.style.paddingRight = (currentPad + scrollbarWidth) + 'px';
        }

        html.style.overflow = 'hidden';
        html.style.overscrollBehavior = 'none';
        body.style.overflow = 'hidden';
        this.scrollLocked = true;
    };

    NeuralIntro.prototype.unlockScroll = function () {
        if (!this.scrollLocked) return;
        var html = document.documentElement;
        var body = document.body;

        html.style.overflow = this.prevHtmlOverflow;
        html.style.overscrollBehavior = this.prevHtmlOverscroll;
        body.style.overflow = this.prevBodyOverflow;
        body.style.paddingRight = this.prevBodyPaddingRight;
        this.scrollLocked = false;
    };

    NeuralIntro.prototype.resizeCanvas = function () {
        this.width = window.innerWidth || document.documentElement.clientWidth || 1280;
        this.height = window.innerHeight || document.documentElement.clientHeight || 720;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.canvas.width = Math.round(this.width * this.dpr);
        this.canvas.height = Math.round(this.height * this.dpr);
        this.canvas.style.width = this.width + 'px';
        this.canvas.style.height = this.height + 'px';
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        this.config = getViewportConfig(this.width, this.height);
    };

    NeuralIntro.prototype.createParticles = function () {
        var cfg = this.config;
        var hubs = getHubs(cfg.isPortrait);
        var placed = [];
        this.particles.length = 0;
        this.bgIndices.length = 0;
        this.fgMidIndices.length = 0;

        var total = cfg.bgCount + cfg.midCount + cfg.fgCount;
        var idCounter = 0;

        var addLayer = function (count, layer, minNormDist) {
            for (var i = 0; i < count; i++) {
                var nx = 0.5;
                var ny = 0.5;
                var useHub = (layer !== 0) ? (Math.random() < 0.66) : (Math.random() < 0.48);

                for (var attempt = 0; attempt < 22; attempt++) {
                    if (useHub) {
                        var hub = pickHub(hubs);
                        nx = hub.x + randGauss() * hub.sx;
                        ny = hub.y + randGauss() * hub.sy;
                    } else {
                        nx = rand(0.055, 0.945);
                        ny = rand(0.065, 0.935);
                    }

                    // Keep gracefully inside viewport margins
                    if (nx < 0.04 || nx > 0.96 || ny < 0.05 || ny > 0.95) {
                        continue;
                    }

                    // Soft repulsion against same/neighboring nodes for clean breathing room
                    var tooClose = false;
                    var reqDist = attempt > 14 ? minNormDist * 0.65 : minNormDist;
                    var reqDistSq = reqDist * reqDist;
                    for (var j = 0; j < placed.length; j++) {
                        if (placed[j].layer === layer || (layer >= 1 && placed[j].layer >= 1)) {
                            var dx = nx - placed[j].nx;
                            var dy = ny - placed[j].ny;
                            if (dx * dx + dy * dy < reqDistSq) {
                                tooClose = true;
                                break;
                            }
                        }
                    }
                    if (!tooClose) break;
                }

                // Clamp cleanly after fallback
                nx = Math.max(0.04, Math.min(0.96, nx));
                ny = Math.max(0.05, Math.min(0.95, ny));

                var isIndigo = Math.random() < (layer === 2 ? 0.36 : 0.40);
                var radius;
                var baseAlpha;
                var appearDelay;
                var speedScale;
                var parallaxScale;
                var waveAmp;

                if (layer === 0) {
                    // Distant softly-blurred bokeh nodes
                    radius = rand(7.0, 14.0);
                    baseAlpha = rand(0.14, 0.28);
                    appearDelay = rand(0, 480);
                    speedScale = rand(0.32, 0.52);
                    parallaxScale = 0.24;
                    waveAmp = rand(3.0, 5.2);
                } else if (layer === 1) {
                    // Core interconnected neural network
                    radius = rand(2.6, 4.3);
                    baseAlpha = rand(0.72, 0.96);
                    appearDelay = rand(60, 740);
                    speedScale = rand(0.75, 1.15);
                    parallaxScale = 0.62;
                    waveAmp = rand(6.5, 10.5);
                } else {
                    // Crisp foreground anchor nodes
                    radius = rand(4.3, 6.2);
                    baseAlpha = rand(0.90, 1.0);
                    appearDelay = rand(140, 680);
                    speedScale = rand(1.05, 1.32);
                    parallaxScale = 1.05;
                    waveAmp = rand(9.5, 14.0);
                }

                // Slight center-out / top-left organic awakening bias
                var distFromFocus = Math.hypot(nx - 0.46, ny - 0.44);
                appearDelay = Math.max(0, appearDelay * 0.72 + distFromFocus * 260);

                var driftAngle = rand(0, Math.PI * 2);
                var driftSpeed = rand(0.0055, 0.013) * speedScale; // normalized units / sec

                var p = {
                    id: idCounter++,
                    layer: layer,
                    nx: nx,
                    ny: ny,
                    x: nx * this.width,
                    y: ny * this.height,
                    vx: Math.cos(driftAngle) * driftSpeed,
                    vy: Math.sin(driftAngle) * driftSpeed,
                    radius: radius,
                    baseAlpha: baseAlpha,
                    isIndigo: isIndigo,
                    useLavenderGlow: Math.random() < 0.22,
                    // Phase 1 & 4 timing
                    appearDelay: appearDelay,
                    appearDuration: layer === 0 ? rand(480, 720) : rand(420, 640),
                    dissolveOffset: rand(0, 175),
                    life: 0,
                    alpha: 0,
                    scale: 0.6,
                    // Organic motion oscillators
                    oscFreqX: rand(0.55, 1.15),
                    oscFreqY: rand(0.50, 1.05),
                    oscAmpX: rand(3.5, 8.5) * speedScale,
                    oscAmpY: rand(3.5, 9.0) * speedScale,
                    phaseX: rand(0, Math.PI * 2),
                    phaseY: rand(0, Math.PI * 2),
                    orbitRadius: rand(2.5, 6.5) * speedScale,
                    orbitSpeed: rand(0.45, 0.92) * (Math.random() < 0.5 ? 1 : -1),
                    orbitPhase: rand(0, Math.PI * 2),
                    waveAmp: waveAmp,
                    parallaxScale: parallaxScale,
                    // Occasional calm glow cycle
                    glowPeriod: rand(5.2, 10.6),
                    glowPhase: rand(0, Math.PI * 2),
                    waveGlow: 0,
                    pulseGlow: 0,
                    // Local mouse displacement spring
                    pushX: 0,
                    pushY: 0,
                    // Color tuple reference
                    color: isIndigo ? PALETTE.indigo : PALETTE.blue
                };

                placed.push(p);
                var idx = this.particles.length;
                this.particles.push(p);
                if (layer === 0) {
                    this.bgIndices.push(idx);
                } else {
                    this.fgMidIndices.push(idx);
                }
            }
        }.bind(this);

        // Spread background, mid, and foreground organically
        var minDistMid = cfg.isPortrait ? 0.088 : 0.068;
        addLayer(cfg.bgCount, 0, 0.095);
        addLayer(cfg.midCount, 1, minDistMid);
        addLayer(cfg.fgCount, 2, minDistMid * 1.35);

        // Allocate reusable per-node connection tracking structures (zero per-frame GC)
        this.degreeCount = new Array(total);
        this.drawnPairMap = Object.create(null);
        this.neighborPool = new Array(total);
        for (var k = 0; k < total; k++) {
            this.degreeCount[k] = 0;
            this.neighborPool[k] = [];
        }
    };

    NeuralIntro.prototype.attachListeners = function () {
        window.addEventListener('resize', this.onResize, { passive: true });
        window.addEventListener('keydown', this.onKeyDown, { passive: false });
        document.addEventListener('visibilitychange', this.onVisibilityChange);

        if (this.isFinePointer) {
            window.addEventListener('pointermove', this.onPointerMove, { passive: true });
            document.addEventListener('mouseleave', this.onPointerLeave, { passive: true });
        }

        // Block wheel/touch scroll safely while overlay is active
        window.addEventListener('wheel', this.onBlockScroll, { passive: false });
        window.addEventListener('touchmove', this.onBlockScroll, { passive: false });

        if (this.skipBtn) {
            this.skipBtn.addEventListener('click', this.onSkipClick);
        }
    };

    NeuralIntro.prototype.detachListeners = function () {
        window.removeEventListener('resize', this.onResize);
        window.removeEventListener('keydown', this.onKeyDown);
        document.removeEventListener('visibilitychange', this.onVisibilityChange);

        if (this.isFinePointer) {
            window.removeEventListener('pointermove', this.onPointerMove);
            document.removeEventListener('mouseleave', this.onPointerLeave);
        }

        window.removeEventListener('wheel', this.onBlockScroll);
        window.removeEventListener('touchmove', this.onBlockScroll);

        if (this.skipBtn) {
            this.skipBtn.removeEventListener('click', this.onSkipClick);
        }
    };

    NeuralIntro.prototype.blockScroll = function (e) {
        if (!this.isLeaving && !this.isFinished && e.cancelable) {
            e.preventDefault();
        }
    };

    NeuralIntro.prototype.handleKeyDown = function (e) {
        if (this.isFinished || this.isLeaving) return;

        // Allow Escape to skip intro immediately
        if (e.key === 'Escape') {
            this.skip();
            return;
        }

        // Prevent keyboard scrolling underneath the intro while active
        var key = e.key;
        if (
            key === 'ArrowDown' ||
            key === 'ArrowUp' ||
            key === 'PageDown' ||
            key === 'PageUp' ||
            key === 'Home' ||
            key === 'End' ||
            (key === ' ' && document.activeElement !== this.skipBtn)
        ) {
            e.preventDefault();
        }
    };

    NeuralIntro.prototype.handlePointerMove = function (e) {
        if (!this.isFinePointer || this.isFinished) return;
        this.hasMovedPointer = true;
        this.pointerX = e.clientX;
        this.pointerY = e.clientY;
        this.normMouseX = (e.clientX / this.width - 0.5) * 2;
        this.normMouseY = (e.clientY / this.height - 0.5) * 2;
    };

    NeuralIntro.prototype.handlePointerLeave = function () {
        this.hasMovedPointer = false;
        this.normMouseX = 0;
        this.normMouseY = 0;
    };

    NeuralIntro.prototype.handleResize = function () {
        if (this.isFinished) return;
        this.resizeCanvas();
    };

    NeuralIntro.prototype.handleVisibilityChange = function () {
        if (!document.hidden && !this.isFinished) {
            this.lastFrameTime = performance.now();
        }
    };

    NeuralIntro.prototype.update = function (dtSec, elapsedMs) {
        var w = this.width;
        var h = this.height;
        var elapsedSec = elapsedMs * 0.001;

        // Smooth framerate-independent pointer interpolation (or calm autonomous drift on mobile)
        var lerpFactor = 1 - Math.exp(-dtSec * 4.2);
        if (this.isFinePointer && this.hasMovedPointer) {
            this.smoothNormX += (this.normMouseX - this.smoothNormX) * lerpFactor;
            this.smoothNormY += (this.normMouseY - this.smoothNormY) * lerpFactor;
            this.smoothPointerX += (this.pointerX - this.smoothPointerX) * lerpFactor;
            this.smoothPointerY += (this.pointerY - this.smoothPointerY) * lerpFactor;
        } else {
            // Subtle autonomous camera sway for mobile or idle pointer
            var autoX = Math.sin(elapsedSec * 0.55) * 0.28;
            var autoY = Math.cos(elapsedSec * 0.42) * 0.22;
            this.smoothNormX += (autoX - this.smoothNormX) * lerpFactor;
            this.smoothNormY += (autoY - this.smoothNormY) * lerpFactor;
        }

        // Gentle global exhale expansion during Phase 4 dissolve
        var dissolveGlobal = clamp01((elapsedMs - TIMELINE.NODE_FADE_START) / (TIMELINE.NODE_FADE_END - TIMELINE.NODE_FADE_START));
        var exhaleScale = 1 + easeInOutSine(dissolveGlobal) * 0.032;
        var cx = w * 0.5;
        var cy = h * 0.5;

        var parallaxBaseX = this.smoothNormX * 19;
        var parallaxBaseY = this.smoothNormY * 14;
        var cursorRadius = 168;
        var cursorRadiusSq = cursorRadius * cursorRadius;

        for (var i = 0; i < this.particles.length; i++) {
            var p = this.particles[i];

            // Slow continuous directional drift in normalized space
            p.nx += p.vx * dtSec;
            p.ny += p.vy * dtSec;

            // Soft edge steering (no harsh bounce or jump)
            var steer = 0.022 * dtSec;
            if (p.nx < 0.07) p.vx += steer;
            else if (p.nx > 0.93) p.vx -= steer;
            if (p.ny < 0.08) p.vy += steer;
            else if (p.ny > 0.92) p.vy -= steer;

            // Keep velocity softly bounded
            var speedSq = p.vx * p.vx + p.vy * p.vy;
            var maxSpeed = p.layer === 0 ? 0.0085 : 0.017;
            if (speedSq > maxSpeed * maxSpeed) {
                var ratio = maxSpeed / Math.sqrt(speedSq);
                p.vx *= ratio;
                p.vy *= ratio;
            }

            // Phase 1 emergence progress
            var appearRaw = clamp01((elapsedMs - p.appearDelay) / p.appearDuration);
            var appearEase = easeOutCubic(appearRaw);
            p.life = appearEase;

            // Phase 4 staggered exhale dissolve
            var fadeRaw = clamp01(
                (elapsedMs - (TIMELINE.NODE_FADE_START + p.dissolveOffset)) /
                (TIMELINE.NODE_FADE_END - TIMELINE.NODE_FADE_START - 120)
            );
            var fadeEase = 1 - easeInOutSine(fadeRaw);

            p.alpha = p.baseAlpha * appearEase * fadeEase;
            p.scale = (0.58 + 0.42 * appearEase) * (1 - fadeRaw * 0.14);

            // Base screen coordinates
            var baseX = p.nx * w;
            var baseY = p.ny * h;

            // Smooth dual-harmonic sine + gentle orbital drift
            var oscX = Math.sin(elapsedSec * p.oscFreqX + p.phaseX) * p.oscAmpX;
            var oscY = Math.cos(elapsedSec * p.oscFreqY + p.phaseY) * p.oscAmpY;
            var orbX = Math.cos(elapsedSec * p.orbitSpeed + p.orbitPhase) * p.orbitRadius;
            var orbY = Math.sin(elapsedSec * p.orbitSpeed + p.orbitPhase) * p.orbitRadius;

            // Coordinated fluid wave gliding diagonally across the network
            var wavePhase = (p.nx * 4.35 + p.ny * 1.95) - elapsedSec * 1.48;
            var waveSin = Math.sin(wavePhase);
            var waveOffsetY = waveSin * p.waveAmp;
            var waveOffsetX = Math.cos(wavePhase * 0.85) * p.waveAmp * 0.28;
            p.waveGlow = Math.max(0, waveSin);

            // Occasional selective soft glow (sparse bell curve — never simultaneous flashing)
            var glowCycle = Math.sin((elapsedSec * Math.PI * 2) / p.glowPeriod + p.glowPhase);
            var glowRaw = glowCycle > 0.35 ? (glowCycle - 0.35) / 0.65 : 0;
            p.pulseGlow = glowRaw * glowRaw * (3 - 2 * glowRaw);

            // Layer-weighted parallax
            var px = baseX + oscX + orbX + waveOffsetX - parallaxBaseX * p.parallaxScale;
            var py = baseY + oscY + orbY + waveOffsetY - parallaxBaseY * p.parallaxScale;

            // Restrained local cursor displacement on desktop
            var targetPushX = 0;
            var targetPushY = 0;
            if (this.isFinePointer && this.hasMovedPointer && p.layer >= 1) {
                var dx = px - this.smoothPointerX;
                var dy = py - this.smoothPointerY;
                var distSq = dx * dx + dy * dy;
                if (distSq > 0.0001 && distSq < cursorRadiusSq) {
                    var dist = Math.sqrt(distSq);
                    var falloff = 1 - dist / cursorRadius;
                    var force = falloff * falloff * (p.layer === 2 ? 15 : 10);
                    targetPushX = (dx / dist) * force;
                    targetPushY = (dy / dist) * force;
                }
            }
            var pushLerp = 1 - Math.exp(-dtSec * 5.2);
            p.pushX += (targetPushX - p.pushX) * pushLerp;
            p.pushY += (targetPushY - p.pushY) * pushLerp;

            // Final position with gentle dissolve exhale from viewport center
            var fx = px + p.pushX;
            var fy = py + p.pushY;
            p.x = cx + (fx - cx) * exhaleScale;
            p.y = cy + (fy - cy) * exhaleScale;
        }

        // Update ultra-subtle traveling synaptic pulses
        this.updatePulses(dtSec, elapsedMs);
    };

    NeuralIntro.prototype.updatePulses = function (dtSec, elapsedMs) {
        // Move existing pulses
        for (var i = this.pulses.length - 1; i >= 0; i--) {
            var pulse = this.pulses[i];
            pulse.t += pulse.speed * dtSec;
            if (pulse.t >= 1) {
                this.pulses.splice(i, 1);
            }
        }

        // Spawn gentle pulses only while network is forming/alive
        if (
            elapsedMs >= 720 &&
            elapsedMs <= TIMELINE.LINE_FADE_START - 240 &&
            elapsedMs >= this.nextPulseAt &&
            this.pulses.length < this.config.maxPulses &&
            this.activeLinks.length > 0
        ) {
            var candidate = this.activeLinks[Math.floor(Math.random() * this.activeLinks.length)];
            if (candidate && candidate.alpha > 0.11) {
                var reverse = Math.random() < 0.5;
                this.pulses.push({
                    a: reverse ? candidate.b : candidate.a,
                    b: reverse ? candidate.a : candidate.b,
                    t: 0,
                    speed: rand(0.68, 1.05),
                    isLavender: Math.random() < 0.34,
                    size: rand(16, 22)
                });
            }
            this.nextPulseAt = elapsedMs + rand(200, 390);
        }
    };

    NeuralIntro.prototype.renderFrame = function (now) {
        if (this.isFinished) return;

        var dtSec = (now - this.lastFrameTime) * 0.001;
        this.lastFrameTime = now;
        if (dtSec < 0) dtSec = 0;
        if (dtSec > 0.05) dtSec = 0.05;

        var elapsed = now - this.startTime;
        this.elapsed = elapsed;

        // End cleanly once Phase 4 backdrop dissolve finishes
        if (elapsed >= TIMELINE.BG_FADE_END) {
            this.finish();
            return;
        }

        // Begin Phase 4 leaving state so pointer events unlock softly near completion
        if (!this.isLeaving && elapsed >= TIMELINE.BG_FADE_START) {
            this.isLeaving = true;
            this.overlay.classList.add('is-leaving');
        }

        // Fade entire intro overlay smoothly out into the untouched homepage
        if (elapsed >= TIMELINE.BG_FADE_START) {
            var bgProgress = clamp01(
                (elapsed - TIMELINE.BG_FADE_START) /
                (TIMELINE.BG_FADE_END - TIMELINE.BG_FADE_START)
            );
            this.overlay.style.opacity = String(1 - easeInOutSine(bgProgress));
        }

        this.update(dtSec, elapsed);
        this.draw(elapsed);

        this.rafId = window.requestAnimationFrame(this.onFrame);
    };

    NeuralIntro.prototype.drawConnections = function (ctx, indices, maxDist, maxDegree, baseAlphaCap, widthScale, elapsedMs, trackActive) {
        var count = indices.length;
        if (count < 2) return;

        var lineDissolve = clamp01(
            (elapsedMs - TIMELINE.LINE_FADE_START) /
            (TIMELINE.LINE_FADE_END - TIMELINE.LINE_FADE_START)
        );
        var globalLineFade = 1 - easeInOutSine(lineDissolve);
        if (globalLineFade <= 0.004) {
            if (trackActive) this.activeLinks.length = 0;
            return;
        }

        // Slightly contract threshold during dissolve so delicate distant links vanish first
        var effectiveDist = maxDist * (1 - lineDissolve * 0.16);
        var effectiveDistSq = effectiveDist * effectiveDist;

        // Clear reusable buffers without allocating new containers
        for (var r = 0; r < count; r++) {
            var rIdx = indices[r];
            this.degreeCount[rIdx] = 0;
            this.neighborPool[rIdx].length = 0;
        }
        var drawn = this.drawnPairMap;
        for (var dk in drawn) {
            delete drawn[dk];
        }
        if (trackActive) {
            this.activeLinks.length = 0;
        }

        // Gather candidate pairs within threshold and prioritize closest neighbors per node
        for (var i = 0; i < count; i++) {
            var idxA = indices[i];
            var a = this.particles[idxA];
            if (a.life <= 0.08) continue;

            for (var j = i + 1; j < count; j++) {
                var idxB = indices[j];
                var b = this.particles[idxB];
                if (b.life <= 0.08) continue;

                var dx = b.x - a.x;
                var dy = b.y - a.y;
                var distSq = dx * dx + dy * dy;
                if (distSq > effectiveDistSq || distSq < 1) continue;

                this.neighborPool[idxA].push({ idx: idxB, distSq: distSq });
                this.neighborPool[idxB].push({ idx: idxA, distSq: distSq });
            }
        }

        ctx.lineCap = 'round';

        for (var u = 0; u < count; u++) {
            var nodeIdx = indices[u];
            var candidates = this.neighborPool[nodeIdx];
            if (candidates.length === 0) continue;

            if (candidates.length > 1) {
                candidates.sort(function (c1, c2) {
                    return c1.distSq - c2.distSq;
                });
            }

            var nodeA = this.particles[nodeIdx];
            for (var c = 0; c < candidates.length; c++) {
                if (this.degreeCount[nodeIdx] >= maxDegree) break;

                var otherIdx = candidates[c].idx;
                if (this.degreeCount[otherIdx] >= maxDegree) continue;

                var key = nodeIdx < otherIdx ? (nodeIdx * 1024 + otherIdx) : (otherIdx * 1024 + nodeIdx);
                if (drawn[key]) continue;
                drawn[key] = true;

                var nodeB = this.particles[otherIdx];
                var dist = Math.sqrt(candidates[c].distSq);
                var prox = 1 - dist / effectiveDist;
                var proxCurve = Math.pow(prox, 1.42); // graceful, legible falloff on crisp white

                // Track pair birth for silky progressive line-drawing during Phase 2
                var birth = this.connBirthMap[key];
                if (birth === undefined) {
                    birth = elapsedMs;
                    this.connBirthMap[key] = birth;
                }
                var formProgress = easeOutCubic(clamp01((elapsedMs - birth) / 480));

                var lifeFactor = Math.min(nodeA.life, nodeB.life);
                var waveLift = (nodeA.waveGlow + nodeB.waveGlow) * 0.04;
                var fgBoost = (nodeA.layer === 2 || nodeB.layer === 2) ? 1.24 : 1.0;

                var alpha = (proxCurve * baseAlphaCap + waveLift * prox) *
                    fgBoost *
                    lifeFactor *
                    formProgress *
                    globalLineFade;

                if (alpha <= 0.01) continue;
                if (alpha > 0.56) alpha = 0.56;

                // Blend gently between translucent blue #5575D9 and indigo #5149D9
                var indigoMix = (nodeA.isIndigo ? 0.5 : 0) + (nodeB.isIndigo ? 0.5 : 0);
                var cr = Math.round(PALETTE.line[0] + (PALETTE.indigo[0] - PALETTE.line[0]) * indigoMix * 0.65);
                var cg = Math.round(PALETTE.line[1] + (PALETTE.indigo[1] - PALETTE.line[1]) * indigoMix * 0.65);
                var cb = Math.round(PALETTE.line[2] + (PALETTE.indigo[2] - PALETTE.line[2]) * indigoMix * 0.65);

                var lineWidth = (0.68 + prox * 0.80) * widthScale * fgBoost * (1 - lineDissolve * 0.25);

                // Smooth outward line growth on birth during Phase 2
                var x1 = nodeA.x;
                var y1 = nodeA.y;
                var x2 = nodeB.x;
                var y2 = nodeB.y;
                if (formProgress < 0.995) {
                    var midX = (nodeA.x + nodeB.x) * 0.5;
                    var midY = (nodeA.y + nodeB.y) * 0.5;
                    x1 = midX + (nodeA.x - midX) * formProgress;
                    y1 = midY + (nodeA.y - midY) * formProgress;
                    x2 = midX + (nodeB.x - midX) * formProgress;
                    y2 = midY + (nodeB.y - midY) * formProgress;
                }

                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.lineWidth = lineWidth;
                ctx.strokeStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + alpha.toFixed(3) + ')';
                ctx.stroke();

                this.degreeCount[nodeIdx]++;
                this.degreeCount[otherIdx]++;

                if (trackActive) {
                    this.activeLinks.push({ a: nodeIdx, b: otherIdx, alpha: alpha });
                }
            }
        }
    };

    NeuralIntro.prototype.drawPulses = function (ctx, elapsedMs) {
        if (this.pulses.length === 0) return;

        var fadeOut = 1 - easeInOutSine(clamp01(
            (elapsedMs - TIMELINE.LINE_FADE_START) / 380
        ));
        if (fadeOut <= 0.01) return;

        for (var i = 0; i < this.pulses.length; i++) {
            var pulse = this.pulses[i];
            var a = this.particles[pulse.a];
            var b = this.particles[pulse.b];
            if (!a || !b) continue;

            var x = a.x + (b.x - a.x) * pulse.t;
            var y = a.y + (b.y - a.y) * pulse.t;
            var env = Math.sin(pulse.t * Math.PI) * fadeOut;
            var sprite = pulse.isLavender ? this.sprites.glowLavender : this.sprites.glowBlue;
            var half = pulse.size * 0.5;

            ctx.globalAlpha = env * 0.78;
            ctx.drawImage(sprite, x - half, y - half, pulse.size, pulse.size);

            ctx.globalAlpha = env * 0.88;
            ctx.drawImage(this.sprites.pulseCore, x - 4.2, y - 4.2, 8.4, 8.4);
        }
        ctx.globalAlpha = 1;
    };

    NeuralIntro.prototype.drawParticles = function (ctx, layer) {
        var sprites = this.sprites;

        for (var i = 0; i < this.particles.length; i++) {
            var p = this.particles[i];
            if (p.layer !== layer || p.alpha <= 0.005) continue;

            var r = p.radius * p.scale;

            if (layer === 0) {
                // Soft blurred background depth-of-field bokeh
                var bokeh = p.isIndigo ? sprites.bokehIndigo : sprites.bokehBlue;
                var bSize = r * 3.1;
                ctx.globalAlpha = p.alpha;
                ctx.drawImage(bokeh, p.x - bSize * 0.5, p.y - bSize * 0.5, bSize, bSize);
                continue;
            }

            // Delicate outer aura glow (stronger only when wave or slow pulse visits node)
            var bloomIntensity = p.pulseGlow * 0.58 + p.waveGlow * 0.22;
            if (layer === 2) {
                bloomIntensity += 0.20;
            }
            // Extra whisper of halo during gentle Phase 1 awakening
            if (p.life < 0.99) {
                bloomIntensity += Math.sin(p.life * Math.PI) * 0.24;
            }

            var haloAlpha = p.alpha * Math.min(0.68, 0.22 + bloomIntensity * 0.55);
            if (haloAlpha > 0.01) {
                var haloSprite = p.useLavenderGlow
                    ? sprites.glowLavender
                    : (p.isIndigo ? sprites.glowIndigo : sprites.glowBlue);
                var haloSize = r * (4.6 + bloomIntensity * 3.8);
                ctx.globalAlpha = haloAlpha;
                ctx.drawImage(haloSprite, p.x - haloSize * 0.5, p.y - haloSize * 0.5, haloSize, haloSize);
            }

            // Crisp solid jewel-like core sphere (no hollow donut look)
            if (layer === 2) {
                var coreSprite = p.isIndigo ? sprites.fgCoreIndigo : sprites.fgCoreBlue;
                var coreSize = r * 2.95;
                ctx.globalAlpha = p.alpha;
                ctx.drawImage(coreSprite, p.x - coreSize * 0.5, p.y - coreSize * 0.5, coreSize, coreSize);
            } else {
                var midSprite = p.isIndigo ? sprites.coreIndigo : sprites.coreBlue;
                var midSize = r * 2.75;
                ctx.globalAlpha = p.alpha * 0.96;
                ctx.drawImage(midSprite, p.x - midSize * 0.5, p.y - midSize * 0.5, midSize, midSize);
            }
        }
        ctx.globalAlpha = 1;
    };

    NeuralIntro.prototype.draw = function (elapsedMs) {
        var ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        // Layer 0: Softly blurred distant background sub-network
        this.drawConnections(
            ctx,
            this.bgIndices,
            this.config.bgLinkDist,
            3,
            0.13,
            0.78,
            elapsedMs,
            false
        );
        this.drawParticles(ctx, 0);

        // Layers 1 & 2: Main interconnected neural network + delicate traveling pulses
        this.drawConnections(
            ctx,
            this.fgMidIndices,
            this.config.linkDist,
            this.config.maxDegree,
            0.42,
            1.02,
            elapsedMs,
            true
        );
        this.drawPulses(ctx, elapsedMs);

        // Middle nodes then crisp foreground anchor nodes for proper optical layering
        this.drawParticles(ctx, 1);
        this.drawParticles(ctx, 2);
    };

    NeuralIntro.prototype.skip = function () {
        if (this.isFinished || this.isSkipping) return;
        this.isSkipping = true;
        this.isLeaving = true;

        if (this.rafId !== null) {
            window.cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this.skipBtnTimer !== null) {
            window.clearTimeout(this.skipBtnTimer);
            this.skipBtnTimer = null;
        }

        // Immediately unlock scrolling & pointer interaction so the site feels instant
        this.unlockScroll();

        if (this.overlay) {
            this.overlay.classList.add('is-leaving', 'is-skipping');
            this.overlay.style.opacity = '0';
        }

        var self = this;
        this.cleanupTimer = window.setTimeout(function () {
            self.finish();
        }, TIMELINE.SKIP_FADE_MS);
    };

    NeuralIntro.prototype.finish = function () {
        if (this.isFinished) return;
        this.isFinished = true;

        if (this.rafId !== null) {
            window.cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this.skipBtnTimer !== null) {
            window.clearTimeout(this.skipBtnTimer);
            this.skipBtnTimer = null;
        }
        if (this.cleanupTimer !== null) {
            window.clearTimeout(this.cleanupTimer);
            this.cleanupTimer = null;
        }

        this.detachListeners();
        this.unlockScroll();
        removeRootGuard();

        if (this.overlay && this.overlay.parentNode) {
            this.overlay.parentNode.removeChild(this.overlay);
        }

        this.overlay = null;
        this.ambient = null;
        this.canvas = null;
        this.ctx = null;
        this.skipBtn = null;
        this.particles.length = 0;
        this.activeLinks.length = 0;
        this.pulses.length = 0;
        this.connBirthMap = null;
        this.drawnPairMap = null;
        this.sprites = null;
    };

    // Start as soon as body is available
    if (document.body) {
        new NeuralIntro();
    } else {
        document.addEventListener('DOMContentLoaded', function () {
            new NeuralIntro();
        }, { once: true });
    }
})();
