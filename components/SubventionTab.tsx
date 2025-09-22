
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { User, DemandeSubvention, StockItem, DemandeurType, DemandeSubventionStatus, BonEnlevement, BonSortie, BonEnlevementStatus, BonEnlevementEtat, BonSortieStatus, Pepiniere } from '../types';
import Modal from './common/Modal';
import PlusIcon from './icons/PlusIcon';
import TrashIcon from './icons/TrashIcon';
import UploadIcon from './icons/UploadIcon';
import CheckCircleIcon from './icons/CheckCircleIcon';
import XCircleIcon from './icons/XCircleIcon';
import PrinterIcon from './icons/PrinterIcon';
import AlertTriangleIcon from './icons/AlertTriangleIcon';

// --- Helper Functions and Main Component ---

const getStatusCellStyle = (status: DemandeSubventionStatus | BonEnlevementStatus | BonEnlevementEtat) => {
    switch (status) {
        case DemandeSubventionStatus.SATISFAITE:
        case BonEnlevementStatus.VALIDATED:
        case BonEnlevementEtat.SATISFIED:
            return 'bg-green-100 text-green-800';
        case DemandeSubventionStatus.EN_COURS:
        case BonEnlevementStatus.PENDING_VALIDATION:
            return 'bg-yellow-100 text-yellow-800';
        case DemandeSubventionStatus.REJETEE:
        case BonEnlevementStatus.REJECTED:
            return 'bg-red-100 text-red-800';
        case BonEnlevementEtat.PARTIALLY_SATISFIED:
            return 'bg-blue-100 text-blue-800';
        default:
            return 'bg-slate-100 text-slate-800';
    }
};

interface SubventionTabProps {
    currentUser: User;
    demandes: DemandeSubvention[];
    stock: StockItem[]; // Note: App.tsx passes only residual stock for satisfaction
    allStock: StockItem[]; // All stock for printing details
    bonsEnlevement: BonEnlevement[];
    bonsSortie: BonSortie[];
    onCreateDemande: (demande: Omit<DemandeSubvention, 'id' | 'status' | 'dateDemande' | 'saisiPar'>) => void;
    onSatisfyDemande: (demandeId: string, allocations: {stockItemId: string, quantite: number, nomEspece: string}[]) => void;
    onRejectDemande: (demandeId: string, reason: string) => void;
    onCancelDemande: (demandeId: string) => void;
    onValidateBonEnlevement: (bonId: string) => void;
    onRejectBonEnlevement: (bonId: string) => void;
    onCreateBonSortie: (bonEnlevementId: string, items: { stockItemId: string, quantite: number, provenance?: string }[], observations: string) => void;
    pepinieres: Pepiniere[];
}

