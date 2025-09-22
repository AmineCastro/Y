
import React, { useState, useMemo } from 'react';
import { StockItem, ReceptionType, StockType, Reception, User, ReceptionStatus } from '../types';
import PlusIcon from './icons/PlusIcon';
import TrashIcon from './icons/TrashIcon';
import UploadIcon from './icons/UploadIcon';
import CheckIcon from './icons/CheckIcon';
import DoubleCheckIcon from './icons/DoubleCheckIcon';
import XCircleIcon from './icons/XCircleIcon';
import Modal from './common/Modal';
import EyeIcon from './icons/EyeIcon';
import DownloadIcon from './icons/DownloadIcon';
import FileTextIcon from './icons/FileTextIcon';
import EditIcon from './icons/EditIcon';
import ReceptionEditModal from './ReceptionEditModal';

interface ReceptionTabProps {
    currentUser: User;
    receptions: Reception[];
    onCreateReception: (reception: Omit<Reception, 'id' | 'status' | 'saisiePar'>) => void;
    onUpdateReception: (reception: Reception) => void;
    onVerifyReception: (receptionId: string) => void;
    onRejectReception: (receptionId: string, reason: string) => void;
    onValidateReception: (receptionId: string) => void;
}

// Mock data that would come from a database in a real application
const MOCK_MARKETS = [
    { num: '18/ANEF/2024', especes: [{ nom: 'Thuya', quantitePrévue: 210000 }, { nom: 'Pin maritime', quantitePrévue: 150000 }] },
    { num: '25/ANEF/2024', especes: [{ nom: "Cèdre d'Atlas", quantitePrévue: 400000 }] },
    { num: '31/ANEF/2024', especes: [{ nom: 'Caroubier', quantitePrévue: 50000 }, { nom: "Pin d'Alep", quantitePrévue: 180000 }] },
];

const MOCK_PEPINIERES = [
    { nom: 'Mamora', dranef: 'Rabat-Salé-Kénitra', code: 'MA', codeRegion: 'RSK' },
    { nom: 'Ifrane', dranef: 'Fès-Meknès', code: 'IF', codeRegion: 'FM' },
    { nom: 'Guenfouda', dranef: 'Oriental', code: 'GU', codeRegion: 'O' },
    { nom: 'Tafoughalt', dranef: 'Oriental', code: 'TA', codeRegion: 'O' },
];

const MOCK_ESPECES_CODES: { [key: string]: string } = {
    "Thuya": "T", "Pin maritime": "PM", "Cèdre d'Atlas": "CA", "Caroubier": "C", "Pin d'Alep": "PA", "Arganier": "A", "Chêne liège": "CL", "Eucalyptus": "E", "Chêne vert": "CV"
};

