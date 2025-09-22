import React, { useMemo, useState, useEffect } from 'react';
import { Need, StockItem, Reservation, User, Pepiniere } from '../types';
import Modal from './common/Modal';

interface AllocationTabProps {
    needs: Need[];
    stock: StockItem[];
    reservations: Reservation[];
    onManualReserve: (allocations: { [stockItemId: string]: number }, need: Need) => void;
    onCancelReservation: (reservationId: string) => void;
    onCreateBonEnlevement: (reservationId: string, besoinReelDemande: number) => void;
    currentUser: User;
    pepinieres: Pepiniere[];
}

const calculateDistance = (p1: { x: number, y: number }, p2: { latitude: number | null, longitude: number | null } | undefined) => {
    if (!p2 || p2.latitude === null || p2.longitude === null) return null;
    const dx = (p1.x - p2.latitude) * 111; // Approx km per degree
    const dy = (p1.y - p2.longitude) * 111;
    return Math.round(Math.sqrt(dx * dx + dy * dy));
};

const AllocationTab: React.FC<AllocationTabProps> = ({ needs, stock, reservations, onManualReserve, onCancelReservation, onCreateBonEnlevement, currentUser, pepinieres }) => {
    // --- STATE MANAGEMENT ---
    const [especeStockFilter, setEspeceStockFilter] = useState<string>('all');
    const [selectedNeedId, setSelectedNeedId] = useState<string | null>(null);
    const [selectedReservations, setSelectedReservations] = useState<Set<string>>(new Set());

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalStockItem, setModalStockItem] = useState<StockItem | null>(null);
    const [showManualInput, setShowManualInput] = useState(false);
    const [manualQuantity, setManualQuantity] = useState('');

    const selectedNeed = useMemo(() => needs.find(n => n.id === selectedNeedId), [needs, selectedNeedId]);
    
    // Auto-filter stock species based on selected need
    useEffect(() => {
        if (selectedNeed) {
            setEspeceStockFilter(selectedNeed.essence);
        } else {
            setEspeceStockFilter('all');
        }
    }, [selectedNeed]);


    // --- DATA DERIVATION & FILTERING ---
    const eligibleNeeds = useMemo(() => {
        // Keep all eligible needs, even if 'Totalement affecté', to show their final status.
        return needs.filter(n => n.osRbch && n.etatMarche === 'Attribué');
    }, [needs]);
    
    const stockGroupedByNursery = useMemo(() => {
        const filteredStock = stock.filter(s => 
            (especeStockFilter === 'all' || s.espece === especeStockFilter) && 
            (s.quantite - s.quantiteReservee) > 0
        );

        const groupedByNursery: { [key: string]: { distance: number | null; markets: { [key: string]: StockItem[] } } } = {};

        filteredStock.forEach(item => {
            if (!groupedByNursery[item.pepiniere]) {
                const pepiniereData = pepinieres.find(p => p.nom === item.pepiniere);
                groupedByNursery[item.pepiniere] = {
                    distance: selectedNeed ? calculateDistance({ x: selectedNeed.x, y: selectedNeed.y }, pepiniereData) : null,
                    markets: {}
                };
            }
            const market = item.numMarcheFourniture || 'N/A';
            if (!groupedByNursery[item.pepiniere].markets[market]) {
                groupedByNursery[item.pepiniere].markets[market] = [];
            }
            groupedByNursery[item.pepiniere].markets[market].push(item);
        });

        Object.values(groupedByNursery).forEach(nursery => {
            Object.values(nursery.markets).forEach(items => {
                items.sort((a,b) => a.anneeLivraison - b.anneeLivraison);
            });
        });

        // FIX: Explicitly typing sort parameters to resolve error from failed type inference on Object.entries value.
        return Object.entries(groupedByNursery).sort(([,a]: [string, any], [,b]: [string, any]) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    }, [stock, especeStockFilter, pepinieres, selectedNeed]);
    
    const formatMarketName = (market: string) => {
        if (!market || typeof market !== 'string') return 'N/A';
        const parts = market.split('/');
        if (parts.length >= 3) {
            const number = parts[0].trim();
            const year = parts[2].trim().slice(-2);
            return `${number}/${year}`;
        }
        return market; // Fallback for unexpected formats
    };

    const dashboardReservations = useMemo(() => reservations.filter(r => r.etat === 'Réservé'), [reservations]);

    // --- HANDLERS ---
    const handleOpenModal = (stockItem: StockItem) => {
        if (!selectedNeed) {
            alert("Veuillez d'abord sélectionner un besoin dans la section 2.");
            return;
        }
        if (selectedNeed.allocationStatus === 'Totalement affecté') {
            alert("Ce besoin est déjà totalement satisfait.");
            return;
        }
        setModalStockItem(stockItem);
        setIsModalOpen(true);
        setShowManualInput(false);
        setManualQuantity('');
    };

    const handleCloseModal = () => setIsModalOpen(false);

    const handleDirectAffect = () => {
        if (!selectedNeed || !modalStockItem) return;
        const remainingNeed = selectedNeed.nbrePlants - selectedNeed.allocatedQuantity;
        const availableStock = modalStockItem.quantite - modalStockItem.quantiteReservee;
        const quantityToAllocate = Math.min(remainingNeed, availableStock);
        
        onManualReserve({ [modalStockItem.id]: quantityToAllocate }, selectedNeed);
        handleCloseModal();
    };
    
    const handleManualAffect = () => {
        if (!selectedNeed || !modalStockItem) return;
        const quantity = parseInt(manualQuantity, 10);
        if (isNaN(quantity) || quantity <= 0) return;

        const remainingNeed = selectedNeed.nbrePlants - selectedNeed.allocatedQuantity;
        const availableStock = modalStockItem.quantite - modalStockItem.quantiteReservee;
        
        if (quantity > remainingNeed || quantity > availableStock) {
            alert("La quantité saisie est supérieure au besoin ou au stock disponible.");
            return;
        }
        onManualReserve({ [modalStockItem.id]: quantity }, selectedNeed);
        handleCloseModal();
    };

    const handleSelectReservation = (resId: string) => {
        setSelectedReservations(prev => {
            const newSet = new Set(prev);
            if (newSet.has(resId)) {
                newSet.delete(resId);
            } else {
                newSet.add(resId);
            }
            return newSet;
        });
    };

    const handleSubmitForValidation = () => {
        if (selectedReservations.size === 0) return;
        selectedReservations.forEach(resId => {
            const reservation = reservations.find(r => r.id === resId);
            if (reservation) {
                onCreateBonEnlevement(resId, reservation.totalReserve);
            }
        });
        setSelectedReservations(new Set());
    };
    
    const getSatisfactionStatusInfo = (status: Need['allocationStatus']) => {
        switch (status) {
            case 'Totalement affecté':
                return { text: 'Satisfait', className: 'bg-emerald-100 text-emerald-800' };
            case 'Partiellement affecté':
                return { text: 'Partiellement satisfait', className: 'bg-yellow-100 text-yellow-800' };
            case 'Non affecté':
            default:
                return { text: 'Non satisfait', className: 'bg-slate-100 text-slate-800' };
        }
    };
    
    return (
        <div className="space-y-6">
            {/* 1. Stock Disponible */}
            <div className="bg-white p-6 rounded-lg shadow-lg">
                <div className="flex items-start mb-4">
                    <h3 className="text-xl font-bold text-slate-700 mr-4">1. Stock Disponible</h3>
                    <div className="flex items-center space-x-2">
                         <label className="text-sm font-medium text-slate-700">Espèce:</label>
                        <div className="bg-slate-200 text-slate-800 font-semibold px-3 py-1 rounded-md text-sm min-w-[120px] text-center">
                            {especeStockFilter === 'all' ? '...' : especeStockFilter}
                        </div>
                    </div>
                    <p className="text-xs text-slate-500 ml-4 max-w-sm">En sélectionnant le(s) périmètre(s), les lots de stock de l'espèce concernée s'affichent dans la partie supérieure de l'écran. Ils sont présentés par pépinière, numéro de marché, type de stock et année de livraison.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[50vh] overflow-y-auto p-2 bg-slate-50 rounded-md">
                    {stockGroupedByNursery.map(([nurseryName, data]) => (
                        <div key={nurseryName} className="bg-white border rounded-lg shadow-sm flex flex-col">
                            <div className="p-3 bg-slate-700 text-white rounded-t-md">
                                <h4 className="font-bold text-lg">{nurseryName}</h4>
                            </div>
                            {data.distance !== null && (
                                <div className="p-1 bg-yellow-400 text-center">
                                    <span className="text-xs font-bold text-slate-800">Distance : {data.distance} km</span>
                                </div>
                            )}
                            <div className="p-3 space-y-2 flex-grow bg-slate-200 rounded-b-md">
                                <div className="flex flex-wrap gap-2 justify-center">
                                     {Object.keys(data.markets).map(market => (
                                        <div key={market} title={market} className="px-2 py-1 text-xs font-mono bg-slate-600 text-white rounded-md shadow-sm cursor-default">
                                            {formatMarketName(market)}
                                        </div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-2 gap-2 pt-2">
                                    {Object.values(data.markets).flat().map((item: StockItem) => {
                                        const available = item.quantite - item.quantiteReservee;
                                        return (
                                        <button key={item.id} onClick={() => handleOpenModal(item)} disabled={!selectedNeed || selectedNeed.allocationStatus === 'Totalement affecté'} className="p-2 border rounded-md text-center bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 transition-colors shadow-sm">
                                            <p className="font-semibold text-sm text-slate-600">A.L. {item.anneeLivraison}</p>
                                            <p className="text-lg font-bold text-slate-900">{available.toLocaleString()}</p>
                                            <p className="text-xs text-slate-500">plants</p>
                                        </button>
                                    )})}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* 2. Sélectionner les Besoins & Réserver */}
            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h3 className="text-xl font-bold text-slate-700 mb-4">2. Sélectionner les Besoins & Réserver</h3>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100"><tr>
                            <th className="px-2 py-3 w-10"></th>
                            <th className="px-2 py-3">N° de marché</th>
                            <th className="px-2 py-3">PÉRIMÈTRE</th>
                            <th className="px-2 py-3">ESPÈCE</th>
                            <th className="px-2 py-3 text-right">Besoin en plants</th>
                            <th className="px-2 py-3 text-right">Superficie</th>
                            <th className="px-2 py-3">Etat de satisfaction</th>
                        </tr></thead>
                        <tbody>
                            {eligibleNeeds.map(need => {
                                const statusInfo = getSatisfactionStatusInfo(need.allocationStatus);
                                return (
                                    <tr key={need.id} className={`hover:bg-emerald-50 ${selectedNeedId === need.id ? 'bg-emerald-100' : 'bg-white'}`}>
                                        <td className="px-2 py-2 text-center align-middle">
                                            <input type="checkbox" checked={selectedNeedId === need.id} onChange={() => setSelectedNeedId(need.id)} className="form-checkbox h-5 w-5 text-emerald-600 rounded-sm border-slate-300 focus:ring-emerald-500" />
                                        </td>
                                        <td className="px-2 py-2 align-middle">{need.numMarche}</td>
                                        <td className="px-2 py-2 font-medium align-middle">{need.nomPerimetre}</td>
                                        <td className="px-2 py-2 align-middle">{need.essence}</td>
                                        <td className="px-2 py-2 text-right font-semibold align-middle">{(need.nbrePlants - need.allocatedQuantity).toLocaleString()}</td>
                                        <td className="px-2 py-2 text-right align-middle">{need.superficie.toLocaleString()} ha</td>
                                        <td className="px-2 py-2 align-middle">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.className}`}>
                                                {statusInfo.text}
                                            </span>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* 3. Tableau de bord */}
            <div className="bg-white p-6 rounded-lg shadow-lg">
                 <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-slate-700">3. Tableau de bord</h3>
                     <div className="flex items-center space-x-4">
                        <div className="text-right">
                            <button onClick={handleSubmitForValidation} disabled={selectedReservations.size === 0} className="px-4 py-2 bg-emerald-600 text-white rounded-md text-sm font-semibold hover:bg-emerald-700 disabled:bg-slate-400">
                                Soumettre pour Validation
                            </button>
                            <p className="text-xs text-slate-500 mt-1">DPANEF/SGF</p>
                        </div>
                        <div className="text-right">
                             <button disabled className="px-4 py-2 bg-emerald-500 text-white rounded-md text-sm font-semibold disabled:bg-slate-400">
                                Valider
                            </button>
                             <p className="text-xs text-slate-500 mt-1">SGF/DRANEF</p>
                        </div>
                    </div>
                 </div>
                 <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100"><tr>
                            <th className="px-2 py-3 w-10"><input type="checkbox" onChange={e => {
                                if (e.target.checked) {
                                    setSelectedReservations(new Set(dashboardReservations.map(r => r.id)));
                                } else {
                                    setSelectedReservations(new Set());
                                }
                            }}/></th>
                             <th className="px-2 py-3">DPANEF</th>
                            <th className="px-2 py-3">N° de marché de plantation</th>
                            <th className="px-2 py-3">Périmètre</th>
                            <th className="px-2 py-3">Espèce (s)</th>
                            <th className="px-2 py-3 text-right">Besoin en plants</th>
                            <th className="px-2 py-3 text-right">Superficie</th>
                            <th className="px-2 py-3">Pépinière d'enlèvement</th>
                            <th className="px-2 py-3">N° de marché de fourniture</th>
                            <th className="px-2 py-3">Identifiant du stock affecté</th>
                            <th className="px-2 py-3">Etat de satisfaction</th>
                            <th className="px-2 py-3">Statut</th>
                        </tr></thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                           {dashboardReservations.map(res => {
                               const need = needs.find(n => n.id === res.needId);
                               const firstSource = res.sources[0];
                               const stockItem = stock.find(s => s.id === firstSource?.stockItemId);
                               const etatSatisfaction = need?.allocationStatus === 'Totalement affecté' ? 'Satisfait' : 'Non satisfait';
                               const statut = res.etat === 'Réservé' ? 'En cours de validation' : res.etat;
                               
                               return (
                                <tr key={res.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-2 py-2"><input type="checkbox" checked={selectedReservations.has(res.id)} onChange={() => handleSelectReservation(res.id)} /></td>
                                    <td className="px-2 py-2">{res.dpanef}</td>
                                    <td className="px-2 py-2">{res.numMarche}</td>
                                    <td className="px-2 py-2 font-medium">{res.nomPerimetre}</td>
                                    <td className="px-2 py-2">{res.espece}</td>
                                    <td className="px-2 py-2 text-right font-semibold">{res.totalReserve.toLocaleString()}</td>
                                    <td className="px-2 py-2 text-right">{need?.superficie.toLocaleString()} ha</td>
                                    <td className="px-2 py-2">{stockItem?.pepiniere}{res.sources.length > 1 ? ` (+${res.sources.length-1})` : ''}</td>
                                    <td className="px-2 py-2 font-mono text-xs">{stockItem?.numMarcheFourniture}</td>
                                    <td className="px-2 py-2 font-mono text-xs">{stockItem?.stockId}</td>
                                    <td className="px-2 py-2">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${etatSatisfaction === 'Satisfait' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'}`}>{etatSatisfaction}</span>
                                    </td>
                                    <td className="px-2 py-2">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800`}>{statut}</span>
                                    </td>
                                </tr>
                           )})}
                        </tbody>
                    </table>
                 </div>
            </div>

            {/* Modal */}
            {selectedNeed && modalStockItem && (
                 <Modal isOpen={isModalOpen} onClose={handleCloseModal} title="Affecter le stock">
                    <div className="space-y-4">
                        <div className="p-4 border rounded-lg bg-slate-50 space-y-2 text-sm">
                            <p><strong>Pépinière:</strong> {modalStockItem.pepiniere}</p>
                            <p><strong>Marché:</strong> {modalStockItem.numMarcheFourniture}</p>
                            <p><strong>Année de livraison:</strong> {modalStockItem.anneeLivraison}</p>
                            <p><strong>Quantité disponible:</strong> <span className="font-bold text-emerald-700">{(modalStockItem.quantite - modalStockItem.quantiteReservee).toLocaleString()} plants</span></p>
                            <hr className="my-2"/>
                            <p><strong>Périmètre Cible:</strong> {selectedNeed.nomPerimetre}</p>
                            <p><strong>Besoin Restant:</strong> <span className="font-bold text-red-700">{(selectedNeed.nbrePlants - selectedNeed.allocatedQuantity).toLocaleString()} plants</span></p>
                        </div>
                        <div className="pt-4">
                            {!showManualInput ? (
                                <>
                                    <p className="text-center font-medium mb-3">Veuillez choisir une option d'affectation :</p>
                                    <div className="flex justify-center space-x-2">
                                        <button onClick={handleCloseModal} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                                        <button onClick={() => setShowManualInput(true)} className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600">Saisir le nombre</button>
                                        <button onClick={handleDirectAffect} className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Affecter directement</button>
                                    </div>
                                </>
                            ) : (
                                <div className="space-y-3">
                                    <label htmlFor="manual-qty" className="block text-sm font-medium text-slate-700">Quantité à affecter</label>
                                    <input 
                                        type="number" 
                                        id="manual-qty" 
                                        value={manualQuantity}
                                        onChange={e => setManualQuantity(e.target.value)}
                                        className="w-full border-slate-300 rounded-md"
                                        placeholder="Saisir la quantité"
                                    />
                                    <div className="flex justify-center space-x-2">
                                         <button onClick={() => setShowManualInput(false)} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Retour</button>
                                        <button onClick={handleManualAffect} className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Confirmer l'affectation</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default AllocationTab;