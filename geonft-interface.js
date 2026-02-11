/**
 * GeoNFT Interface - Spatial GeoNFT Management with Interactive Maps
 */

const geoNFTInterfaceState = {
    baseUrl: (() => {
        const h = window.location.hostname;
        const p = window.location.protocol;
        if (h === 'localhost' || h === '127.0.0.1') return 'https://localhost:5004';
        return p === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com';
    })(),
    authToken: null,
    avatarId: null,
    map: null,
    markers: [],
    geoNFTs: [],
    currentGeoNFT: null,
    view: 'map', // 'map', 'place', 'detail'
    selectedLocation: null
};

/**
 * Show GeoNFT Placement Interface
 */
function showGeoNFTPlacementInterface() {
    geoNFTInterfaceState.view = 'place';
    const container = document.getElementById('star-dashboard-content') || document.getElementById('geonft-interface-container');
    if (!container) {
        const starTab = document.getElementById('tab-star');
        if (starTab) {
            const newContainer = document.createElement('div');
            newContainer.id = 'geonft-interface-container';
            starTab.appendChild(newContainer);
            container = newContainer;
        } else {
            console.error('GeoNFT interface container not found');
            return;
        }
    }
    
    container.innerHTML = renderGeoNFTPlacementInterface();
    
    // Initialize map after a short delay to ensure container is rendered
    setTimeout(() => {
        initGeoNFTMap('placement');
    }, 100);
}

/**
 * Show GeoNFT Map View
 */
function showGeoNFTMap() {
    geoNFTInterfaceState.view = 'map';
    const container = document.getElementById('star-dashboard-content') || document.getElementById('geonft-interface-container');
    if (!container) {
        const starTab = document.getElementById('tab-star');
        if (starTab) {
            const newContainer = document.createElement('div');
            newContainer.id = 'geonft-interface-container';
            starTab.appendChild(newContainer);
            container = newContainer;
        } else {
            console.error('GeoNFT interface container not found');
            return;
        }
    }
    
    container.innerHTML = renderGeoNFTMapView();
    
    setTimeout(() => {
        initGeoNFTMap('view');
        loadGeoNFTs();
    }, 100);
}

/**
 * Render GeoNFT Placement Interface
 */
function renderGeoNFTPlacementInterface() {
    return `
        <div class="portal-section">
            <div style="margin-bottom: 2rem;">
                <h2 style="
                    font-size: 1.5rem;
                    font-weight: 300;
                    color: var(--text-primary);
                    margin-bottom: 0.5rem;
                ">Place GeoNFT</h2>
                <p style="
                    font-size: 0.875rem;
                    color: var(--text-secondary);
                ">Click on the map to select a location for your GeoNFT</p>
            </div>

            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem;">
                <div>
                    <div class="portal-card" style="padding: 0; overflow: hidden;">
                        <div id="geonft-map" style="width: 100%; height: 500px; border-radius: 0.5rem 0.5rem 0 0;"></div>
                        <div style="padding: 1rem; background: rgba(255, 255, 255, 0.02); border-top: 1px solid var(--border-color);">
                            <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.5rem;">
                                Selected Location:
                            </div>
                            <div id="selected-location-display" style="
                                font-size: 0.875rem;
                                color: var(--text-secondary);
                                font-family: 'Courier New', monospace;
                            ">
                                Click on the map to select a location
                            </div>
                        </div>
                    </div>
                </div>
                <div>
                    ${renderGeoNFTPlacementForm()}
                </div>
            </div>
        </div>
    `;
}

/**
 * Render GeoNFT Map View
 */
function renderGeoNFTMapView() {
    return `
        <div class="portal-section">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <div>
                    <h2 style="
                        font-size: 1.5rem;
                        font-weight: 300;
                        color: var(--text-primary);
                        margin-bottom: 0.5rem;
                    ">GeoNFT Map</h2>
                    <p style="
                        font-size: 0.875rem;
                        color: var(--text-secondary);
                    ">Discover and explore GeoNFTs around the world</p>
                </div>
                <button class="btn-primary" onclick="showGeoNFTPlacementInterface()">
                    Place New GeoNFT
                </button>
            </div>

            <div class="portal-card" style="padding: 0; overflow: hidden;">
                <div id="geonft-map" style="width: 100%; height: 600px;"></div>
            </div>

            <div style="margin-top: 1.5rem;">
                <h3 style="
                    font-size: 1rem;
                    font-weight: 500;
                    color: var(--text-primary);
                    margin-bottom: 1rem;
                ">Nearby GeoNFTs</h3>
                <div id="nearby-geonfts-list" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem;">
                    ${renderNearbyGeoNFTsList()}
                </div>
            </div>
        </div>
    `;
}

