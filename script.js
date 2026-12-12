// Premium Hero Background Animation
class HeroBackground {
    constructor() {
        this.canvas = document.getElementById('hero-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d', { alpha: true });
        this.resize();
        window.addEventListener('resize', this.resize.bind(this));

        this.time = 0;
        this.mouseX = this.width / 2;
        this.mouseY = this.height / 2;
        this.targetMouseX = this.width / 2;
        this.targetMouseY = this.height / 2;

        this.mouseHistory = [];
        this.maxHistory = 20;

        // Global Floating Particles
        const isMobile = window.innerWidth < 768;
        this.particles = [];
        const particleCount = isMobile ? 8 : 30;
        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: isMobile ? (Math.random() * 10 + 5) : (Math.random() * 20 + 10),
                speedX: (Math.random() - 0.5) * (isMobile ? 0.1 : 0.2),
                speedY: (Math.random() - 0.5) * (isMobile ? 0.1 : 0.2),
                baseOpacity: Math.random() * 0.08 + 0.02
            });
        }

        // Global Ambient Blobs
        this.ambientBlobs = [
            { x: this.width * 0.2, y: this.height * 0.3, radius: 400, color: 'rgba(79, 140, 255, 0.05)', speedX: 0.1, speedY: 0.15 },
            { x: this.width * 0.8, y: this.height * 0.7, radius: 500, color: 'rgba(123, 97, 255, 0.04)', speedX: -0.12, speedY: -0.1 },
            { x: this.width * 0.5, y: this.height * 0.9, radius: 450, color: 'rgba(59, 130, 246, 0.05)', speedX: 0.08, speedY: -0.12 }
        ];

        document.addEventListener('pointermove', (e) => {
            this.targetMouseX = e.clientX;
            this.targetMouseY = e.clientY;
        }, { passive: true });

        // Always animate since it's a global background
        this.isVisible = true;

        this.animate();
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        this.ctx.scale(dpr, dpr);
        this.canvas.style.width = `${this.width}px`;
        this.canvas.style.height = `${this.height}px`;
    }

    drawAmbientBlobs() {
        for (let b of this.ambientBlobs) {
            b.x += b.speedX;
            b.y += b.speedY;

            // Bounce off edges softly
            if (b.x < -b.radius || b.x > this.width + b.radius) b.speedX *= -1;
            if (b.y < -b.radius || b.y > this.height + b.radius) b.speedY *= -1;

            let grad = this.ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.radius);
            grad.addColorStop(0, b.color);
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

            this.ctx.beginPath();
            this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = grad;
            this.ctx.fill();
        }
    }

    drawFluidRibbons() {
        const isMobile = window.innerWidth < 768;
        const scrollOffset = window.scrollY; // Use scroll to parallax waves

        const ribbons = [
            { baseY: 0.60, amplitude: isMobile ? 60 : 140, thickness: isMobile ? 80 : 180, speed: 0.0002, color1: 'rgba(79, 140, 255, 0.08)', color2: 'rgba(123, 97, 255, 0)' },
            { baseY: 0.72, amplitude: isMobile ? 50 : 110, thickness: isMobile ? 70 : 150, speed: 0.00035, color1: 'rgba(123, 97, 255, 0.06)', color2: 'rgba(79, 140, 255, 0)' },
            { baseY: 0.85, amplitude: isMobile ? 40 : 80, thickness: isMobile ? 60 : 120, speed: 0.0005, color1: 'rgba(59, 130, 246, 0.09)', color2: 'rgba(167, 139, 250, 0)' }
        ];

        for (let j = 0; j < ribbons.length; j++) {
            let rib = ribbons[j];
            this.ctx.beginPath();

            let pointsTop = [];
            let pointsBottom = [];
            let step = isMobile ? 80 : 50;

            // Apply scroll parallax to Y position. Multiplying by 0.7 creates a soft delay effect.
            let baseY = (this.height * rib.baseY) - (scrollOffset * 0.7);

            // Don't draw if completely out of view (optimization)
            if (baseY + rib.amplitude + rib.thickness < 0) continue;

            for (let x = 0; x <= this.width + step; x += step) {
                let dx = x - this.mouseX;
                let dy = baseY - this.mouseY;
                let dist = Math.sqrt(dx * dx + dy * dy);

                let influence = Math.max(0, 1 - dist / 900);

                let offset = Math.sin(x * 0.0012 + this.time * rib.speed + j) * rib.amplitude +
                    Math.cos(x * 0.0018 - this.time * rib.speed * 0.8 + j * 2) * (rib.amplitude * 0.5) -
                    influence * 120 * Math.sin(this.time * 0.0015 - dx * 0.002);

                pointsTop.push({ x: x, y: baseY + offset });
                pointsBottom.push({ x: x, y: baseY + offset + rib.thickness + Math.sin(x * 0.002 + this.time * rib.speed * 1.5) * 40 });
            }

            if (pointsTop.length === 0) continue;

            this.ctx.moveTo(pointsTop[0].x, pointsTop[0].y);
            for (let i = 1; i < pointsTop.length; i++) this.ctx.lineTo(pointsTop[i].x, pointsTop[i].y);
            for (let i = pointsBottom.length - 1; i >= 0; i--) this.ctx.lineTo(pointsBottom[i].x, pointsBottom[i].y);
            this.ctx.closePath();

            let grad = this.ctx.createLinearGradient(0, baseY - rib.amplitude, 0, baseY + rib.amplitude + rib.thickness);
            grad.addColorStop(0, rib.color1);
            grad.addColorStop(1, rib.color2);

            this.ctx.fillStyle = grad;
            this.ctx.fill();
        }
    }

    drawGlassParticles() {
        const isMobile = window.innerWidth < 768;
        // Optimized: significantly fewer particles on mobile
        const activeParticles = this.particles.length; 

        for (let i = 0; i < activeParticles; i++) {
            let p = this.particles[i];
            p.x += p.speedX;
            p.y += p.speedY;

            let dx = p.x - this.mouseX;
            let dy = p.y - this.mouseY;
            let dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 400) {
                p.x += dx * 0.0015;
                p.y += dy * 0.0015;
                p.opacity = p.baseOpacity + (1 - dist / 400) * 0.15;
            } else {
                p.opacity = p.baseOpacity;
            }

            if (p.x < -100) p.x = this.width + 100;
            if (p.x > this.width + 100) p.x = -100;
            if (p.y < -100) p.y = this.height + 100;
            if (p.y > this.height + 100) p.y = -100;

            let grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
            grad.addColorStop(0, `rgba(255, 255, 255, ${p.opacity * 1.5})`);
            grad.addColorStop(0.4, `rgba(255, 255, 255, ${p.opacity * 0.8})`);
            grad.addColorStop(1, `rgba(255, 255, 255, 0)`);

            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fillStyle = grad;
            this.ctx.fill();

            this.ctx.lineWidth = 0.5;
            this.ctx.strokeStyle = `rgba(255, 255, 255, ${p.opacity * 0.5})`;
            this.ctx.stroke();
        }
    }

    drawCursorGlow() {
        this.mouseHistory.unshift({ x: this.mouseX, y: this.mouseY });
        if (this.mouseHistory.length > this.maxHistory) {
            this.mouseHistory.pop();
        }

        if (this.mouseHistory.length > 1) {
            this.ctx.beginPath();
            this.ctx.moveTo(this.mouseHistory[0].x, this.mouseHistory[0].y);
            for (let i = 1; i < this.mouseHistory.length; i++) {
                this.ctx.lineTo(this.mouseHistory[i].x, this.mouseHistory[i].y);
            }
            this.ctx.lineCap = 'round';
            this.ctx.lineJoin = 'round';
            this.ctx.lineWidth = 80;

            let trailGrad = this.ctx.createLinearGradient(
                this.mouseHistory[0].x, this.mouseHistory[0].y,
                this.mouseHistory[this.mouseHistory.length - 1].x, this.mouseHistory[this.mouseHistory.length - 1].y
            );
            trailGrad.addColorStop(0, 'rgba(79, 140, 255, 0.06)');
            trailGrad.addColorStop(1, 'rgba(123, 97, 255, 0)');

            this.ctx.strokeStyle = trailGrad;
            this.ctx.stroke();
        }

        let radius = 180;
        let glowGrad = this.ctx.createRadialGradient(this.mouseX, this.mouseY, 0, this.mouseX, this.mouseY, radius);
        glowGrad.addColorStop(0, 'rgba(79, 140, 255, 0.12)');
        glowGrad.addColorStop(0.5, 'rgba(123, 97, 255, 0.08)');
        glowGrad.addColorStop(1, 'rgba(123, 97, 255, 0)');

        this.ctx.beginPath();
        this.ctx.arc(this.mouseX, this.mouseY, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = glowGrad;
        this.ctx.fill();
    }

    animate() {
        if (!this.isVisible) return;

        this.ctx.clearRect(0, 0, this.width, this.height);

        this.mouseX += (this.targetMouseX - this.mouseX) * 0.1;
        this.mouseY += (this.targetMouseY - this.mouseY) * 0.1;

        this.drawAmbientBlobs();
        this.drawCursorGlow();
        this.drawGlassParticles();
        this.drawFluidRibbons();

        this.time += 16;
        requestAnimationFrame(this.animate.bind(this));
    }
}

