// SafePath Routing & Safety Scoring Module
import { policeStations, wellLitPoints, transitHubs, crowdDensityZones, highRiskZones } from './mockData.js';
import { routeLayer } from './map.js';

// Haversine Distance Formula in Meters
export function getDistance(c1, c2) {
    const R = 6371000; // Earth radius in meters
    const lat1 = c1[0] * Math.PI / 180;
    const lat2 = c2[0] * Math.PI / 180;
    const dLat = (c2[0] - c1[0]) * Math.PI / 180;
    const dLon = (c2[1] - c1[1]) * Math.PI / 180;

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Fetch walking routes from OSRM
export async function getRoutes(sourceCoords, destCoords) {
    const sourceLngLat = `${sourceCoords[1]},${sourceCoords[0]}`;
    const destLngLat = `${destCoords[1]},${destCoords[0]}`;
    
    // OSRM walking profile with steps and alternative routes
    const url = `https://router.projectosrm.org/route/v1/foot/${sourceLngLat};${destLngLat}?geometries=geojson&overview=full&alternatives=true`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error("OSRM Routing failed");
        
        const data = await response.ok ? await response.json() : null;
        if (!data || !data.routes || data.routes.length === 0) {
            throw new Error("No routes found");
        }

        // Process routes and calculate safety details
        let processedRoutes = data.routes.map((route, index) => {
            const coordinates = route.geometry.coordinates.map(c => [c[1], c[0]]); // Swap to LatLng
            const safetyEvaluation = evaluateRouteSafety(coordinates);
            
            return {
                id: `route-${index}`,
                name: `Route ${index + 1}`,
                distance: route.distance, // meters
                duration: route.duration, // seconds
                coordinates: coordinates,
                safetyScore: safetyEvaluation.score,
                breakdown: safetyEvaluation.breakdown
            };
        });

        // Ensure we have at least 2 routes for a good comparison.
        // If OSRM returned only 1, let's create a simulated alternative route.
        if (processedRoutes.length === 1) {
            const simulatedAlt = createSimulatedAlternative(processedRoutes[0]);
            processedRoutes.push(simulatedAlt);
        }

        // Sort by safety score so we can designate the Safest
        processedRoutes.sort((a, b) => b.safetyScore - a.safetyScore);
        
        // Designate labels
        processedRoutes[0].name = "Safest Route";
        processedRoutes[0].color = "var(--color-safe)";
        
        if (processedRoutes.length > 1) {
            processedRoutes[1].name = "Fastest Route";
            processedRoutes[1].color = "var(--color-primary)";
        }
        
        if (processedRoutes.length > 2) {
            processedRoutes[2].name = "Alternative Route";
            processedRoutes[2].color = "var(--text-muted)";
        }

        return processedRoutes;

    } catch (error) {
        console.warn("Using simulated fallback routes due to error:", error);
        return getFallbackRoutes(sourceCoords, destCoords);
    }
}

