
import React, { useState, useMemo, useEffect } from 'react';
import { StockItem, User, StockEvaluation, StockEvaluationStatus } from '../types';
import Modal from './common/Modal';
import EyeIcon from './icons/EyeIcon';
import CheckIcon from './icons/CheckIcon';
import DoubleCheckIcon from './icons/DoubleCheckIcon';
import XCircleIcon from './icons/XCircleIcon';


interface StockEvaluationTabProps {
    currentUser: User;
    stock: StockItem[];
    evaluations: StockEvaluation[];
    onCreateEvaluation: (evaluation: Omit<StockEvaluation, 'id' | 'status' | 'saisiePar'>) => void;
    onVerifyEvaluation: (evaluationId: string) => void;
    onRejectEvaluation: (evaluationId: string, reason: string) => void;
    onValidateEvaluation: (evaluationId: string) => void;
}

const MOTIFS = [
    'mortalité',
    'croissance excessive',
    'maladie',
    'raisons physiologiques',
    'inadapté au programme régulier de reboisement (en cas de réaffectation)',
    'autre',
];

const StockEvaluationTab: React.FC<StockEvaluationTabProps> = ({ currentUser, stock, evaluations, onCreateEvaluation, onVerifyEvaluation, onRejectEvaluation, onValidateEvaluation }) => {
    // Filters
    const [pepiniere, setPepiniere] = useState('');
    const [espece, setEspece] = useState('');
    const [marche, setMarche] = useState('');
    const [annee, setAnnee] = useState('');
    const [selectedStockId, setSelectedStockId] = useState<string | null>(null);

    // Form State
    const [evaluationDate, setEvaluationDate] = useState(new Date().toISOString().split('T')[0]);
    const [updateType, setUpdateType] = useState<'Ajout' | 'Déduction'>('Déduction');
    const [quantityStr, setQuantityStr] = useState('');
    const [motif, setMotif] = useState('');
    const [autreMotif, setAutreMotif] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');

    // UI State
    const [detailsModalEvaluation, setDetailsModalEvaluation] = useState<StockEvaluation | null>(null);
    const canCreate = ['SGF', 'DPANEF', 'CGF'].includes(currentUser.role);

    // Cascading Filter Options
    const pepiniereOptions = useMemo(() => [...new Set(stock.map(s => s.pepiniere))].sort(), [stock]);
    const especeOptions = useMemo(() => pepiniere ? [...new Set(stock.filter(s => s.pepiniere === pepiniere).map(s => s.espece))].sort() : [], [stock, pepiniere]);
    const marcheOptions = useMemo(() => (pepiniere && espece) ? [...new Set(stock.filter(s => s.pepiniere === pepiniere && s.espece === espece).map(s => s.numMarcheFourniture).filter((m): m is string => !!m))].sort() : [], [stock, pepiniere, espece]);
    const anneeOptions = useMemo(() => (pepiniere && espece && marche) ? [...new Set(stock.filter(s => s.pepiniere === pepiniere && s.espece === espece && s.numMarcheFourniture === marche).map(s => s.anneeLivraison.toString()))].sort() : [], [stock, pepiniere, espece, marche]);

    useEffect(() => { setEspece(''); setMarche(''); setAnnee(''); setSelectedStockId(null); }, [pepiniere]);
    useEffect(() => { setMarche(''); setAnnee(''); setSelectedStockId(null); }, [espece]);
    useEffect(() => { setAnnee(''); setSelectedStockId(null); }, [marche]);
    useEffect(() => { setSelectedStockId(null); }, [annee]);

    const filteredStockItems = useMemo(() => {
        if (!pepiniere || !espece || !marche || !annee) return [];
        return stock.filter(s => s.pepiniere === pepiniere && s.espece === espece && s.numMarcheFourniture === marche && s.anneeLivraison.toString() === annee);
    }, [stock, pepiniere, espece, marche, annee]);

    const selectedStockItem = useMemo(() => stock.find(s => s.id === selectedStockId), [stock, selectedStockId]);

    const resetForm = () => {
        setUpdateType('Déduction');
        setQuantityStr('');
        setMotif('');
        setAutreMotif('');
        setErrorMessage('');
        setEvaluationDate(new Date().toISOString().split('T')[0]);
    };

    useEffect(() => { if (selectedStockId) resetForm(); }, [selectedStockId]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage('');
        setSuccessMessage('');
        const quantityNum = parseInt(quantityStr, 10);

        if (!selectedStockItem || !evaluationDate || !motif || !quantityStr || quantityNum <= 0) {
            setErrorMessage('Veuillez remplir tous les champs obligatoires.'); return;
        }
        const finalMotif = motif === 'autre' ? autreMotif.trim() : motif;
        if (!finalMotif) {
            setErrorMessage('Veuillez préciser le motif.'); return;
        }
        if (updateType === 'Déduction' && quantityNum > selectedStockItem.quantite) {
            setErrorMessage('La quantité à déduire ne peut pas être supérieure à la quantité en stock.'); return;
        }

        const evalData: Omit<StockEvaluation, 'id' | 'status' | 'saisiePar'> = {
            stockItemId: selectedStockItem.id,
            stockItemStockId: selectedStockItem.stockId,
            dranef: selectedStockItem.dranef,
            pepiniere: selectedStockItem.pepiniere,
            espece: selectedStockItem.espece,
            evaluationDate,
            updateType,
            quantity: quantityNum,
            motif: finalMotif,
        };

        onCreateEvaluation(evalData);
        setSuccessMessage(`Demande d'évaluation pour ${selectedStockItem.stockId} soumise pour vérification.`);
        resetForm();
        setSelectedStockId(null);
        setTimeout(() => setSuccessMessage(''), 5000);
    };

    const getStatusCellStyle = (status: StockEvaluationStatus) => {
        switch (status) {
            case StockEvaluationStatus.VALIDATED: return 'bg-green-100 text-green-800';
            case StockEvaluationStatus.PENDING_VALIDATION: return 'bg-blue-100 text-blue-800';
            case StockEvaluationStatus.PENDING_VERIFICATION: return 'bg-yellow-100 text-yellow-800';
            case StockEvaluationStatus.REJECTED: return 'bg-red-100 text-red-800';
            default: return 'bg-slate-100 text-slate-800';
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
                    <h2 className="text-2xl font-bold text-slate-700 mb-2">Saisir une Évaluation de Stock</h2>
                    <p className="text-sm text-slate-500 mb-6">Créer une demande d'ajustement de stock qui sera soumise à la vérification et validation hiérarchique.</p>
                    <form onSubmit={handleSubmit} className="space-y-8">
                        <div className="p-4 border border-slate-200 rounded-lg">
                            <h3 className="text-lg font-semibold text-slate-800 mb-4">1. Sélectionner le lot de stock</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div><label className="block text-sm font-medium text-slate-700">Pépinière</label><select value={pepiniere} onChange={e => setPepiniere(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md"><option value="">Choisir...</option>{pepiniereOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}</select></div>
                                <div><label className="block text-sm font-medium text-slate-700">Espèce</label><select value={espece} onChange={e => setEspece(e.target.value)} disabled={!pepiniere} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md disabled:bg-slate-50"><option value="">Choisir...</option>{especeOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}</select></div>
                                <div><label className="block text-sm font-medium text-slate-700">N° Marché</label><select value={marche} onChange={e => setMarche(e.target.value)} disabled={!espece} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md disabled:bg-slate-50"><option value="">Choisir...</option>{marcheOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}</select></div>
                                <div><label className="block text-sm font-medium text-slate-700">Année</label><select value={annee} onChange={e => setAnnee(e.target.value)} disabled={!marche} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md disabled:bg-slate-50"><option value="">Choisir...</option>{anneeOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}</select></div>
                            </div>
                            {filteredStockItems.length > 0 && (
                                <div className="mt-4"><h4 className="text-sm font-medium text-slate-700 mb-2">Lot(s) correspondant(s):</h4><div className="space-y-2 max-h-40 overflow-y-auto pr-2">{filteredStockItems.map(item => (<label key={item.id} className={`flex items-center p-3 border rounded-md cursor-pointer transition-colors ${selectedStockId === item.id ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 hover:bg-slate-100'}`}><input type="radio" name="stock-item-selection" value={item.id} checked={selectedStockId === item.id} onChange={e => setSelectedStockId(e.target.value)} className="h-4 w-4 text-emerald-600 border-slate-300 focus:ring-emerald-500" /><div className="ml-3 text-sm flex-grow grid grid-cols-3 gap-x-4"><p><span className="font-semibold text-slate-800">{item.stockId}</span></p><p><span className="font-medium">{item.type}</span></p><p>Disponible: <span className="font-bold text-slate-900">{item.quantite.toLocaleString()}</span></p></div></label>))}</div></div>
                            )}
                        </div>

                        {selectedStockItem && (
                            <div className="p-4 border border-slate-200 rounded-lg">
                                <h3 className="text-lg font-semibold text-slate-800 mb-4">2. Renseigner l'évaluation pour <span className="text-emerald-700">{selectedStockItem.stockId}</span></h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                                    <div className="space-y-4">
                                        <div><label htmlFor="evaluationDate" className="block text-sm font-medium text-slate-700">Date d'évaluation *</label><input type="date" id="evaluationDate" value={evaluationDate} onChange={e => setEvaluationDate(e.target.value)} className="mt-1 block w-full pl-3 pr-2 py-2 text-base border-slate-300 rounded-md" required /></div>
                                        <div><label htmlFor="updateType" className="block text-sm font-medium text-slate-700">Type de mise à jour *</label><select id="updateType" value={updateType} onChange={e => setUpdateType(e.target.value as 'Ajout' | 'Déduction')} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 rounded-md"><option>Déduction</option><option>Ajout</option></select></div>
                                        <div><label htmlFor="quantity" className="block text-sm font-medium text-slate-700">Quantité *</label><input type="number" id="quantity" value={quantityStr} onChange={e => setQuantityStr(e.target.value)} min="1" className="mt-1 block w-full border-slate-300 rounded-md" required /></div>
                                    </div>
                                    <div className="space-y-4">
                                       <div><label htmlFor="motif" className="block text-sm font-medium text-slate-700">Motif de mise à jour *</label><select id="motif" value={motif} onChange={e => setMotif(e.target.value)} className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 rounded-md" required><option value="">Choisir...</option>{MOTIFS.map(m => <option key={m} value={m} className="capitalize">{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}</select></div>
                                        {motif === 'autre' && (<div><label htmlFor="autreMotif" className="block text-sm font-medium text-slate-700">Préciser "autre"</label><input type="text" id="autreMotif" value={autreMotif} onChange={e => setAutreMotif(e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md" required/></div>)}
                                    </div>
                                </div>
                            </div>
                        )}
                        {successMessage && <div className="mt-4 p-3 text-sm text-green-700 bg-green-100 rounded-md" role="alert">{successMessage}</div>}
                        {errorMessage && <div className="mt-4 p-3 text-sm text-red-700 bg-red-100 rounded-md" role="alert">{errorMessage}</div>}
                        <div className="flex justify-end pt-4">
                            <button type="submit" disabled={!selectedStockItem} className="px-6 py-2 font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:bg-slate-400">
                                Soumettre pour Vérification
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700 mb-4">Suivi des Évaluations de Stock</h2>
                <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th scope="col" className="px-4 py-3">ID Stock</th>
                                <th scope="col" className="px-4 py-3">Type</th>
                                <th scope="col" className="px-4 py-3 text-right">Quantité</th>
                                <th scope="col" className="px-4 py-3">Saisi par</th>
                                <th scope="col" className="px-4 py-3">Statut</th>
                                <th scope="col" className="px-4 py-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {evaluations.length > 0 ? evaluations.map((ev) => (
                                <tr key={ev.id} className="bg-white border-b hover:bg-slate-50">
                                    <td className="px-4 py-3 font-mono text-xs">{ev.stockItemStockId}</td>
                                    <td className="px-4 py-3"><span className={`font-semibold ${ev.updateType === 'Ajout' ? 'text-green-600' : 'text-red-600'}`}>{ev.updateType}</span></td>
                                    <td className="px-4 py-3 font-semibold text-right">{ev.quantity.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-xs">{ev.saisiePar}</td>
                                    <td className="px-4 py-3"><span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(ev.status)}`}>{ev.status}</span></td>
                                    <td className="px-4 py-3">
                                        <button onClick={() => setDetailsModalEvaluation(ev)} className="flex items-center space-x-1 text-sm font-medium text-emerald-600 hover:text-emerald-800">
                                            <EyeIcon className="w-4 h-4"/> <span>Voir Détails</span>
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr><td colSpan={6} className="text-center py-8 text-slate-500">Aucune demande d'évaluation en cours.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
            {detailsModalEvaluation && (() => {
                const ev = detailsModalEvaluation;
                const canVerify = currentUser.role === 'DRANEF' && ev.status === StockEvaluationStatus.PENDING_VERIFICATION && ev.dranef === currentUser.dranef;
                const canValidate = currentUser.role === 'SSP' && ev.status === StockEvaluationStatus.PENDING_VALIDATION;
                const canReject = canVerify || canValidate;
                return (
                <Modal isOpen={!!ev} onClose={() => setDetailsModalEvaluation(null)} title={`Détails Évaluation - ${ev.stockItemStockId}`}>
                    <div className="space-y-6">
                        <div className="p-4 border rounded-lg bg-slate-50 text-sm">
                             <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                <p><strong>ID Stock:</strong> {ev.stockItemStockId}</p>
                                <p><strong>Pépinière:</strong> {ev.pepiniere}</p>
                                <p><strong>Espèce:</strong> {ev.espece}</p>
                                <p><strong>DRANEF:</strong> {ev.dranef}</p>
                                <p><strong>Date d'éval:</strong> {new Date(ev.evaluationDate).toLocaleDateString()}</p>
                                <p><strong>Type d'op:</strong> <span className={`font-semibold ${ev.updateType === 'Ajout' ? 'text-green-600' : 'text-red-600'}`}>{ev.updateType} de {ev.quantity.toLocaleString()}</span></p>
                                <p className="col-span-2"><strong>Motif:</strong> {ev.motif}</p>
                            </div>
                        </div>
                         <div className="p-4 border rounded-lg bg-slate-50 text-sm">
                            <h3 className="font-semibold text-lg text-slate-800 border-b pb-2 mb-4">Historique et Statut</h3>
                            <p><strong>Statut:</strong> <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(ev.status)}`}>{ev.status}</span></p>
                            <p className="mt-2"><strong>Saisi par:</strong> <span className="font-semibold">{ev.saisiePar}</span></p>
                            {ev.verifiePar && <p><strong>Vérifié par (DRANEF):</strong> <span className="font-semibold">{ev.verifiePar}</span></p>}
                            {ev.validePar && <p><strong>Validé par (SSP):</strong> <span className="font-semibold">{ev.validePar}</span></p>}
                            {ev.rejectionReason && <p className="mt-2"><strong>Motif du Rejet:</strong> <span className="font-semibold text-red-600">{ev.rejectionReason}</span></p>}
                        </div>
                    </div>
                    <div className="flex justify-end pt-6 space-x-2">
                        <button onClick={() => setDetailsModalEvaluation(null)} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Fermer</button>
                        {canVerify && <ActionButton onClick={() => { onVerifyEvaluation(ev.id); setDetailsModalEvaluation(null); }} icon={<CheckIcon className="w-5 h-5"/>} label="Vérifier et Transmettre" color="border-yellow-500 bg-yellow-50 text-yellow-700 hover:bg-yellow-100"/>}
                        {canValidate && <ActionButton onClick={() => { onValidateEvaluation(ev.id); setDetailsModalEvaluation(null); }} icon={<DoubleCheckIcon className="w-5 h-5"/>} label="Valider Mise à Jour" color="border-blue-500 bg-blue-50 text-blue-700 hover:bg-blue-100"/>}
                        {canReject && <ActionButton onClick={() => {const reason = window.prompt('Motif du rejet:'); if(reason) {onRejectEvaluation(ev.id, reason); setDetailsModalEvaluation(null);}}} icon={<XCircleIcon className="w-5 h-5"/>} label="Rejeter" color="border-red-500 bg-red-50 text-red-700 hover:bg-red-100"/>}
                    </div>
                </Modal>
            )
            })()}
        </div>
    );
};

export default StockEvaluationTab;