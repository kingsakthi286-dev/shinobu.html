/* ===================================================
   CampusRide — College Bus Tracker  •  app.js
   =================================================== */

// ─── Route Data ───────────────────────────────────────
const ROUTES = [
    {
        id: 1,
        name: "Route A — Main Campus Loop",
        color: "#4facfe",
        bus: "Bus 101",
        driver: "Rahul Sharma",
        status: "on-time",
        stops: ["Main Gate", "Library", "Science Block", "Hostel-1", "Canteen", "Sports Complex", "Main Gate"],
        coords: [
            [28.6139, 77.2090],
            [28.6155, 77.2115],
            [28.6178, 77.2130],
            [28.6195, 77.2100],
            [28.6185, 77.2070],
            [28.6160, 77.2055],
            [28.6139, 77.2090]
        ],
        speedFactor: 1.0
    },
    {
        id: 2,
        name: "Route B — North Residences",
        color: "#43e97b",
        bus: "Bus 202",
        driver: "Priya Patel",
        status: "on-time",
        stops: ["Metro Station", "North Gate", "Boys Hostel", "Girls Hostel", "Cafeteria", "Metro Station"],
        coords: [
            [28.6200, 77.2050],
            [28.6225, 77.2080],
            [28.6250, 77.2110],
            [28.6240, 77.2145],
            [28.6215, 77.2130],
            [28.6200, 77.2050]
        ],
        speedFactor: 0.85
    },
    {
        id: 3,
        name: "Route C — Tech Park Express",
        color: "#f7971e",
        bus: "Bus 303",
        driver: "Anil Kumar",
        status: "delayed",
        stops: ["Central Hub", "Engineering Block", "Tech Park", "Innovation Center", "Central Hub"],
        coords: [
            [28.6100, 77.2120],
            [28.6120, 77.2155],
            [28.6145, 77.2180],
            [28.6125, 77.2200],
            [28.6100, 77.2120]
        ],
        speedFactor: 0.7
    },
    {
        id: 4,
        name: "Route D — South Campus",
        color: "#f857a6",
        bus: "Bus 404",
        driver: "Meena Devi",
        status: "on-time",
        stops: ["Admin Block", "Auditorium", "South Hostel", "Medical Center", "Parking Lot", "Admin Block"],
        coords: [
            [28.6080, 77.2070],
            [28.6065, 77.2100],
            [28.6050, 77.2130],
            [28.6060, 77.2155],
            [28.6085, 77.2140],
            [28.6080, 77.2070]
        ],
        speedFactor: 0.9
    },
    {
        id: 5,
        name: "Route E — City Connector",
        color: "#a855f7",
        bus: "Bus 505",
        driver: "Vikash Singh",
        status: "on-time",
        stops: ["City Center", "Mall Road", "Railway Station", "University Gate", "City Center"],
        coords: [
            [28.6170, 77.2020],
            [28.6200, 77.1985],
            [28.6230, 77.2010],
            [28.6210, 77.2060],
            [28.6170, 77.2020]
        ],
        speedFactor: 1.1
    }
];

// ─── State ────────────────────────────────────────────
let map;
let busMarkers = {};
let routeLayers = {};
let stopMarkers = {};
let activeRouteId = null;
let busAnimData = {};
let currentTileLayer = null;

// ─── Google Maps Tile Layers ─────────────────────────
const GMAPS_TILES = {
    roadmap: {
        url: 'https://mt1.google.com/vt/lyrs=r&x={x}&y={y}&z={z}',
        label: 'Google Roadmap'
    },
    satellite: {
        url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        label: 'Google Satellite'
    },
    hybrid: {
        url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
        label: 'Google Hybrid'
    }
};

// ─── Utility Helpers ──────────────────────────────────
function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const toRad = d => d * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function totalRouteDistance(coords) {
    let dist = 0;
    for (let i = 1; i < coords.length; i++) {
        dist += haversine(coords[i - 1][0], coords[i - 1][1], coords[i][0], coords[i][1]);
    }
    return dist;
}

