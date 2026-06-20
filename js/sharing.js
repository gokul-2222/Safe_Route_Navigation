// SafePath Live Tracking & Location Sharing Module
import { getMap, recenterMap } from './map.js';
import { getDistance } from './routing.js';
import { policeStations, wellLitPoints, transitHubs } from './mockData.js';

let trackingInterval = null;
let simulatedUserMarker = null;
let journeyRoute = null;
let currentCoordsIndex = 0;
let onProgressUpdate = null;
let onSafetyAlert = null;
let onJourneyFinished = null;

// Start Journey Simulation
export function startJourneySimulation(route, onProgress, onAlert, onFinished) {
    if (trackingInterval) {
        stopJourneySimulation();
    }

    journeyRoute = route;
    currentCoordsIndex = 0;
    onProgressUpdate = onProgress;
    onSafetyAlert = onAlert;
    onJourneyFinished = onFinished;

    const map = getMap();
    if (!map) return;

    // Create custom pulsing user location marker
    const icon = L.divIcon({
        className: 'safety-marker',
        html: `<div class="marker-inner pulse-indicator" style="background-color: #3b82f6; border-color: white; width: 24px; height: 24px;"><i class="fa-solid fa-person-walking" style="font-size: 0.75rem;"></i></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
    });

    const startCoords = route.coordinates[0];
    simulatedUserMarker = L.marker(startCoords, { icon }).addTo(map);
    simulatedUserMarker.bindPopup("<strong>My Live Location</strong><br>Status: Navigating Safely").openPopup();
    
    recenterMap(startCoords, 16);

    // Simulate stepping along the coordinate array
    const stepDuration = 1800; // ms per node step
    const coordinates = route.coordinates;

    trackingInterval = setInterval(() => {
        currentCoordsIndex++;
        
        if (currentCoordsIndex >= coordinates.length) {
            // Reached destination
            stopJourneySimulation();
            if (onJourneyFinished) onJourneyFinished();
            return;
        }

        const nextCoords = coordinates[currentCoordsIndex];
        
        // Move Marker on Map
        if (simulatedUserMarker) {
            simulatedUserMarker.setLatLng(nextCoords);
        }

        // Center map occasionally
        if (currentCoordsIndex % 3 === 0) {
            recenterMap(nextCoords, 16);
        }

        // Calculate progress percentage
        const progressPct = Math.round((currentCoordsIndex / (coordinates.length - 1)) * 100);
        
        // Estimate remaining duration
        const pctRemaining = (coordinates.length - 1 - currentCoordsIndex) / (coordinates.length - 1);
        const remDurationSec = Math.round(route.duration * pctRemaining);
        const remDurationMin = Math.ceil(remDurationSec / 60);

        if (onProgressUpdate) {
            onProgressUpdate(progressPct, remDurationMin);
        }

        // Perform active proximity scans for safety milestones
        checkProximityMilestones(nextCoords);

    }, stepDuration);
}

// Stop Journey Simulation
export function stopJourneySimulation() {
    if (trackingInterval) {
        clearInterval(trackingInterval);
        trackingInterval = null;
    }

    const map = getMap();
    if (map && simulatedUserMarker) {
        map.removeLayer(simulatedUserMarker);
        simulatedUserMarker = null;
    }

    journeyRoute = null;
    currentCoordsIndex = 0;
}

// Active Safety Milestone Checks during journey
function checkProximityMilestones(coords) {
    if (!onSafetyAlert) return;

    // A. Detect police station nearby
    policeStations.forEach(station => {
        const dist = getDistance(coords, station.coords);
        if (dist < 100 && !station.triggered) {
            station.triggered = true; // prevent repeated triggers
            onSafetyAlert(`Entering high security area: close to ${station.name}.`, 'safe');
            setTimeout(() => { station.triggered = false; }, 60000); // Reset cooldown
        }
    });

    // B. Detect well-lit corridor
    wellLitPoints.forEach(pt => {
        const dist = getDistance(coords, pt.coords);
        if (dist < 80 && !pt.triggered) {
            pt.triggered = true;
            onSafetyAlert(`Passing under well-lit street: ${pt.name}.`, 'info');
            setTimeout(() => { pt.triggered = false; }, 40000);
        }
    });

    // C. Detect Transit Access
    transitHubs.forEach(hub => {
        const dist = getDistance(coords, hub.coords);
        if (dist < 80 && !hub.triggered) {
            hub.triggered = true;
            onSafetyAlert(`Passing busy transit hub: ${hub.name}. Bystanders present.`, 'info');
            setTimeout(() => { hub.triggered = false; }, 45000);
        }
    });
}

// Generate Live Location Sharing Link
export function generateTrackingLink(routeId) {
    const tripId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const mockTrackingURL = `${window.location.origin}${window.location.pathname}?tripId=TRK-${tripId}&routeId=${routeId}`;
    return {
        url: mockTrackingURL,
        id: `TRK-${tripId}`
    };
}