document.addEventListener("DOMContentLoaded", () => {
    // Navbar hide/show on scroll direction (fixed flicker, stable direction, threshold)
    const navbar = document.querySelector('.navbar');
    let lastScrollY = window.scrollY;
    let lastDirection = null;
    let ticking = false;
    const SCROLL_THRESHOLD = 8; // px

    // Always show navbar on page load, no flicker
    navbar.style.transform = 'translateY(0)';
    navbar.style.setProperty('transform', 'translateY(0)', 'important');
    navbar.style.transition = navbar.style.transition || 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)';

    // Show navbar after page transition animation
    document.addEventListener('transitionend', () => {
        navbar.style.setProperty('transform', 'translateY(0)', 'important');
    });

    function handleNavbarScroll() {
        const currentScrollY = window.scrollY;
        const diff = currentScrollY - lastScrollY;
        let direction = null;

        // Disable hide-on-scroll for mobile for better stability
        if (window.innerWidth < 768) {
            navbar.style.transform = 'translateY(0)';
            return;
        }

        if (Math.abs(diff) < SCROLL_THRESHOLD) {
            ticking = false;
            return;
        }
        direction = diff > 0 ? 'down' : 'up';

        if (currentScrollY < 50) {
            navbar.style.transform = 'translateY(0)';
        } else {
            if (direction !== lastDirection) {
                if (direction === 'down') {
                    navbar.style.transform = 'translateY(-100%)';
                } else if (direction === 'up') {
                    navbar.style.transform = 'translateY(0)';
                }
                lastDirection = direction;
            }
        }
        lastScrollY = currentScrollY;
        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(handleNavbarScroll);
            ticking = true;
        }
    }, { passive: true }); // Passive listener for better scroll performance

    // Hamburger Menu Logic
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');
    const body = document.body;

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('active');
            body.style.overflow = navLinks.classList.contains('active') ? 'hidden' : '';
        });

        // Close menu logic is now handled by the robust scroll delegation below
    }

    console.log("Page Loaded");

    // Initialize premium animated hero background
    new HeroBackground();

    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

    // Page transition animation wanna enhance it more
    // i have to improve it later
    const pageTransition = () => {
        const tl = gsap.timeline();
        tl.to(".transition-overlay", {
            duration: 0.5,
            scaleY: 1,
            transformOrigin: "bottom",
            ease: "power4.inOut"
        })
            .to(".transition-overlay", {
                duration: 0.5,
                scaleY: 0,
                transformOrigin: "top",
                ease: "power4.inOut"
            });
    };

    //  Typewriter effect
    const typewriterElement = document.querySelector('.typewriter');
    if (typewriterElement) {
        const typewriter = new Typewriter(typewriterElement, {
            strings: ['Full-Stack Developer & Software Engineer'],
            autoStart: true,
            loop: true,
            delay: 75,
            deleteSpeed: 50
        });
    }

    //  Hero section animations 
    const tl = gsap.timeline();
    tl.from("nav", {
        opacity: 0,
        y: -50,
        duration: 1,
        ease: "power3.out"
    })
        .from(".hero-content > *:not(.hero-image):not(.profile-container)", {
            opacity: 0,
            y: 30,
            duration: 1,
            stagger: 0.2,
            ease: "back.out(1.7)"
        });

    //  Profile image animation
    gsap.from(".profile-pic", {
        opacity: 0,
        scale: 0.5,
        duration: 1,
        delay: 0.5,
        ease: "back.out(1.7)",
        clearProps: "opacity,scale"
    });


    const parallaxElements = gsap.utils.toArray('.parallax');
    if (parallaxElements.length > 0) {
        parallaxElements.forEach(layer => {
            const depth = layer.dataset.depth;
            const movement = -(layer.offsetHeight * depth);
            gsap.to(layer, {
                y: movement,
                ease: "none",
                scrollTrigger: {
                    trigger: layer,
                    start: "top top",
                    end: "bottom top",
                    scrub: true,
                    invalidateOnRefresh: true 
                }
            });
        });
    }

    //  3D Tilt cards
    VanillaTilt.init(document.querySelectorAll(".skill-card, .project-card, .certificate-card"), {
        max: 15,
        speed: 400,
        glare: true,
        "max-glare": 0.5
    });

    // Certificate cards reveal with subtle stagger
    gsap.utils.toArray('.certificate-card').forEach((card, i) => {
        gsap.from(card, {
            scrollTrigger: {
                trigger: card,
                start: "top 88%",
                toggleActions: "play none none none",
                once: true // Trigger once only
            },
            opacity: 0,
            y: 30,
            duration: 0.6,
            delay: i * 0.05,
            ease: "power2.out",
            clearProps: "all"
        });
    });



    //  Hover animations on project cards
    document.querySelectorAll(".project-card").forEach(card => {
        card.addEventListener("mouseenter", () => {
            gsap.to(card, {
                y: -15,
                scale: 1.02,
                duration: 0.4,
                ease: "power2.out",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)"
            });
            gsap.to(card.querySelector('.project-overlay'), {
                opacity: 1,
                scale: 1,
                duration: 0.3,
                ease: "power2.out"
            });
        });

        card.addEventListener("mouseleave", () => {
            gsap.to(card, {
                y: 0,
                scale: 1,
                duration: 0.4,
                ease: "power2.out",
                boxShadow: "0 10px 20px rgba(0,0,0,0.1)"
            });
            gsap.to(card.querySelector('.project-overlay'), {
                opacity: 0,
                scale: 0.95,
                duration: 0.3,
                ease: "power2.out"
            });
        });
    });

    //  Show more/less toggle on project cards
    document.querySelectorAll('.project-card').forEach(card => {
        const descWrapper = card.querySelector('.project-description-wrapper');
        const btn = card.querySelector('.show-more-btn');
        const fade = card.querySelector('.fade-gradient');
        if (descWrapper && btn && fade) {
            btn.addEventListener('click', () => {
                const expanded = descWrapper.classList.toggle('expanded');
                if (expanded) {
                    btn.textContent = 'Show Less';
                    fade.style.opacity = '0';
                } else {
                    btn.textContent = 'Show More';
                    fade.style.opacity = '1';
                }
            });
        }
    });

    document.querySelectorAll('.certificate-read-more').forEach(button => {
        button.addEventListener('click', () => {
            const description = button.previousElementSibling;
            if (!description || !description.classList.contains('certificate-description')) return;

            const expanded = description.classList.toggle('expanded');
            button.textContent = expanded ? 'Read less' : 'Read more';
            button.setAttribute('aria-expanded', String(expanded));
        });
    });

    const certificateLightbox = document.getElementById('certificate-lightbox');
    if (certificateLightbox) {
        const dialog = certificateLightbox.querySelector('.certificate-lightbox__dialog');
        const backdrop = certificateLightbox.querySelector('.certificate-lightbox__backdrop');
        const titleElement = certificateLightbox.querySelector('#certificate-lightbox-title');
        const issuerElement = certificateLightbox.querySelector('#certificate-lightbox-issuer');
        const previewImage = certificateLightbox.querySelector('[data-certificate-image]');
        const viewport = certificateLightbox.querySelector('[data-certificate-viewport]');
        const canvas = certificateLightbox.querySelector('[data-certificate-canvas]');
        const status = certificateLightbox.querySelector('[data-certificate-status]');
        const closeButton = certificateLightbox.querySelector('[data-certificate-close]');
        const previousButton = certificateLightbox.querySelector('[data-certificate-previous]');
        const nextButton = certificateLightbox.querySelector('[data-certificate-next]');
        const zoomOutButton = certificateLightbox.querySelector('[data-certificate-zoom-out]');
        const zoomInButton = certificateLightbox.querySelector('[data-certificate-zoom-in]');
        const zoomResetButton = certificateLightbox.querySelector('[data-certificate-zoom-reset]');
        const zoomLevel = certificateLightbox.querySelector('[data-certificate-zoom-level]');
        const fullscreenButton = certificateLightbox.querySelector('[data-certificate-fullscreen]');
        const fullscreenIcon = fullscreenButton.querySelector('i');
        const downloadLink = certificateLightbox.querySelector('[data-certificate-download]');
        const certificates = [];

        document.querySelectorAll('.certificate-card').forEach(card => {
            const viewLink = card.querySelector('[data-certificate-view]');
            const title = card.querySelector('h3');
            const issuer = card.querySelector('.certificate-issuer');
            const source = viewLink && viewLink.getAttribute('href');

            if (!viewLink || !title || !issuer || !source) {
                console.error('Certificate preview needs a View link, title, issuer, and image source.', card);
                return;
            }

            const certificate = {
                viewLink,
                source,
                title: title.textContent.trim(),
                issuer: issuer.textContent.trim()
            };
            const index = certificates.push(certificate) - 1;

            viewLink.setAttribute('aria-label', `View ${certificate.title} certificate`);
            viewLink.addEventListener('click', event => {
                event.preventDefault();
                openCertificate(index, viewLink);
            });
        });

        let currentIndex = -1;
        let zoom = 1;
        let returnFocusElement = null;
        let previousBodyOverflow = '';
        let previousDocumentOverflow = '';
        let closeTimer = null;

        function updateZoomControls() {
            zoomLevel.textContent = `${Math.round(zoom * 100)}%`;
            zoomOutButton.disabled = zoom <= 0.5;
            zoomInButton.disabled = zoom >= 3;
            zoomResetButton.disabled = zoom === 1;
        }

        function renderPreviewImage() {
            if (!previewImage.naturalWidth || certificateLightbox.hidden) return;

            const availableWidth = Math.max(viewport.clientWidth - 48, 1);
            const availableHeight = Math.max(viewport.clientHeight - 48, 1);
            const fitScale = Math.min(
                availableWidth / previewImage.naturalWidth,
                availableHeight / previewImage.naturalHeight
            );
            const width = Math.round(previewImage.naturalWidth * fitScale * zoom);
            const height = Math.round(previewImage.naturalHeight * fitScale * zoom);

            previewImage.style.width = `${width}px`;
            previewImage.style.height = `${height}px`;
            canvas.style.width = `${Math.max(viewport.clientWidth, width)}px`;
            canvas.style.height = `${Math.max(viewport.clientHeight, height)}px`;
        }

        function setZoom(value) {
            zoom = Math.max(0.5, Math.min(3, Math.round(value * 100) / 100));
            updateZoomControls();
            renderPreviewImage();
        }

        function updateFullscreenControl() {
            const isFullscreen = document.fullscreenElement === dialog ||
                dialog.classList.contains('is-fullscreen-fallback');
            fullscreenButton.setAttribute('aria-label', isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen');
            fullscreenIcon.className = `fas ${isFullscreen ? 'fa-compress' : 'fa-expand'}`;
        }

        function setCertificate(index) {
            if (!certificates.length) {
                status.textContent = 'No certificates are available to preview.';
                return;
            }

            currentIndex = (index + certificates.length) % certificates.length;
            const certificate = certificates[currentIndex];
            titleElement.textContent = certificate.title;
            issuerElement.textContent = certificate.issuer;
            previewImage.alt = `${certificate.title} certificate from ${certificate.issuer}`;
            previewImage.hidden = true;
            previewImage.style.width = '';
            previewImage.style.height = '';
            canvas.style.width = '100%';
            canvas.style.height = '100%';
            viewport.scrollTo(0, 0);
            status.textContent = '';
            downloadLink.href = certificate.source;
            downloadLink.download = certificate.source.split(/[\\/]/).pop() || certificate.title;
            setZoom(1);
            previewImage.src = certificate.source;
        }

        function openCertificate(index, trigger) {
            if (closeTimer) window.clearTimeout(closeTimer);
            returnFocusElement = trigger;
            if (certificateLightbox.hidden) {
                previousBodyOverflow = document.body.style.overflow;
                previousDocumentOverflow = document.documentElement.style.overflow;
            }
            document.body.style.overflow = 'hidden';
            document.documentElement.style.overflow = 'hidden';
            certificateLightbox.hidden = false;
            setCertificate(index);
            document.addEventListener('keydown', handleLightboxKeydown);

            window.requestAnimationFrame(() => {
                certificateLightbox.classList.add('is-open');
                closeButton.focus();
                renderPreviewImage();
            });
        }

        function closeCertificate() {
            if (certificateLightbox.hidden) return;

            certificateLightbox.classList.remove('is-open');
            document.removeEventListener('keydown', handleLightboxKeydown);
            document.body.style.overflow = previousBodyOverflow;
            document.documentElement.style.overflow = previousDocumentOverflow;
            dialog.classList.remove('is-fullscreen-fallback');
            updateFullscreenControl();

            if (document.fullscreenElement === dialog) {
                document.exitFullscreen().catch(error => {
                    console.error('Could not exit certificate fullscreen mode.', error);
                });
            }

            closeTimer = window.setTimeout(() => {
                certificateLightbox.hidden = true;
                if (returnFocusElement && returnFocusElement.isConnected) {
                    returnFocusElement.focus();
                }
            }, 240);
        }

        function handleLightboxKeydown(event) {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeCertificate();
                return;
            }

            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                setCertificate(currentIndex - 1);
                return;
            }

            if (event.key === 'ArrowRight') {
                event.preventDefault();
                setCertificate(currentIndex + 1);
                return;
            }

            if (event.key !== 'Tab') return;

            const focusableElements = Array.from(dialog.querySelectorAll(
                'button:not(:disabled), a[href]:not([tabindex="-1"]), [tabindex="0"]'
            ));
            if (!focusableElements.length) {
                event.preventDefault();
                dialog.focus();
                return;
            }

            const first = focusableElements[0];
            const last = focusableElements[focusableElements.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }

        previewImage.addEventListener('load', () => {
            previewImage.hidden = false;
            status.textContent = '';
            renderPreviewImage();
        });
        previewImage.addEventListener('error', () => {
            previewImage.hidden = true;
            status.textContent = 'This certificate could not be loaded.';
        });
        closeButton.addEventListener('click', closeCertificate);
        backdrop.addEventListener('click', closeCertificate);
        previousButton.addEventListener('click', () => setCertificate(currentIndex - 1));
        nextButton.addEventListener('click', () => setCertificate(currentIndex + 1));
        zoomOutButton.addEventListener('click', () => setZoom(zoom - 0.25));
        zoomInButton.addEventListener('click', () => setZoom(zoom + 0.25));
        zoomResetButton.addEventListener('click', () => setZoom(1));
        fullscreenButton.addEventListener('click', async () => {
            if (document.fullscreenElement === dialog) {
                try {
                    await document.exitFullscreen();
                } catch (error) {
                    status.textContent = 'Could not exit fullscreen mode.';
                    console.error('Could not exit certificate fullscreen mode.', error);
                }
                return;
            }

            if (dialog.classList.contains('is-fullscreen-fallback')) {
                dialog.classList.remove('is-fullscreen-fallback');
                status.textContent = '';
                updateFullscreenControl();
                renderPreviewImage();
                return;
            }

            if (!document.fullscreenEnabled || !dialog.requestFullscreen) {
                dialog.classList.add('is-fullscreen-fallback');
                status.textContent = 'Fullscreen is unsupported; expanded preview mode is active.';
                updateFullscreenControl();
                renderPreviewImage();
                return;
            }

            try {
                await dialog.requestFullscreen();
            } catch (error) {
                console.error('Could not change certificate fullscreen mode.', error);
                dialog.classList.add('is-fullscreen-fallback');
                status.textContent = 'Fullscreen is unavailable; expanded preview mode is active.';
                updateFullscreenControl();
                renderPreviewImage();
            }
        });
        certificateLightbox.addEventListener('click', event => {
            if (event.target === certificateLightbox) closeCertificate();
        });
        window.addEventListener('resize', renderPreviewImage);
        document.addEventListener('fullscreenchange', () => {
            updateFullscreenControl();
            renderPreviewImage();
        });
        updateZoomControls();
    }

    //  Robust smooth scrolling using event delegation (native, no GSAP dependency)
    document.addEventListener('click', function(e) {
        const anchor = e.target.closest('a[href^="#"]');
        if (!anchor) return;

        const targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#' || targetId.length <= 1) return;

        const target = document.querySelector(targetId);
        if (!target) return;

        e.preventDefault();

        // Close mobile menu immediately
        const hamburger = document.querySelector('.hamburger');
        const navLinksEl = document.querySelector('.nav-links');
        if (hamburger && navLinksEl) {
            hamburger.classList.remove('active');
            navLinksEl.classList.remove('active');
            document.body.style.overflow = '';
        }

        // Always show navbar after anchor navigation
        const navbarEl = document.querySelector('.navbar');
        if (navbarEl) navbarEl.style.setProperty('transform', 'translateY(0)', 'important');

        // Native smooth scroll with navbar offset (most reliable, no library needed)
        const navHeight = navbarEl ? navbarEl.offsetHeight : 80;
        const targetTop = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
    });

    // Contact Form Animation & UX Enhancements
    const formSection = document.querySelector('#contact-form-section');
    if (formSection) {
        gsap.from(formSection, {
            opacity: 0,
            y: 60,
            duration: 1.2,
            ease: "power3.out",
            scrollTrigger: {
                trigger: formSection,
                start: "top 85%",
            }
        });

        // Animate each input/textarea in sequence
        const inputs = formSection.querySelectorAll('input, textarea');
        gsap.from(inputs, {
            opacity: 0,
            y: 30,
            duration: 0.7,
            stagger: 0.15,
            delay: 0.2,
            ease: "power2.out",
            scrollTrigger: {
                trigger: formSection,
                start: "top 85%",
            }
        });

        // Animate submit button
        const submitBtn = formSection.querySelector('button[type="submit"]');
        if (submitBtn) {
            gsap.from(submitBtn, {
                opacity: 0,
                scale: 0.8,
                duration: 0.7,
                delay: 0.5,
                ease: "back.out(1.7)",
                scrollTrigger: {
                    trigger: formSection,
                    start: "top 85%",
                }
            });
        }


        inputs.forEach(input => {
            input.addEventListener('focus', () => {
                gsap.to(input, { boxShadow: "0 0 0 4px #00b4d855", duration: 0.3 });
            });
            input.addEventListener('blur', () => {
                gsap.to(input, { boxShadow: "0 2px 8px rgba(37,99,235,0.04)", duration: 0.3 });
            });
        });


        if (formSection.querySelector('form')) {
            formSection.querySelector('form').addEventListener('submit', function (e) {

                const btn = this.querySelector('button[type="submit"]');
                if (btn) {
                    btn.disabled = true;
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
                }

                setTimeout(() => {
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = 'Send Message';
                    }
                }, 4000);
            });
        }
    }

    //  Skill animations & Filtering logic
    const initSkillsSection = () => {
        const grid = document.getElementById('skills-grid');
        const cards = gsap.utils.toArray('.skill-card-new');
        const filterBtns = document.querySelectorAll('.filter-btn');
        const indicator = document.querySelector('.filter-indicator');

        // Initial Animation
        const animateIn = (targets) => {
            gsap.set(targets, { display: 'block' });
            gsap.fromTo(targets, 
                { opacity: 0, y: 30, scale: 0.9 },
                { 
                    opacity: 1, 
                    y: 0, 
                    scale: 1, 
                    duration: 0.5, 
                    stagger: 0.05, 
                    ease: "power2.out",
                    clearProps: "all"
                }
            );
        };

        // Indicator position logic
        const updateIndicator = (btn) => {
            if (!indicator) return;
            indicator.style.width = `${btn.offsetWidth}px`;
            indicator.style.left = `${btn.offsetLeft}px`;
        };

        // Initialize indicator
        const activeBtn = document.querySelector('.filter-btn.active');
        if (activeBtn) updateIndicator(activeBtn);

        // Filtering Logic
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const filter = btn.dataset.filter;
                
                // Update buttons
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                updateIndicator(btn);

                // Animate out all cards first
                gsap.to(cards, {
                    opacity: 0,
                    y: 20,
                    scale: 0.95,
                    duration: 0.3,
                    stagger: 0.02,
                    ease: "power2.in",
                    onComplete: () => {
                        cards.forEach(card => {
                            if (filter === 'all' || card.dataset.category === filter) {
                                card.style.display = 'block';
                            } else {
                                card.style.display = 'none';
                            }
                        });

                        // Filter cards and animate in
                        const visibleCards = cards.filter(card => 
                            filter === 'all' || card.dataset.category === filter
                        );
                        animateIn(visibleCards);
                    }
                });
            });
        });

        // ScrollTrigger for initial reveal
        ScrollTrigger.create({
            trigger: "#skills",
            start: "top 80%",
            onEnter: () => animateIn(cards),
            once: true
        });
    };

    // About Section Animation
    const animateAboutSection = () => {
        const aboutSection = document.querySelector('#about');
        if (!aboutSection) return;

        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: aboutSection,
                start: "top 80%",
                once: true // Trigger once
            }
        });

        // Use defensive selectors and check for existence
        const badge = aboutSection.querySelector('.about-badge');
        const title = aboutSection.querySelector('.about-title');
        const subtitle = aboutSection.querySelector('.about-subtitle');
        const leftContent = aboutSection.querySelectorAll('.about-left > *');
        const cards = aboutSection.querySelectorAll('.feature-card');
        const statsBar = aboutSection.querySelector('.about-stats-bar');

        if (badge) tl.from(badge, { y: 20, opacity: 0, duration: 0.6, ease: "power2.out" });
        if (title) tl.from(title, { y: 30, opacity: 0, duration: 0.8, ease: "power2.out" }, "-=0.4");
        if (subtitle) tl.from(subtitle, { y: 20, opacity: 0, duration: 0.6, ease: "power2.out" }, "-=0.4");
        
        if (leftContent.length) {
            tl.from(leftContent, {
                x: -30,
                opacity: 0,
                duration: 0.8,
                stagger: 0.2,
                ease: "power2.out"
            }, "-=0.2");
        }

        if (cards.length) {
            tl.from(cards, {
                scale: 0.9,
                opacity: 0,
                y: 40,
                duration: 0.8,
                stagger: 0.1,
                ease: "back.out(1.7)",
                clearProps: "all" // CRITICAL: Ensures opacity and transforms are cleared after animation
            }, "-=0.6");
        }

        if (statsBar) {
            tl.from(statsBar, {
                y: 40,
                opacity: 0,
                duration: 1,
                ease: "power3.out",
                clearProps: "all"
            }, "-=0.6");
        }

        // Mouse Parallax for feature cards (Optimized with requestAnimationFrame)
        const visualArea = aboutSection.querySelector('.feature-visual-area');
        if (visualArea && cards.length) {
            let parallaxTicking = false;

            visualArea.addEventListener('mousemove', (e) => {
                if (!parallaxTicking) {
                    window.requestAnimationFrame(() => {
                        const { clientX, clientY } = e;
                        const { left, top, width, height } = visualArea.getBoundingClientRect();
                        const x = (clientX - left) / width - 0.5;
                        const y = (clientY - top) / height - 0.5;

                        cards.forEach((card, index) => {
                            const factor = (index + 1) * 8; // Reduced factor for subtlety
                            const direction = index % 2 === 0 ? 1 : -1;
                            gsap.to(card, { 
                                x: x * factor * direction, 
                                y: y * factor * direction, 
                                duration: 0.8, // Slower for premium feel
                                overwrite: 'auto',
                                ease: "power2.out"
                            });
                        });
                        
                        const glow = visualArea.querySelector('.ambient-glow');
                        if (glow) {
                            gsap.to(glow, { x: x * 20, y: y * 20, duration: 1, overwrite: 'auto' });
                        }
                        parallaxTicking = false;
                    });
                    parallaxTicking = true;
                }
            }, { passive: true });

            visualArea.addEventListener('mouseleave', () => {
                gsap.to([...cards, visualArea.querySelector('.ambient-glow')].filter(Boolean), { 
                    x: 0, 
                    y: 0, 
                    duration: 1, 
                    ease: "power2.out",
                    overwrite: 'auto'
                });
            });
        }
    };

    // Active Nav Link Highlighting
    const sections = document.querySelectorAll('section[id]');
    sections.forEach(section => {
        ScrollTrigger.create({
            trigger: section,
            start: "top 120px",
            end: "bottom 120px",
            onEnter: () => activateNavLink(section.id),
            onEnterBack: () => activateNavLink(section.id),
        });
    });

    function activateNavLink(id) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${id}`) {
                link.classList.add('active');
            }
        });
    }

    //  Run animations
    initSkillsSection();
    animateAboutSection();
    animateExperienceSection();
    timelineAnimation();
});

// ---- Experience Section GSAP Animations ----
function animateExperienceSection() {
    const expSection = document.querySelector('#experience');
    if (!expSection) return;

    // 1. Section header — badge, heading, subheading stagger
    const expHeader = expSection.querySelector('.exp-section-header');
    if (expHeader) {
        gsap.from(expHeader.children, {
            scrollTrigger: {
                trigger: expHeader,
                start: 'top 84%',
                once: true
            },
            y: 22,
            opacity: 0,
            duration: 0.7,
            stagger: 0.14,
            ease: 'power2.out',
            clearProps: 'all'
        });
    }

    // 2. Each experience card — staggered fade + gentle rise
    const expCards = expSection.querySelectorAll('.exp-card');
    expCards.forEach((card, index) => {
        gsap.from(card, {
            scrollTrigger: {
                trigger: card,
                start: 'top 86%',
                once: true
            },
            opacity: 0,
            y: 24,
            duration: 0.65,
            delay: index * 0.12,
            ease: 'power2.out',
            clearProps: 'all'
        });

        // 3. Tech chips — cascade in after card
        const chips = card.querySelectorAll('.exp-chips span');
        if (chips.length) {
            gsap.from(chips, {
                scrollTrigger: {
                    trigger: card,
                    start: 'top 88%',
                    once: true
                },
                opacity: 0,
                y: 8,
                scale: 0.92,
                duration: 0.3,
                stagger: 0.03,
                delay: index * 0.12 + 0.25,
                ease: 'power1.out',
                clearProps: 'all'
            });
        }
    });
}



// Split text animation
const splitText = (element) => {
    const text = element.textContent;
    element.textContent = '';
    text.split('').forEach(char => {
        const span = document.createElement('span');
        span.textContent = char;
        span.className = 'letter-reveal';
        element.appendChild(span);
    });
};

document.querySelectorAll('.section-header h2').forEach(heading => {
    splitText(heading);
    gsap.to(heading.querySelectorAll('.letter-reveal'), {
        opacity: 1,
        y: 0,
        duration: 0.28,
        stagger: 0.025,
        scrollTrigger: {
            trigger: heading,
            start: 'top 85%'
        }
    });
});

// Floating social links animation
gsap.to('.social-link', {
    y: -10,
    duration: 1.5,
    ease: 'power1.inOut',
    stagger: {
        each: 0.2,
        repeat: -1,
        yoyo: true
    }
});

// Parallax layers (if using .parallax-layer)
const parallaxLayers = gsap.utils.toArray('.parallax-layer');
if (parallaxLayers.length > 0) {
    parallaxLayers.forEach(layer => {
        const speed = layer.dataset.speed || 0.5;
        gsap.to(layer, {
            y: () => window.innerHeight * speed,
            ease: 'none',
            scrollTrigger: {
                trigger: layer.parentElement,
                start: 'top top',
                end: 'bottom top',
                scrub: true
            }
        });
    });
}



// Timeline animation 
const timelineAnimation = () => {
    const timelineItems = document.querySelectorAll('.timeline-item');

    timelineItems.forEach((item, index) => {
        if (index === 0) {
            gsap.from('.timeline-line', {
                scrollTrigger: {
                    trigger: '.education-timeline',
                    start: "top 80%"
                },
                height: 0,
                duration: 1.5,
                ease: "power2.inOut"
            });
        }



        const card = item.querySelector('.timeline-card');
        if (card) {
            gsap.from(card, {
                scrollTrigger: {
                    trigger: item,
                    start: "top 80%"
                },
                y: 30,
                duration: 0.8,
                delay: index * 0.2,
                ease: "power2.out"
            });
        }
    });
};

// Premium Hero Background Animation


// Footer Modal Functionality
document.addEventListener('DOMContentLoaded', () => {
    const modalBtns = document.querySelectorAll('.footer-btn');
    const overlay = document.getElementById('modal-overlay');
    const closeBtns = document.querySelectorAll('.modal-close');
    const modals = document.querySelectorAll('.legal-modal');

    function openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal && overlay) {
            overlay.classList.add('active');
            modal.classList.add('active');
            document.body.style.overflow = 'hidden'; // lock scroll
        }
    }

    function closeModal() {
        if (overlay) overlay.classList.remove('active');
        modals.forEach(m => m.classList.remove('active'));
        document.body.style.overflow = ''; // restore scroll
    }

    modalBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.getAttribute('data-modal');
            openModal(modalId);
        });
    });

    closeBtns.forEach(btn => {
        btn.addEventListener('click', closeModal);
    });

    if (overlay) {
        overlay.addEventListener('click', closeModal);
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
});
