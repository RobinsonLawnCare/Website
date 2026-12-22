document.addEventListener('DOMContentLoaded', () => {
    const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mgaylpgr';

    // Primary & secondary zip codes
    const PRIMARY_ZIPS = new Set(['83440', '83442', '83448', '83460']); // Rexburg, Rigby, Sugar City
    const IDAHO_FALLS_ZIPS = new Set(['83401', '83402', '83404', '83406']);

    const leadGatePanel = document.getElementById('lead-gate-panel');
    const leadGateForm = document.getElementById('lead-gate-form');
    const formError = document.getElementById('ie-form-error');
    const seePriceBtn = document.getElementById('see-price-btn');

    const step1Indicator = document.getElementById('step-indicator-1');
    const step2Indicator = document.getElementById('step-indicator-2');

    const calcPanel = document.getElementById('calculator-panel');
    const greetingEl = document.getElementById('ie-greeting');
    const areaBadge = document.getElementById('ie-area-badge');
    const dynamicNote = document.getElementById('ie-dynamic-note');

    const toggleMowing = document.getElementById('toggle-mowing');
    const toggleFert = document.getElementById('toggle-fert');
    const mowingCard = document.getElementById('mowing-price-card');
    const fertCard = document.getElementById('fert-price-card');

    const slider = document.getElementById('ie-sqft-slider');
    const sqftReadout = document.getElementById('ie-sqft-readout');
    const mowingPriceEl = document.getElementById('ie-mowing-price');
    const fertPriceEl = document.getElementById('ie-fert-price');

    const measureBtn = document.getElementById('measure-for-me-btn');
    const lockBtn = document.getElementById('lock-estimate-btn');
    const calcActions = document.getElementById('ie-calc-actions');
    const confirmBox = document.getElementById('ie-confirm-box');
    const confirmTitle = document.getElementById('ie-confirm-title');
    const confirmText = document.getElementById('ie-confirm-text');

    if (!leadGateForm || !calcPanel) return;

    // Stores lead info after Step 1 so Step 2 actions tie back to the same person
    let leadData = {};

    // Numeric-only enforcement for zip code
    const zipInput = document.getElementById('ie-zip');
    if (zipInput) {
        zipInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5);
        });
    }

    // -----------------------------------------
    // PRICING FORMULAS
    // -----------------------------------------

    // Mowing: $45 up to 7,500 sq ft; +$5 per 2,500 sq ft thereafter