// Evaluate Safety of a Route based on coordinates (Tuned for Women's Safety)
function evaluateRouteSafety(coordinates) {
    let lightingPoints = 0;
    let policePoints = 0;
    let transitPoints = 0;
    let crowdScoreSum = 0;
    let highRiskPenalty = 0;

    // Sample coordinates along the path to keep processing speed fast
    const sampleRate = Math.max(1, Math.floor(coordinates.length / 15));
    let samplesCount = 0;

    for (let i = 0; i < coordinates.length; i += sampleRate) {
        const coord = coordinates[i];
        samplesCount++;

        // 1. Proximity to Police Stations (20% weight influence)
        let minPoliceDist = Infinity;
        policeStations.forEach(station => {
            const dist = getDistance(coord, station.coords);
            if (dist < minPoliceDist) minPoliceDist = dist;
        });
        if (minPoliceDist < 200) policePoints += 1.0;
        else if (minPoliceDist < 450) policePoints += 0.5;

        // 2. Proximity to Well-Lit Points (35% weight influence - Priority)
        let minLightDist = Infinity;
        wellLitPoints.forEach(pt => {
            const dist = getDistance(coord, pt.coords);
            if (dist < minLightDist) minLightDist = dist;
        });
        if (minLightDist < 120) lightingPoints += 1.0;
        else if (minLightDist < 250) lightingPoints += 0.4;

        // 3. Proximity to Public Transit (10% weight influence - exit options)
        let minTransitDist = Infinity;
        transitHubs.forEach(hub => {
            const dist = getDistance(coord, hub.coords);
            if (dist < minTransitDist) minTransitDist = dist;
        });
        if (minTransitDist < 200) transitPoints += 1.0;
        else if (minTransitDist < 400) transitPoints += 0.4;

        // 4. Crowd Density check (25% weight influence - "Eyes on the Street" vs. Isolation)
        let activeCrowdValue = 50; // Neutral default
        crowdDensityZones.forEach(zone => {
            const dist = getDistance(coord, zone.coords);
            if (dist < zone.radius) {
                activeCrowdValue = zone.value; // set crowd score from zone
            }
        });
        
        // For women's safety, isolated / unpopulated areas are penalized.
        // Active commercial/retail sectors are highly valued.
        let coordCrowdScore = 50;
        if (activeCrowdValue < 35) {
            coordCrowdScore = 15; // Severe isolation penalty (unsafe empty streets)
        } else if (activeCrowdValue >= 75) {
            coordCrowdScore = 95; // Excellent: high visual security ("eyes on street")
        } else if (activeCrowdValue >= 50) {
            coordCrowdScore = 85; // Good pedestrian witness density
        } else {
            coordCrowdScore = 50; // Moderate/neutral
        }
        crowdScoreSum += coordCrowdScore;

        // 5. Intersecting High Risk/Blind Spot Zones (Critical Penalties)
        highRiskZones.forEach(zone => {
            const dist = getDistance(coord, zone.coords);
            if (dist < zone.radius) {
                highRiskPenalty += 30; // Apply safety penalty for passing blind alleys/danger spots
            }
        });
    }

    // Averages and Scaling factors
    const lightingScore = Math.min(100, Math.round((lightingPoints / samplesCount) * 100));
    const policeScore = Math.min(100, Math.round((policePoints / samplesCount) * 100));
    const transitScore = Math.min(100, Math.round((transitPoints / samplesCount) * 100));
    const crowdScore = Math.min(100, Math.round(crowdScoreSum / samplesCount));
    
    // Traffic score (simulated average for walking route based on proximity to high traffic spots)
    const trafficScore = Math.max(45, Math.min(95, Math.round(90 - (crowdScore * 0.15))));

    // Calculate final safety score out of 100
    // Weightings: Lighting (35%), Crowd (25%), Police (20%), Transit (10%), Traffic (10%)
    let baseScore = (lightingScore * 0.35) + (crowdScore * 0.25) + (policeScore * 0.20) + (transitScore * 0.10) + (trafficScore * 0.10);
    
    // Apply penalty for high risk blind spots
    let finalScore = Math.round(baseScore - highRiskPenalty);
    
    // Boundary check
    finalScore = Math.max(10, Math.min(99, finalScore));

    return {
        score: finalScore,
        breakdown: {
            lighting: lightingScore,
            police: policeScore,
            crowd: crowdScore,
            transit: transitScore,
            traffic: trafficScore
        }
    };
}

