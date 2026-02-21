class SOSAlertPage {
    constructor() {
        this.locationTracker = new LocationTracker();
        this.sosId = this.generateSOSId();
        this.pin = '1234'; // Configurable via server in production
        this.alertsSent = false;
        this.init();
    }

    init() {
        if (!this.checkSOSStatus()) return;
        this.startEmergencyProtocol();
        this.setupEventListeners();
    }

    checkSOSStatus() {
        const sosActive = sessionStorage.getItem('sosActive');
        if (!sosActive || sosActive !== 'true') {
            // No active SOS — go back home
            window.location.href = '/';
            return false;
        }

        // Persist SOS ID for this session
        sessionStorage.setItem('sosId', this.sosId);
        return true;
    }

    startEmergencyProtocol() {
        // 1. Start location tracking
        this.locationTracker.startTracking();

        // 2. Wait briefly for location, then send alerts
        setTimeout(() => {
            this.sendEmergencyAlerts();
            this.notifyAuthorities();
        }, 1500);

        // 3. Periodic location refresh
        this.setupPeriodicUpdates();
    }

    setupEventListeners() {
        document.getElementById('cancelSOS')?.addEventListener('click', () => {
            this.showPinVerification();
        });

        document.getElementById('refreshLocation')?.addEventListener('click', () => {
            this.locationTracker.startTracking();
        });

        document.getElementById('verifyPin')?.addEventListener('click', () => {
            this.verifyPin();
        });

        document.getElementById('closePin')?.addEventListener('click', () => {
            document.getElementById('pinVerification').classList.add('hidden');
        });

        document.getElementById('pinInput')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.verifyPin();
        });

        window.addEventListener('locationUpdate', (event) => {
            this.handleLocationUpdate(event.detail);
        });
    }

    async sendEmergencyAlerts() {
        if (this.alertsSent) return;

        try {
            this.updateStatus('contactsStatus', '📤 Sending alerts...');

            const location = this.locationTracker.getCurrentLocation();
            const googleMapsLink = location
                ? `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
                : 'Location unavailable';

            const response = await fetch('/api/emergency/sos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sosId: this.sosId,
                    location: location || { latitude: 0, longitude: 0, accuracy: 0 },
                    mapsLink: googleMapsLink,
                    timestamp: new Date().toISOString()
                })
            });

            const data = await response.json();

            if (response.ok) {
                this.alertsSent = true;
                this.updateStatus('contactsStatus', '✅ Emergency contacts notified (MOCK)', true);
            } else {
                throw new Error(data.error || 'Failed to send alerts');
            }
        } catch (error) {
            console.error('Error sending alerts:', error);
            this.updateStatus('contactsStatus', '⚠️ Alert failed — check server logs', false);
        }
    }

    async notifyAuthorities() {
        try {
            this.updateStatus('policeStatus', '📡 Notifying authorities...');

            const location = this.locationTracker.getCurrentLocation();

            const response = await fetch('/api/emergency/authorities', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sosId: this.sosId,
                    location: location || { latitude: 0, longitude: 0, accuracy: 0 },
                    timestamp: new Date().toISOString()
                })
            });

            const data = await response.json();

            if (response.ok) {
                this.updateStatus('policeStatus', `✅ ${data.message} (MOCK)`, true);
            } else {
                throw new Error(data.error || 'Failed');
            }
        } catch (error) {
            console.error('Error notifying authorities:', error);
            this.updateStatus('policeStatus', '⚠️ Authority notification failed', false);
        }
    }

    updateStatus(elementId, message, completed = false) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const textEl = element.querySelector('.status-text');
        const iconEl = element.querySelector('.status-icon');

        if (textEl) textEl.textContent = message;

        if (completed) {
            element.classList.add('completed');
            if (iconEl) iconEl.textContent = '✅';
        }
    }

    handleLocationUpdate(location) {
        this.sendLocationUpdate(location);
    }

    async sendLocationUpdate(location) {
        try {
            await fetch('/api/emergency/location-update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sosId: this.sosId,
                    location,
                    timestamp: new Date().toISOString()
                })
            });
        } catch (error) {
            console.error('Error sending location update:', error);
        }
    }

    setupPeriodicUpdates() {
        // Refresh timestamp display every 30 seconds
        setInterval(() => {
            const el = document.getElementById('timestamp');
            if (el && this.locationTracker.getCurrentLocation()) {
                el.textContent = `Last updated: ${new Date().toLocaleString()}`;
            }
        }, 30000);
    }

    showPinVerification() {
        const modal = document.getElementById('pinVerification');
        const input = document.getElementById('pinInput');
        if (modal) modal.classList.remove('hidden');
        if (input) {
            input.value = '';
            input.focus();
        }
    }

    verifyPin() {
        const inputPin = document.getElementById('pinInput')?.value;

        if (inputPin === this.pin) {
            this.cancelSOS();
        } else {
            alert('Incorrect PIN. Default PIN is 1234.');
            if (document.getElementById('pinInput')) {
                document.getElementById('pinInput').value = '';
                document.getElementById('pinInput').focus();
            }
        }
    }

    cancelSOS() {
        // Stop tracking
        this.locationTracker.stopTracking();

        // Clear session
        sessionStorage.removeItem('sosActive');
        sessionStorage.removeItem('sosTimestamp');
        sessionStorage.removeItem('sosId');
        sessionStorage.removeItem('lastLocation');
        sessionStorage.removeItem('googleMapsLink');

        // Notify server
        fetch('/api/emergency/cancel', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sosId: this.sosId,
                timestamp: new Date().toISOString()
            })
        }).catch(console.error);

        // Redirect home
        window.location.href = '/';
    }

    generateSOSId() {
        return 'SOS-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new SOSAlertPage();
});
