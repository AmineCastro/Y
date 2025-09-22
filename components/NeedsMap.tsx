import React, { useRef, useEffect } from 'react';
import { Need } from '../types';

// Declare L from Leaflet, which is loaded via CDN in index.html
declare var L: any;

const NeedsMap: React.FC<{ needs: Need[] }> = ({ needs }) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<any>(null); // To hold the Leaflet map instance
    const markersLayerRef = useRef<any>(null); // To hold the layer group for markers

    // Map initialization effect
    useEffect(() => {
        if (mapContainerRef.current && !mapRef.current) { // Initialize map only once
            mapRef.current = L.map(mapContainerRef.current, {
                center: [31.7917, -7.0926], // Center of Morocco
                zoom: 6,
            });

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(mapRef.current);

            // Initialize the layer group for markers
            markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
        }
    }, []); // Empty dependency array ensures this runs only once

    // Effect to update markers when needs change
    useEffect(() => {
        if (!mapRef.current || !markersLayerRef.current) return;

        // Clear existing markers from the layer
        markersLayerRef.current.clearLayers();

        const validNeeds = needs.filter(n => n.x != null && n.y != null);

        if (validNeeds.length === 0) return;

        // Add new markers
        validNeeds.forEach(need => {
            // Leaflet uses [latitude, longitude], which corresponds to our [x, y]
            const marker = L.marker([need.x, need.y]);
            const popupContent = `
                <div style="font-family: sans-serif; font-size: 14px; line-height: 1.5;">
                    <b style="font-size: 16px; color: #166534;">${need.nomPerimetre}</b><br>
                    <b>Projet:</b> ${need.projet}<br>
                    <b>Espèce:</b> ${need.essence}<br>
                    <b>Besoin:</b> ${need.nbrePlants.toLocaleString()} plants<br>
                    <b>Statut:</b> ${need.etatMarche}
                </div>
            `;
            marker.bindPopup(popupContent);
            markersLayerRef.current.addLayer(marker);
        });

        // Fit map to bounds of all markers
        const bounds = markersLayerRef.current.getBounds();
        if (bounds.isValid()) {
            mapRef.current.fitBounds(bounds, { padding: [50, 50] });
        }

    }, [needs]); // Re-run when needs prop changes

    return (
        <div ref={mapContainerRef} className="w-full h-[70vh] rounded-lg shadow-inner bg-slate-100" id="needs-map"></div>
    );
};

export default NeedsMap;