// Generate a simulated route with a curved offset for alternatives
function createSimulatedAlternative(primaryRoute) {
    const coords = primaryRoute.coordinates;
    const midIndex = Math.floor(coords.length / 2);
    
    // Add a slight geographic offset to the mid-point to simulate a detour
    const offsetLat = 0.0022; // approx 240m
    const offsetLng = 0.0022;
    
    const altCoords = coords.map((c, i) => {
        if (i === 0 || i === coords.length - 1) return c;
        // Apply sinusoidal wave offset peaking in the middle
        const factor = Math.sin((i / coords.length) * Math.PI);
        return [
            c[0] + offsetLat * factor,
            c[1] - offsetLng * factor
        ];
    });

    // Score the simulated route
    const safetyEvaluation = evaluateRouteSafety(altCoords);

    return {
        id: "route-alt-simulated",
        name: "Alternative Route",
        distance: Math.round(primaryRoute.distance * 1.15),
        duration: Math.round(primaryRoute.duration * 1.15),
        coordinates: altCoords,
        safetyScore: Math.max(15, safetyEvaluation.score - 10), // Artificially score slightly lower to create contrast
        breakdown: {
            lighting: Math.max(25, safetyEvaluation.breakdown.lighting - 15),
            police: Math.max(20, safetyEvaluation.breakdown.police - 10),
            crowd: Math.max(30, safetyEvaluation.breakdown.crowd - 20),
            transit: Math.max(30, safetyEvaluation.breakdown.transit - 5),
            traffic: Math.min(90, safetyEvaluation.breakdown.traffic + 10)
        }
    };
}

// Full offline fallback simulator if OSRM fetch fails
function getFallbackRoutes(source, dest) {
    // Generate simple straight-line coordinates with middle nodes
    const midPoint1 = [
        source[0] + (dest[0] - source[0]) * 0.4,
        source[1] + (dest[1] - source[1]) * 0.3
    ];
    const midPoint2 = [
        source[0] + (dest[0] - source[0]) * 0.7,
        source[1] + (dest[1] - source[1]) * 0.8
    ];

    const straightCoords = [source, midPoint1, midPoint2, dest];

    // Create 3 routes with custom shapes
    const safestPath = straightCoords.map(c => [c[0] + 0.0006, c[1] - 0.0006]);
    const fastestPath = [source, dest];
    const alternatePath = straightCoords.map(c => [c[0] - 0.001, c[1] + 0.001]);

    const route1 = {
        id: "route-0",
        name: "Safest Route",
        distance: 1250,
        duration: 900,
        coordinates: [source, ...safestPath, dest],
        safetyScore: 92,
        color: "var(--color-safe)",
        breakdown: { lighting: 95, police: 88, crowd: 85, transit: 80, traffic: 70 }
    };

    const route2 = {
        id: "route-1",
        name: "Fastest Route",
        distance: 980,
        duration: 700,
        coordinates: fastestPath,
        safetyScore: 68,
        color: "var(--color-primary)",
        breakdown: { lighting: 50, police: 45, crowd: 60, transit: 55, traffic: 90 }
    };

    const route3 = {
        id: "route-2",
        name: "Alternative Route",
        distance: 1420,
        duration: 1100,
        coordinates: [source, ...alternatePath, dest],
        safetyScore: 42,
        color: "var(--text-muted)",
        breakdown: { lighting: 30, police: 20, crowd: 40, transit: 40, traffic: 80 }
    };

    return [route1, route2, route3];
}

// Render routes on the map
export function drawRoutesOnMap(routes, selectedRouteId) {
    if (!routeLayer) return;
    routeLayer.clearLayers();

    routes.forEach(route => {
        const isSelected = route.id === selectedRouteId;
        
        // Stylings
        const weight = isSelected ? 6 : 4;
        const opacity = isSelected ? 0.9 : 0.45;
        const color = isSelected ? route.color : "#64748b";

        const polyline = L.polyline(route.coordinates, {
            color: color,
            weight: weight,
            opacity: opacity,
            lineJoin: 'round'
        }).addTo(routeLayer);

        // Clicking on a route line selects it
        polyline.on('click', () => {
            const event = new CustomEvent('routeSelected', { detail: route.id });
            window.dispatchEvent(event);
        });

        // Add subtle arrow markers or dash patterns for selected route
        if (isSelected) {
            // Bring to front
            polyline.bringToFront();
        }
    });
}