/**
 * Render GeoNFT Placement Form
 */
function renderGeoNFTPlacementForm() {
    return `
        <div class="portal-card" style="padding: 1.5rem;">
            <h3 style="
                font-size: 1rem;
                font-weight: 500;
                color: var(--text-primary);
                margin-bottom: 1rem;
            ">Place GeoNFT</h3>
            <form id="geonft-placement-form" onsubmit="handleGeoNFTPlacement(event)">
                <div style="margin-bottom: 1rem;">
                    <label style="
                        display: block;
                        font-size: 0.75rem;
                        color: var(--text-tertiary);
                        margin-bottom: 0.5rem;
                    ">GeoNFT ID</label>
                    <div style="display: flex; gap: 0.5rem;">
                        <input 
                            type="text" 
                            id="geonft-id-input"
                            class="form-input"
                            placeholder="Enter GeoNFT ID or select from your NFTs"
                            required
                            style="flex: 1;"
                        />
                        <button 
                            type="button"
                            class="btn-secondary"
                            onclick="showNFTSelectorModal()"
                            style="
                                padding: 0.75rem 1rem;
                                white-space: nowrap;
                                display: flex;
                                align-items: center;
                                gap: 0.5rem;
                            "
                            title="Select from your NFTs"
                        >
                            <span>📋</span>
                            <span>Select NFT</span>
                        </button>
                    </div>
                </div>

                <div style="margin-bottom: 1rem;">
                    <label style="
                        display: block;
                        font-size: 0.75rem;
                        color: var(--text-tertiary);
                        margin-bottom: 0.5rem;
                    ">Location</label>
                    <div id="location-coords-display" style="
                        padding: 0.75rem;
                        background: rgba(255, 255, 255, 0.02);
                        border: 1px solid var(--border-color);
                        border-radius: 0.5rem;
                        font-family: 'Courier New', monospace;
                        font-size: 0.875rem;
                        color: var(--text-secondary);
                        margin-bottom: 0.5rem;
                    ">
                        Click on map to select
                    </div>
                    <input 
                        type="text" 
                        id="location-address-input"
                        class="form-input"
                        placeholder="Or search for an address"
                        style="margin-bottom: 0.5rem;"
                    />
                    <button 
                        type="button"
                        class="btn-text"
                        onclick="geocodeAddress()"
                        style="font-size: 0.75rem;"
                    >
                        Search Location
                    </button>
                </div>

                <div style="margin-bottom: 1.5rem;">
                    <label style="
                        display: flex;
                        align-items: center;
                        gap: 0.5rem;
                        font-size: 0.875rem;
                        color: var(--text-secondary);
                        cursor: pointer;
                    ">
                        <input 
                            type="checkbox" 
                            id="allow-others-collect"
                            checked
                            style="cursor: pointer;"
                        />
                        <span>Allow others to collect</span>
                    </label>
                </div>

                <button 
                    type="submit"
                    class="btn-primary"
                    style="width: 100%;"
                    id="place-geonft-btn"
                    disabled
                >
                    Place GeoNFT
                </button>
            </form>
        </div>
    `;
}

/**
 * Initialize GeoNFT Map
 */
function initGeoNFTMap(mode) {
    const mapContainer = document.getElementById('geonft-map');
    if (!mapContainer || typeof L === 'undefined') {
        console.error('Map container or Leaflet not found');
        return;
    }

    // Destroy existing map if it exists
    if (geoNFTInterfaceState.map) {
        geoNFTInterfaceState.map.remove();
        geoNFTInterfaceState.map = null;
        geoNFTInterfaceState.markers = [];
    }

    // Default to London (or user's location if available)
    const defaultLat = 51.5074;
    const defaultLng = -0.1278;
    const defaultZoom = 13;

    // Create map
    geoNFTInterfaceState.map = L.map('geonft-map').setView([defaultLat, defaultLng], defaultZoom);

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(geoNFTInterfaceState.map);

    if (mode === 'placement') {
        // Placement mode: allow clicking to select location
        geoNFTInterfaceState.map.on('click', function(e) {
            handleMapClick(e.latlng);
        });

        // Add marker for selected location
        if (geoNFTInterfaceState.selectedLocation) {
            addLocationMarker(geoNFTInterfaceState.selectedLocation);
        }
    } else if (mode === 'view') {
        // View mode: show existing GeoNFTs
        // Markers will be added when GeoNFTs are loaded
    }
}

/**
 * Handle Map Click
 */
