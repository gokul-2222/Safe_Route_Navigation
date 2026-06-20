// SafePath Mock Data - Safety Overlay Features & Demo Locations

export const DEFAULT_CENTER = [40.7580, -73.9855]; // Times Square, Manhattan, NYC

// Demo Locations for quick selection
export const DEMO_LOCATIONS = {
    source: {
        name: "Penn Station, NY",
        coords: [40.7505, -73.9934]
    },
    destination: {
        name: "Rockefeller Center, NY",
        coords: [40.7587, -73.9787]
    }
};

// Static default Manhattan arrays (original reference)
const defaultPoliceStations = [
    { id: "p1", name: "Midtown South Precinct", coords: [40.7525, -73.9926], description: "NYPD Precinct - Active 24/7 patrols" },
    { id: "p2", name: "Midtown North Precinct", coords: [40.7648, -73.9846], description: "NYPD Precinct - Response hub" },
    { id: "p3", name: "Times Square Police Substation", coords: [40.7580, -73.9855], description: "NYPD Substation - High officer density" },
    { id: "p4", name: "Grand Central Precinct Office", coords: [40.7527, -73.9772], description: "Transit Police Command" }
];

const defaultWellLitPoints = [
    { id: "l1", name: "Broadway Lighting Grid", coords: [40.7562, -73.9869], description: "High intensity commercial lighting" },
    { id: "l2", name: "42nd Street Corridor West", coords: [40.7573, -73.9897], description: "Bright LED streetlighting corridor" },
    { id: "l3", name: "42nd Street Corridor East", coords: [40.7512, -73.9748], description: "Standard municipal high-lux lighting" },
    { id: "l4", name: "Fifth Avenue Corridor", coords: [40.7580, -73.9796], description: "Upscale storefront safety lighting" },
    { id: "l5", name: "Sixth Avenue Broadway Split", coords: [40.7538, -73.9880], description: "Active streetlighting installation" },
    { id: "l6", name: "Bryant Park Perimeter", coords: [40.7536, -73.9832], description: "Park patrol lighting system" },
    { id: "l7", name: "8th Avenue Transit Corridor", coords: [40.7588, -73.9915], description: "High-pressure sodium lighting" }
];

const defaultTransitHubs = [
    { id: "t1", name: "Times Sq - 42 St Subway Station", coords: [40.7548, -73.9868], line: "N, Q, R, W, 1, 2, 3, 7, S" },
    { id: "t2", name: "Grand Central Terminal Subway", coords: [40.7527, -73.9772], line: "4, 5, 6, 7, S, Metro-North" },
    { id: "t3", name: "Port Authority Bus Terminal", coords: [40.7572, -73.9904], line: "Interstate Bus Terminal & A, C, E Subway" },
    { id: "t4", name: "34 St - Herald Sq Subway Station", coords: [40.7497, -73.9878], line: "B, D, F, M, N, Q, R, W" },
    { id: "t5", name: "50 St Subway Station", coords: [40.7617, -73.9838], line: "1, 2" }
];

const defaultCrowdDensityZones = [
    { id: "c1", name: "Times Square Commercial Core", coords: [40.7580, -73.9855], radius: 180, density: "High", value: 90, description: "Active pedestrian foot traffic, commercial illumination." },
    { id: "c2", name: "Port Authority Surroundings", coords: [40.7570, -73.9910], radius: 130, density: "High", value: 75, description: "High traffic, dynamic crowds." },
    { id: "c3", name: "Bryant Park Public Square", coords: [40.7536, -73.9832], radius: 150, density: "Medium", value: 85, description: "Highly active family-friendly public space." },
    { id: "c4", name: "Hell's Kitchen Side Streets (West)", coords: [40.7635, -73.9950], radius: 140, density: "Low", value: 25, description: "Quiet residential side street, lower pedestrian count." },
    { id: "c5", name: "Rockefeller Center Concourse", coords: [40.7587, -73.9787], radius: 120, density: "Medium-High", value: 80, description: "Active plaza space, tourist presence." },
    { id: "c6", name: "Herald Square Junction", coords: [40.7497, -73.9878], radius: 140, density: "High", value: 88, description: "Retail shopper density, active transit nexus." }
];

const defaultHighRiskZones = [
    { id: "r1", name: "Reported Blind Spot - Blind Alley", coords: [40.7552, -73.9922], radius: 60, riskLevel: "High", description: "Reported poor lighting and construction blind spots." },
    { id: "r2", name: "Underpass Construction Zone", coords: [40.7615, -73.9890], radius: 70, riskLevel: "Medium", description: "Narrow scaffolding, low visibility corridor." }
];