function interpolate(p1, p2, t) {
    return [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
}

// ─── Google Maps URL Builders ────────────────────────
function googleMapsUrl(lat, lng) {
    return `https://www.google.com/maps?q=${lat},${lng}`;
}

function googleMapsDirectionsUrl(lat, lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}

function googleMapsRouteUrl(route) {
    // Creates a multi-waypoint directions URL
    const origin = `${route.coords[0][0]},${route.coords[0][1]}`;
    const dest = `${route.coords[route.coords.length - 1][0]},${route.coords[route.coords.length - 1][1]}`;
    const waypoints = route.coords.slice(1, -1).map(c => `${c[0]},${c[1]}`).join('|');
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&waypoints=${waypoints}&travelmode=driving`;
}

function gmapsPopupButtons(lat, lng) {
    return `
        <div class="popup-gmaps-actions">
            <a href="${googleMapsUrl(lat, lng)}" target="_blank" class="popup-gmaps-btn" title="Open in Google Maps">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                Google Maps
            </a>
            <a href="${googleMapsDirectionsUrl(lat, lng)}" target="_blank" class="popup-gmaps-btn directions" title="Get Directions">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 11 19-9-9 19-2-8-8-2z"/></svg>
                Directions
            </a>
        </div>
    `;
}

function formatETA(minutes) {
    if (minutes < 1) return "< 1 min";
    if (minutes < 60) return `${Math.round(minutes)} min`;
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    return `${h}h ${m}m`;
}

// ─── Toast System ─────────────────────────────────────
function showToast(title, body, type = "info") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast";

    const icons = {
        info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
        success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>',
        warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>'
    };

    toast.innerHTML = `
        <div class="toast-icon ${type}">${icons[type]}</div>
        <div class="toast-text">
            <div class="toast-title">${title}</div>
            <div class="toast-body">${body}</div>
        </div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("removing");
        setTimeout(() => toast.remove(), 350);
    }, 4000);
}

// ─── Map Initialization ──────────────────────────────
function initMap() {
    map = L.map("map", {
        center: [28.6150, 77.2100],
        zoom: 15,
        zoomControl: true,
        attributionControl: true
    });

    // Default: Google Maps Roadmap tiles
    switchMapLayer('roadmap');

    // Draw each route
    ROUTES.forEach(route => {
        drawRoute(route);
        createBusMarker(route);
    });

    // Initial toast
    setTimeout(() => {
        showToast("Welcome to CampusRide!", "Tracking 5 buses on Google Maps.", "success");
    }, 1200);

    // Delayed notification for route C
    setTimeout(() => {
        showToast("Route C Delayed", "Tech Park Express is running 5 min late.", "warning");
    }, 6000);
}

// ─── Map Layer Switcher ──────────────────────────────
function switchMapLayer(layerName) {
    const tile = GMAPS_TILES[layerName];
    if (!tile) return;

    if (currentTileLayer) {
        map.removeLayer(currentTileLayer);
    }

    currentTileLayer = L.tileLayer(tile.url, {
        attribution: '&copy; <a href="https://www.google.com/maps">Google Maps</a>',
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    }).addTo(map);
}

function initLayerSwitcher() {
    const buttons = document.querySelectorAll('.layer-btn');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const layer = btn.dataset.layer;
            switchMapLayer(layer);

            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            showToast('Map Changed', `Switched to ${GMAPS_TILES[layer].label}`, 'info');
        });
    });
}

// ─── Draw Route Polyline + Stops ─────────────────────
function drawRoute(route) {
    // Smooth polyline
    const polyline = L.polyline(route.coords, {
        color: route.color,
        weight: 4,
        opacity: 0.6,
        smoothFactor: 1.5,
        dashArray: null
    }).addTo(map);

    // Hover glow
    const polylineGlow = L.polyline(route.coords, {
        color: route.color,
        weight: 12,
        opacity: 0,
        smoothFactor: 1.5
    }).addTo(map);

    polylineGlow.on("mouseover", () => { polylineGlow.setStyle({ opacity: 0.15 }); });
    polylineGlow.on("mouseout", () => { polylineGlow.setStyle({ opacity: 0 }); });

    routeLayers[route.id] = { polyline, polylineGlow };

    // Stop markers
    stopMarkers[route.id] = [];
    route.coords.forEach((coord, i) => {
        if (i >= route.stops.length) return;
        const stopName = route.stops[i];

        const marker = L.marker(coord, {
            icon: L.divIcon({
                className: "",
                html: `<div class="custom-stop-marker" style="border-color:${route.color}"></div>`,
                iconSize: [12, 12],
                iconAnchor: [6, 6]
            })
        }).addTo(map);

        marker.bindPopup(`
            <div class="popup-title" style="color:${route.color}">${stopName}</div>
            <div class="popup-detail">${route.name}</div>
            <div class="popup-detail">Stop ${i + 1} of ${route.stops.length}</div>
            ${gmapsPopupButtons(coord[0], coord[1])}
        `, { offset: [0, -6] });

        stopMarkers[route.id].push(marker);
    });
}