const SubventionTab: React.FC<SubventionTabProps> = (props) => {
    const { currentUser, demandes, stock, allStock, bonsEnlevement, bonsSortie, onCreateDemande, onSatisfyDemande, onRejectDemande, onCancelDemande, onValidateBonEnlevement, onRejectBonEnlevement, onCreateBonSortie, pepinieres } = props;
    
    type SubView = 'demandes' | 'bons-enlevement' | 'bons-sortie';
    const [subView, setSubView] = useState<SubView>('demandes');

    const [processingDemande, setProcessingDemande] = useState<DemandeSubvention | null>(null);
    const [isDownloading, setIsDownloading] = useState(false);

    const canCreateDemande = ['DPANEF', 'CGF'].includes(currentUser.role);
    const canProcessDemande = ['DRANEF', 'SGF', 'SSP'].includes(currentUser.role);

    const subventionBEs = useMemo(() => bonsEnlevement.filter(be => be.type === 'Subvention'), [bonsEnlevement]);
    const subventionBE_Ids = useMemo(() => new Set(subventionBEs.map(be => be.id)), [subventionBEs]);
    // FIX: Explicitly type `bs` to ensure `bs.bonEnlevementId` is recognized as a string.
    const subventionBSs = useMemo(() => bonsSortie.filter((bs: BonSortie) => subventionBE_Ids.has(bs.bonEnlevementId)), [bonsSortie, subventionBE_Ids]);
    
    const handleDownloadSubventionBonSortiePDF = useCallback((bonSortie: BonSortie) => {
        const bonEnlevement = bonsEnlevement.find(be => be.id === bonSortie.bonEnlevementId);
        if (!bonEnlevement || isDownloading) return;
        const demande = demandes.find(d => d.id === bonEnlevement.demandeSubventionId);
        if(!demande) return;

        setIsDownloading(true);

        const dranefOrigine = allStock.find(s => s.id === bonSortie.items[0]?.stockItemId)?.dranef || 'N/A';
        const pepiniereData = pepinieres.find(p => p.nom === bonSortie.pepiniere);
        const dpanefOrigine = pepiniereData?.province || 'N/A';
        
        const numMarcheFourniture = [...new Set(bonSortie.items.map(i => {
            const stockItem = allStock.find(s => s.id === i.stockItemId);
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
                    <h1 style="font-size: 24px; font-weight: 700; text-decoration: underline; margin: 0;">Bon de Sortie (Subvention)</h1>
                </header>

                <main style="flex-grow: 1;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
                        <thead>
                            <tr>
                                <th style="width: 50%; padding: 8px; border: 2px solid #000; background-color: #e5e7eb; text-align: center;">Origine-Pépinière</th>
                                <th style="width: 50%; padding: 8px; border: 2px solid #000; background-color: #e5e7eb; text-align: center;">Bénéficiaire</th>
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
                                            ${renderRow('Bénéficiaire', demande.demandeur.nomRaisonSociale)}
                                            ${renderInputRow('Chauffeur')}
                                            ${renderInputRow('Matricule camion')}
                                            ${renderRow('Observations', bonSortie.observationsPepiniere)}
                                        </tbody>
                                    </table>
                                </td>
                                <td style="padding: 0; border: 1px solid #000;">
                                    <table style="width: 100%; border-collapse: collapse;">
                                        <tbody>
                                            ${renderRow('DRANEF', demande.dranef)}
                                            ${renderRow('DPANEF', demande.dpanef)}
                                            <tr>
                                                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; width: 45%;">N° du bon de sortie</td>
                                                <td style="padding: 4px 8px; border: 1px solid #e5e7eb; font-weight: 600; text-align: center;">
                                                    <img src="${qrCodeUrl}" alt="QR Code" style="width: 60px; height: 60px; display: block; margin: 0 auto;"/>
                                                    ${bonSortie.numBonSortie}
                                                </td>
                                            </tr>
                                            ${renderRow('Essence', essence)}
                                            ${renderInputRow('Nombre de plants reçu')}
                                            ${renderInputRow('Nombre de plants conforme')}
                                            ${renderInputRow('Date de livraison')}
                                            ${renderRow('Bénéficiaire', demande.demandeur.nomRaisonSociale)}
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
                        <title>Bon de Sortie (Subvention) - ${bonSortie.numBonSortie}</title>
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
    }, [bonsEnlevement, demandes, allStock, isDownloading, pepinieres]);
    
    const SubViewButton: React.FC<{view: SubView, label: string}> = ({view, label}) => (
        <button 
            onClick={() => setSubView(view)}
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${subView === view ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
        >
            {label}
        </button>
    );

    const availableSubViews = useMemo(() => {
        const views: SubView[] = [];
        if (['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF'].includes(currentUser.role)) views.push('demandes');
        if (['SSP', 'DRANEF', 'SGF'].includes(currentUser.role)) views.push('bons-enlevement');
        if (['SSP', 'Responsable Pépinière'].includes(currentUser.role)) views.push('bons-sortie');
        return views;
    }, [currentUser.role]);

    useEffect(() => {
        if (!availableSubViews.includes(subView)) {
            setSubView(availableSubViews[0] || 'demandes');
        }
    }, [currentUser, subView, availableSubViews]);


    return (
        <div className="space-y-8">
            <div className="bg-white p-6 rounded-lg shadow-lg">
                 <div className="flex justify-between items-start mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-700">Gestion des Subventions</h2>
                        <p className="text-sm text-slate-500 mt-1">Gérer les demandes de subvention en plants, de la requête initiale jusqu'à la sortie de la pépinière.</p>
                    </div>
                     <div className="flex items-center space-x-2">
                        {availableSubViews.includes('demandes') && <SubViewButton view="demandes" label="Demandes" />}
                        {availableSubViews.includes('bons-enlevement') && <SubViewButton view="bons-enlevement" label="Bons d'Enlèvement" />}
                        {availableSubViews.includes('bons-sortie') && <SubViewButton view="bons-sortie" label="Bons de Sortie" />}
                     </div>
                </div>

                {subView === 'demandes' && (
                    <DemandesView 
                        demandes={demandes} 
                        canCreate={canCreateDemande}
                        canProcess={canProcessDemande}
                        onProcess={setProcessingDemande}
                        onReject={onRejectDemande}
                        onCancel={onCancelDemande}
                        currentUser={currentUser}
                        onCreateDemande={onCreateDemande}
                    />
                )}
                {subView === 'bons-enlevement' && (
                    <SubventionBonEnlevementView
                        bonsEnlevement={subventionBEs}
                        currentUser={currentUser}
                        onValidate={onValidateBonEnlevement}
                        onReject={onRejectBonEnlevement}
                    />
                )}
                 {subView === 'bons-sortie' && (
                    <SubventionBonSortieView
                        currentUser={currentUser}
                        bonsEnlevement={subventionBEs}
                        bonsSortie={subventionBSs}
                        allStock={allStock}
                        demandes={demandes}
                        onCreateBonSortie={onCreateBonSortie}
                        onPrint={handleDownloadSubventionBonSortiePDF}
                        isDownloading={isDownloading}
                    />
                )}
            </div>

            {processingDemande && canProcessDemande && (
                <ProcessingModal
                    demande={processingDemande}
                    stock={stock}
                    isOpen={!!processingDemande}
                    onClose={() => setProcessingDemande(null)}
                    onSatisfy={onSatisfyDemande}
                />
            )}
        </div>
    );
};


// --- Sub-View: Demandes ---
const DemandesView: React.FC<{
    demandes: DemandeSubvention[], 
    canCreate: boolean, 
    canProcess: boolean, 
    onProcess: (d: DemandeSubvention) => void, 
    onReject: SubventionTabProps['onRejectDemande'], 
    onCancel: SubventionTabProps['onCancelDemande'],
    currentUser: User,
    onCreateDemande: SubventionTabProps['onCreateDemande']
}> = ({demandes, canCreate, canProcess, onProcess, onReject, onCancel, currentUser, onCreateDemande}) => {
    const [isCreating, setIsCreating] = useState(false);

    return (
        <div className="pt-4 border-t">
             <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-slate-600">Liste des Demandes</h3>
                {canCreate && !isCreating && (
                    <button onClick={() => setIsCreating(true)} className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 text-sm">
                        <PlusIcon className="w-5 h-5"/>
                        <span>Nouvelle Demande</span>
                    </button>
                )}
            </div>
            {isCreating ? (
                <CreationForm currentUser={currentUser} onCreate={onCreateDemande} onCancel={() => setIsCreating(false)} />
            ) : (
                <DemandesList demandes={demandes} canProcess={canProcess} onProcess={onProcess} onReject={onReject} onCancel={onCancel} />
            )}
        </div>
    );
};


// --- Sub-View: Bons d'Enlèvement ---
const SubventionBonEnlevementView: React.FC<{
    bonsEnlevement: BonEnlevement[],
    currentUser: User,
    onValidate: (id: string) => void,
    onReject: (id: string) => void
}> = ({bonsEnlevement, currentUser, onValidate, onReject}) => {
     return (
        <div className="pt-4 border-t">
             <h3 className="text-xl font-semibold text-slate-600 mb-4">Suivi des Bons d'Enlèvement (Subvention)</h3>
             <div className="overflow-x-auto border rounded-lg">
                <table className="w-full text-sm text-left text-slate-500">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-100"><tr>
                        <th className="px-2 py-3">N° Bon</th><th className="px-2 py-3">Demandeur</th><th className="px-2 py-3 text-right">Qté Demandée</th>
                        <th className="px-2 py-3">Statut</th><th className="px-2 py-3">État</th><th className="px-2 py-3 text-center">Actions</th>
                    </tr></thead>
                    <tbody>
                        {bonsEnlevement.map(bon => {
                            const canValidate = currentUser.role === 'DRANEF' && bon.status === BonEnlevementStatus.PENDING_VALIDATION;
                            const isExpired = bon.status === BonEnlevementStatus.VALIDATED && bon.etat === BonEnlevementEtat.NOT_SATISFIED && bon.dateValidation && (new Date().getTime() - new Date(bon.dateValidation).getTime() > (60 * 24 * 60 * 60 * 1000)); // 60 days
                            return (
                                <tr key={bon.id} className="bg-white border-b hover:bg-slate-50">
                                    <td className="px-2 py-3 font-mono text-xs">{bon.numBonEnlevement}</td>
                                    <td className="px-2 py-3 font-medium text-slate-900">{bon.subventionDemandeur}</td>
                                    <td className="px-2 py-3 text-right font-semibold">{bon.besoinReelDemande.toLocaleString()}</td>
                                    <td className="px-2 py-3"><div className="flex items-center space-x-1">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(bon.status)}`}>{bon.status}</span>
                                        {isExpired && <span title="Bloqué sans sortie depuis >60j"><AlertTriangleIcon className="w-4 h-4 text-red-500"/></span>}
                                    </div></td>
                                    <td className="px-2 py-3"><span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(bon.etat)}`}>{bon.etat}</span></td>
                                    <td className="px-2 py-3"><div className="flex items-center justify-center space-x-1">
                                        {canValidate && <>
                                            <button onClick={() => onValidate(bon.id)} className="p-1 rounded-full text-green-600 hover:bg-green-100" title="Valider"><CheckCircleIcon className="w-5 h-5"/></button>
                                            <button onClick={() => onReject(bon.id)} className="p-1 rounded-full text-red-600 hover:bg-red-100" title="Rejeter"><XCircleIcon className="w-5 h-5"/></button>
                                        </>}
                                    </div></td>
                                </tr>
                            );
                        })}
                         {bonsEnlevement.length === 0 && (<tr><td colSpan={6} className="text-center py-8 text-slate-500">Aucun bon d'enlèvement pour subvention.</td></tr>)}
                    </tbody>
                </table>
            </div>
        </div>
    );
};


// --- Sub-View: Bons de Sortie ---
const SubventionBonSortieView: React.FC<{
    currentUser: User,
    bonsEnlevement: BonEnlevement[],
    bonsSortie: BonSortie[],
    allStock: StockItem[],
    demandes: DemandeSubvention[],
    onCreateBonSortie: SubventionTabProps['onCreateBonSortie'],
    onPrint: (bs: BonSortie) => void,
    isDownloading: boolean,
}> = (props) => {
    const { currentUser, bonsEnlevement, bonsSortie, allStock, onCreateBonSortie, onPrint, isDownloading } = props;
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedBE, setSelectedBE] = useState<BonEnlevement | null>(null);

    const bonsEnlevementToProcess = useMemo(() => {
        if (currentUser.role !== 'Responsable Pépinière') return [];
        return bonsEnlevement.filter(be => 
            be.status === BonEnlevementStatus.VALIDATED && 
            be.etat !== BonEnlevementEtat.SATISFIED &&
            be.sources.some(s => {
                const stockItem = allStock.find(si => si.id === s.stockItemId);
                return stockItem?.pepiniere === currentUser.pepiniere;
            })
        );
    }, [bonsEnlevement, allStock, currentUser]);
    
    const handleOpenModal = (be: BonEnlevement) => {
        setSelectedBE(be);
        setIsModalOpen(true);
    };

    return (
        <div className="pt-4 border-t space-y-8">
            <div>
                <h3 className="text-xl font-semibold text-slate-600 mb-4">Bons d'Enlèvement à Traiter (Subvention)</h3>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100"><tr>
                            <th className="px-4 py-3">N° Bon Enlèvement</th><th className="px-4 py-3">Demandeur</th><th className="px-4 py-3 text-right">Qté Restante</th><th className="px-4 py-3 text-center">Action</th>
                        </tr></thead>
                        <tbody>
                            {bonsEnlevementToProcess.map(be => (
                                <tr key={be.id} className="bg-white border-b hover:bg-slate-50">
                                    <td className="px-4 py-3 font-mono text-xs">{be.numBonEnlevement}</td>
                                    <td className="px-4 py-3 font-medium text-slate-900">{be.subventionDemandeur}</td>
                                    <td className="px-4 py-3 text-right font-bold text-emerald-700">{(be.besoinReelDemande - be.quantiteSortie).toLocaleString()}</td>
                                    <td className="px-4 py-3 text-center">
                                        <button onClick={() => handleOpenModal(be)} className="px-3 py-1 text-xs font-medium text-emerald-700 bg-emerald-100 rounded-md hover:bg-emerald-200">
                                            Générer Bon de Sortie
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {bonsEnlevementToProcess.length === 0 && (<tr><td colSpan={4} className="text-center py-8 text-slate-500">Aucun bon d'enlèvement à traiter pour votre pépinière.</td></tr>)}
                        </tbody>
                    </table>
                </div>
            </div>

            <div>
                <h3 className="text-xl font-semibold text-slate-600 mb-4">Historique des Bons de Sortie (Subvention)</h3>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100"><tr>
                            <th className="px-4 py-3">N° Bon Sortie</th><th className="px-4 py-3">N° Bon Enlèvement</th><th className="px-4 py-3">Date</th><th className="px-4 py-3 text-right">Qté Sortie</th><th className="px-4 py-3 text-center">Actions</th>
                        </tr></thead>
                        <tbody>
                            {bonsSortie.map(bs => (
                                <tr key={bs.id} className="bg-white border-b hover:bg-slate-50">
                                    <td className="px-4 py-3 font-mono text-xs">{bs.numBonSortie}</td>
                                    <td className="px-4 py-3 font-mono text-xs">{bonsEnlevement.find(be => be.id === bs.bonEnlevementId)?.numBonEnlevement}</td>
                                    <td className="px-4 py-3">{new Date(bs.dateSortie).toLocaleDateString()}</td>
                                    <td className="px-4 py-3 text-right font-semibold">{bs.totalQuantiteSortie.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-center">
                                        <button onClick={() => onPrint(bs)} disabled={isDownloading} className="p-1 rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-wait" title="Imprimer le Bon de Sortie">
                                            <PrinterIcon className="w-5 h-5"/>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {bonsSortie.length === 0 && (<tr><td colSpan={5} className="text-center py-8 text-slate-500">Aucun bon de sortie (subvention) généré pour votre pépinière.</td></tr>)}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedBE && (
                <BonSortieCreationModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    bonEnlevement={selectedBE}
                    allStock={allStock}
                    bonsSortie={bonsSortie}
                    currentUser={currentUser}
                    onCreateBonSortie={(...args) => {
                        onCreateBonSortie(...args);
                        setIsModalOpen(false);
                    }}
                />
            )}
        </div>
    );
}

// --- Creation Form Component ---
const CreationForm: React.FC<{currentUser: User, onCreate: SubventionTabProps['onCreateDemande'], onCancel: () => void}> = ({currentUser, onCreate, onCancel}) => {
    const [type, setType] = useState<DemandeurType>(DemandeurType.PARTICULIER);
    const [nom, setNom] = useState('');
    const [cin, setCin] = useState('');
    const [ice, setIce] = useState('');
    const [motif, setMotif] = useState('');
    const [document, setDocument] = useState<File|null>(null);
    const [essences, setEssences] = useState<{id: number, nom: string, nombre: string}[]>([{id: Date.now(), nom: '', nombre: ''}]);
    const [error, setError] = useState('');
    
    const handleAddEspece = () => setEssences([...essences, {id: Date.now(), nom: '', nombre: ''}]);
    const handleRemoveEspece = (id: number) => setEssences(essences.filter(e => e.id !== id));
    const handleEspeceChange = (id: number, field: 'nom'|'nombre', value: string) => {
        setEssences(essences.map(e => e.id === id ? {...e, [field]: value} : e));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!nom || essences.some(e => !e.nom || !e.nombre || +e.nombre <= 0)) {
            setError('Veuillez remplir le nom du demandeur et au moins une essence avec une quantité valide.'); return;
        }

        const demandeData: Parameters<typeof onCreate>[0] = {
            dranef: currentUser.dranef as string,
            dpanef: currentUser.dpanef as string,
            demandeur: { type, nomRaisonSociale: nom, cin, ice, motif, document },
            essencesDemandees: essences.map(e => ({nom: e.nom, nombre: +e.nombre})),
        };

        onCreate(demandeData);
        onCancel();
    };
    
    return (
        <form onSubmit={handleSubmit} className="space-y-6 pt-4 border-t bg-slate-50 p-4 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4 p-4 border rounded-lg bg-white">
                    <h3 className="font-semibold text-lg text-slate-800">Informations Demandeur</h3>
                    <div><label className="block text-sm font-medium">Type</label><select value={type} onChange={e => setType(e.target.value as DemandeurType)} className="mt-1 block w-full border-slate-300 rounded-md"><option value={DemandeurType.PARTICULIER}>Particulier</option><option value={DemandeurType.SOCIETE}>Société</option><option value={DemandeurType.ONG}>ONG</option><option value={DemandeurType.ADMINISTRATION_PUB}>Administration Pub</option></select></div>
                    <div><label className="block text-sm font-medium">Nom / Raison Sociale</label><input type="text" value={nom} onChange={e => setNom(e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md" required /></div>
                    {type === DemandeurType.PARTICULIER && <div><label className="block text-sm font-medium">N° CIN</label><input type="text" value={cin} onChange={e => setCin(e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md" required /></div>}
                    {type === DemandeurType.SOCIETE && <div><label className="block text-sm font-medium">ICE</label><input type="text" value={ice} onChange={e => setIce(e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md" required /></div>}
                    {type === DemandeurType.ADMINISTRATION_PUB && <div><label className="block text-sm font-medium">Motif</label><input type="text" value={motif} onChange={e => setMotif(e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md" required /></div>}
                    {[DemandeurType.PARTICULIER, DemandeurType.SOCIETE, DemandeurType.ONG].includes(type) && <div><label className="block text-sm font-medium">Demande (document)</label><div className="mt-1 flex items-center space-x-2"><UploadIcon className="h-6 w-6 text-slate-400"/><input type="file" onChange={e => setDocument(e.target.files ? e.target.files[0] : null)} className="text-sm" /></div></div>}
                </div>
                <div className="space-y-4 p-4 border rounded-lg bg-white">
                    <h3 className="font-semibold text-lg text-slate-800">Essences Demandées</h3>
                     <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                        {essences.map((espece, index) => (
                            <div key={espece.id} className="flex items-end space-x-2 p-2 bg-slate-50 border rounded">
                                <div className="flex-grow"><label className="block text-xs font-medium">Essence</label><input type="text" value={espece.nom} onChange={e => handleEspeceChange(espece.id, 'nom', e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md text-sm" /></div>
                                <div className="w-24"><label className="block text-xs font-medium">Nombre</label><input type="number" value={espece.nombre} onChange={e => handleEspeceChange(espece.id, 'nombre', e.target.value)} min="1" className="mt-1 block w-full border-slate-300 rounded-md text-sm" /></div>
                                <button type="button" onClick={() => handleRemoveEspece(espece.id)} disabled={essences.length === 1} className="p-2 text-red-500 hover:bg-red-100 rounded-full disabled:text-slate-300 disabled:hover:bg-transparent"><TrashIcon className="w-4 h-4"/></button>
                            </div>
                        ))}
                    </div>
                    <button type="button" onClick={handleAddEspece} className="flex items-center space-x-1 text-sm text-emerald-600"><PlusIcon className="w-4 h-4"/><span>Ajouter une essence</span></button>
                </div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex justify-end space-x-2 pt-4"><button type="button" onClick={onCancel} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button><button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Soumettre la Demande</button></div>
        </form>
    );
};

// --- Demandes List Component ---
const DemandesList: React.FC<{demandes: DemandeSubvention[], canProcess: boolean, onProcess: (d: DemandeSubvention) => void, onReject: SubventionTabProps['onRejectDemande'], onCancel: SubventionTabProps['onCancelDemande']}> = ({demandes, canProcess, onProcess, onReject, onCancel}) => (
    <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-sm text-left text-slate-500">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100"><tr>
                <th className="px-4 py-3">Date</th><th className="px-4 py-3">Demandeur</th><th className="px-4 py-3">Détails Demande</th>
                <th className="px-4 py-3">Détails Satisfaction</th><th className="px-4 py-3">Statut</th><th className="px-4 py-3 text-center">Actions</th>
            </tr></thead>
            <tbody>
                {demandes.map(d => (
                    <tr key={d.id} className="bg-white border-b hover:bg-slate-50">
                        <td className="px-4 py-3">{new Date(d.dateDemande).toLocaleDateString()}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{d.demandeur.nomRaisonSociale} <span className="text-xs text-slate-500">({d.demandeur.type})</span></td>
                        <td className="px-4 py-3 text-xs">{d.essencesDemandees.map(e => <div key={e.nom}><strong>{e.nombre.toLocaleString()}</strong> {e.nom}</div>)}</td>
                        <td className="px-4 py-3 text-xs text-emerald-700">{d.essencesSatisfaites?.map(e => <div key={e.sourceStockItemId}><strong>{e.nombre.toLocaleString()}</strong> {e.nom}</div>)}</td>
                        <td className="px-4 py-3"><span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(d.status)}`}>{d.status}</span></td>
                        <td className="px-4 py-3 text-center">
                            {canProcess && d.status === DemandeSubventionStatus.EN_COURS && (
                                <div className="flex justify-center space-x-1">
                                    <button onClick={() => onProcess(d)} className="px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-100 rounded-md hover:bg-emerald-200">Traiter</button>
                                    <button onClick={() => {const r = prompt("Motif du rejet:"); if (r) onReject(d.id, r)}} className="px-2 py-1 text-xs text-red-700 bg-red-100 rounded-md hover:bg-red-200">Rejeter</button>
                                </div>
                            )}
                        </td>
                    </tr>
                ))}
                {demandes.length === 0 && (<tr><td colSpan={6} className="text-center py-8 text-slate-500">Aucune demande de subvention.</td></tr>)}
            </tbody>
        </table>
    </div>
);

// --- Processing Modal Component ---
const ProcessingModal: React.FC<{demande: DemandeSubvention, stock: StockItem[], isOpen: boolean, onClose: () => void, onSatisfy: SubventionTabProps['onSatisfyDemande']}> = ({demande, stock, isOpen, onClose, onSatisfy}) => {
    const [allocations, setAllocations] = useState<{[stockItemId: string]: string}>({});

    const handleSatisfy = () => {
        const allocsForApi = Object.entries(allocations)
            .filter(([, quantite]) => +quantite > 0)
            .map(([stockItemId, quantite]) => ({
                stockItemId, 
                quantite: +quantite,
                nomEspece: stock.find(s => s.id === stockItemId)?.espece || ''
            }));
        if(allocsForApi.length > 0) {
            onSatisfy(demande.id, allocsForApi);
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Traiter la demande de ${demande.demandeur.nomRaisonSociale}`}>
            <div className="space-y-4">
                {demande.essencesDemandees.map(espece => {
                    const availableStock = stock.filter(s => s.espece === espece.nom && s.quantite > 0);
                    const totalAllocatedForEspece = Object.entries(allocations).reduce((sum, [stockId, quantite]) => {
                        const stockItem = availableStock.find(s => s.id === stockId);
                        return stockItem ? sum + (+quantite || 0) : sum;
                    }, 0);
                    const remainingNeed = espece.nombre - totalAllocatedForEspece;

                    return (
                    <div key={espece.nom} className="p-4 border rounded-lg">
                        <div className="flex justify-between items-baseline">
                             <h4 className="font-bold text-slate-700">{espece.nom}</h4>
                             <p className="text-sm">Demandé: <strong className="text-slate-800">{espece.nombre.toLocaleString()}</strong> | Restant: <strong className={remainingNeed < 0 ? 'text-red-500' : 'text-emerald-600'}>{remainingNeed.toLocaleString()}</strong></p>
                        </div>
                       
                        {availableStock.length > 0 ? (
                             <div className="mt-2 space-y-2 max-h-48 overflow-y-auto">
                                {availableStock.map(s => (
                                    <div key={s.id} className="grid grid-cols-3 gap-2 items-center p-2 bg-slate-50 rounded">
                                        <div className="text-xs font-mono">{s.stockId} ({s.pepiniere})</div>
                                        <div className="text-xs">Dispo: <span className="font-semibold">{s.quantite.toLocaleString()}</span></div>
                                        <input type="number" value={allocations[s.id] || ''} onChange={e => setAllocations({...allocations, [s.id]: e.target.value})} min="0" max={s.quantite} className="border-slate-300 rounded-md text-sm text-right" placeholder="Qté" />
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-center text-sm text-slate-500 mt-4 p-4 bg-slate-100 rounded">Aucun stock résiduel disponible pour cette espèce.</p>
                        )}
                    </div>
                )})}
            </div>
            <div className="flex justify-end pt-6 space-x-2">
                <button onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                <button onClick={handleSatisfy} className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Satisfaire et Créer Bon</button>
            </div>
        </Modal>
    );
};

// --- Bon de Sortie Creation Modal (for Subventions) ---
const BonSortieCreationModal: React.FC<{
    isOpen: boolean, onClose: () => void, bonEnlevement: BonEnlevement, allStock: StockItem[], bonsSortie: BonSortie[], currentUser: User, onCreateBonSortie: SubventionTabProps['onCreateBonSortie']
}> = ({ isOpen, onClose, bonEnlevement, allStock, bonsSortie, currentUser, onCreateBonSortie }) => {
    const [quantites, setQuantites] = useState<{ [stockItemId: string]: string }>({});
    const [provenances, setProvenances] = useState<{ [stockItemId: string]: string }>({});
    const [observations, setObservations] = useState('');
    const [error, setError] = useState('');
    
    useEffect(() => { // Reset state when modal opens for a new BE
        if(isOpen) {
            setQuantites({}); setProvenances({}); setObservations(''); setError('');
        }
    }, [isOpen]);

    const handleSubmit = () => {
        setError('');
        const itemsToSortie = Object.entries(quantites)
            .map(([stockItemId, quantiteStr]) => ({
                stockItemId,
                quantite: parseInt(quantiteStr, 10) || 0,
                provenance: provenances[stockItemId] || undefined,
            }))
            .filter(item => item.quantite > 0);
        
        const totalQuantiteSaisie = itemsToSortie.reduce((sum, item) => sum + item.quantite, 0);
        const totalRestantSurBE = bonEnlevement.besoinReelDemande - bonEnlevement.quantiteSortie;

        if (totalQuantiteSaisie === 0) { setError('Veuillez entrer une quantité.'); return; }
        if (totalQuantiteSaisie > totalRestantSurBE) { setError(`La quantité totale ne peut pas dépasser la quantité restante (${totalRestantSurBE.toLocaleString()}).`); return; }

        onCreateBonSortie(bonEnlevement.id, itemsToSortie, observations);
    };

    // FIX: Explicitly type `source` to fix type inference failure.
    const sourcesForNursery = bonEnlevement.sources.filter((source: { stockItemId: string }) => {
        const stockItem = allStock.find(s => s.id === source.stockItemId);
        return stockItem?.pepiniere === currentUser.pepiniere;
    });

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Générer Bon de Sortie pour ${bonEnlevement.numBonEnlevement}`}>
            <div className="space-y-4">
                <div className="p-4 bg-slate-50 border rounded-lg grid grid-cols-3 gap-4 text-sm">
                    <div><label className="block font-medium text-slate-500">Demandeur</label><p className="font-semibold text-slate-800 text-lg">{bonEnlevement.subventionDemandeur}</p></div>
                    <div><label className="block font-medium text-slate-500">Qté Déjà Sortie</label><p className="font-semibold text-slate-800 text-lg">{bonEnlevement.quantiteSortie.toLocaleString()}</p></div>
                    <div><label className="block font-medium text-slate-500">Qté Restante</label><p className="font-bold text-emerald-600 text-lg">{(bonEnlevement.besoinReelDemande - bonEnlevement.quantiteSortie).toLocaleString()}</p></div>
                </div>
                <div className="space-y-3 max-h-64 overflow-y-auto pr-2 border rounded-lg p-3">
                    <h3 className="font-semibold text-slate-700">Sources de plants pour votre pépinière:</h3>
                     {sourcesForNursery.map(source => {
                         const stockItem = allStock.find(s => s.id === source.stockItemId);
                         const quantiteDejaSortiePourCeBE = bonsSortie.filter(bs => bs.bonEnlevementId === bonEnlevement.id).flatMap(bs => bs.items).filter(item => item.stockItemId === source.stockItemId).reduce((sum, item) => sum + item.quantiteSortie, 0);
                        const quantiteRestantePourCeBESource = source.quantiteAllouee - quantiteDejaSortiePourCeBE;
                        if (quantiteRestantePourCeBESource <= 0) return null;

                        return (
                            <div key={source.stockItemId} className="p-3 bg-white border rounded-md space-y-2">
                                <div className="text-xs font-mono text-slate-500">{stockItem?.stockId}</div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="block text-xs font-medium text-slate-600">Espèce</label><p className="font-semibold text-sm">{stockItem?.espece}</p></div>
                                    <div><label className="block text-xs font-medium text-slate-600">Qté dispo. sur source</label><p className="font-semibold text-sm text-emerald-700">{quantiteRestantePourCeBESource.toLocaleString()}</p></div>
                                    <div><label className="block text-xs font-medium text-slate-700">Quantité à sortir *</label><input type="number" value={quantites[source.stockItemId] || ''} onChange={e => setQuantites(p => ({...p, [source.stockItemId]: e.target.value}))} min="0" max={quantiteRestantePourCeBESource} className="mt-1 block w-full border-slate-300 rounded-md h-9 px-2" /></div>
                                    <div><label className="block text-xs font-medium text-slate-700">Provenance</label><input type="text" value={provenances[source.stockItemId] || ''} onChange={e => setProvenances(p => ({...p, [source.stockItemId]: e.target.value}))} placeholder="Ex: Parcelle A" className="mt-1 block w-full border-slate-300 rounded-md h-9 px-2" /></div>
                                </div>
                            </div>
                        )
                     })}
                </div>
                <div><label htmlFor="observations" className="block text-sm font-medium text-slate-700">Observations</label><textarea id="observations" value={observations} onChange={e => setObservations(e.target.value)} rows={2} className="mt-1 block w-full border-slate-300 rounded-md" /></div>
                {error && <p className="text-sm text-red-600">{error}</p>}
            </div>
            <div className="flex justify-end pt-6 space-x-2"><button onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button><button onClick={handleSubmit} className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Générer le Bon</button></div>
        </Modal>
    )
}

export default SubventionTab;
