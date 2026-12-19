document.addEventListener('DOMContentLoaded', () => {
    const irrigationForm = document.getElementById('irrigation-form');
    if (!irrigationForm) return;

    // 1. Phone Number Masking
    const phoneInput = document.getElementById('irr-phone');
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

    // 2. Live Estimate Total
    const checkboxes = irrigationForm.querySelectorAll('input[type="checkbox"][data-price]');
    const totalDisplay = document.getElementById('irrigation-total-display');
    const totalInput = document.getElementById('irrigation-total-input');

    const updateTotal = () => {
        let total = 0;
        let hasQuote = false;
        let selectedCount = 0;

        checkboxes.forEach((cb) => {
            if (!cb.checked) return;
            selectedCount++;
            if (cb.dataset.price === 'quote') {
                hasQuote = true;
            } else {
                total += Number(cb.dataset.price) || 0;
            }
        });

        let label = 'Select a service above';
        if (selectedCount > 0) {
            if (total > 0 && hasQuote) label = `$${total} + Repair Quote`;
            else if (total > 0) label = `$${total}`;
            else label = 'Custom Quote';
        }

        if (totalDisplay) totalDisplay.textContent = label;
        if (totalInput) totalInput.value = selectedCount > 0 ? label : 'None selected';
    };

    checkboxes.forEach((cb) => cb.addEventListener('change', updateTotal));
    updateTotal();

    // 3. Formspree AJAX Submission
    irrigationForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = irrigationForm.querySelector('.submit-btn');
        const originalBtnText = submitBtn.textContent;

        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;

        try {
            const response = await fetch('https://formspree.io/f/mkjbvpde', {
                method: 'POST',
                body: new FormData(irrigationForm),
                headers: { Accept: 'application/json' }
            });

            if (response.ok) {
                irrigationForm.innerHTML = `
                    <div style="text-align: center; padding: 40px 20px; border: 2px solid #32a852; border-radius: 12px; background: #0e110f;">
                        <h3 style="color: #32a852; font-family: 'paladins-outline', sans-serif; font-size: 28px; margin-bottom: 12px;">Request Received!</h3>
                        <p style="color: #e9e9e9; font-size: 18px; line-height: 1.5;">Thanks for reaching out! We'll review your sprinkler details and get back to you shortly to get you on the schedule.</p>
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
});