// ─── Bus Marker ──────────────────────────────────────
function createBusMarker(route) {
    const startPos = route.coords[0];

    const icon = L.divIcon({
        className: "",
        html: `<div class="custom-bus-marker" style="background:${route.color};width:36px;height:36px;">
                   <svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                       <path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h20"/>
                       <path d="M18 18H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2z"/>
                       <circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>
                   </svg>
               </div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
    });

    const marker = L.marker(startPos, { icon, zIndexOffset: 1000 }).addTo(map);

    marker.bindPopup("", { offset: [0, -22] });
    marker.on("click", () => {
        selectRoute(route.id);
        updateBusPopup(route);
    });

    busMarkers[route.id] = marker;

    // Animation data
    busAnimData[route.id] = {
        segmentIndex: 0,
        segmentProgress: 0,
        totalDist: totalRouteDistance(route.coords)
    };
}

function updateBusPopup(route) {
    const anim = busAnimData[route.id];
    const remainingDist = getRemainingDistance(route, anim);
    const avgSpeedKmh = 25 * route.speedFactor;
    const eta = (remainingDist / 1000) / avgSpeedKmh * 60;

    const marker = busMarkers[route.id];
    const pos = busMarkers[route.id].getLatLng();
    marker.setPopupContent(`
        <div class="popup-title" style="color:${route.color}">${route.bus}</div>
        <div class="popup-detail">Driver: ${route.driver}</div>
        <div class="popup-detail">${route.name}</div>
        <div class="popup-detail">Status: ${route.status === 'on-time' ? '🟢 On Time' : '🟡 Delayed'}</div>
        <div class="popup-eta" style="color:${route.color}">ETA: ${formatETA(eta)}</div>
        ${gmapsPopupButtons(pos.lat, pos.lng)}
    `);
    if (!marker.isPopupOpen()) marker.openPopup();
}

function getRemainingDistance(route, anim) {
    let dist = 0;
    // Remaining of current segment
    const seg = anim.segmentIndex;
    if (seg < route.coords.length - 1) {
        const segLen = haversine(
            route.coords[seg][0], route.coords[seg][1],
            route.coords[seg + 1][0], route.coords[seg + 1][1]
        );
        dist += segLen * (1 - anim.segmentProgress);
    }
    // Remaining full segments
    for (let i = seg + 1; i < route.coords.length - 1; i++) {
        dist += haversine(
            route.coords[i][0], route.coords[i][1],
            route.coords[i + 1][0], route.coords[i + 1][1]
        );
    }
    return dist;
}

// ─── Bus Animation Loop ──────────────────────────────
const BUS_SPEED = 0.0004; // progress per frame (tuned for smooth movement)
let lastTimestamp = 0;

function animateBuses(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = (timestamp - lastTimestamp) / 16.67; // normalize to ~60fps
    lastTimestamp = timestamp;

    ROUTES.forEach(route => {
        const anim = busAnimData[route.id];
        const numSegments = route.coords.length - 1;
        if (numSegments <= 0) return;

        // Advance
        anim.segmentProgress += BUS_SPEED * route.speedFactor * dt;

        while (anim.segmentProgress >= 1 && numSegments > 0) {
            anim.segmentProgress -= 1;
            anim.segmentIndex = (anim.segmentIndex + 1) % numSegments;

            // Notify when bus reaches a stop
            if (anim.segmentIndex < route.stops.length) {
                const stopName = route.stops[anim.segmentIndex];
                if (activeRouteId === route.id) {
                    showToast(
                        `${route.bus} Arrived`,
                        `Now at ${stopName}`,
                        "info"
                    );
                }
            }
        }

        // Interpolate position
        const from = route.coords[anim.segmentIndex];
        const to = route.coords[(anim.segmentIndex + 1) % route.coords.length];
        const pos = interpolate(from, to, anim.segmentProgress);

        busMarkers[route.id].setLatLng(pos);
    });

    // Update ETA on cards
    updateAllETAs();

    requestAnimationFrame(animateBuses);
}

// ─── ETA Updates ─────────────────────────────────────
function updateAllETAs() {
    ROUTES.forEach(route => {
        const anim = busAnimData[route.id];
        const remainingDist = getRemainingDistance(route, anim);
        const avgSpeedKmh = 25 * route.speedFactor;
        const eta = (remainingDist / 1000) / avgSpeedKmh * 60;

        const el = document.getElementById(`eta-${route.id}`);
        if (el) el.textContent = formatETA(eta);
    });
}

// ─── Sidebar: Route Cards ────────────────────────────
function renderRouteCards() {
    const container = document.getElementById("routeCards");
    container.innerHTML = "";

    ROUTES.forEach(route => {
        const card = document.createElement("div");
        card.className = `route-card${activeRouteId === route.id ? " active" : ""}`;
        card.style.setProperty("--card-accent", route.color);
        card.id = `card-${route.id}`;

        const stopsHTML = route.stops.map(s => `<span class="stop-chip">${s}</span>`).join("");

        card.innerHTML = `
            <button class="share-btn" data-route-id="${route.id}" title="Share this route">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                    <path d="m8.59 13.51 6.83 3.98"/><path d="m8.59 10.49 6.83-3.98"/>
                </svg>
            </button>
            <div class="route-card-header">
                <span class="route-name">${route.name}</span>
                <span class="route-badge ${route.status === 'delayed' ? 'delayed' : ''}">${route.status === 'on-time' ? 'On Time' : 'Delayed'}</span>
            </div>
            <div class="route-detail-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h20"/><path d="M18 18H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>
                <span>${route.bus} · ${route.driver}</span>
            </div>
            <div class="route-detail-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>${route.stops.length} stops · ${(totalRouteDistance(route.coords) / 1000).toFixed(1)} km</span>
            </div>
            <div class="route-stops">${stopsHTML}</div>
            <div class="route-gmaps-row">
                <a href="${googleMapsRouteUrl(route)}" target="_blank" class="route-gmaps-link open-map" onclick="event.stopPropagation()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                    View on Google Maps
                </a>
                <a href="${googleMapsDirectionsUrl(route.coords[0][0], route.coords[0][1])}" target="_blank" class="route-gmaps-link get-dir" onclick="event.stopPropagation()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 11 19-9-9 19-2-8-8-2z"/></svg>
                    Get Directions
                </a>
            </div>
            <div class="route-eta">
                <span class="eta-value" id="eta-${route.id}" style="color:${route.color}">--</span>
                <span class="eta-label">to next stop</span>
            </div>
        `;

        // Card click → zoom to route
        card.addEventListener("click", (e) => {
            if (e.target.closest(".share-btn")) return;
            selectRoute(route.id);
        });

        // Share button
        card.querySelector(".share-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            shareRoute(route);
        });

        container.appendChild(card);
    });
}

function selectRoute(routeId) {
    activeRouteId = routeId;

    // Highlight card
    document.querySelectorAll(".route-card").forEach(c => c.classList.remove("active"));
    const card = document.getElementById(`card-${routeId}`);
    if (card) card.classList.add("active");

    // Dim other routes, bold the selected
    ROUTES.forEach(r => {
        const layers = routeLayers[r.id];
        if (r.id === routeId) {
            layers.polyline.setStyle({ opacity: 0.9, weight: 5 });
        } else {
            layers.polyline.setStyle({ opacity: 0.25, weight: 3 });
        }
    });

    // Zoom to route bounds
    const route = ROUTES.find(r => r.id === routeId);
    if (route) {
        const bounds = L.latLngBounds(route.coords);
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
    }

    // Open bus popup
    if (route) updateBusPopup(route);
}

// ─── Share Route ──────────────────────────────────────
function shareRoute(route) {
    const anim = busAnimData[route.id];
    const pos = busMarkers[route.id].getLatLng();
    const text = `🚌 ${route.bus} — ${route.name}\n📍 Live: ${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}\n🟢 Status: ${route.status}\nTrack on CampusRide!`;

    if (navigator.share) {
        navigator.share({ title: "CampusRide Bus Location", text }).catch(() => {});
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
            showToast("Link Copied!", `${route.bus} location shared to clipboard.`, "success");
        }).catch(() => {
            showToast("Share", text, "info");
        });
    } else {
        showToast("Share Info", text, "info");
    }
}

// ─── Search / Filter ─────────────────────────────────
function initSearch() {
    const input = document.getElementById("searchInput");
    input.addEventListener("input", () => {
        const q = input.value.toLowerCase().trim();
        ROUTES.forEach(route => {
            const card = document.getElementById(`card-${route.id}`);
            if (!card) return;
            const haystack = (route.name + " " + route.stops.join(" ") + " " + route.bus).toLowerCase();
            card.classList.toggle("hidden", q.length > 0 && !haystack.includes(q));
        });
    });
}

// ─── My Location ─────────────────────────────────────
let userLocationMarker = null;

function initMyLocation() {
    document.getElementById("btnMyLocation").addEventListener("click", () => {
        if (!navigator.geolocation) {
            showToast("Unavailable", "Geolocation is not supported by your browser.", "warning");
            return;
        }

        showToast("Locating…", "Finding your position.", "info");

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const { latitude, longitude } = pos.coords;

                if (userLocationMarker) {
                    userLocationMarker.setLatLng([latitude, longitude]);
                } else {
                    userLocationMarker = L.marker([latitude, longitude], {
                        icon: L.divIcon({
                            className: "",
                            html: `<div style="width:18px;height:18px;border-radius:50%;background:#4facfe;border:3px solid #fff;box-shadow:0 0 12px rgba(79,172,254,0.6);"></div>`,
                            iconSize: [18, 18],
                            iconAnchor: [9, 9]
                        }),
                        zIndexOffset: 2000
                    }).addTo(map);

                    userLocationMarker.bindPopup(`
                        <div class="popup-title" style="color:#4facfe">📍 Your Location</div>
                        <div class="popup-detail">Lat: ${latitude.toFixed(5)}, Lng: ${longitude.toFixed(5)}</div>
                    `);
                }

                map.setView([latitude, longitude], 16);
                userLocationMarker.openPopup();
                showToast("Location Found", `Lat ${latitude.toFixed(4)}, Lng ${longitude.toFixed(4)}`, "success");

                // Find nearest bus
                let nearest = null;
                let minDist = Infinity;
                ROUTES.forEach(r => {
                    const busPos = busMarkers[r.id].getLatLng();
                    const d = haversine(latitude, longitude, busPos.lat, busPos.lng);
                    if (d < minDist) { minDist = d; nearest = r; }
                });
                if (nearest) {
                    showToast("Nearest Bus", `${nearest.bus} is ${(minDist / 1000).toFixed(1)} km away.`, "info");
                }
            },
            (err) => {
                showToast("Error", "Unable to get your location. Please allow location access.", "warning");
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    });
}

// ─── Share Live Button ───────────────────────────────
function initShareLive() {
    document.getElementById("btnShareLive").addEventListener("click", () => {
        if (activeRouteId) {
            const route = ROUTES.find(r => r.id === activeRouteId);
            if (route) { shareRoute(route); return; }
        }
        showToast("Select a Route", "Tap a route card first to share its live location.", "info");
    });
}

// ─── Google Maps Button ──────────────────────────────
function initGoogleMapsBtn() {
    document.getElementById("btnGoogleMaps").addEventListener("click", () => {
        if (activeRouteId) {
            const route = ROUTES.find(r => r.id === activeRouteId);
            if (route) {
                const pos = busMarkers[route.id].getLatLng();
                window.open(googleMapsUrl(pos.lat, pos.lng), '_blank');
                showToast("Opening Google Maps", `Showing ${route.bus} live location.`, "success");
                return;
            }
        }
        // No route selected — open map center
        const center = map.getCenter();
        window.open(googleMapsUrl(center.lat, center.lng), '_blank');
        showToast("Opening Google Maps", "Showing campus area.", "info");
    });
}

// ─── Sidebar Toggle ──────────────────────────────────
function initSidebarToggle() {
    const toggle = document.getElementById("sidebarToggle");
    toggle.addEventListener("click", () => {
        document.body.classList.toggle("sidebar-collapsed");
        setTimeout(() => map.invalidateSize(), 450);
    });

    // Mobile: tap brand area to expand/collapse
    const brand = document.querySelector(".brand");
    brand.addEventListener("click", () => {
        if (window.innerWidth <= 768) {
            document.getElementById("sidebar").classList.toggle("expanded");
        }
    });
}

// ─── Initialize Everything ───────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    initMap();
    initLayerSwitcher();
    renderRouteCards();
    initSearch();
    initMyLocation();
    initShareLive();
    initGoogleMapsBtn();
    initSidebarToggle();

    // Start animation loop
    requestAnimationFrame(animateBuses);
});
