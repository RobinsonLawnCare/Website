document.addEventListener('DOMContentLoaded', () => {
    // 1. Navbar Scroll Transition (Desktop)
    const navbar = document.getElementById('navbar');
    const handleScroll = () => {
        if (!navbar) return;
        navbar.classList.toggle('scrolled', window.innerWidth > 930 && window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    handleScroll();

    // 2. Phone Number Masking
    const phoneInput = document.getElementById('phone-number');
    if (phoneInput) {
        phoneInput.addEventListener('input', (e) => {
            let input = e.target.value.replace(/\D/g, '');
            const size = input.length;
            if (size > 0) input = '(' + input;
            if (size > 3) input = input.slice(0, 4) + ') ' + input.slice(4);
            if (size > 6) input = input.slice(0, 9) + '-' + input.slice(9, 13);
            e.target.value = input;
        });
    }

    // 3. Copyright Year
    const yearSpan = document.getElementById('current-year');
    if (yearSpan) yearSpan.textContent = new Date().getFullYear();

    // 4. Mobile Menu & Dropdown Logic
    const menuToggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.page-links');
    const bars = document.querySelectorAll('.bar');
    const backdrop = document.querySelector('.menu-backdrop');
    const servicesList = document.querySelector('.services');
    const serviceBtn = document.querySelector('.service-btn');

    const closeMenu = () => {
        if (!navLinks) return;
        navLinks.classList.remove('active');
        if (backdrop) backdrop.classList.remove('active');
        if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
        bars.forEach(bar => bar.classList.remove('rotate-down', 'fade-out', 'rotate-up'));
    };

    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 930 && link.classList.contains('service-btn')) return;
            closeMenu();
        });
    });

    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('active');
            if (backdrop) backdrop.classList.toggle('active', isOpen);
            menuToggle.setAttribute('aria-expanded', String(isOpen));
            bars[0].classList.toggle('rotate-down', isOpen);
            bars[1].classList.toggle('fade-out', isOpen);
            bars[2].classList.toggle('rotate-up', isOpen);
        });
    }

    if (backdrop) backdrop.addEventListener('click', closeMenu);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMenu();
    });

    if (serviceBtn && servicesList) {
        serviceBtn.addEventListener('click', (e) => {
            if (window.innerWidth <= 930) {
                e.preventDefault();
                e.stopPropagation();
                const isExpanded = servicesList.classList.toggle('show');
                serviceBtn.setAttribute('aria-expanded', String(isExpanded));
            }
        });
    }

    // 5. Homepage Form: Conditional Instant Quote, Exit Lead Capture & Formspree Submission
    const estimateForm = document.getElementById('estimate-request-form');
    if (estimateForm) {
        const HOME_FORMSPREE = 'https://formspree.io/f/xlgwnngl';
        const submitBtn = document.getElementById('home-submit-btn') || estimateForm.querySelector('.submit-btn');

        const nameInput = document.getElementById('name');
        const addressInput = document.getElementById('address');
        const phoneInputEl = document.getElementById('phone-number');
        const emailInput = document.getElementById('email');

        const cbMowing = document.getElementById('cb-mowing');
        const cbFert = document.getElementById('cb-fert');
        const cbCleanup = document.getElementById('cb-cleanup');
        const cbSprinklers = document.getElementById('cb-sprinklers');

        const lawnPanel = document.getElementById('hq-lawn-panel');
        const sprinklerPanel = document.getElementById('hq-sprinkler-panel');
        const sliderWrap = document.getElementById('hq-slider-wrap');
        const hqSlider = document.getElementById('hq-sqft-slider');
        const hqReadout = document.getElementById('hq-sqft-readout');
        const quickPriceLabel = document.getElementById('hq-quick-price-label');
        const quickPriceValue = document.getElementById('hq-quick-price-value');
        const fenceWrap = document.getElementById('hq-fence-wrap');
        const fenceCheck = document.getElementById('hq-has-fence');
        const unsureCheck = document.getElementById('hq-unsure-sqft');
        const sprinklerChecks = sprinklerPanel ? sprinklerPanel.querySelectorAll('input[name="sprinkler_services"]') : [];

        const summaryBar = document.getElementById('hq-summary-bar');
        const summaryLines = document.getElementById('hq-summary-lines');
        const hiddenFormType = document.getElementById('home-form-type');
        const hiddenSqft = document.getElementById('home-est-sqft-input');
        const hiddenSummary = document.getElementById('home-est-summary-input');

        let isInstantEstimateActive = false;
        let hasSelectedService = false;
        let formSubmitted = false;
        let abandonedLeadSent = false;

        const calcMowing = (sqft, fenced) => {
            const base = sqft <= 7500 ? 45 : 45 + Math.ceil((sqft - 7500) / 2500) * 5;
            return fenced ? Math.round(base * 1.10) : base;
        };

        const calcFert = (sqft) => {
            if (sqft <= 7500) return 65;
            let price = 65;
            if (sqft <= 15000) {
                price += ((sqft - 7500) / 1000) * 10;
            } else if (sqft <= 30000) {
                price += 75 + ((sqft - 15000) / 1000) * 8;
            } else {
                price += 75 + 120 + ((sqft - 30000) / 1000) * 5;
            }
            return Math.round(price);
        };

        const updateHomeQuote = () => {
            if (!cbMowing || !cbFert || !cbSprinklers) return;

            const mowingOn = cbMowing.checked;
            const fertOn = cbFert.checked;
            const cleanupOn = cbCleanup && cbCleanup.checked;
            const sprinklersOn = cbSprinklers.checked;
            const unsure = unsureCheck.checked;

            if (mowingOn || fertOn || cleanupOn || sprinklersOn) {
                hasSelectedService = true;
            }

            // Show/hide conditional panels
            lawnPanel.hidden = !(mowingOn || fertOn);
            fenceWrap.hidden = !mowingOn;
            sprinklerPanel.hidden = !sprinklersOn;
            sliderWrap.style.opacity = unsure ? '0.4' : '1';
            sliderWrap.style.pointerEvents = unsure ? 'none' : 'auto';

            // Slider fill & readout
            const sqft = parseInt(hqSlider.value, 10);
            const pct = ((sqft - hqSlider.min) / (hqSlider.max - hqSlider.min)) * 100;
            hqSlider.style.background = `linear-gradient(to right, #32a852 0%, #32a852 ${pct}%, #2e312f ${pct}%, #2e312f 100%)`;

            hqReadout.textContent = unsure
                ? 'We’ll measure it'
                : sqft >= 43560 && sqft <= 44000
                    ? '43,560 sq. ft. (1 Acre)'
                    : `${sqft.toLocaleString()} sq. ft.`;

            hiddenSqft.value = (mowingOn || fertOn)
                ? (unsure ? 'Unsure — measure for me' : `${sqft.toLocaleString()} sq. ft.`)
                : '';

            // Update top-right quick price inside the slider card
            const mowingPrice = calcMowing(sqft, fenceCheck.checked);
            const fertPrice = calcFert(sqft);

            if (unsure) {
                quickPriceLabel.textContent = 'Estimated Price';
                quickPriceValue.textContent = 'Custom';
            } else if (mowingOn && fertOn) {
                quickPriceLabel.textContent = 'Mow / Fert';
                quickPriceValue.textContent = `$${mowingPrice} / $${fertPrice}`;
            } else if (mowingOn) {
                quickPriceLabel.textContent = 'Weekly Mowing';
                quickPriceValue.textContent = `$${mowingPrice}/visit`;
            } else if (fertOn) {
                quickPriceLabel.textContent = 'Fertilization';
                quickPriceValue.textContent = `$${fertPrice}/app`;
            }

            // Build summary lines
            const htmlLines = [];
            const textLines = [];

            if (mowingOn) {
                if (unsure) {
                    htmlLines.push('<span>Weekly Mowing: <strong>Measured &amp; confirmed by our team</strong></span>');
                    textLines.push('Weekly Mowing: Needs measurement');
                } else {
                    const note = fenceCheck.checked ? ' (incl. fenced yard)' : '';
                    htmlLines.push(`<span>Weekly Mowing: <strong>$${mowingPrice} / visit</strong>${note}</span>`);
                    textLines.push(`Weekly Mowing: $${mowingPrice}/visit${note}`);
                }
            }

            if (fertOn) {
                if (unsure) {
                    htmlLines.push('<span>Fertilization &amp; Weed Control: <strong>Measured &amp; confirmed by our team</strong></span>');
                    textLines.push('Fertilization: Needs measurement');
                } else {
                    htmlLines.push(`<span>Fertilization &amp; Weed Control: <strong>$${fertPrice} / application</strong></span>`);
                    textLines.push(`Fertilization: $${fertPrice}/application`);
                }
            }

            let hasPricedSprinkler = false;
            if (sprinklersOn) {
                let sprinklerTotal = 0;
                let hasQuote = false;
                let selectedCount = 0;

                sprinklerChecks.forEach(cb => {
                    if (!cb.checked) return;
                    selectedCount++;
                    if (cb.dataset.price === 'quote') {
                        hasQuote = true;
                    } else {
                        sprinklerTotal += parseInt(cb.dataset.price, 10);
                        hasPricedSprinkler = true;
                    }
                });

                if (selectedCount > 0) {
                    let display = '';
                    if (sprinklerTotal > 0 && hasQuote) display = `$${sprinklerTotal} + Custom Repair Quote`;
                    else if (sprinklerTotal > 0) display = `$${sprinklerTotal}`;
                    else display = 'Custom Repair Quote';

                    htmlLines.push(`<span>Sprinkler Service: <strong>${display}</strong></span>`);
                    textLines.push(`Sprinkler Service: ${display}`);
                }
            }

            if (cleanupOn && htmlLines.length > 0) {
                htmlLines.push('<span>Property Cleanup: Please leave details of the cleanup below and we will get you a quote!');
                textLines.push('Property Cleanup: Please leave details of the cleanup below and we will get you a quote!');
            }

            summaryBar.hidden = htmlLines.length === 0;
            summaryLines.innerHTML = htmlLines.join('');
            hiddenSummary.value = textLines.length > 0 ? textLines.join(' | ') : 'Custom quote requested';

            // Switch button text if an instant-estimate service is selected
            isInstantEstimateActive = mowingOn || fertOn || sprinklersOn;
            submitBtn.textContent = isInstantEstimateActive ? 'Accept My Estimate' : 'Get a Free Estimate';
            if (hiddenFormType) {
                hiddenFormType.value = isInstantEstimateActive
                    ? 'Homepage Instant Estimate - Accepted'
                    : 'Homepage Estimate Request';
            }
        };

        if (cbMowing && cbFert && cbSprinklers) {
            [cbMowing, cbFert, cbCleanup, cbSprinklers, fenceCheck, unsureCheck, ...sprinklerChecks]
                .filter(Boolean)
                .forEach(el => el.addEventListener('change', updateHomeQuote));
            hqSlider.addEventListener('input', updateHomeQuote);
            updateHomeQuote();
        }

        // Option 1: Send abandoned lead on page exit if 4 contact fields are valid & a service was clicked
        const sendAbandonedLead = () => {
            if (formSubmitted || abandonedLeadSent || !hasSelectedService) return;

            const contactInputs = [nameInput, addressInput, phoneInputEl, emailInput];
            const allContactValid = contactInputs.every(el => el && el.value.trim() !== '' && el.checkValidity());
            if (!allContactValid) return;

            abandonedLeadSent = true;

            const params = new URLSearchParams();
            params.append('form_type', 'Homepage Form - Abandoned Lead (Exited Before Submit)');
            params.append('_subject', `Abandoned Homepage Lead: ${nameInput.value.trim()}`);
            params.append('name', nameInput.value.trim());
            params.append('address', addressInput.value.trim());
            params.append('phone', phoneInputEl.value.trim());
            params.append('email', emailInput.value.trim());
            params.append('estimated_sqft', hiddenSqft ? hiddenSqft.value : '');
            params.append('instant_estimate_summary', hiddenSummary ? hiddenSummary.value : '');

            fetch(HOME_FORMSPREE, {
                method: 'POST',
                body: params,
                headers: { Accept: 'application/json' },
                keepalive: true
            }).catch(() => {});
        };

        window.addEventListener('pagehide', sendAbandonedLead);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') sendAbandonedLead();
        });

        // Normal form submission
        estimateForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const originalBtnText = submitBtn.textContent;
            const accepted = isInstantEstimateActive;

            submitBtn.textContent = accepted ? 'Locking in your estimate...' : 'Sending...';
            submitBtn.disabled = true;

            try {
                const response = await fetch(HOME_FORMSPREE, {
                    method: 'POST',
                    body: new FormData(estimateForm),
                    headers: { Accept: 'application/json' }
                });

                if (response.ok) {
                    formSubmitted = true; // Prevents abandoned-lead trigger

                    const heading = accepted ? 'Estimate Accepted!' : 'Request Received!';
                    const message = accepted
                        ? 'Thanks for accepting your instant estimate! We’ll quickly verify your property details on our end and reach out shortly to confirm your official quote and get you on the schedule.'
                        : 'Thanks for reaching out! We’ll review your yard details and get back to you with an estimate shortly.';

                    estimateForm.innerHTML = `
                        <div style="text-align: center; padding: 40px 20px; border: 2px solid #32a852; border-radius: 12px; background: #0e110f;">
                            <h3 style="color: #32a852; font-family: 'paladins-outline', sans-serif; font-size: 28px; margin-bottom: 12px;">${heading}</h3>
                            <p style="color: #e9e9e9; font-size: 18px; line-height: 1.5;">${message}</p>
                        </div>
                    `;
                } else {
                    throw new Error('Submission failed');
                }
            } catch (error) {
                alert('Something went wrong. Please try calling us at (208) 710-6228.');
                submitBtn.textContent = originalBtnText;
                submitBtn.disabled = false;
            }
        });
    }

    // 6. Scroll Reveal Animation
    document.documentElement.classList.add('js-ready');
    const revealElements = document.querySelectorAll('.reveal-on-scroll');

    if ('IntersectionObserver' in window && revealElements.length > 0) {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.25,
            rootMargin: '0px 0px -60px 0px'
        });

        revealElements.forEach(el => revealObserver.observe(el));
    } else {
        revealElements.forEach(el => el.classList.add('is-visible'));
    }

    // 7. Continuous Infinite Sliding Reviews Carousel & "Read More" Toggle
    const reviewsTrack = document.getElementById('reviews-track');
    const prevReviewBtn = document.querySelector('.reviews-prev');
    const nextReviewBtn = document.querySelector('.reviews-next');

    if (reviewsTrack) {
        const originalItems = Array.from(reviewsTrack.querySelectorAll('.review-item'));
        const totalReal = originalItems.length;
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (totalReal > 0) {
            const cloneCount = 3;
            let currentIndex = cloneCount;
            let isTransitioning = false;

            const headClones = originalItems.slice(-cloneCount).map(item => {
                const clone = item.cloneNode(true);
                clone.setAttribute('aria-hidden', 'true');
                return clone;
            });
            const tailClones = originalItems.slice(0, cloneCount).map(item => {
                const clone = item.cloneNode(true);
                clone.setAttribute('aria-hidden', 'true');
                return clone;
            });

            headClones.reverse().forEach(clone => reviewsTrack.insertBefore(clone, reviewsTrack.firstChild));
            tailClones.forEach(clone => reviewsTrack.appendChild(clone));

            const allItems = Array.from(reviewsTrack.querySelectorAll('.review-item'));

            const getStepWidth = () => {
                const trackStyles = window.getComputedStyle(reviewsTrack);
                const gap = parseFloat(trackStyles.columnGap || trackStyles.gap) || 0;
                return allItems[0].getBoundingClientRect().width + gap;
            };

            const setPosition = (animate = true) => {
                const shouldAnimate = animate && !prefersReducedMotion;
                reviewsTrack.style.transition = shouldAnimate
                    ? 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'none';
                reviewsTrack.style.transform = `translateX(-${currentIndex * getStepWidth()}px)`;
            };

            const normalizeIndex = () => {
                isTransitioning = false;
                if (currentIndex >= totalReal + cloneCount) {
                    currentIndex -= totalReal;
                    setPosition(false);
                } else if (currentIndex < cloneCount) {
                    currentIndex += totalReal;
                    setPosition(false);
                }
            };

            setPosition(false);

            const slideBy = (delta) => {
                if (isTransitioning) return;
                currentIndex += delta;
                if (prefersReducedMotion) {
                    setPosition(false);
                    normalizeIndex();
                } else {
                    isTransitioning = true;
                    setPosition(true);
                }
            };

            if (prevReviewBtn && nextReviewBtn) {
                nextReviewBtn.addEventListener('click', () => slideBy(1));
                prevReviewBtn.addEventListener('click', () => slideBy(-1));
            }

            reviewsTrack.addEventListener('transitionend', (e) => {
                if (e.target !== reviewsTrack) return;
                normalizeIndex();
            });

            window.addEventListener('resize', () => {
                isTransitioning = false;
                setPosition(false);
            });
        }

        // Event delegation so "Read more" also works on cloned boundary cards
        reviewsTrack.addEventListener('click', (e) => {
            const btn = e.target.closest('.read-more-btn');
            if (!btn) return;
            const textEl = btn.previousElementSibling;
            if (!textEl || !textEl.dataset.fullText) return;

            if (!textEl.dataset.shortText) {
                textEl.dataset.shortText = textEl.textContent.trim();
            }

            const isExpanded = btn.dataset.expanded === 'true';
            textEl.textContent = isExpanded ? textEl.dataset.shortText : textEl.dataset.fullText.trim();
            btn.textContent = isExpanded ? 'Read more' : 'Show less';
            btn.dataset.expanded = String(!isExpanded);
        });
    }

    // 8. FAQ Accordion & Fertilizing Pricing Slider
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        const btn = item.querySelector('.faq-question');
        if (!btn) return;

        btn.addEventListener('click', () => {
            const isOpen = item.classList.contains('is-open');

            faqItems.forEach(other => {
                other.classList.remove('is-open');
                const otherBtn = other.querySelector('.faq-question');
                if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
            });

            if (!isOpen) {
                item.classList.add('is-open');
                btn.setAttribute('aria-expanded', 'true');
            }
        });
    });

    const fertSlider = document.getElementById('fert-sqft-slider');
    const fertSqftDisplay = document.getElementById('fert-sqft-display');
    const fertPriceDisplay = document.getElementById('fert-price-display');

    if (fertSlider && fertSqftDisplay && fertPriceDisplay) {
        const calculateFertPrice = (sqft) => {
            if (sqft <= 7500) return 65;

            let price = 65;
            if (sqft <= 15000) {
                price += ((sqft - 7500) / 1000) * 10;
            } else if (sqft <= 30000) {
                price += (7500 / 1000) * 10 + ((sqft - 15000) / 1000) * 8;
            } else {
                price += (7500 / 1000) * 10 + (15000 / 1000) * 8 + ((sqft - 30000) / 1000) * 5;
            }
            return Math.round(price);
        };

        const updateFertCalculator = () => {
            const sqft = parseInt(fertSlider.value, 10);
            const price = calculateFertPrice(sqft);
            const percent = ((sqft - fertSlider.min) / (fertSlider.max - fertSlider.min)) * 100;

            fertSqftDisplay.textContent = sqft >= 43560
                ? '43,560 sq. ft. (1 Acre)'
                : `${sqft.toLocaleString()} sq. ft.`;
            fertPriceDisplay.textContent = `$${price}`;
            fertSlider.style.background = `linear-gradient(to right, #32a852 0%, #32a852 ${percent}%, #2e312f ${percent}%, #2e312f 100%)`;
        };

        fertSlider.addEventListener('input', updateFertCalculator);
        updateFertCalculator();
    }

        // 9. Video-Preview Service Cards (Hover on Desktop, Scroll-Into-View on Mobile)
    const videoCards = document.querySelectorAll('.video-preview-card');
    if (videoCards.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const FADE_DURATION_MS = 450; // matches your CSS transition (0.45s)

        const playCardVideo = (card) => {
            const video = card.querySelector('.service-card-video');
            if (!video) return;

            card.dataset.shouldPlay = 'true';

            if (!video.src && video.dataset.src) {
                video.src = video.dataset.src;
                video.load();
            }

            // Attach the smooth loop listener once per video
            if (!video.dataset.loopBound) {
                video.dataset.loopBound = 'true';

                video.addEventListener('timeupdate', () => {
                    if (
                        video.duration &&
                        video.duration - video.currentTime <= 0.5 &&
                        card.classList.contains('is-playing')
                    ) {
                        card.classList.remove('is-playing'); // Smooth fade out to photo
                    }
                });

                video.addEventListener('ended', () => {
                    if (card.dataset.shouldPlay !== 'true') return;
                    setTimeout(() => {
                        if (card.dataset.shouldPlay !== 'true') return;
                        video.currentTime = 0;
                        video.play()
                            .then(() => card.classList.add('is-playing'))
                            .catch(() => {});
                    }, FADE_DURATION_MS);
                });
            }

            const playPromise = video.play();
            if (playPromise !== undefined) {
                playPromise
                    .then(() => card.classList.add('is-playing'))
                    .catch(() => {});
            }
        };

        const stopCardVideo = (card) => {
            const video = card.querySelector('.service-card-video');
            card.dataset.shouldPlay = 'false';
            card.classList.remove('is-playing');
            if (!video) return;
            video.pause();
            video.currentTime = 0;
        };

        const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;

        if (!isTouchDevice) {
            // Desktop: play on hover
            videoCards.forEach(card => {
                card.addEventListener('mouseenter', () => playCardVideo(card));
                card.addEventListener('mouseleave', () => stopCardVideo(card));
            });
        } else if ('IntersectionObserver' in window) {
            // Mobile: play when card is centered in viewport (YouTube-style)
            const videoObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        videoCards.forEach(other => {
                            if (other !== entry.target) stopCardVideo(other);
                        });
                        playCardVideo(entry.target);
                    } else {
                        stopCardVideo(entry.target);
                    }
                });
            }, {
                threshold: 0.65
            });

            videoCards.forEach(card => videoObserver.observe(card));
        }
    }

        // 10. Gallery Lightbox
    const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));
    const lightbox = document.getElementById('gallery-lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');

    if (galleryItems.length > 0 && lightbox && lightboxImg && lightboxCaption) {
        let activeIndex = 0;

        const showPhoto = (index) => {
            activeIndex = (index + galleryItems.length) % galleryItems.length;
            const item = galleryItems[activeIndex];
            const img = item.querySelector('img');
            const caption = item.querySelector('.gallery-caption');

            lightboxImg.src = img.src;
            lightboxImg.alt = img.alt;
            lightboxCaption.textContent = caption ? caption.textContent : img.alt;
        };

        const openLightbox = (index) => {
            showPhoto(index);
            lightbox.hidden = false;
            document.body.style.overflow = 'hidden';
        };

        const closeLightbox = () => {
            lightbox.hidden = true;
            document.body.style.overflow = '';
        };

        galleryItems.forEach((item, index) => {
            item.addEventListener('click', () => openLightbox(index));
        });

        lightbox.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
        lightbox.querySelector('.lightbox-prev').addEventListener('click', () => showPhoto(activeIndex - 1));
        lightbox.querySelector('.lightbox-next').addEventListener('click', () => showPhoto(activeIndex + 1));

        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) closeLightbox();
        });

        document.addEventListener('keydown', (e) => {
            if (lightbox.hidden) return;
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowLeft') showPhoto(activeIndex - 1);
            if (e.key === 'ArrowRight') showPhoto(activeIndex + 1);
        });
    }


        // 11. Parallax CTA Background
    const parallaxSections = document.querySelectorAll('.parallax-cta-section');
    if (parallaxSections.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        let ticking = false;

        const updateParallax = () => {
            const viewHeight = window.innerHeight;
            parallaxSections.forEach(section => {
                const bg = section.querySelector('.parallax-bg-wrap');
                if (!bg) return;

                const rect = section.getBoundingClientRect();
                if (rect.bottom < 0 || rect.top > viewHeight) return;

                // Progress from -1 (entering bottom) to +1 (leaving top)
                const progress = ((viewHeight - rect.top) / (viewHeight + rect.height)) * 2 - 1;
                const offset = progress * 20; // Adjust 12 up/down for stronger/subtler depth
                bg.style.transform = `translate3d(0, ${offset}%, 0)`;
            });
            ticking = false;
        };

        window.addEventListener('scroll', () => {
            if (!ticking) {
                window.requestAnimationFrame(updateParallax);
                ticking = true;
            }
        }, { passive: true });

        updateParallax();
    }


        // 12. Before & After Comparison Sliders
    document.querySelectorAll('.ba-slider-container').forEach(container => {
        const range = container.querySelector('.ba-range');
        if (!range) return;

        const updatePosition = () => {
            container.style.setProperty('--position', `${range.value}%`);
        };

        range.addEventListener('input', updatePosition);
        updatePosition();
    });

    




});


document.querySelectorAll('[data-lt-tabs]').forEach((wrap) => {
    const buttons = wrap.querySelectorAll('.lt-tab-btn');
    const panels = wrap.querySelectorAll('.lt-tab-panel');

    buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.tab;
            buttons.forEach((b) => {
                const active = b.dataset.tab === target;
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-selected', String(active));
            });
            panels.forEach((p) => {
                p.hidden = p.dataset.panel !== target;
            });
        });
    });
});