function handleMapClick(latlng) {
    geoNFTInterfaceState.selectedLocation = latlng;
    
    // Update marker
    addLocationMarker(latlng);
    
    // Update display
    const coordsDisplay = document.getElementById('location-coords-display') || document.getElementById('selected-location-display');
    if (coordsDisplay) {
        coordsDisplay.textContent = `${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)}`;
    }

    // Enable place button
    const placeBtn = document.getElementById('place-geonft-btn');
    if (placeBtn) {
        placeBtn.disabled = false;
    }

    // Reverse geocode to get address
    reverseGeocode(latlng);
}

/**
 * Add Location Marker
 */
function addLocationMarker(latlng) {
    // Remove existing marker
    if (geoNFTInterfaceState.markers.length > 0 && geoNFTInterfaceState.view === 'place') {
        geoNFTInterfaceState.markers.forEach(marker => marker.remove());
        geoNFTInterfaceState.markers = [];
    }

    // Add new marker
    const marker = L.marker(latlng, {
        draggable: geoNFTInterfaceState.view === 'place'
    }).addTo(geoNFTInterfaceState.map);

    if (geoNFTInterfaceState.view === 'place') {
        marker.bindPopup('Selected Location<br>Drag to adjust').openPopup();
        
        marker.on('dragend', function(e) {
            const newLatLng = marker.getLatLng();
            handleMapClick(newLatLng);
        });
    }

    geoNFTInterfaceState.markers.push(marker);
}

/**
 * Add GeoNFT Marker to Map
 */
function addGeoNFTMarker(geoNFT) {
    if (!geoNFT.lat || !geoNFT.long) return;

    // Convert micro-degrees to degrees
    const lat = geoNFT.lat / 1000000;
    const lng = geoNFT.long / 1000000;

    const marker = L.marker([lat, lng]).addTo(geoNFTInterfaceState.map);

    marker.bindPopup(`
        <div style="min-width: 200px;">
            <h4 style="margin: 0 0 0.5rem 0; font-size: 0.875rem; font-weight: 500;">
                ${escapeHtml(geoNFT.title || 'Unnamed GeoNFT')}
            </h4>
            <p style="margin: 0 0 0.5rem 0; font-size: 0.75rem; color: #666;">
                ${escapeHtml((geoNFT.description || '').substring(0, 100))}
            </p>
            <button 
                onclick="showGeoNFTDetail('${geoNFT.id || ''}')"
                style="
                    padding: 0.25rem 0.75rem;
                    background: rgba(168, 85, 247, 0.2);
                    border: 1px solid rgba(168, 85, 247, 0.5);
                    border-radius: 4px;
                    color: var(--text-primary);
                    cursor: pointer;
                    font-size: 0.75rem;
                "
            >
                View Details
            </button>
        </div>
    `);

    geoNFTInterfaceState.markers.push(marker);
}

/**
 * Reverse Geocode
 */
async function reverseGeocode(latlng) {
    try {
        // Using Nominatim (OpenStreetMap geocoder)
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}&zoom=18&addressdetails=1`,
            {
                headers: {
                    'User-Agent': 'OASIS Portal'
                }
            }
        );
        const data = await response.json();
        
        const addressInput = document.getElementById('location-address-input');
        if (addressInput && data.display_name) {
            addressInput.value = data.display_name;
        }
    } catch (error) {
        console.error('Error reverse geocoding:', error);
    }
}

/**
 * Geocode Address
 */
async function geocodeAddress() {
    const addressInput = document.getElementById('location-address-input');
    if (!addressInput || !addressInput.value.trim()) return;

    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressInput.value)}&limit=1`,
            {
                headers: {
                    'User-Agent': 'OASIS Portal'
                }
            }
        );
        const data = await response.json();
        
        if (data.length > 0) {
            const lat = parseFloat(data[0].lat);
            const lng = parseFloat(data[0].lon);
            const latlng = L.latLng(lat, lng);
            
            if (geoNFTInterfaceState.map) {
                geoNFTInterfaceState.map.setView(latlng, 15);
                handleMapClick(latlng);
            }
        } else {
            alert('Location not found');
        }
    } catch (error) {
        console.error('Error geocoding:', error);
        alert('Error searching location');
    }
}

/**
 * Handle GeoNFT Placement
 */