// Active mutable safety arrays exported for runtime use
export let policeStations = [...defaultPoliceStations];
export let wellLitPoints = [...defaultWellLitPoints];
export let transitHubs = [...defaultTransitHubs];
export let crowdDensityZones = [...defaultCrowdDensityZones];
export let highRiskZones = [...defaultHighRiskZones];

// Restores default Manhattan safety layer arrays
export function restoreDefaultSafetyData() {
    policeStations.length = 0;
    policeStations.push(...defaultPoliceStations);
    
    wellLitPoints.length = 0;
    wellLitPoints.push(...defaultWellLitPoints);
    
    transitHubs.length = 0;
    transitHubs.push(...defaultTransitHubs);
    
    crowdDensityZones.length = 0;
    crowdDensityZones.push(...defaultCrowdDensityZones);
    
    highRiskZones.length = 0;
    highRiskZones.push(...defaultHighRiskZones);
}

// Generate dynamic safety fixtures relative to calculated route coordinates
export function setDynamicSafetyData(routeCoords) {
    if (!routeCoords || routeCoords.length < 2) return;

    const start = routeCoords[0];
    const isManhattan = (start[0] >= 40.70 && start[0] <= 40.82 && start[1] >= -74.05 && start[1] <= -73.90);
    
    if (isManhattan) {
        restoreDefaultSafetyData();
        return;
    }

    const len = routeCoords.length;
    
    // Clear list sizes
    policeStations.length = 0;
    wellLitPoints.length = 0;
    transitHubs.length = 0;
    crowdDensityZones.length = 0;
    highRiskZones.length = 0;

    // A. Generate Police Station locations
    const end = routeCoords[len - 1];
    const midIndex = Math.floor(len / 2);
    const mid = routeCoords[midIndex];

    policeStations.push({
        id: "dp1",
        name: "Local Security Patrol Command",
        coords: [start[0] + 0.0011, start[1] - 0.0007],
        description: "Community police kiosk. Regular night patrols."
    });
    policeStations.push({
        id: "dp2",
        name: "Area Police Substation",
        coords: [end[0] - 0.0011, end[1] + 0.0007],
        description: "Emergency response office. Open 24/7."
    });

    // B. Generate Well-Lit Points directly along the route coordinates
    // We space these out evenly along the coordinates list
    const numLights = 6;
    const interval = Math.max(1, Math.floor(len / numLights));
    
    for (let i = 0; i < len; i += interval) {
        const pt = routeCoords[i];
        const count = Math.floor(i / interval) + 1;
        wellLitPoints.push({
            id: `dl${count}`,
            name: `Bright Lighting Corridor #${count}`,
            coords: [pt[0] + 0.00008, pt[1] - 0.00008],
            description: "High lumens LED lamp post infrastructure."
        });
    }

    // C. Generate Public Transit Hubs
    transitHubs.push({
        id: "dt1",
        name: "Transit Stop (Origin)",
        coords: [start[0] + 0.0003, start[1] + 0.0002],
        line: "Bus, Commuter Link"
    });
    transitHubs.push({
        id: "dt2",
        name: "Transit Terminal (Destination)",
        coords: [end[0] - 0.0003, end[1] - 0.0002],
        line: "Metro, Rapid Transit"
    });

    // D. Generate Crowd Density Zones
    // Medium-High density represents "Safe / populated" area
    crowdDensityZones.push({
        id: "dc1",
        name: "Active Retail Street",
        coords: [start[0] + 0.0004, start[1] - 0.0004],
        radius: 110,
        density: "Medium-High",
        value: 80,
        description: "Active shop fronts with public pedestrian visibility."
    });
    crowdDensityZones.push({
        id: "dc2",
        name: "Public Plaza Intersection",
        coords: [end[0] - 0.0004, end[1] + 0.0004],
        radius: 120,
        density: "High",
        value: 88,
        description: "High traffic street junction."
    });
    // Low density represents "isolated" (which is unsafe)
    crowdDensityZones.push({
        id: "dc3",
        name: "Isolated Pathway segment",
        coords: [mid[0] + 0.0008, mid[1] + 0.0008],
        radius: 95,
        density: "Low",
        value: 28,
        description: "Isolated sector, sparse night pedestrian count."
    });

    // E. Generate High-Risk Danger Zones (Unlit / construction areas to detour)
    highRiskZones.push({
        id: "dr1",
        name: "Reported Blind Alley / Construction",
        coords: [mid[0] + 0.0004, mid[1] - 0.0004],
        radius: 65,
        riskLevel: "High",
        description: "Scaffoldings blocking streetlight coverage."
    });
}
