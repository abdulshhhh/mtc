class LocationTracker {
    constructor() {
        this.watchId = null;
        this.currentLocation = null;
        this.locationHistory = [];
        this.maxHistoryLength = 10;
    }

    startTracking() {
        if (!navigator.geolocation) {
            this.handleError({ message: 'Geolocation is not supported by your browser' });
            return;
        }

        const options = {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        };

        // Get initial position immediately
        navigator.geolocation.getCurrentPosition(
            this.handleSuccess.bind(this),
            this.handleError.bind(this),
            options
        );

        // Watch for continuous updates
        if (this.watchId) {
            navigator.geolocation.clearWatch(this.watchId);
        }

        this.watchId = navigator.geolocation.watchPosition(
            this.handleSuccess.bind(this),
            this.handleError.bind(this),
            options
        );
    }

    stopTracking() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
    }

    handleSuccess(position) {
        const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: new Date().toISOString()
        };

        this.currentLocation = location;

        // Add to history
        this.locationHistory.unshift(location);
        if (this.locationHistory.length > this.maxHistoryLength) {
            this.locationHistory.pop();
        }

        // Update UI
        this.updateLocationUI(location);

        // Send to server
        this.sendLocationToServer(location);

        // Dispatch event for other components
        window.dispatchEvent(new CustomEvent('locationUpdate', { detail: location }));
    }

    handleError(error) {
        let errorMessage = 'Failed to get location: ';
        if (error.code) {
            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Please enable location access in your browser settings';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Location information unavailable';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Location request timed out';
                    break;
                default:
                    errorMessage += error.message || 'Unknown error';
            }
        } else {
            errorMessage += error.message || 'Unknown error';
        }

        console.error(errorMessage);
        this.updateLocationError(errorMessage);
    }

    updateLocationUI(location) {
        const coordsElement = document.getElementById('locationCoordinates');
        const timestampElement = document.getElementById('timestamp');
        const mapPreview = document.getElementById('mapPreview');

        if (coordsElement) {
            coordsElement.innerHTML = `
                Latitude: <strong>${location.latitude.toFixed(6)}</strong><br>
                Longitude: <strong>${location.longitude.toFixed(6)}</strong><br>
                Accuracy: ±${Math.round(location.accuracy)}m
            `;
        }

        if (timestampElement) {
            timestampElement.textContent = `Last updated: ${new Date(location.timestamp).toLocaleString()}`;
        }

        if (mapPreview) {
            this.updateMapPreview(location);
        }

        // Mark location status complete
        const locationStatus = document.getElementById('locationStatus');
        if (locationStatus) {
            locationStatus.classList.add('completed');
            const icon = locationStatus.querySelector('.status-icon');
            const text = locationStatus.querySelector('.status-text');
            if (icon) icon.textContent = '✅';
            if (text) text.textContent = 'Location acquired';
        }
    }

    updateLocationError(errorMessage) {
        const coordsElement = document.getElementById('locationCoordinates');
        if (coordsElement) {
            coordsElement.innerHTML = `⚠️ ${errorMessage}`;
        }

        const locationStatus = document.getElementById('locationStatus');
        if (locationStatus) {
            locationStatus.classList.add('error');
            const icon = locationStatus.querySelector('.status-icon');
            const text = locationStatus.querySelector('.status-text');
            if (icon) icon.textContent = '❌';
            if (text) text.textContent = 'Location unavailable';
        }
    }

    updateMapPreview(location) {
        const mapPreview = document.getElementById('mapPreview');
        if (!mapPreview) return;

        // Embed OpenStreetMap
        const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${location.longitude - 0.01},${location.latitude - 0.01},${location.longitude + 0.01},${location.latitude + 0.01}&layer=mapnik&marker=${location.latitude},${location.longitude}`;

        mapPreview.innerHTML = `<iframe src="${mapUrl}" frameborder="0" title="Live Location Map"></iframe>`;

        // Store Google Maps link
        const googleMapsLink = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
        sessionStorage.setItem('lastLocation', JSON.stringify(location));
        sessionStorage.setItem('googleMapsLink', googleMapsLink);
    }

    async sendLocationToServer(location) {
        try {
            const sosId = sessionStorage.getItem('sosId');
            if (!sosId) return;

            await fetch('/api/emergency/location', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ location, sosId })
            });
        } catch (error) {
            console.error('Error sending location to server:', error);
        }
    }

    getCurrentLocation() {
        return this.currentLocation;
    }

    getLocationHistory() {
        return this.locationHistory;
    }
}

// Export for Node.js environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LocationTracker;
}
