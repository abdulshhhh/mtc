class SOSDetector {
    constructor() {
        this.ctrlPressCount = 0;
        this.lastPressTime = 0;
        this.timeWindow = 2000; // 2 seconds
        this.isSOSActive = false;
        this.init();
    }

    init() {
        document.addEventListener('keydown', this.handleKeyPress.bind(this));
        this.updatePressCounter(0);
        this.checkExistingSOS();
    }

    handleKeyPress(event) {
        // Detect CTRL key press
        if (event.key === 'Control' || event.keyCode === 17) {
            event.preventDefault();

            const currentTime = Date.now();

            // Reset count if outside time window
            if (currentTime - this.lastPressTime > this.timeWindow) {
                this.ctrlPressCount = 1;
            } else {
                this.ctrlPressCount++;
            }

            this.lastPressTime = currentTime;

            // Update visual counter
            this.updatePressCounter(this.ctrlPressCount);

            // Trigger SOS on triple press
            if (this.ctrlPressCount >= 3 && !this.isSOSActive) {
                this.triggerSOS();
            }

            // Visual feedback
            this.showKeyPressFeedback();
        }
    }

    updatePressCounter(count) {
        const el = document.getElementById('pressCount');
        if (el) {
            el.textContent = Math.min(count, 3);
        }
    }

    triggerSOS() {
        this.isSOSActive = true;

        // Update status indicator
        const statusEl = document.getElementById('sosStatus');
        if (statusEl) {
            statusEl.textContent = 'SOS ACTIVE!';
            statusEl.classList.add('active');
        }

        // Store SOS state
        sessionStorage.setItem('sosActive', 'true');
        sessionStorage.setItem('sosTimestamp', Date.now().toString());

        // Show toast
        this.showToast('🚨 SOS Emergency Activated! Redirecting...');

        // Redirect to emergency page
        setTimeout(() => {
            window.location.href = '/alert.html';
        }, 800);
    }

    showKeyPressFeedback() {
        const demoArea = document.getElementById('ctrlDemo');
        if (demoArea) {
            demoArea.style.transform = 'scale(1.05)';
            demoArea.style.background = '#ffe0e0';
            setTimeout(() => {
                demoArea.style.transform = 'scale(1)';
                demoArea.style.background = '#f5f5f5';
            }, 150);
        }
    }

    showToast(message) {
        const toast = document.getElementById('toast');
        if (toast) {
            toast.textContent = message;
            toast.classList.remove('hidden');
            setTimeout(() => {
                toast.classList.add('hidden');
            }, 3000);
        }
    }

    checkExistingSOS() {
        const sosActive = sessionStorage.getItem('sosActive');
        if (sosActive === 'true') {
            const timestamp = parseInt(sessionStorage.getItem('sosTimestamp'));
            const elapsed = Date.now() - timestamp;

            // If SOS is less than 1 hour old, redirect to alert page
            if (elapsed < 3600000) {
                window.location.href = '/alert.html';
            } else {
                sessionStorage.removeItem('sosActive');
                sessionStorage.removeItem('sosTimestamp');
            }
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new SOSDetector();
});