async function handleGeoNFTPlacement(event) {
    event.preventDefault();
    
    if (!geoNFTInterfaceState.selectedLocation) {
        alert('Please select a location on the map');
        return;
    }

    const geoNFTId = document.getElementById('geonft-id-input')?.value;
    if (!geoNFTId) {
        alert('Please enter a GeoNFT ID');
        return;
    }

    const allowOthers = document.getElementById('allow-others-collect')?.checked || false;

    try {
        const authData = localStorage.getItem('oasis_auth');
        let authToken = null;
        let avatarId = null;
        if (authData) {
            const auth = JSON.parse(authData);
            authToken = auth.token;
            avatarId = auth.avatarId || auth.avatar?.id;
        }

        // Convert to micro-degrees
        const latMicroDegrees = Math.round(geoNFTInterfaceState.selectedLocation.lat * 1000000);
        const longMicroDegrees = Math.round(geoNFTInterfaceState.selectedLocation.lng * 1000000);

        // Ensure baseUrl is set
        if (!geoNFTInterfaceState.baseUrl) {
            const protocol = window.location.protocol;
            const h = window.location.hostname;
            geoNFTInterfaceState.baseUrl = (h === 'localhost' || h === '127.0.0.1')
                ? 'https://localhost:5004'
                : (protocol === 'https:' ? 'https://api.oasisweb4.com' : 'http://api.oasisweb4.com');
        }

        // Build request payload
        const requestBody = {
            originalOASISNFTId: geoNFTId,
            originalOASISNFTOffChainProvider: 'MongoDBOASIS', // Required field
            lat: latMicroDegrees,
            long: longMicroDegrees,
            allowOtherPlayersToAlsoCollect: allowOthers,
            permSpawn: false,
            globalSpawnQuantity: 1,
            playerSpawnQuantity: 1,
            respawnDurationInSeconds: 0,
            geoNFTMetaDataProvider: 'MongoDBOASIS'
            // Note: placedByAvatarId is set automatically from the authenticated user
        };

        console.log('Placing GeoNFT:', {
            endpoint: '/api/nft/place-geo-nft',
            body: requestBody
        });

        // Use oasisAPI.request if available (handles auth automatically)
        let result;
        if (typeof oasisAPI !== 'undefined' && oasisAPI.request) {
            const response = await oasisAPI.request('/api/nft/place-geo-nft', {
                method: 'POST',
                body: JSON.stringify(requestBody)
            });

            if (response.isError) {
                throw new Error(response.message || 'Failed to place GeoNFT');
            }

            result = response;
        } else {
            // Fallback to direct fetch
            const endpoint = `${geoNFTInterfaceState.baseUrl}/api/nft/place-geo-nft`;
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': authToken ? `Bearer ${authToken}` : ''
                },
                body: JSON.stringify(requestBody)
            });

            // Check if response is JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Non-JSON response:', text.substring(0, 500));
                throw new Error(`Server returned ${response.status} ${response.statusText}. ${response.status === 401 ? 'Please log in again.' : response.status === 404 ? 'API endpoint not found.' : response.status === 501 ? 'Endpoint may not be available. Check if API server is running and endpoint is registered.' : 'Check console for details.'}`);
            }

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || error.Message || `Failed to place GeoNFT: ${response.status} ${response.statusText}`);
            }

            result = await response.json();
        }
        
        // Extract the placed GeoNFT from the result
        const placedGeoNFT = result.result || result;
        
        // Show success notification if available
        if (typeof showNotification === 'function') {
            showNotification({
                title: '✓ GeoNFT Placed Successfully',
                message: `"${placedGeoNFT.title || placedGeoNFT.Title || 'Your NFT'}" has been placed at the selected coordinates and is now discoverable on the map.`,
                type: 'success',
                duration: 5000
            });
        } else {
            alert('GeoNFT placed successfully!');
        }
        
        // Add the newly placed GeoNFT to the map immediately
        if (placedGeoNFT && (placedGeoNFT.lat || placedGeoNFT.Lat) && (placedGeoNFT.long || placedGeoNFT.Long)) {
            // Store in state
            if (!geoNFTInterfaceState.geoNFTs) {
                geoNFTInterfaceState.geoNFTs = [];
            }
            geoNFTInterfaceState.geoNFTs.push(placedGeoNFT);
            
            // Add marker to map if map is initialized
            if (geoNFTInterfaceState.map) {
                addGeoNFTMarker(placedGeoNFT);
            }
        }
        
        // Switch to map view and reload all GeoNFTs
        showGeoNFTMap();
        
        // Reload all GeoNFTs to ensure we have the latest data
        setTimeout(() => {
            loadGeoNFTs();
        }, 500);
    } catch (error) {
        console.error('Error placing GeoNFT:', error);
        const errorMessage = error.message || 'Failed to place GeoNFT. Please check the console for details.';
        
        // Show error notification if available
        if (typeof showNotification === 'function') {
            showNotification({
                title: '✕ Failed to Place GeoNFT',
                message: errorMessage,
                type: 'error',
                duration: 8000
            });
        } else {
            alert('Failed to place GeoNFT: ' + errorMessage);
        }
    }
}

