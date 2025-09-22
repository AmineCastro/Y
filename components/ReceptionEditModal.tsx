
import React, { useState, useMemo, useEffect } from 'react';
import { Reception, ReceptionType, StockType } from '../types';
import Modal from './common/Modal';
import PlusIcon from './icons/PlusIcon';
import TrashIcon from './icons/TrashIcon';

// Mock data, same as in ReceptionTab. In a real app, this would be shared/fetched.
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


interface ReceptionEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    reception: Reception;
    onSave: (updatedReception: Reception) => void;
}

type EspeceEditState = {
    id: number;
    nom: string;
    quantiteLivree: string;
};

const ReceptionEditModal: React.FC<ReceptionEditModalProps> = ({ isOpen, onClose, reception, onSave }) => {
    const [dateReception, setDateReception] = useState('');
    const [typeReception, setTypeReception] = useState<ReceptionType>(ReceptionType.PROVISOIRE_PARTIELLE_1);
    const [especes, setEspeces] = useState<EspeceEditState[]>([]);
    const [error, setError] = useState('');
    
    useEffect(() => {
        if (reception) {
            setDateReception(reception.dateReception);
            setTypeReception(reception.typeReception);
            setEspeces(reception.stockItemsProposed.map((item, index) => ({
                id: Date.now() + index, // unique ID for react key
                nom: item.nom,
                quantiteLivree: String(item.quantiteLivree),
            })));
            setError('');
        }
    }, [reception, isOpen]);

    const selectedMarket = useMemo(() => MOCK_MARKETS.find(m => m.num === reception.numMarcheFourniture), [reception.numMarcheFourniture]);
    const selectedPepiniere = useMemo(() => MOCK_PEPINIERES.find(p => p.nom === reception.pepiniere), [reception.pepiniere]);

    const generateStockId = (espece: string, annee: number, type: StockType): string => {
        if (!selectedPepiniere || !selectedMarket || !espece) return "Génération ID impossible";
        const especeCode = MOCK_ESPECES_CODES[espece] || '??';
        const pepiniereCode = `${selectedPepiniere.codeRegion}-${selectedPepiniere.code}`;
        const marketNum = selectedMarket.num.split('/')[0];
        const anneeShort = annee.toString().slice(-2);
        const typeCode = type === StockType.NOUVEAU ? 'N' : type === StockType.RESIDUEL ? 'R' : 'S';
        return `${especeCode}.${pepiniereCode}.${marketNum}/ANEF/${annee}(${anneeShort}).${typeCode}`;
    };
    
    const handleAddEspece = () => {
        setEspeces([...especes, { id: Date.now(), nom: '', quantiteLivree: '' }]);
    };

    const handleRemoveEspece = (id: number) => {
        setEspeces(especes.filter(e => e.id !== id));
    };

    const handleEspeceChange = (id: number, field: keyof EspeceEditState, value: string) => {
        setEspeces(especes.map(e => e.id === id ? { ...e, [field]: value } : e));
    };

    const handleSubmit = () => {
        setError('');
        if (especes.some(e => !e.nom || !e.quantiteLivree || parseInt(e.quantiteLivree) <= 0)) {
            setError("Veuillez remplir toutes les informations sur les espèces (nom et quantité > 0).");
            return;
        }

        const anneeLivraison = parseInt(dateReception.split('-')[0]);
        const updatedReception: Reception = {
            ...reception,
            dateReception,
            typeReception,
            stockItemsProposed: especes.map(e => ({
                nom: e.nom,
                quantiteLivree: parseInt(e.quantiteLivree),
                generatedStockId: generateStockId(e.nom, anneeLivraison, StockType.NOUVEAU)
            })),
        };
        onSave(updatedReception);
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Modifier la Réception - ${reception.numMarcheFourniture}`}>
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
                    <div>
                        <label className="block text-sm font-medium text-slate-500">N° Marché</label>
                        <p className="font-semibold text-slate-800">{reception.numMarcheFourniture}</p>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-slate-500">Pépinière</label>
                        <p className="font-semibold text-slate-800">{reception.pepiniere}</p>
                    </div>
                     <div>
                        <label htmlFor="dateReception-edit" className="block text-sm font-medium text-slate-700">Date de réception</label>
                        <input type="date" id="dateReception-edit" value={dateReception} onChange={e => setDateReception(e.target.value)} required className="mt-1 block w-full pl-3 pr-2 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md"/>
                    </div>
                    <div>
                        <label htmlFor="typeReception-edit" className="block text-sm font-medium text-slate-700">Type de réception</label>
                        <select id="typeReception-edit" value={typeReception} onChange={e => setTypeReception(e.target.value as ReceptionType)} required className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md">
                            {Object.values(ReceptionType).map(rt => <option key={rt} value={rt}>{rt}</option>)}
                        </select>
                    </div>
                </div>

                <div className="space-y-4 p-4 border rounded-lg bg-slate-50">
                    <h3 className="font-semibold text-lg text-slate-800 border-b pb-2 mb-4">Espèces et Quantités</h3>
                    <div className="space-y-3 max-h-[20rem] overflow-y-auto pr-2">
                        {especes.map((espece) => (
                            <div key={espece.id} className="p-3 border bg-white rounded-lg shadow-sm">
                                <div className="grid grid-cols-12 gap-2 items-center">
                                    <div className="col-span-6">
                                        <label className="block text-xs font-medium text-slate-600">Espèce</label>
                                        <select value={espece.nom} onChange={e => handleEspeceChange(espece.id, 'nom', e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md shadow-sm sm:text-sm" required>
                                            <option value="">Choisir...</option>
                                            {selectedMarket?.especes.map(e => <option key={e.nom} value={e.nom}>{e.nom}</option>)}
                                        </select>
                                    </div>
                                    <div className="col-span-5">
                                        <label className="block text-xs font-medium text-slate-600">Q. Livrée</label>
                                        <input type="number" min="0" value={espece.quantiteLivree} onChange={e => handleEspeceChange(espece.id, 'quantiteLivree', e.target.value)} className="mt-1 block w-full border-slate-300 rounded-md shadow-sm sm:text-sm text-right" required/>
                                    </div>
                                    <div className="col-span-1 flex justify-end self-end">
                                        <button type="button" onClick={() => handleRemoveEspece(espece.id)} className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-100"><TrashIcon className="w-4 h-4"/></button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button type="button" onClick={handleAddEspece} className="flex items-center space-x-1 text-sm font-medium text-emerald-600 hover:text-emerald-800 disabled:opacity-50" disabled={!selectedMarket}>
                        <PlusIcon className="w-4 h-4"/><span>Ajouter une espèce</span>
                    </button>
                </div>
                {error && <div className="p-3 text-sm text-red-700 bg-red-100 rounded-md">{error}</div>}
                <div className="flex justify-end pt-4 space-x-2">
                    <button onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                    <button onClick={handleSubmit} className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700">Enregistrer les Modifications</button>
                </div>
            </div>
        </Modal>
    );
};

export default ReceptionEditModal;
