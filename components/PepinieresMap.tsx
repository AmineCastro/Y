
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Pepiniere, StockItem } from '../types';

// Declare L from Leaflet, which is loaded via CDN in index.html
declare var L: any;

const PepinieresMap: React.FC<{ pepinieres: Pepiniere[], stock: StockItem[] }> = ({ pepinieres, stock }) => {
    // State for side panel
    const [selectedDranef, setSelectedDranef] = useState('all');
    const [selectedPepiniereId, setSelectedPepiniereId] = useState<string | null>(null);

    // Refs for map instance and container
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<any>(null); // To hold the Leaflet map instance
    const markersRef = useRef<{ [key: string]: any }>({}); // To hold marker instances

    // Data processing
    const dranefOptions = useMemo(() => ['all', ...Array.from(new Set(pepinieres.map(p => p.dranef)))].sort(), [pepinieres]);

    const stockByPepiniere = useMemo(() => {
        const aggregator: { [key: string]: number } = {};
        stock.forEach(item => {
            aggregator[item.pepiniere] = (aggregator[item.pepiniere] || 0) + item.quantiteInitiale;
        });
        return aggregator;
    }, [stock]);

    const filteredPepinieres = useMemo(() => {
        return pepinieres.filter(p => selectedDranef === 'all' || p.dranef === selectedDranef).sort((a,b) => a.nom.localeCompare(b.nom));
    }, [pepinieres, selectedDranef]);

    // Map initialization effect
    useEffect(() => {
        if (mapContainerRef.current && !mapRef.current) { // Initialize map only once
            mapRef.current = L.map(mapContainerRef.current, {
                center: [31.7917, -7.0926], // Center of Morocco
                zoom: 6,
            });

            const streetMap = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            });

            const satelliteMap = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
            });

            // Set default layer
            streetMap.addTo(mapRef.current);

            const baseMaps = {
                "Plan": streetMap,
                "Satellite": satelliteMap
            };

            L.control.layers(baseMaps).addTo(mapRef.current);
        }
    }, []); // Empty dependency array ensures this runs only once

    // Effect to update markers when filtered pepinieres change
    useEffect(() => {
        if (!mapRef.current) return;

        // Clear existing markers
        // FIX: Explicitly type 'marker' as 'any' to resolve issues with calling methods on values from Object.values where type inference is failing.
        Object.values(markersRef.current).forEach((marker: any) => marker.remove());
        markersRef.current = {};

        // Add new markers
        filteredPepinieres.forEach(p => {
            if (p.latitude != null && p.longitude != null) {
                const stockCount = stockByPepiniere[p.nom] || 0;
                const marker = L.marker([p.latitude, p.longitude]).addTo(mapRef.current);
                marker.bindPopup(`<b>${p.nom}</b><br>${p.province}<br>Stock: ${stockCount.toLocaleString()}`);
                marker.on('click', () => {
                    setSelectedPepiniereId(p.id);
                });
                markersRef.current[p.id] = marker;
            }
        });
    }, [filteredPepinieres, stockByPepiniere]); // Re-run when filter changes

    // Effect to pan map and open popup when a pepiniere is selected from the list
    useEffect(() => {
        if (selectedPepiniereId && mapRef.current) {
            const pepiniere = pepinieres.find(p => p.id === selectedPepiniereId);
            const marker = markersRef.current[selectedPepiniereId];
            if (pepiniere && pepiniere.latitude != null && pepiniere.longitude != null && marker) {
                mapRef.current.flyTo([pepiniere.latitude, pepiniere.longitude], 10);
                marker.openPopup();
            }
        }
    }, [selectedPepiniereId, pepinieres]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
                <h3 className="font-semibold text-slate-700 mb-2">Liste des Pépinières</h3>
                <select value={selectedDranef} onChange={e => setSelectedDranef(e.target.value)} className="w-full mb-4 border-slate-300 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500">
                    {dranefOptions.map(d => <option key={d} value={d}>{d === 'all' ? 'Toutes les DRANEF' : d}</option>)}
                </select>
                <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
                    {filteredPepinieres.map(p => (
                        <div key={p.id} onClick={() => setSelectedPepiniereId(p.id)} className={`p-3 rounded-md cursor-pointer border transition-all duration-200 ${selectedPepiniereId === p.id ? 'bg-emerald-50 border-emerald-400 shadow' : 'bg-white hover:bg-slate-50 hover:border-slate-300'}`}>
                            <p className="font-bold text-slate-800">{p.nom}</p>
                            <p className="text-sm text-slate-500">{p.province}</p>
                            <p className="text-sm mt-1">Stock initial total: <span className="font-semibold text-emerald-700">{stockByPepiniere[p.nom]?.toLocaleString() || 0}</span></p>
                        </div>
                    ))}
                </div>
            </div>
            {/* Map Container */}
            <div className="md:col-span-2 bg-slate-100 rounded-lg relative h-[70vh] shadow-inner">
                <div ref={mapContainerRef} className="w-full h-full rounded-lg" id="map"></div>
            </div>
        </div>
    );
};

export default PepinieresMap;
