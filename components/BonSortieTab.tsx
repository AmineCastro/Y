
import React, { useState, useMemo } from 'react';
import { BonEnlevement, BonSortie, User, BonSortieStatus, Need, StockItem, Pepiniere } from '../types';
import Modal from './common/Modal';
import PrinterIcon from './icons/PrinterIcon';

interface BonSortieTabProps {
    currentUser: User;
    bonsEnlevement: BonEnlevement[];
    bonsSortie: BonSortie[];
    onCreateBonSortie: (bonEnlevementId: string, items: { stockItemId: string, quantite: number, provenance?: string }[], observations: string) => void;
    needs: Need[];
    stock: StockItem[];
    pepinieres: Pepiniere[];
}

const BonSortieTab: React.FC<BonSortieTabProps> = ({ currentUser, bonsEnlevement, bonsSortie, onCreateBonSortie, needs, stock, pepinieres }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedBE, setSelectedBE] = useState<BonEnlevement | null>(null);
    const [quantites, setQuantites] = useState<{ [stockItemId: string]: string }>({});
    const [provenances, setProvenances] = useState<{ [stockItemId: string]: string }>({});
    const [observations, setObservations] = useState('');
    const [error, setError] = useState('');
    const [isDownloading, setIsDownloading] = useState(false);

    const bonsEnlevementToProcess = useMemo(() => {
        return bonsEnlevement.filter(be => be.etat !== 'Satisfait');
    }, [bonsEnlevement]);

    const handleOpenModal = (be: BonEnlevement) => {
        setSelectedBE(be);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedBE(null);
        setQuantites({});
        setProvenances({});
        setObservations('');
        setError('');
    };

    const handleQuantityChange = (stockItemId: string, value: string, max: number) => {
        const numValue = value === '' ? 0 : parseInt(value, 10);
        if (!isNaN(numValue) && numValue >= 0) {
             setQuantites(prev => ({ ...prev, [stockItemId]: String(Math.min(numValue, max)) }));
        }
    };

    const handleProvenanceChange = (stockItemId: string, value: string) => {
        setProvenances(prev => ({ ...prev, [stockItemId]: value }));
    };

    const handleSubmit = () => {
        setError('');
        if (!selectedBE) return;

        const itemsToSortie = Object.entries(quantites)
            .map(([stockItemId, quantiteStr]) => ({
                stockItemId,
                quantite: parseInt(quantiteStr, 10) || 0,
                provenance: provenances[stockItemId] || undefined,
            }))
            .filter(item => item.quantite > 0);
        
        const totalQuantiteSaisie = itemsToSortie.reduce((sum, item) => sum + item.quantite, 0);
        const totalRestantSurBE = selectedBE.besoinReelDemande - selectedBE.quantiteSortie;

        if (totalQuantiteSaisie === 0) {
            setError('Veuillez entrer une quantité pour au moins une source.');
            return;
        }

        if (totalQuantiteSaisie > totalRestantSurBE) {
            setError(`La quantité totale (${totalQuantiteSaisie.toLocaleString()}) ne peut pas dépasser la quantité restante sur le bon d'enlèvement (${totalRestantSurBE.toLocaleString()}).`);
            return;
        }

        onCreateBonSortie(selectedBE.id, itemsToSortie, observations);
        handleCloseModal();
    };
    
    const getStatusCellStyle = (status: BonSortieStatus) => {
        switch (status) {
            case BonSortieStatus.CREATED: return 'bg-blue-100 text-blue-800';
            case BonSortieStatus.IN_TRANSIT: return 'bg-yellow-100 text-yellow-800';
            case BonSortieStatus.RECEIVED: return 'bg-green-100 text-green-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };
    
    const handleDownloadPDF = (bonSortie: BonSortie) => {
        const bonEnlevement = bonsEnlevement.find(be => be.id === bonSortie.bonEnlevementId);
        if (!bonEnlevement || isDownloading) return;
        const need = needs.find(n => n.id === bonEnlevement.needId);
        if(!need) return;

        setIsDownloading(true);

        const dranefOrigine = stock.find(s => s.id === bonSortie.items[0]?.stockItemId)?.dranef || 'N/A';
        const pepiniereData = pepinieres.find(p => p.nom === bonSortie.pepiniere);
        const dpanefOrigine = pepiniereData?.province || 'N/A';
        
        const numMarcheFourniture = [...new Set(bonSortie.items.map(i => {
            const stockItem = stock.find(s => s.id === i.stockItemId);
            return stockItem?.numMarcheFourniture;
        }).filter(Boolean))].join(', ');
    
        const essence = [...new Set(bonSortie.items.map(item => item.espece))].join(', ');
        
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(bonSortie.numBonSortie)}&size=80x80`;
        
        const renderRow = (label: string, value: string | number | undefined) => `
            <tr>
                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; width: 45%;">${label}</td>
                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; font-weight: 600;">${value || ''}</td>
            </tr>
        `;
        const renderInputRow = (label: string) => `
            <tr>
                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; width: 45%;">${label}</td>
                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; height: 24px;"></td>
            </tr>
        `;

        const content = `
            <div id="pdf-content" style="font-family: 'Times New Roman', Times, serif; background-color: #ffffff; width: 210mm; min-height: 297mm; padding: 1.5rem; display: flex; flex-direction: column;">
                <header style="text-align: center; margin-bottom: 1rem;">
                    <h1 style="font-size: 24px; font-weight: 700; text-decoration: underline; margin: 0;">Bon de Sortie</h1>
                </header>

                <main style="flex-grow: 1;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
                        <thead>
                            <tr>
                                <th style="width: 50%; padding: 8px; border: 2px solid #000; background-color: #e5e7eb; text-align: center;">Origine-Pépinière</th>
                                <th style="width: 50%; padding: 8px; border: 2px solid #000; background-color: #e5e7eb; text-align: center;">Destination-Périmètre</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style="vertical-align: top;">
                                <td style="padding: 0; border: 1px solid #000;">
                                    <table style="width: 100%; border-collapse: collapse;">
                                        <tbody>
                                            ${renderRow('DRANEF', dranefOrigine)}
                                            ${renderRow('DPANEF', dpanefOrigine)}
                                            ${renderRow('Pépinière', bonSortie.pepiniere)}
                                            ${renderRow('N° du bon de sortie', bonSortie.numBonSortie)}
                                            ${renderRow('Responsable de la pépinière', bonSortie.creePar)}
                                            ${renderRow('N° du marché de fourniture de plants', numMarcheFourniture)}
                                            ${renderRow('N° de bon d\'enlèvement', bonEnlevement.numBonEnlevement)}
                                            ${renderRow('Essence', essence)}
                                            ${renderRow('Nombre de plants', bonSortie.totalQuantiteSortie.toLocaleString())}
                                            ${renderRow('Date d\'enlèvement', new Date(bonSortie.dateSortie).toLocaleDateString())}
                                            ${renderRow('Bénéficiaire', need.titulaireMarchePlantation)}
                                            ${renderRow('Périmètre de destination', need.nomPerimetre)}
                                            ${renderRow('N° du marché de plantation', need.numMarche)}
                                            ${renderRow('Conteneur d\'élevage (sachet/portoir)', need.conteneurElevage)}
                                            ${renderInputRow('Chauffeur')}
                                            ${renderInputRow('Matricule camion')}
                                            ${renderRow('Observations', bonSortie.observationsPepiniere)}
                                        </tbody>
                                    </table>
                                </td>
                                <td style="padding: 0; border: 1px solid #000;">
                                    <table style="width: 100%; border-collapse: collapse;">
                                        <tbody>
                                            ${renderRow('DRANEF', need.dranef)}
                                            ${renderRow('DPANEF', need.dpanef)}
                                            ${renderRow('Périmètre', need.nomPerimetre)}
                                            <tr>
                                                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; width: 45%;">N° du bon de sortie</td>
                                                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; font-weight: 600; text-align: center;">
                                                    <img src="${qrCodeUrl}" alt="QR Code" style="width: 60px; height: 60px; display: block; margin: 0 auto;"/>
                                                    ${bonSortie.numBonSortie}
                                                </td>
                                            </tr>
                                            ${renderRow('N° du marché de plantation', need.numMarche)}
                                            ${renderRow('Essence', need.essence)}
                                            ${renderInputRow('Nombre de plants reçu')}
                                            ${renderInputRow('Nombre de plants conforme')}
                                            ${renderInputRow('Date de livraison')}
                                            ${renderRow('Titulaire du marché', need.titulaireMarchePlantation)}
                                            ${renderInputRow('Observations')}
                                        </tbody>
                                    </table>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </main>
            </div>
        `;
        
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head>
                        <title>Bon de Sortie - ${bonSortie.numBonSortie}</title>
                        <style>
                            @media print {
                                @page { size: A4 portrait; margin: 0; }
                                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                            }
                        </style>
                    </head>
                    <body>
                        ${content}
                        <script>
                            window.onload = function() {
                                setTimeout(function() {
                                    window.print();
                                    window.onafterprint = function() {
                                        window.close();
                                    }
                                }, 500);
                            }
                        </script>
                    </body>
                </html>
            `);
            printWindow.document.close();
        }
        
        setIsDownloading(false);
    };

    return (
        <div className="space-y-8">
            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700 mb-2">1. Bons d'Enlèvement à Traiter</h2>
                <p className="text-sm text-slate-500 mb-4">Liste des bons d'enlèvement validés pour votre pépinière et non encore totalement satisfaits.</p>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th scope="col" className="px-4 py-3">N° Bon Enlèvement</th>
                                <th scope="col" className="px-4 py-3">Périmètre</th>
                                <th scope="col" className="px-4 py-3">Espèce</th>
                                <th scope="col" className="px-4 py-3 text-right">Qté Demandée</th>
                                <th scope="col" className="px-4 py-3 text-right">Qté Déjà Sortie</th>
                                <th scope="col" className="px-4 py-3 text-right">Qté Restante</th>
                                <th scope="col" className="px-4 py-3 text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bonsEnlevementToProcess.map(be => {
                                const need = needs.find(n => n.id === be.needId);
                                const remaining = be.besoinReelDemande - be.quantiteSortie;
                                return (
                                <tr key={be.id} className="bg-white border-b hover:bg-slate-50">
                                    <td className="px-4 py-3 font-mono text-xs">{be.numBonEnlevement}</td>
                                    <td className="px-4 py-3 font-medium text-slate-900">{need?.nomPerimetre || 'N/A'}</td>
                                    <td className="px-4 py-3">{need?.essence || 'N/A'}</td>
                                    <td className="px-4 py-3 text-right font-semibold">{be.besoinReelDemande.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-right text-blue-700">{be.quantiteSortie.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-right font-bold text-emerald-700">{remaining.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-center">
                                        <button onClick={() => handleOpenModal(be)} className="px-3 py-1 text-xs font-medium text-emerald-700 bg-emerald-100 rounded-md hover:bg-emerald-200">
                                            Générer Bon de Sortie
                                        </button>
                                    </td>
                                </tr>
                            )})}
                            {bonsEnlevementToProcess.length === 0 && (
                                <tr><td colSpan={7} className="text-center py-8 text-slate-500">Aucun bon d'enlèvement à traiter.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700 mb-4">2. Historique des Bons de Sortie</h2>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th scope="col" className="px-4 py-3">N° Bon Sortie</th>
                                <th scope="col" className="px-4 py-3">N° Bon Enlèvement</th>
                                <th scope="col" className="px-4 py-3">Espèce(s)</th>
                                <th scope="col" className="px-4 py-3">Date de Sortie</th>
                                <th scope="col" className="px-4 py-3 text-right">Quantité Sortie</th>
                                <th scope="col" className="px-4 py-3">Statut</th>
                                <th scope="col" className="px-4 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bonsSortie.map(bs => {
                                const uniqueEspeces = [...new Set(bs.items.map(item => item.espece))].join(', ');
                                return (
                                <tr key={bs.id} className="bg-white border-b hover:bg-slate-50">
                                    <td className="px-4 py-3 font-mono text-xs">{bs.numBonSortie}</td>
                                    <td className="px-4 py-3 font-mono text-xs">{bonsEnlevement.find(be => be.id === bs.bonEnlevementId)?.numBonEnlevement}</td>
                                    <td className="px-4 py-3">{uniqueEspeces}</td>
                                    <td className="px-4 py-3">{new Date(bs.dateSortie).toLocaleDateString()}</td>
                                    <td className="px-4 py-3 text-right font-semibold">{bs.totalQuantiteSortie.toLocaleString()}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(bs.status)}`}>
                                            {bs.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button onClick={() => handleDownloadPDF(bs)} disabled={isDownloading} className="p-1 rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-wait" title="Imprimer le Bon de Sortie">
                                            <PrinterIcon className="w-5 h-5"/>
                                        </button>
                                    </td>
                                </tr>
                            )})}
                             {bonsSortie.length === 0 && (
                                <tr><td colSpan={7} className="text-center py-8 text-slate-500">Aucun bon de sortie généré.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedBE && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={`Générer Bon de Sortie pour ${selectedBE.numBonEnlevement}`}>
                    <div className="space-y-4">
                        <div className="p-4 bg-slate-50 border rounded-lg grid grid-cols-3 gap-4 text-sm">
                            <div><label className="block font-medium text-slate-500">Qté Demandée</label><p className="font-semibold text-slate-800 text-lg">{selectedBE.besoinReelDemande.toLocaleString()}</p></div>
                            <div><label className="block font-medium text-slate-500">Qté Déjà Sortie</label><p className="font-semibold text-slate-800 text-lg">{selectedBE.quantiteSortie.toLocaleString()}</p></div>
                            <div><label className="block font-medium text-slate-500">Qté Restante</label><p className="font-bold text-emerald-600 text-lg">{(selectedBE.besoinReelDemande - selectedBE.quantiteSortie).toLocaleString()}</p></div>
                        </div>

                        <div className="space-y-3 max-h-64 overflow-y-auto pr-2 border rounded-lg p-3">
                            <h3 className="font-semibold text-slate-700">Sources de plants pour ce bon:</h3>
                             {selectedBE.sources.map(source => {
                                 const stockItem = stock.find(s => s.id === source.stockItemId);
                                 const quantiteDejaSortiePourCeBE = bonsSortie
                                     .filter(bs => bs.bonEnlevementId === selectedBE.id)
                                     .flatMap(bs => bs.items)
                                     .filter(item => item.stockItemId === source.stockItemId)
                                     .reduce((sum, item) => sum + item.quantiteSortie, 0);

                                const quantiteRestantePourCeBESource = source.quantiteAllouee - quantiteDejaSortiePourCeBE;

                                if (quantiteRestantePourCeBESource <= 0) return null;

                                return (
                                    <div key={source.stockItemId} className="p-3 bg-white border rounded-md space-y-2">
                                        <div className="text-xs font-mono text-slate-500">{stockItem?.stockId}</div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs font-medium text-slate-600">Espèce</label>
                                                <p className="font-semibold text-sm">{stockItem?.espece}</p>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-slate-600">Qté dispo. sur source</label>
                                                <p className="font-semibold text-sm text-emerald-700">{quantiteRestantePourCeBESource.toLocaleString()}</p>
                                            </div>
                                            <div>
                                                <label htmlFor={`quantite-${source.stockItemId}`} className="block text-xs font-medium text-slate-700">Quantité à sortir *</label>
                                                <input
                                                    id={`quantite-${source.stockItemId}`} type="number"
                                                    value={quantites[source.stockItemId] || ''}
                                                    onChange={e => handleQuantityChange(source.stockItemId, e.target.value, quantiteRestantePourCeBESource)}
                                                    min="0" max={quantiteRestantePourCeBESource}
                                                    className="mt-1 block w-full border-slate-300 rounded-md shadow-sm h-9 px-2"
                                                />
                                            </div>
                                            <div>
                                                <label htmlFor={`provenance-${source.stockItemId}`} className="block text-xs font-medium text-slate-700">Provenance (facultatif)</label>
                                                <input
                                                    id={`provenance-${source.stockItemId}`} type="text"
                                                    value={provenances[source.stockItemId] || ''}
                                                    onChange={e => handleProvenanceChange(source.stockItemId, e.target.value)}
                                                    placeholder="Ex: Parcelle A, Ligne 5"
                                                    className="mt-1 block w-full border-slate-300 rounded-md shadow-sm h-9 px-2"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )
                             })}
                        </div>

                        <div>
                            <label htmlFor="observations" className="block text-sm font-medium text-slate-700">Observations</label>
                            <textarea id="observations" value={observations} onChange={e => setObservations(e.target.value)} rows={2} className="mt-1 block w-full border-slate-300 rounded-md shadow-sm" />
                        </div>
                        {error && <p className="text-sm text-red-600">{error}</p>}
                    </div>
                    <div className="flex justify-end pt-6 space-x-2">
                        <button onClick={handleCloseModal} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                        <button onClick={handleSubmit} className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Générer le Bon</button>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default BonSortieTab;