/**
 * Load GeoNFTs for the authenticated avatar
 */
async function loadGeoNFTs() {
    try {
        const authData = localStorage.getItem('oasis_auth');
        if (!authData) {
            console.warn('No auth data found, cannot load GeoNFTs');
            return;
        }

        const auth = JSON.parse(authData);
        geoNFTInterfaceState.authToken = auth.token;
        geoNFTInterfaceState.avatarId = auth.avatarId || auth.avatar?.id;

        if (!geoNFTInterfaceState.avatarId) {
            console.warn('No avatar ID found, cannot load GeoNFTs');
            return;
        }

        // Clear existing markers (except placement marker)
        geoNFTInterfaceState.markers.forEach(marker => {
            if (geoNFTInterfaceState.view === 'view') {
                marker.remove();
            }
        });
        geoNFTInterfaceState.markers = [];

        // Load GeoNFTs from API
        const baseUrl = geoNFTInterfaceState.baseUrl || window.location.origin;
        const endpoint = `${baseUrl}/api/nft/load-all-geo-nfts-for-avatar/${geoNFTInterfaceState.avatarId}`;
        
        let response;
        if (typeof oasisAPI !== 'undefined' && oasisAPI.request) {
            response = await oasisAPI.request(`/api/nft/load-all-geo-nfts-for-avatar/${geoNFTInterfaceState.avatarId}`, {
                method: 'GET'
            });
            
            if (response.isError) {
                throw new Error(response.message || 'Failed to load GeoNFTs');
            }
            
            const geoNFTs = response.result || [];
            geoNFTInterfaceState.geoNFTs = Array.isArray(geoNFTs) ? geoNFTs : [];
        } else {
            // Fallback to direct fetch
            const fetchResponse = await fetch(endpoint, {
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': geoNFTInterfaceState.authToken ? `Bearer ${geoNFTInterfaceState.authToken}` : ''
                }
            });

            if (!fetchResponse.ok) {
                throw new Error(`Failed to load GeoNFTs: ${fetchResponse.statusText}`);
            }

            const data = await fetchResponse.json();
            geoNFTInterfaceState.geoNFTs = data.result || [];
        }

        // Add markers for all loaded GeoNFTs
        geoNFTInterfaceState.geoNFTs.forEach(geoNFT => {
            addGeoNFTMarker(geoNFT);
        });

        // Update the nearby GeoNFTs list
        updateNearbyGeoNFTsList();

        console.log(`Loaded ${geoNFTInterfaceState.geoNFTs.length} GeoNFT(s)`);
    } catch (error) {
        console.error('Error loading GeoNFTs:', error);
        // Show error notification if available
        if (typeof showNotification === 'function') {
            showNotification({
                title: '⚠ Error Loading GeoNFTs',
                message: error.message || 'Failed to load your GeoNFTs. Please try again.',
                type: 'error',
                duration: 5000
            });
        }
    }
}

/**
 * Render Nearby GeoNFTs List
 */
function renderNearbyGeoNFTsList() {
    const geoNFTs = geoNFTInterfaceState.geoNFTs || [];

    if (geoNFTs.length === 0) {
        return `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <p class="empty-state-text">No GeoNFTs found nearby. Place your first GeoNFT to get started!</p>
            </div>
        `;
    }

    return geoNFTs.map(geoNFT => renderGeoNFTCard(geoNFT)).join('');
}

/**
 * Render GeoNFT Card
 */
function renderGeoNFTCard(geoNFT) {
    const lat = geoNFT.lat ? (geoNFT.lat / 1000000).toFixed(4) : 'N/A';
    const lng = geoNFT.long ? (geoNFT.long / 1000000).toFixed(4) : 'N/A';

    return `
        <div class="portal-card" style="padding: 1rem; cursor: pointer;" onclick="showGeoNFTDetail('${geoNFT.id || ''}')">
            <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.5rem;">GeoNFT</div>
            <h4 style="
                font-size: 0.875rem;
                font-weight: 500;
                color: var(--text-primary);
                margin: 0 0 0.5rem 0;
            ">${escapeHtml(geoNFT.title || 'Unnamed GeoNFT')}</h4>
            <p style="
                font-size: 0.8125rem;
                color: var(--text-secondary);
                margin: 0 0 0.75rem 0;
                line-height: 1.5;
            ">${escapeHtml((geoNFT.description || '').substring(0, 100))}${(geoNFT.description || '').length > 100 ? '...' : ''}</p>
            <div style="
                font-size: 0.75rem;
                color: var(--text-tertiary);
                font-family: 'Courier New', monospace;
            ">
                ${lat}, ${lng}
            </div>
        </div>
    `;
}