const ReceptionTab: React.FC<ReceptionTabProps> = ({ currentUser, receptions, onCreateReception, onUpdateReception, onVerifyReception, onRejectReception, onValidateReception }) => {
    const [numMarche, setNumMarche] = useState('');
    const [pepiniere, setPepiniere] = useState('');
    const [typeReception, setTypeReception] = useState<ReceptionType>(ReceptionType.PROVISOIRE_PARTIELLE_1);
    const [dateReception, setDateReception] = useState(new Date().toISOString().split('T')[0]);
    const [especes, setEspeces] = useState<{ id: number, nom: string, quantiteLivree: string }[]>([{ id: Date.now(), nom: '', quantiteLivree: '' }]);
    const [pdf, setPdf] = useState<File | null>(null);
    const [autreType, setAutreType] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [detailsModalReception, setDetailsModalReception] = useState<Reception | null>(null);
    const [editingReception, setEditingReception] = useState<Reception | null>(null);
    const [verifyingReception, setVerifyingReception] = useState<Reception | null>(null);

    // SSP Specific State and Logic
    const isSSP = currentUser.role === 'SSP';
    const [filterDranef, setFilterDranef] = useState('Toutes');
    const [filterStatus, setFilterStatus] = useState('Tous');

    const canCreate = ['DPANEF', 'CGF'].includes(currentUser.role);
    const selectedMarket = useMemo(() => MOCK_MARKETS.find(m => m.num === numMarche), [numMarche]);
    const selectedPepiniere = useMemo(() => MOCK_PEPINIERES.find(p => p.nom === pepiniere), [pepiniere]);
    
    const dranefOptions = useMemo(() => ['Toutes', ...Array.from(new Set(receptions.map(r => r.dranef)))], [receptions]);
    const statusOptions = useMemo(() => ['Tous', ...Object.values(ReceptionStatus)], []);

    const filteredReceptions = useMemo(() => {
        return receptions.filter(rec => {
            const dranefMatch = filterDranef === 'Toutes' || rec.dranef === filterDranef;
            const statusMatch = filterStatus === 'Tous' || rec.status === filterStatus;
            return dranefMatch && statusMatch;
        });
    }, [receptions, filterDranef, filterStatus]);


    const handleAddEspece = () => {
        setEspeces([...especes, { id: Date.now(), nom: '', quantiteLivree: '' }]);
    };

    const handleRemoveEspece = (id: number) => {
        setEspeces(especes.filter(e => e.id !== id));
    };

    const handleEspeceChange = <K extends keyof typeof especes[0]>(id: number, field: K, value: typeof especes[0][K]) => {
        setEspeces(especes.map(e => e.id === id ? { ...e, [field]: value } : e));
    };

    const generateStockId = (espece: string, annee: number, type: StockType): string => {
        if (!selectedPepiniere || !selectedMarket || !espece) return "";
        const especeCode = MOCK_ESPECES_CODES[espece] || '??';
        const pepiniereCode = `${selectedPepiniere.codeRegion}-${selectedPepiniere.code}`;
        const marketNum = selectedMarket.num.split('/')[0];
        const anneeShort = annee.toString().slice(-2);
        const typeCode = type === StockType.NOUVEAU ? 'N' : type === StockType.RESIDUEL ? 'R' : 'S';
        return `${especeCode}.${pepiniereCode}.${marketNum}/ANEF/${annee}(${anneeShort}).${typeCode}`;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!numMarche || !pepiniere || especes.some(e => !e.nom || !e.quantiteLivree || parseInt(e.quantiteLivree) <= 0)) {
            setError("Veuillez remplir tous les champs obligatoires du formulaire.");
            return;
        }
        if (!selectedPepiniere) {
            setError("Pépinière non valide.");
            return;
        }

        const anneeLivraison = parseInt(dateReception.split('-')[0]);
        const receptionData: Omit<Reception, 'id' | 'status' | 'saisiePar'> = {
            numMarcheFourniture: numMarche,
            pepiniere,
            typeReception: typeReception === ReceptionType.AUTRE ? `${ReceptionType.AUTRE}: ${autreType}` as ReceptionType : typeReception,
            dateReception,
            stockItemsProposed: especes.map(e => ({
                nom: e.nom,
                quantiteLivree: parseInt(e.quantiteLivree),
                generatedStockId: generateStockId(e.nom, anneeLivraison, StockType.NOUVEAU)
            })),
            pdf,
            dranef: selectedPepiniere.dranef,
        };

        onCreateReception(receptionData);
        setSuccess(`Demande de réception pour le marché ${numMarche} soumise pour vérification.`);
        // Reset form
        setNumMarche('');
        setPepiniere('');
        setTypeReception(ReceptionType.PROVISOIRE_PARTIELLE_1);
        setDateReception(new Date().toISOString().split('T')[0]);
        setEspeces([{ id: Date.now(), nom: '', quantiteLivree: '' }]);
        setPdf(null);
        setAutreType('');
    };

    const getStatusCellStyle = (status: ReceptionStatus) => {
        switch (status) {
            case ReceptionStatus.VALIDATED: return 'bg-green-100 text-green-800';
            case ReceptionStatus.PENDING_VALIDATION: return 'bg-blue-100 text-blue-800';
            case ReceptionStatus.PENDING_VERIFICATION: return 'bg-yellow-100 text-yellow-800';
            case ReceptionStatus.REJECTED: return 'bg-red-100 text-red-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };
    
    const handleExportPDF = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            const tableHeaders = `
                <th>Date</th>
                <th>N° Marché</th>
                ${isSSP ? '<th>DRANEF</th>' : ''}
                <th>Pépinière</th>
                <th>Statut</th>
                <th>Saisi par</th>
            `;

            const tableRows = filteredReceptions.map(rec => `
                <tr>
                    <td>${new Date(rec.dateReception).toLocaleDateString()}</td>
                    <td>${rec.numMarcheFourniture}</td>
                    ${isSSP ? `<td>${rec.dranef}</td>` : ''}
                    <td>${rec.pepiniere}</td>
                    <td>${rec.status}</td>
                    <td>${rec.saisiePar}</td>
                </tr>
            `).join('');

            printWindow.document.write(`
                <html>
                    <head>
                        <title>Export Réceptions - ${new Date().toLocaleDateString()}</title>
                        <style>
                            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; font-size: 10pt; }
                            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                            th { background-color: #f2f2f2; }
                            h1, p { text-align: center; }
                            @media print {
                                body { -webkit-print-color-adjust: exact; }
                            }
                        </style>
                    </head>
                    <body>
                        <h1>Export des Réceptions</h1>
                        <p>Exporté le: ${new Date().toLocaleString()} | Filtres: DRANEF (${filterDranef}), Statut (${filterStatus})</p>
                        <table>
                            <thead>
                                <tr>${tableHeaders}</tr>
                            </thead>
                            <tbody>
                                ${tableRows}
                            </tbody>
                        </table>
                        <script>
                            window.onload = function() {
                                window.print();
                                window.onafterprint = function() {
                                    window.close();
                                }
                            }
                        </script>
                    </body>
                </html>
            `);
            printWindow.document.close();
        }
    };

    const ActionButton: React.FC<{onClick: () => void, icon: React.ReactNode, label: string, color: string, className?: string}> = ({onClick, icon, label, color, className}) => (
        <button onClick={onClick} className={`flex items-center justify-center space-x-2 px-3 py-2 text-sm font-semibold rounded-md border transition-colors ${color} ${className}`} title={label}>
            {icon}
            <span>{label}</span>
        </button>
    );

    return (
        <div className="space-y-12">
            {canCreate && (
            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700 mb-2">Saisir une Nouvelle Réception</h2>
                <p className="text-sm text-slate-500 mb-6">Saisie des procès-verbaux de réception relatifs aux marchés de fourniture de plants.</p>
                <form onSubmit={handleSubmit} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 p-4 border rounded-lg">
                        <h3 className="font-semibold text-lg text-slate-800 border-b pb-2 mb-4">Informations Générales</h3>
                        <div>
                            <label htmlFor="numMarche" className="block text-sm font-medium text-slate-700">N° du marché de fourniture</label>
                            <select id="numMarche" value={numMarche} onChange={e => setNumMarche(e.target.value)} required className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md">
                                <option value="">Sélectionner un marché...</option>
                                {MOCK_MARKETS.map(m => <option key={m.num} value={m.num}>{m.num}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="pepiniere" className="block text-sm font-medium text-slate-700">Pépinière</label>
                            <select id="pepiniere" value={pepiniere} onChange={e => setPepiniere(e.target.value)} required className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md">
                                <option value="">Sélectionner une pépinière...</option>
                                {MOCK_PEPINIERES.map(p => <option key={p.nom} value={p.nom}>{p.nom} ({p.dranef})</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="typeReception" className="block text-sm font-medium text-slate-700">Type de réception</label>
                            <select id="typeReception" value={typeReception} onChange={e => setTypeReception(e.target.value as ReceptionType)} required className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md">
                                {Object.values(ReceptionType).map(rt => <option key={rt} value={rt}>{rt}</option>)}
                            </select>
                        </div>
                         {typeReception === ReceptionType.AUTRE && (
                             <div>
                                <label htmlFor="autreType" className="block text-sm font-medium text-slate-700">Préciser le type "Autre"</label>
                                <input type="text" id="autreType" value={autreType} onChange={e => setAutreType(e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md shadow-sm focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm" required/>
                             </div>
                         )}
                        <div>
                            <label htmlFor="dateReception" className="block text-sm font-medium text-slate-700">Date de réception</label>
                            <input type="date" id="dateReception" value={dateReception} onChange={e => setDateReception(e.target.value)} required className="mt-1 block w-full pl-3 pr-2 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md"/>
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-slate-700">Procès-verbal (PDF)</label>
                             <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-md">
                                <div className="space-y-1 text-center">
                                    <UploadIcon className="mx-auto h-12 w-12 text-slate-400"/>
                                    <div className="flex text-sm text-slate-600">
                                        <label htmlFor="file-upload" className="relative cursor-pointer bg-white rounded-md font-medium text-emerald-600 hover:text-emerald-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-emerald-500">
                                            <span>Téléverser un fichier</span>
                                            <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="application/pdf" onChange={e => setPdf(e.target.files ? e.target.files[0] : null)}/>
                                        </label>
                                        <p className="pl-1">ou glisser-déposer</p>
                                    </div>
                                    <p className="text-xs text-slate-500">{pdf ? pdf.name : 'PDF uniquement'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                     <div className="space-y-4 p-4 border rounded-lg bg-slate-50">
                        <h3 className="font-semibold text-lg text-slate-800 border-b pb-2 mb-4">Espèces et Quantités</h3>
                        <div className="space-y-3 max-h-[30rem] overflow-y-auto pr-2">
                             {especes.map((espece) => {
                                const anneeLivraison = dateReception ? parseInt(dateReception.split('-')[0], 10) : new Date().getFullYear();
                                const generatedStockId = generateStockId(espece.nom, anneeLivraison, StockType.NOUVEAU);

                                const especeDataInMarket = selectedMarket?.especes.find(e => e.nom === espece.nom);
                                const quantitePrevue = especeDataInMarket?.quantitePrévue || 0;

                                const quantiteAnterieure = receptions
                                    .filter(r => r.numMarcheFourniture === numMarche && r.status === ReceptionStatus.VALIDATED)
                                    .flatMap(r => r.stockItemsProposed)
                                    .filter(item => item.nom === espece.nom)
                                    .reduce((sum, item) => sum + item.quantiteLivree, 0);

                                return (
                                <div key={espece.id} className="p-3 border bg-white rounded-lg shadow-sm">
                                    <div className="grid grid-cols-12 gap-2 items-end">
                                        <div className="col-span-11">
                                            <label className="block text-xs font-medium text-slate-600">Espèce</label>
                                            <select value={espece.nom} onChange={e => handleEspeceChange(espece.id, 'nom', e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md shadow-sm sm:text-sm h-9" required disabled={!selectedMarket}>
                                                <option value="">Choisir...</option>
                                                {selectedMarket?.especes.map(e => <option key={e.nom} value={e.nom}>{e.nom}</option>)}
                                            </select>
                                        </div>
                                        <div className="col-span-1 flex justify-end">
                                             {especes.length > 1 && (
                                                <button type="button" onClick={() => handleRemoveEspece(espece.id)} className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-100"><TrashIcon className="w-4 h-4"/></button>
                                             )}
                                        </div>
                                        <div className="col-span-4">
                                            <label className="block text-xs font-medium text-slate-600">Q. Prévue</label>
                                            <input type="text" value={quantitePrevue.toLocaleString()} disabled className="mt-1 block w-full border-slate-200 bg-slate-100 rounded-md shadow-sm sm:text-sm h-9 text-right"/>
                                        </div>
                                        <div className="col-span-4">
                                            <label className="block text-xs font-medium text-slate-600">Q. Antérieure</label>
                                            <input type="text" value={quantiteAnterieure.toLocaleString()} disabled className="mt-1 block w-full border-slate-200 bg-slate-100 rounded-md shadow-sm sm:text-sm h-9 text-right"/>
                                        </div>
                                         <div className="col-span-4">
                                            <label className="block text-xs font-medium text-slate-600">Q. Livrée</label>
                                            <input type="number" min="0" value={espece.quantiteLivree} onChange={e => handleEspeceChange(espece.id, 'quantiteLivree', e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md shadow-sm sm:text-sm h-9 text-right" required/>
                                        </div>
                                    </div>
                                    {generatedStockId && (<div className="mt-2">
                                        <label className="block text-xs font-medium text-slate-600">Identifiant Stock (généré)</label>
                                        <p className="mt-1 text-xs font-mono text-slate-700 bg-slate-100 p-2 rounded-md truncate h-9 flex items-center">{generatedStockId}</p>
                                    </div>)}
                                </div>
                             )})}
                        </div>
                        <button type="button" onClick={handleAddEspece} className="flex items-center space-x-1 text-sm font-medium text-emerald-600 hover:text-emerald-800 disabled:opacity-50" disabled={!selectedMarket}><PlusIcon className="w-4 h-4"/><span>Ajouter une espèce</span></button>
                    </div>
                </div>
                 {error && <div className="p-3 text-sm text-red-700 bg-red-100 rounded-md">{error}</div>}
                 {success && <div className="p-3 text-sm text-green-700 bg-green-100 rounded-md">{success}</div>}
                <div className="flex justify-end">
                    <button type="submit" className="px-6 py-2 font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:bg-slate-400">
                        Soumettre pour Vérification
                    </button>
                </div>
            </form>
            </div>
            )}

            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700 mb-4">Suivi des Réceptions</h2>
                {isSSP && (
                    <div className="flex justify-between items-center my-4 p-4 bg-slate-50 rounded-lg border">
                        <div className="flex items-center space-x-4">
                            <div>
                                <label htmlFor="dranef-filter" className="block text-sm font-medium text-slate-700">Filtrer par DRANEF</label>
                                <select id="dranef-filter" value={filterDranef} onChange={e => setFilterDranef(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md">
                                    {dranefOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="status-filter" className="block text-sm font-medium text-slate-700">Filtrer par Statut</label>
                                <select id="status-filter" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md">
                                    {statusOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                        </div>
                        <button 
                            onClick={handleExportPDF} 
                            className="flex items-center space-x-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-md hover:bg-emerald-700 disabled:bg-slate-400"
                            disabled={filteredReceptions.length === 0}
                        >
                            <FileTextIcon className="w-4 h-4" />
                            <span>Exporter en PDF</span>
                        </button>
                    </div>
                )}
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th scope="col" className="px-4 py-3">Date</th>
                                <th scope="col" className="px-4 py-3">N° Marché</th>
                                {isSSP && <th scope="col" className="px-4 py-3">DRANEF</th>}
                                <th scope="col" className="px-4 py-3">Pépinière</th>
                                <th scope="col" className="px-4 py-3">Statut</th>
                                <th scope="col" className="px-4 py-3">Saisi par</th>
                                <th scope="col" className="px-4 py-3">Détails</th>
                                <th scope="col" className="px-4 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredReceptions.length > 0 ? filteredReceptions.map((rec) => {
                                const canEdit = (currentUser.role === 'DPANEF' || currentUser.role === 'CGF') && rec.status === ReceptionStatus.PENDING_VERIFICATION;
                                const canVerify = currentUser.role === 'SGF' && rec.status === ReceptionStatus.PENDING_VERIFICATION && rec.dranef === currentUser.dranef;
                                const canValidate = currentUser.role === 'DRANEF' && rec.status === ReceptionStatus.PENDING_VALIDATION && rec.dranef === currentUser.dranef;
                                const canReject = canVerify || canValidate;

                                return (
                                <tr key={rec.id} className="bg-white border-b hover:bg-slate-50">
                                    <td className="px-4 py-3 font-medium text-slate-900">{new Date(rec.dateReception).toLocaleDateString()}</td>
                                    <td className="px-4 py-3 font-mono text-xs">{rec.numMarcheFourniture}</td>
                                    {isSSP && <td className="px-4 py-3">{rec.dranef}</td>}
                                    <td className="px-4 py-3">{rec.pepiniere}</td>
                                    <td className="px-4 py-3">
                                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(rec.status)}`}>
                                            {rec.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs font-semibold">{rec.saisiePar}</td>
                                    <td className="px-4 py-3">
                                        <button onClick={() => setDetailsModalReception(rec)} className="flex items-center space-x-1 text-sm font-medium text-emerald-600 hover:text-emerald-800">
                                            <EyeIcon className="w-4 h-4"/> <span>Voir</span>
                                        </button>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center space-x-2">
                                            {canEdit && <ActionButton onClick={() => setEditingReception(rec)} icon={<EditIcon className="w-4 h-4"/>} label="Modifier" color="border-gray-500 text-gray-700 hover:bg-gray-100"/>}
                                            {canVerify && <ActionButton onClick={() => setVerifyingReception(rec)} icon={<CheckIcon className="w-4 h-4"/>} label="Vérifier" color="border-yellow-500 text-yellow-700 hover:bg-yellow-100"/>}
                                            {canValidate && <ActionButton onClick={() => onValidateReception(rec.id)} icon={<DoubleCheckIcon className="w-4 h-4"/>} label="Valider" color="border-blue-500 text-blue-700 hover:bg-blue-100"/>}
                                            {canReject && <ActionButton onClick={() => {const reason = window.prompt('Veuillez entrer le motif du rejet:'); if(reason) {onRejectReception(rec.id, reason)}}} icon={<XCircleIcon className="w-4 h-4"/>} label="Rejeter" color="border-red-500 text-red-700 hover:bg-red-100"/>}
                                        </div>
                                    </td>
                                </tr>
                            )}) : (
                                <tr><td colSpan={isSSP ? 8 : 7} className="text-center py-8 text-slate-500">Aucune réception trouvée.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {detailsModalReception && (() => {
                const rec = detailsModalReception;
                const canVerify = currentUser.role === 'SGF' && rec.status === ReceptionStatus.PENDING_VERIFICATION && rec.dranef === currentUser.dranef;
                const canValidate = currentUser.role === 'DRANEF' && rec.status === ReceptionStatus.PENDING_VALIDATION && rec.dranef === currentUser.dranef;
                const canReject = canVerify || canValidate;

                return (
                    <Modal isOpen={!!detailsModalReception} onClose={() => setDetailsModalReception(null)} title={`Détails de la Réception - ${rec.numMarcheFourniture}`}>
                        <div className="space-y-6">
                            {/* General Info */}
                            <div className="p-4 border rounded-lg bg-slate-50">
                                <h3 className="font-semibold text-lg text-slate-800 border-b pb-2 mb-4">Informations Générales</h3>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <p><strong>N° Marché:</strong> {rec.numMarcheFourniture}</p>
                                    <p><strong>Pépinière:</strong> {rec.pepiniere}</p>
                                    <p><strong>Date Réception:</strong> {new Date(rec.dateReception).toLocaleDateString()}</p>
                                    <p><strong>Type:</strong> {rec.typeReception}</p>
                                    {rec.pdf && (
                                        <div className="col-span-2 flex items-center space-x-2">
                                            <strong>Procès-verbal:</strong> 
                                            <a href="#" onClick={(e) => e.preventDefault()} className="flex items-center space-x-1 text-emerald-600 hover:underline">
                                                <DownloadIcon className="w-4 h-4" />
                                                <span>{rec.pdf.name}</span>
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            {/* Species Table */}
                            <div>
                                <h3 className="font-semibold text-lg text-slate-800 mb-2">Espèces et Quantités</h3>
                                <div className="overflow-x-auto border rounded-lg">
                                    <table className="w-full text-sm text-left text-slate-500">
                                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                                            <tr>
                                                <th scope="col" className="px-4 py-3">Espèce</th>
                                                <th scope="col" className="px-4 py-3 text-right">Quantité Livrée</th>
                                                <th scope="col" className="px-4 py-3">ID Stock Proposé</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rec.stockItemsProposed.map((item, index) => (
                                                <tr key={index} className="bg-white border-b">
                                                    <td className="px-4 py-3 font-medium text-slate-900">{item.nom}</td>
                                                    <td className="px-4 py-3 text-right font-semibold">{item.quantiteLivree.toLocaleString()}</td>
                                                    <td className="px-4 py-3 font-mono text-xs">{item.generatedStockId}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                             {/* Workflow Info */}
                            <div className="p-4 border rounded-lg bg-slate-50 text-sm">
                                <h3 className="font-semibold text-lg text-slate-800 border-b pb-2 mb-4">Historique et Statut</h3>
                                 <p><strong>Statut:</strong> <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(rec.status)}`}>{rec.status}</span></p>
                                 <p className="mt-2"><strong>Saisi par:</strong> <span className="font-semibold">{rec.saisiePar}</span></p>
                                {rec.verifiePar && <p><strong>Vérifié par:</strong> <span className="font-semibold">{rec.verifiePar}</span></p>}
                                {rec.validePar && <p><strong>Validé par:</strong> <span className="font-semibold">{rec.validePar}</span></p>}
                                {rec.rejectionReason && <p className="mt-2"><strong>Motif du Rejet:</strong> <span className="font-semibold text-red-600">{rec.rejectionReason}</span></p>}
                            </div>

                        </div>
                        <div className="flex justify-end pt-6 space-x-2">
                            <button onClick={() => setDetailsModalReception(null)} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Fermer</button>
                             {canVerify && <ActionButton onClick={() => { setVerifyingReception(rec); setDetailsModalReception(null); }} icon={<CheckIcon className="w-5 h-5"/>} label="Vérifier et Transmettre" color="border-yellow-500 bg-yellow-50 text-yellow-700 hover:bg-yellow-100"/>}
                             {canValidate && <ActionButton onClick={() => { onValidateReception(rec.id); setDetailsModalReception(null); }} icon={<DoubleCheckIcon className="w-5 h-5"/>} label="Valider Réception" color="border-blue-500 bg-blue-50 text-blue-700 hover:bg-blue-100"/>}
                             {canReject && <ActionButton onClick={() => {const reason = window.prompt('Veuillez entrer le motif du rejet:'); if(reason) {onRejectReception(rec.id, reason); setDetailsModalReception(null);}}} icon={<XCircleIcon className="w-5 h-5"/>} label="Rejeter" color="border-red-500 bg-red-50 text-red-700 hover:bg-red-100"/>}
                        </div>
                    </Modal>
                )
            })()}

            {editingReception && (
                <ReceptionEditModal
                    isOpen={!!editingReception}
                    onClose={() => setEditingReception(null)}
                    reception={editingReception}
                    onSave={(updatedData) => {
                        onUpdateReception(updatedData);
                        setEditingReception(null);
                    }}
                />
            )}

            {verifyingReception && (
                <Modal
                    isOpen={!!verifyingReception}
                    onClose={() => setVerifyingReception(null)}
                    title="Confirmation de Vérification"
                >
                    <div className="space-y-4">
                        <p>
                            Voulez-vous vraiment vérifier la réception pour le marché
                            <strong className="mx-1">{verifyingReception.numMarcheFourniture}</strong>
                            et la transmettre pour validation ? Cette action ne peut pas être annulée.
                        </p>
                        <div className="flex justify-end pt-4 space-x-2">
                            <button onClick={() => setVerifyingReception(null)} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                            <button
                                onClick={() => {
                                    onVerifyReception(verifyingReception.id);
                                    setVerifyingReception(null);
                                }}
                                className="px-4 py-2 bg-yellow-500 text-white rounded-md hover:bg-yellow-600"
                            >
                                Confirmer et Vérifier
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default ReceptionTab;
