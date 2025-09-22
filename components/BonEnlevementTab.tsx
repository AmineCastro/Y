
import React, { useState, useMemo } from 'react';
import { Reservation, Need, StockItem, User, BonEnlevement, BonEnlevementStatus, BonEnlevementEtat } from '../types';
import Modal from './common/Modal';
import CheckCircleIcon from './icons/CheckCircleIcon';
import XCircleIcon from './icons/XCircleIcon';
import PrinterIcon from './icons/PrinterIcon';
import AlertTriangleIcon from './icons/AlertTriangleIcon';

interface BonEnlevementTabProps {
    currentUser: User;
    reservations: Reservation[];
    needs: Need[];
    stock: StockItem[];
    bonsEnlevement: BonEnlevement[];
    onCreateBonEnlevement: (reservationId: string, besoinReelDemande: number) => void;
    onValidateBonEnlevement: (bonId: string) => void;
    onRejectBonEnlevement: (bonId: string) => void;
}

const BonEnlevementTab: React.FC<BonEnlevementTabProps> = ({ currentUser, reservations, needs, stock, bonsEnlevement, onCreateBonEnlevement, onValidateBonEnlevement, onRejectBonEnlevement }) => {
    
    const [creationModalOpen, setCreationModalOpen] = useState(false);
    const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
    const [besoinReel, setBesoinReel] = useState('');
    const [isDownloading, setIsDownloading] = useState(false);

    const eligibleReservations = useMemo(() => {
        return reservations.filter(res => {
            const need = needs.find(n => n.id === res.needId);
            return res.etat === 'Réservé' && !res.bonEnlevementId && need?.osPsol && need?.osRbch;
        });
    }, [reservations, needs]);

    const handleOpenCreationModal = (reservation: Reservation) => {
        setSelectedReservation(reservation);
        setBesoinReel(String(reservation.totalReserve));
        setCreationModalOpen(true);
    };

    const handleCloseCreationModal = () => {
        setCreationModalOpen(false);
        setSelectedReservation(null);
        setBesoinReel('');
    };
    
    const handleCreateBon = () => {
        if (selectedReservation && besoinReel && parseInt(besoinReel) > 0) {
            onCreateBonEnlevement(selectedReservation.id, parseInt(besoinReel));
            handleCloseCreationModal();
        }
    };

    const getStatusCellStyle = (status: BonEnlevementStatus) => {
        switch (status) {
            case BonEnlevementStatus.VALIDATED: return 'bg-green-100 text-green-800';
            case BonEnlevementStatus.PENDING_VALIDATION: return 'bg-yellow-100 text-yellow-800';
            case BonEnlevementStatus.REJECTED: return 'bg-red-100 text-red-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };

    const getEtatCellStyle = (etat: BonEnlevementEtat) => {
        switch (etat) {
            case BonEnlevementEtat.SATISFIED: return 'bg-green-100 text-green-800';
            case BonEnlevementEtat.PARTIALLY_SATISFIED: return 'bg-blue-100 text-blue-800';
            case BonEnlevementEtat.NOT_SATISFIED: return 'bg-slate-100 text-slate-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };

    const isBlockedForTooLong = (bon: BonEnlevement) => {
        if (!bon.dateValidation || bon.etat !== BonEnlevementEtat.NOT_SATISFIED) return false;
        const twoMonthsInMillis = 2 * 30 * 24 * 60 * 60 * 1000;
        return new Date().getTime() - new Date(bon.dateValidation).getTime() > twoMonthsInMillis;
    };

    const handleDownloadPDF = (bon: BonEnlevement) => {
        const need = needs.find(n => n.id === bon.needId);
        if (!need || isDownloading) return;
        
        setIsDownloading(true);

        const sourceDranefs = [...new Set(bon.sources.map(source => {
            const stockItem = stock.find(s => s.id === source.stockItemId);
            return stockItem?.dranef;
        }).filter(Boolean))].join(', ');

        const content = `
                <div style="font-family: 'Times New Roman', Times, serif; max-width: 896px; margin-left: auto; margin-right: auto; background-color: #ffffff; display: flex; flex-direction: column; width: 210mm; min-height: 297mm; padding: 2rem;">
                    <!-- Header -->
                    <header>
                        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                            <div style="font-size: 14px; width: 25%;">
                                <p style="font-weight: 700;">N°: ${bon.numBonEnlevement}</p>
                            </div>
                            <div style="text-align: center; width: 50%; margin-top: -16px;">
                                <img src="https://i.imgur.com/GCIk21s.png" alt="Logo ANEF" style="height: 112px; margin-left: auto; margin-right: auto;"/>
                                <p style="font-size: 14px;">الوكالة الوطنية للمياه والغابات</p>
                                <p style="font-size: 12px; font-weight: 700;">AGENCE NATIONALE DES EAUX ET FORETS</p>
                            </div>
                            <div style="font-size: 14px; width: 25%; text-align: right;">
                                <p>Rabat, le ${new Date(bon.dateValidation || bon.dateCreation).toLocaleDateString()}</p>
                            </div>
                        </div>
                        <div style="position: relative; margin-top: 8px;">
                            <hr style="border-top-width: 2px; border-color: #d1d5db;"/>
                            <hr style="border-top-width: 4px; border-color: #006A4E; width: 30%; position: absolute; right: 0; top: -2px;"/>
                        </div>
                    </header>

                    <!-- Main Content -->
                    <main style="flex-grow: 1; padding-top: 40px;">
                        <div style="text-align: center; margin-bottom: 32px;">
                            <h1 style="font-size: 30px; line-height: 36px; font-weight: 700; color: #1f2937; text-decoration-line: underline;">Bon d'Enlèvement</h1>
                        </div>
                        
                        <div style="margin-bottom: 32px;">
                            <h2 style="font-size: 20px; line-height: 28px; font-weight: 700; background-color: #f3f4f6; padding: 12px; border-top-left-radius: 8px; border-top-right-radius: 8px; color: #374151; border: 1px solid #e5e7eb;">Origine-pépinière</h2>
                            <div style="border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; padding: 16px; font-family: 'Times New Roman', Times, serif;">
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>DRANEF</span><strong style="text-align: right; font-weight: 600;">${sourceDranefs || 'N/A'}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>N° du bon d’enlèvement</span><strong style="text-align: right; font-weight: 600;">${bon.numBonEnlevement}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>Pépinière d’enlèvement</span><strong style="text-align: right; font-weight: 600;">${bon.sources.map(s => s.pepiniere).join(', ')}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>N° de marché de fourniture de plants</span><strong style="text-align: right; font-weight: 600;">${bon.sources.map(s => s.numMarcheFourniture).join(', ')}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>Date d’enlèvement</span><strong style="text-align: right; font-weight: 600;">${bon.dateEnlevement ? new Date(bon.dateEnlevement).toLocaleDateString() : '____ / ____ / ______'}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem;"><span>Observations</span><strong style="text-align: right; font-weight: 600;">${bon.observations || 'N/A'}</strong></div>
                            </div>
                        </div>

                        <div style="margin-bottom: 48px;">
                            <h2 style="font-size: 20px; line-height: 28px; font-weight: 700; background-color: #f3f4f6; padding: 12px; border-top-left-radius: 8px; border-top-right-radius: 8px; color: #374151; border: 1px solid #e5e7eb;">Destination-périmètre</h2>
                            <div style="border-left: 1px solid #e5e7eb; border-right: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb; padding: 16px; font-family: 'Times New Roman', Times, serif;">
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>DRANEF de destination</span><strong style="text-align: right; font-weight: 600;">${need.dranef}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>Périmètre de destination</span><strong style="text-align: right; font-weight: 600;">${need.nomPerimetre}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>N° de marché de plantation</span><strong style="text-align: right; font-weight: 600;">${need.numMarche}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>Titulaire du marché de plantation</span><strong style="text-align: right; font-weight: 600;">${need.titulaireMarchePlantation}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>Espèce (s)</span><strong style="text-align: right; font-weight: 600;">${need.essence}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>Nombre de plants (par espèce)</span><strong style="text-align: right; font-weight: 600;">${bon.besoinReelDemande.toLocaleString()}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;"><span>Conteneur d'élevage (sachet/portoir)</span><strong style="text-align: right; font-weight: 600;">${need.conteneurElevage}</strong></div>
                                <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 0.5rem; padding-bottom: 0.5rem;"><span>Identifiant du stock</span><strong style="text-align: right; font-weight: 600;">${bon.sources.map(s => s.stockId).join(', ')}</strong></div>
                            </div>
                        </div>
                        
                        <div style="padding-top: 96px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 64px; text-align: center; font-size: 14px; color: #4b5567;">
                            <div>
                                <div style="border-top: 2px dashed #9ca3af; padding-top: 8px;">Signature (DRANEF Origine)</div>
                            </div>
                            <div>
                                <div style="border-top: 2px dashed #9ca3af; padding-top: 8px;">Signature (DRANEF Destination)</div>
                            </div>
                        </div>
                    </main>

                    <!-- Footer -->
                    <footer style="font-size: 12px; margin-top: auto;">
                        <div style="position: relative; margin-bottom: 8px;">
                            <hr style="border-top-width: 4px; border-color: #006A4E;"/>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: center;">
                            <div style="text-align: left;">
                                <p style="font-weight: 700; margin-bottom: 4px;">www.eauxetforets.gov.ma</p>
                                <div style="display: flex;">
                                    <div style="margin-right: 16px;">
                                        <p>+212 5 37 76 00 38</p>
                                        <p>+212 5 37 66 06 52</p>
                                    </div>
                                    <div>
                                        <p>+212 5 37 76 53 78</p>
                                        <p>+212 5 37 76 00 41</p>
                                    </div>
                                </div>
                            </div>
                            <div style="text-align: center;">
                                <p>+212 5 37 76 84 96</p>
                                <p>Quartier administratif, BP 605 - Rabat Chellah - Maroc</p>
                            </div>
                            <div style="text-align: right;">
                                <img src="https://i.imgur.com/wUGDi2I.png" alt="Forêts du Maroc 2020-2030" style="height: 56px;"/>
                            </div>
                        </div>
                    </footer>
                </div>
        `;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <html>
                    <head>
                        <title>Bon d'Enlèvement - ${bon.numBonEnlevement}</title>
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
                                }, 500); // Delay for images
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
                <h2 className="text-2xl font-bold text-slate-700 mb-2">1. Créer un Bon d'Enlèvement à partir d'une Réservation</h2>
                <p className="text-sm text-slate-500 mb-4">Liste des périmètres avec une réservation de stock et pour lesquels les ordres de service de préparation du sol ET de rebouchage ont été émis. La création du bon confirmera définitivement la réservation et déduira les plants du stock.</p>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th scope="col" className="px-4 py-3">Périmètre</th>
                                <th scope="col" className="px-4 py-3">DPANEF</th>
                                <th scope="col" className="px-4 py-3">Espèce</th>
                                <th scope="col" className="px-4 py-3 text-right">Quantité Réservée</th>
                                <th scope="col" className="px-4 py-3 text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {eligibleReservations.map(res => {
                                return (
                                    <tr key={res.id} className="bg-white border-b hover:bg-slate-50">
                                        <td className="px-4 py-3 font-medium text-slate-900">{res.nomPerimetre}</td>
                                        <td className="px-4 py-3">{res.dpanef}</td>
                                        <td className="px-4 py-3">{res.espece}</td>
                                        <td className="px-4 py-3 text-right font-semibold">{res.totalReserve.toLocaleString()}</td>
                                        <td className="px-4 py-3 text-center">
                                            <button onClick={() => handleOpenCreationModal(res)} className="px-3 py-1 text-xs font-medium text-emerald-700 bg-emerald-100 rounded-md hover:bg-emerald-200">
                                                Créer le Bon
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {eligibleReservations.length === 0 && (
                                <tr><td colSpan={5} className="text-center py-8 text-slate-500">Aucun périmètre éligible pour la création d'un bon d'enlèvement.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700 mb-4">2. Suivi des Bons d'Enlèvement</h2>
                 <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th className="px-2 py-3">N° Bon</th>
                                <th className="px-2 py-3">Périmètre</th>
                                <th className="px-2 py-3 text-right">Qté Demandée</th>
                                <th className="px-2 py-3 text-right">Qté Sortie</th>
                                <th className="px-2 py-3">Statut</th>
                                <th className="px-2 py-3">État</th>
                                <th className="px-2 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {bonsEnlevement.map(bon => {
                                const need = needs.find(n => n.id === bon.needId);
                                const canValidate = currentUser.role === 'DRANEF' && bon.status === BonEnlevementStatus.PENDING_VALIDATION;
                                const canPrint = bon.status === BonEnlevementStatus.VALIDATED;
                                const isExpired = isBlockedForTooLong(bon);
                                return (
                                    <tr key={bon.id} className="bg-white border-b hover:bg-slate-50">
                                        <td className="px-2 py-3 font-mono text-xs">{bon.numBonEnlevement}</td>
                                        <td className="px-2 py-3 font-medium text-slate-900">{need?.nomPerimetre}</td>
                                        <td className="px-2 py-3 text-right font-semibold">{bon.besoinReelDemande.toLocaleString()}</td>
                                        <td className="px-2 py-3 text-right">{bon.quantiteSortie.toLocaleString()}</td>
                                        <td className="px-2 py-3">
                                            <div className="flex items-center space-x-1">
                                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(bon.status)}`}>{bon.status}</span>
                                                {isExpired && <span title="Ce bon est bloqué depuis plus de 2 mois sans sortie."><AlertTriangleIcon className="w-4 h-4 text-red-500"/></span>}
                                            </div>
                                        </td>
                                        <td className="px-2 py-3"><span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEtatCellStyle(bon.etat)}`}>{bon.etat}</span></td>
                                        <td className="px-2 py-3">
                                            <div className="flex items-center justify-center space-x-1">
                                                {canValidate && <>
                                                    <button onClick={() => onValidateBonEnlevement(bon.id)} className="p-1 rounded-full text-green-600 hover:bg-green-100" title="Valider"><CheckCircleIcon className="w-5 h-5"/></button>
                                                    <button onClick={() => onRejectBonEnlevement(bon.id)} className="p-1 rounded-full text-red-600 hover:bg-red-100" title="Rejeter"><XCircleIcon className="w-5 h-5"/></button>
                                                </>}
                                                {canPrint && <button onClick={() => handleDownloadPDF(bon)} disabled={isDownloading} className="p-1 rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-wait" title="Imprimer le Bon"><PrinterIcon className="w-5 h-5"/></button>}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                             {bonsEnlevement.length === 0 && (
                                <tr><td colSpan={7} className="text-center py-8 text-slate-500">Aucun bon d'enlèvement créé.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedReservation && (
                <Modal isOpen={creationModalOpen} onClose={handleCloseCreationModal} title={`Créer Bon pour ${selectedReservation.nomPerimetre}`}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Besoin en plants prévu (réservé)</label>
                            <input type="text" readOnly value={selectedReservation.totalReserve.toLocaleString()} className="mt-1 block w-full bg-slate-100 border-slate-300 rounded-md shadow-sm text-right font-semibold" />
                        </div>
                         <div>
                            <label htmlFor="besoin-reel" className="block text-sm font-medium text-slate-700">Besoin en plants réel (demandé)</label>
                            <input
                                id="besoin-reel"
                                type="number"
                                value={besoinReel}
                                onChange={e => setBesoinReel(e.target.value)}
                                min="1"
                                max={selectedReservation.totalReserve}
                                className="mt-1 block w-full border-slate-300 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500 text-right"
                            />
                        </div>
                    </div>
                    <div className="flex justify-end pt-6 space-x-2">
                        <button onClick={handleCloseCreationModal} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                        <button onClick={handleCreateBon} className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Soumettre pour validation</button>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default BonEnlevementTab;
