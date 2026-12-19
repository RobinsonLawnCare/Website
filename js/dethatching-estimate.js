document.addEventListener('DOMContentLoaded', () => {
    const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mpprjovb';

    const PRIMARY_ZIPS = new Set(['83440', '83442', '83448', '83460']);
    const IDAHO_FALLS_ZIPS = new Set(['83401', '83402', '83404', '83406']);

    const leadPanel = document.getElementById('de-lead-panel');
    const leadForm = document.getElementById('de-lead-form');
    const formError = document.getElementById('de-form-error');
    const seePriceBtn = document.getElementById('de-see-price-btn');

    const step1 = document.getElementById('de-step-1');
    const step2 = document.getElementById('de-step-2');

    const calcPanel = document.getElementById('de-calc-panel');
    const greetingEl = document.getElementById('de-greeting');
    const areaBadge = document.getElementById('de-area-badge');
    const dynamicNote = document.getElementById('de-dynamic-note');

    const slider = document.getElementById('de-sqft-slider');
    const sqftReadout = document.getElementById('de-sqft-readout');
    const priceDisplay = document.getElementById('de-price-display');

    const measureBtn = document.getElementById('de-measure-btn');
    const lockBtn = document.getElementById('de-lock-btn');
    const calcActions = document.getElementById('de-calc-actions');
    const confirmBox = document.getElementById('de-confirm-box');
    const confirmTitle = document.getElementById('de-confirm-title');
    const confirmText = document.getElementById('de-confirm-text');

    if (!leadForm || !calcPanel) return;

    let leadData = {};

    const zipInput = document.getElementById('de-zip');
    if (zipInput) {
        zipInput.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5);
        });
    }

    // Dethatching: 2.3x base mow pricing ($45 up to 7,500 sq ft; +$5 per 2,500 sq ft)
    const calculateDethatchPrice = (sqft) => {
        const mowPrice = sqft <= 7500
            ? 45
            : 45 + Math.ceil((sqft - 7500) / 2500) * 5;
        return Math.round(mowPrice * 2.3);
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
        const price = calculateDethatchPrice(sqft);
        const percent = ((sqft - slider.min) / (slider.max - slider.min)) * 100;

        sqftReadout.textContent = formatSqftLabel(sqft);
        priceDisplay.textContent = `$${price}`;
        slider.style.background = `linear-gradient(to right, #32a852 0%, #32a852 ${percent}%, #2e312f ${percent}%, #2e312f 100%)`;
    };

    slider.addEventListener('input', updateCalculatorUI);
    updateCalculatorUI();

    // STEP 1: Capture lead in Formspree -> Unlock calculator
    leadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        formError.hidden = true;

        if (!leadForm.checkValidity()) {
            formError.textContent = 'Please fill out all required fields with a valid 5-digit zip code.';
            formError.hidden = false;
            return;
        }

        const originalText = seePriceBtn.textContent;
        seePriceBtn.textContent = 'Calculating...';
        seePriceBtn.disabled = true;

        const formData = new FormData(leadForm);
        leadData = {
            name: formData.get('name').trim(),
            phone: formData.get('phone').trim(),
            address: formData.get('address').trim(),
            zip_code: formData.get('zip_code').trim(),
            email: formData.get('email').trim(),
            mower_48_access: formData.get('mower_48_access')
        };

        try {
            const response = await fetch(FORMSPREE_ENDPOINT, {
                method: 'POST',
                body: formData,
                headers: { Accept: 'application/json' }
            });

            if (!response.ok) throw new Error('Formspree error');

            const firstName = leadData.name.split(' ')[0];
            greetingEl.textContent = `Custom Dethatching Estimate for ${firstName}`;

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

            if (leadData.mower_48_access === 'No') {
                notes.push('Because a 48" machine cannot access all turf areas, we may do a quick gate/access check to confirm final dethatching pricing.');
            }

            if (notes.length > 0) {
                dynamicNote.textContent = notes.join(' ');
                dynamicNote.hidden = false;
            } else {
                dynamicNote.hidden = true;
            }

            leadPanel.hidden = true;
            calcPanel.hidden = false;
            step1.classList.remove('is-active');
            step1.classList.add('is-complete');
            step2.classList.add('is-active');

            calcPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } catch (err) {
            formError.textContent = 'Something went wrong submitting your info. Please try again or call (208) 710-6228.';
            formError.hidden = false;
            seePriceBtn.textContent = originalText;
            seePriceBtn.disabled = false;
        }
    });

    // STEP 2: Follow-up submissions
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
        if (!response.ok) throw new Error('Follow-up failed');
    };

    measureBtn.addEventListener('click', async () => {
        measureBtn.disabled = true;
        measureBtn.textContent = 'Sending measurement request...';

        try {
            await sendFollowUp('Instant Dethatching - Measure My Yard Request');

            calcActions.hidden = true;
            measureBtn.hidden = true;
            confirmTitle.textContent = 'We\u2019ll Measure It For You!';
            confirmText.textContent = `We\u2019ve got your address (${leadData.address}). We\u2019ll measure your exact turf area via satellite imagery and text/email your confirmed dethatching price shortly.`;
            confirmBox.hidden = false;
        } catch (err) {
            measureBtn.disabled = false;
            measureBtn.textContent = 'I don\u2019t know my square footage \u2014 measure it for me';
            alert('Could not send request. Please call or text us at (208) 710-6228.');
        }
    });

    lockBtn.addEventListener('click', async () => {
        const sqft = parseInt(slider.value, 10);
        const price = calculateDethatchPrice(sqft);

        lockBtn.disabled = true;
        lockBtn.textContent = 'Locking in your price...';

        try {
            await sendFollowUp('Instant Dethatching - Price Accepted', {
                selected_sqft: `${sqft.toLocaleString()} sq. ft.`,
                dethatching_price: `$${price}`
            });

            calcActions.hidden = true;
            measureBtn.hidden = true;
            confirmTitle.textContent = 'Estimate Locked In!';
            confirmText.textContent = `Thanks, ${leadData.name.split(' ')[0]}! We received your ${sqft.toLocaleString()} sq. ft. dethatching estimate ($${price}) and will reach out shortly to get you on the spring schedule.`;
            confirmBox.hidden = false;
        } catch (err) {
            lockBtn.disabled = false;
            lockBtn.textContent = 'Lock In This Estimate';
            alert('Something went wrong. Please call or text us at (208) 710-6228.');
        }
    });
});