/**
 * Show GeoNFT Detail
 */
function showGeoNFTDetail(geoNFTId) {
    // Find GeoNFT by ID (handle both camelCase and PascalCase)
    geoNFTInterfaceState.currentGeoNFT = geoNFTInterfaceState.geoNFTs.find(g => 
        (g.id || g.Id) === geoNFTId || (g.id || g.Id)?.toString() === geoNFTId?.toString()
    );
    
    if (!geoNFTInterfaceState.currentGeoNFT) {
        console.warn('GeoNFT not found:', geoNFTId);
        if (typeof showNotification === 'function') {
            showNotification({
                title: '⚠ GeoNFT Not Found',
                message: 'Could not find details for this GeoNFT.',
                type: 'warning',
                duration: 3000
            });
        }
        return;
    }

    const geoNFT = geoNFTInterfaceState.currentGeoNFT;
    const title = geoNFT.title || geoNFT.Title || 'Unnamed GeoNFT';
    const description = geoNFT.description || geoNFT.Description || '';
    const imageUrl = geoNFT.imageUrl || geoNFT.ImageUrl || geoNFT.image || geoNFT.Image || '';
    const lat = (geoNFT.lat || geoNFT.Lat) / 1000000;
    const lng = (geoNFT.long || geoNFT.Long) / 1000000;
    const placedDate = geoNFT.createdDate || geoNFT.CreatedDate || geoNFT.placedDate || geoNFT.PlacedDate || '';
    const allowCollect = geoNFT.allowOtherPlayersToAlsoCollect || geoNFT.AllowOtherPlayersToAlsoCollect || false;

    // Create detail modal
    const modal = document.createElement('div');
    modal.id = 'geonft-detail-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(8px);
        z-index: 10001;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;

    modal.innerHTML = `
        <div style="
            background: var(--background-secondary);
            border: 1px solid var(--border-color);
            border-radius: 1rem;
            width: 100%;
            max-width: 600px;
            max-height: 90vh;
            display: flex;
            flex-direction: column;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
            overflow: hidden;
        ">
            <div style="
                padding: 1.5rem;
                border-bottom: 1px solid var(--border-color);
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <h3 style="
                    font-size: 1.25rem;
                    font-weight: 500;
                    color: var(--text-primary);
                    margin: 0;
                ">GeoNFT Details</h3>
                <button 
                    onclick="closeGeoNFTDetailModal()"
                    style="
                        background: transparent;
                        border: none;
                        color: var(--text-secondary);
                        cursor: pointer;
                        font-size: 1.5rem;
                        padding: 0.25rem 0.5rem;
                        line-height: 1;
                        transition: color 0.2s;
                    "
                    onmouseover="this.style.color='var(--text-primary)'"
                    onmouseout="this.style.color='var(--text-secondary)'"
                >
                    ×
                </button>
            </div>
            <div style="
                padding: 1.5rem;
                overflow-y: auto;
                flex: 1;
            ">
                ${imageUrl ? `
                    <div style="width: 100%; height: 300px; margin-bottom: 1.5rem; border-radius: 0.5rem; overflow: hidden; background: rgba(0,0,0,0.2);">
                        <img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" style="width: 100%; height: 100%; object-fit: cover;" />
                    </div>
                ` : ''}
                <h4 style="
                    font-size: 1.125rem;
                    font-weight: 600;
                    color: var(--text-primary);
                    margin: 0 0 0.5rem 0;
                ">${escapeHtml(title)}</h4>
                ${description ? `
                    <p style="
                        font-size: 0.875rem;
                        color: var(--text-secondary);
                        margin: 0 0 1.5rem 0;
                        line-height: 1.6;
                    ">${escapeHtml(description)}</p>
                ` : ''}
                <div style="
                    display: grid;
                    gap: 1rem;
                    margin-bottom: 1.5rem;
                ">
                    <div style="
                        padding: 1rem;
                        background: rgba(0,0,0,0.2);
                        border-radius: 0.5rem;
                    ">
                        <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.25rem;">Location</div>
                        <div style="font-size: 0.875rem; color: var(--text-primary); font-family: 'Courier New', monospace;">
                            📍 ${lat.toFixed(6)}, ${lng.toFixed(6)}
                        </div>
                    </div>
                    ${placedDate ? `
                        <div style="
                            padding: 1rem;
                            background: rgba(0,0,0,0.2);
                            border-radius: 0.5rem;
                        ">
                            <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.25rem;">Placed</div>
                            <div style="font-size: 0.875rem; color: var(--text-primary);">
                                ${new Date(placedDate).toLocaleString()}
                            </div>
                        </div>
                    ` : ''}
                    <div style="
                        padding: 1rem;
                        background: rgba(0,0,0,0.2);
                        border-radius: 0.5rem;
                    ">
                        <div style="font-size: 0.75rem; color: var(--text-tertiary); margin-bottom: 0.25rem;">Collection</div>
                        <div style="font-size: 0.875rem; color: var(--text-primary);">
                            ${allowCollect ? '✅ Others can collect' : '🔒 Only you can collect'}
                        </div>
                    </div>
                </div>
                <button 
                    onclick="centerMapOnGeoNFT('${geoNFTId}')"
                    class="btn-primary"
                    style="width: 100%;"
                >
                    Show on Map
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Close on background click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeGeoNFTDetailModal();
        }
    });
}

/**
 * Close GeoNFT Detail Modal
 */
function closeGeoNFTDetailModal() {
    const modal = document.getElementById('geonft-detail-modal');
    if (modal) {
        modal.remove();
    }
}

/**
 * Center map on a specific GeoNFT
 */
function centerMapOnGeoNFT(geoNFTId) {
    const geoNFT = geoNFTInterfaceState.geoNFTs.find(g => 
        (g.id || g.Id) === geoNFTId || (g.id || g.Id)?.toString() === geoNFTId?.toString()
    );
    
    if (!geoNFT || !geoNFTInterfaceState.map) {
        console.warn('GeoNFT or map not found');
        return;
    }

    const lat = (geoNFT.lat || geoNFT.Lat) / 1000000;
    const lng = (geoNFT.long || geoNFT.Long) / 1000000;

    // Center map and zoom in
    geoNFTInterfaceState.map.setView([lat, lng], 15);

    // Find and open the marker popup
    const marker = geoNFTInterfaceState.markers.find(m => 
        m.geoNFT && ((m.geoNFT.id || m.geoNFT.Id) === geoNFTId || (m.geoNFT.id || m.geoNFT.Id)?.toString() === geoNFTId?.toString())
    );
    
    if (marker) {
        setTimeout(() => {
            marker.openPopup();
        }, 300);
    }

    closeGeoNFTDetailModal();
}

/**
 * Update Nearby GeoNFTs List
 */
function updateNearbyGeoNFTsList() {
    const container = document.getElementById('nearby-geonfts-list');
    if (container) {
        container.innerHTML = renderNearbyGeoNFTsList();
    }
}

/**
 * Helper Functions
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Show NFT Selector Modal
 */
async function showNFTSelectorModal() {
    // Load NFTs if not already loaded
    if (typeof loadNFTs === 'function') {
        await loadNFTs();
    } else {
        // Fallback: load NFTs directly
        await loadUserNFTsForSelector();
    }

    // Get NFTs from gallery state or load them
    const nfts = typeof nftGalleryState !== 'undefined' && nftGalleryState.nfts 
        ? nftGalleryState.nfts 
        : await loadUserNFTsForSelector();

    // Create modal
    const modal = document.createElement('div');
    modal.id = 'nft-selector-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(8px);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
    `;

    modal.innerHTML = `
        <div style="
            background: var(--background-secondary);
            border: 1px solid var(--border-color);
            border-radius: 1rem;
            width: 100%;
            max-width: 900px;
            max-height: 90vh;
            display: flex;
            flex-direction: column;
            box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        ">
            <div style="
                padding: 1.5rem;
                border-bottom: 1px solid var(--border-color);
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <h3 style="
                    font-size: 1.25rem;
                    font-weight: 500;
                    color: var(--text-primary);
                    margin: 0;
                ">Select NFT to Place</h3>
                <button 
                    onclick="closeNFTSelectorModal()"
                    style="
                        background: transparent;
                        border: none;
                        color: var(--text-secondary);
                        cursor: pointer;
                        font-size: 1.5rem;
                        padding: 0.25rem 0.5rem;
                        line-height: 1;
                        transition: color 0.2s;
                    "
                    onmouseover="this.style.color='var(--text-primary)'"
                    onmouseout="this.style.color='var(--text-secondary)'"
                >
                    ×
                </button>
            </div>
            <div style="
                padding: 1.5rem;
                overflow-y: auto;
                flex: 1;
            ">
                ${nfts.length === 0 ? `
                    <div class="empty-state">
                        <p class="empty-state-text">No NFTs found. Mint an NFT first!</p>
                    </div>
                ` : `
                    <div class="nft-gallery-grid" style="
                        display: grid;
                        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
                        gap: 1rem;
                    ">
                        ${nfts.map(nft => renderNFTSelectorCard(nft)).join('')}
                    </div>
                `}
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Add click handlers to NFT cards
    setTimeout(() => {
        const cards = modal.querySelectorAll('.nft-selector-card');
        cards.forEach(card => {
            card.addEventListener('click', () => {
                const nftId = card.getAttribute('data-nft-id');
                const nftTitle = card.getAttribute('data-nft-title');
                selectNFTForPlacement(nftId, nftTitle);
            });
        });
    }, 100);

    // Close on background click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeNFTSelectorModal();
        }
    });
}

/**
 * Load user NFTs for selector (fallback if nftGalleryState not available)
 */
async function loadUserNFTsForSelector() {
    try {
        const authData = localStorage.getItem('oasis_auth');
        if (!authData) return [];

        const auth = JSON.parse(authData);
        const avatarId = auth.avatarId || auth.avatar?.id;
        if (!avatarId) return [];

        const baseUrl = geoNFTInterfaceState.baseUrl || window.location.origin;
        const authToken = auth.token;

        const response = await fetch(`${baseUrl}/api/nft/load-all-nfts-for_avatar/${avatarId}`, {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authToken ? `Bearer ${authToken}` : ''
            }
        });

        if (!response.ok) return [];

        const data = await response.json();
        return data.result || [];
    } catch (error) {
        console.error('Error loading NFTs for selector:', error);
        return [];
    }
}

/**
 * Render NFT card for selector (simplified version)
 */
function renderNFTSelectorCard(nft) {
    const title = nft.title || nft.name || 'Unnamed NFT';
    const imageUrl = nft.imageUrl || nft.image || nft.thumbnailUrl || nft.thumbnail || '';
    const nftId = nft.id || nft.nftId || '';
    const chain = nft.onChainProvider || nft.provider || 'Unknown';
    
    return `
        <div 
            class="nft-gallery-card nft-selector-card" 
            data-nft-id="${escapeHtml(String(nftId))}"
            data-nft-title="${escapeHtml(title)}"
            style="
                cursor: pointer;
                transition: transform 0.2s, box-shadow 0.2s;
            "
            onmouseover="this.style.transform='translateY(-4px)'; this.style.boxShadow='0 8px 24px rgba(0, 0, 0, 0.4)';"
            onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none';"
        >
            <div class="nft-card-image" style="height: 200px;">
                ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />` : ''}
                <div style="display: ${imageUrl ? 'none' : 'flex'}; align-items: center; justify-content: center; height: 100%; color: var(--text-tertiary); font-size: 3rem;">
                    🖼️
                </div>
            </div>
            <div class="nft-card-info" style="padding: 1rem;">
                <div class="nft-card-title" style="font-size: 0.875rem; margin-bottom: 0.25rem;">${escapeHtml(title)}</div>
                <div style="font-size: 0.75rem; color: var(--text-tertiary);">${escapeHtml(chain)}</div>
            </div>
        </div>
    `;
}