// Mowing: $45 up to 7,500 sq ft; +$5 per 2,500 sq ft thereafter (+10% if fenced)
    const calculateMowingPrice = (sqft, hasFence = false) => {
        const basePrice = sqft <= 7500
            ? 45
            : 45 + Math.ceil((sqft - 7500) / 2500) * 5;

        return hasFence ? Math.round(basePrice * 1.10) : basePrice;
    };

    // Fertilizing: $65 up to 7,500 sq ft;
    // +$10 / 1,000 sq ft from 7,501 to 15,000;
    // +$8 / 1,000 sq ft from 15,001 to 30,000;
    // +$5 / 1,000 sq ft above 30,000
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

    const formatSqftLabel = (sqft) => {
        const milestones = [
            { target: 10890, label: '~1/4 Acre' },
            { target: 14520, label: '~1/3 Acre' },
            { target: 21780, label: '~1/2 Acre' },
            { target: 32670, label: '~3/4 Acre' },
            { target: 43560, label: '~1 Acre' }
        ];

        const match = milestones.find(m => Math.abs(sqft - m.target) <= 500);
        return match
            ? `${sqft.toLocaleString()} sq. ft. (${match.label})`
            : `${sqft.toLocaleString()} sq. ft.`;
    };


    const updateCalculatorUI = () => {
        const sqft = parseInt(slider.value, 10);
        const hasFence = leadData.has_fence === 'Yes';
        const mowingPrice = calculateMowingPrice(sqft, hasFence);
        const fertPrice = calculateFertPrice(sqft);
        const percent = ((sqft - slider.min) / (slider.max - slider.min)) * 100;

        sqftReadout.textContent = formatSqftLabel(sqft);
        mowingPriceEl.textContent = `$${mowingPrice}`;
        fertPriceEl.textContent = `$${fertPrice}`;

        slider.style.background = `linear-gradient(to right, #32a852 0%, #32a852 ${percent}%, #2e312f ${percent}%, #2e312f 100%)`;

        mowingCard.classList.toggle('is-muted', !toggleMowing.checked);
        fertCard.classList.toggle('is-muted', !toggleFert.checked);
    };

    slider.addEventListener('input', updateCalculatorUI);
    toggleMowing.addEventListener('change', updateCalculatorUI);
    toggleFert.addEventListener('change', updateCalculatorUI);
    updateCalculatorUI();



    
    // -----------------------------------------
    // STEP 1: SUBMIT LEAD TO FORMSPREE -> UNLOCK CALCULATOR
    // -----------------------------------------
    leadGateForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        formError.hidden = true;

        if (!leadGateForm.checkValidity()) {
            formError.textContent = 'Please fill out all required fields with a valid 5-digit zip code.';
            formError.hidden = false;
            return;
        }

        const originalText = seePriceBtn.textContent;
        seePriceBtn.textContent = 'Calculating...';
        seePriceBtn.disabled = true;

        const formData = new FormData(leadGateForm);
        leadData = {
            name: formData.get('name').trim(),
            phone: formData.get('phone').trim(),
            address: formData.get('address').trim(),
            zip_code: formData.get('zip_code').trim(),
            email: formData.get('email').trim(),
            has_fence: formData.get('has_fence'),
            ride_on_access: formData.get('ride_on_access')
        };

        try {
            const response = await fetch(FORMSPREE_ENDPOINT, {
                method: 'POST',
                body: formData,
                headers: { Accept: 'application/json' }
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('Formspree status:', response.status, errorData);
                throw new Error(errorData.error || `HTTP ${response.status}`);
            }


            // Personalize Step 2
            const firstName = leadData.name.split(' ')[0];
            greetingEl.textContent = `Custom Estimate for ${firstName}`;

            const notes = [];
            if (PRIMARY_ZIPS.has(leadData.zip_code)) {
                areaBadge.textContent = 'Primary Service Area';
                areaBadge.classList.remove('is-limited');
            } else if (IDAHO_FALLS_ZIPS.has(leadData.zip_code)) {
                areaBadge.textContent = 'Limited Idaho Falls Route';
                areaBadge.classList.add('is-limited');
                notes.push('Idaho Falls spots are limited to properties near our existing routes—we will confirm availability for your address.');
            } else {
                areaBadge.textContent = `Zip ${leadData.zip_code} — Route Check Needed`;
                areaBadge.classList.add('is-limited');
                notes.push('Your zip code is outside our standard Rexburg/Rigby core, so we will verify route availability before scheduling.');
            }

            if (leadData.ride_on_access === 'No') {
                notes.push('Because a ride-on mower cannot reach all turf areas, we may do a quick gate/access check to confirm final mowing pricing.');
            }
            if (leadData.has_fence === 'Yes') {
                notes.push('Your mowing estimate includes a 10% adjustment for additional string trimming and gate access on fenced yards.');
            }

            // Refresh calculator so the 10% fence adjustment applies immediately
            updateCalculatorUI();


            if (notes.length > 0) {
                dynamicNote.textContent = notes.join(' ');
                dynamicNote.hidden = false;
            } else {
                dynamicNote.hidden = true;
            }

            // Transition panels
            leadGatePanel.hidden = true;
            calcPanel.hidden = false;
            step1Indicator.classList.remove('is-active');
            step1Indicator.classList.add('is-complete');
            step2Indicator.classList.add('is-active');

            calcPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (err) {
            formError.textContent = 'Something went wrong submitting your info. Please try again or call (208) 710-6228.';
            formError.hidden = false;
            seePriceBtn.textContent = originalText;
            seePriceBtn.disabled = false;
        }
    });

    // -----------------------------------------
    // STEP 2 ACTIONS (Send follow-up status to Formspree)
    // -----------------------------------------
    const sendFollowUp = async (actionType, extraFields = {}) => {
        const payload = new FormData();
        payload.append('form_type', actionType);
        payload.append('_subject', `${actionType}: ${leadData.name}`);
        Object.entries(leadData).forEach(([k, v]) => payload.append(k, v));
        Object.entries(extraFields).forEach(([k, v]) => payload.append(k, v));

        const response = await fetch(FORMSPREE_ENDPOINT, {
            method: 'POST',
            body: payload,
            headers: { Accept: 'application/json' }
        });
        if (!response.ok) throw new Error('Follow-up submission failed');
    };

    // Option A: "I don't know my square footage — measure for me"
    measureBtn.addEventListener('click', async () => {
        measureBtn.disabled = true;
        measureBtn.textContent = 'Sending measurement request...';

        try {
            await sendFollowUp('Instant Estimate - Measure My Yard Request', {
                requested_services: [
                    toggleMowing.checked ? 'Weekly Mowing' : null,
                    toggleFert.checked ? 'Fertilization & Weed Control' : null
                ].filter(Boolean).join(', ') || 'Not specified'
            });

            calcActions.hidden = true;
            measureBtn.hidden = true;
            confirmTitle.textContent = 'We\u2019ll Measure It For You!';
            confirmText.textContent = `We\u2019ve got your address (${leadData.address}). We\u2019ll measure your exact turf area using aerial imagery and text/email your confirmed price shortly.`;
            confirmBox.hidden = false;
        } catch (err) {
            measureBtn.disabled = false;
            measureBtn.textContent = 'I don\u2019t know my square footage \u2014 measure it for me';
            alert('Could not send request. Please call or text us at (208) 710-6228.');
        }
    });

    // Option B: "Lock In This Estimate"
    lockBtn.addEventListener('click', async () => {
        const sqft = parseInt(slider.value, 10);
        const mowingPrice = calculateMowingPrice(sqft, leadData.has_fence === 'Yes');
        const fertPrice = calculateFertPrice(sqft);

        const selectedServices = [];
        if (toggleMowing.checked) selectedServices.push(`Weekly Mowing ($${mowingPrice}/visit)`);
        if (toggleFert.checked) selectedServices.push(`Fertilization & Weed Control ($${fertPrice}/app)`);

        if (selectedServices.length === 0) {
            alert('Please select at least one service above before locking in your estimate.');
            return;
        }

        lockBtn.disabled = true;
        lockBtn.textContent = 'Locking in your price...';

        try {
            await sendFollowUp('Instant Estimate - Price Accepted', {
                selected_sqft: `${sqft.toLocaleString()} sq. ft.`,
                selected_services: selectedServices.join(' + ')
            });

            calcActions.hidden = true;
            measureBtn.hidden = true;
            confirmTitle.textContent = 'Estimate Locked In!';
            confirmText.textContent = `Thanks, ${leadData.name.split(' ')[0]}! We received your ${sqft.toLocaleString()} sq. ft. estimate (${selectedServices.join(' + ')}). We'll quickly verify the measurements on our end, and get back to you shortly with your official estimate and schedule your day of service.`;
            confirmBox.hidden = false;
        } catch (err) {
            lockBtn.disabled = false;
            lockBtn.textContent = 'Lock In This Estimate';
            alert('Something went wrong. Please call or text us at (208) 710-6228.');
        }
    });
});