/**
 * Select NFT for placement
 */
function selectNFTForPlacement(nftId, nftTitle) {
    const input = document.getElementById('geonft-id-input');
    if (input) {
        input.value = nftId;
        // Trigger input event to validate
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    closeNFTSelectorModal();
    
    // Show notification if available
    if (typeof showNotification === 'function') {
        showNotification({
            title: '✓ NFT Selected',
            message: `"${nftTitle}" has been selected for placement.`,
            type: 'success',
            duration: 3000
        });
    }
}

/**
 * Close NFT Selector Modal
 */
function closeNFTSelectorModal() {
    const modal = document.getElementById('nft-selector-modal');
    if (modal) {
        modal.remove();
    }
}

// Export functions to window
if (typeof window !== 'undefined') {
    window.showGeoNFTPlacementInterface = showGeoNFTPlacementInterface;
    window.showGeoNFTMap = showGeoNFTMap;
    window.showGeoNFTDetail = showGeoNFTDetail;
    window.handleGeoNFTPlacement = handleGeoNFTPlacement;
    window.geocodeAddress = geocodeAddress;
    window.showNFTSelectorModal = showNFTSelectorModal;
    window.closeNFTSelectorModal = closeNFTSelectorModal;
    window.selectNFTForPlacement = selectNFTForPlacement;
    window.closeGeoNFTDetailModal = closeGeoNFTDetailModal;
    window.centerMapOnGeoNFT = centerMapOnGeoNFT;
    window.loadGeoNFTs = loadGeoNFTs;
}

