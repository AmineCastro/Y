
import React, { useState, useMemo, useEffect } from 'react';
import { NationalProgramItem, AdjustmentRates, User } from '../types';
import InfoIcon from './icons/InfoIcon';

interface ProgrammationTabProps {
    currentUser: User;
    program: NationalProgramItem[];
    defaultRates: AdjustmentRates;
    dranefRates: { [dranef: string]: AdjustmentRates };
    onAdjust: (dranef: string, newRates: AdjustmentRates) => void;
    onValidate: () => void;
    onDranefValidate: (dranef: string) => void;
}

const RateSlider: React.FC<{ label: string, hint: string, value: number, onChange: (value: number) => void, disabled: boolean }> = ({ label, hint, value, onChange, disabled }) => (
    <div>
        <label className={`block text-sm font-medium ${disabled ? 'text-slate-400' : 'text-slate-700'}`}>{label}</label>
        <div className="flex items-center space-x-4 mt-1">
            <input
                type="range"
                min="0"
                max="100"
                value={value}
                onChange={(e) => onChange(parseInt(e.target.value, 10))}
                disabled={disabled}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
            />
            <span className={`text-sm font-semibold w-12 text-right ${disabled ? 'text-slate-400' : 'text-slate-800'}`}>{value}%</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">{hint}</p>
    </div>
);

const ProgrammationTab: React.FC<ProgrammationTabProps> = ({ currentUser, program, defaultRates, dranefRates, onAdjust, onValidate, onDranefValidate }) => {
    const [selectedDranef, setSelectedDranef] = useState<string>('');
    const [localRates, setLocalRates] = useState<AdjustmentRates>(defaultRates);
    
    const isSSP = currentUser.role === 'SSP';

    const dranefOptions = useMemo(() => [...new Set(program.map(p => p.dranef))].sort(), [program]);

    useEffect(() => {
        if (!selectedDranef) {
            setLocalRates(defaultRates);
        } else {
            setLocalRates(dranefRates[selectedDranef] || defaultRates);
        }
    }, [selectedDranef, dranefRates, defaultRates]);

    const handleRateChange = (field: keyof AdjustmentRates, value: number) => {
        setLocalRates(prev => ({ ...prev, [field]: value }));
    };
    
    const handleApplyAdjustment = () => {
        if (selectedDranef) {
            onAdjust(selectedDranef, localRates);
        }
    };

    const hasAdjustedItems = useMemo(() => program.some(p => p.statut === 'Ajusté'), [program]);

    const getStatusCellStyle = (status: NationalProgramItem['statut']) => {
        switch (status) {
            case 'Validé par DRANEF': return 'bg-green-100 text-green-800';
            case 'Validé par SSP': return 'bg-yellow-100 text-yellow-800';
            case 'Ajusté': return 'bg-blue-100 text-blue-800';
            case 'Non ajusté': return 'bg-slate-100 text-slate-800';
            default: return '';
        }
    };

    const dranefProgram = useMemo(() => {
        if (isSSP || !currentUser.dranef) return [];
        return program.filter(p => p.dranef === currentUser.dranef && (p.statut === 'Validé par SSP' || p.statut === 'Validé par DRANEF'));
    }, [program, currentUser, isSSP]);

    const canDranefValidate = useMemo(() => {
        return dranefProgram.some(p => p.statut === 'Validé par SSP');
    }, [dranefProgram]);

    if (!isSSP) {
        return (
            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700">Programme Régional Ajusté par la Centrale</h2>
                <p className="text-sm text-slate-500 my-4">Voici le programme de reboisement pour votre région, tel qu'ajusté et validé par le SSP. Veuillez l'examiner et le valider pour finaliser la programmation.</p>
                <div className="overflow-x-auto border rounded-lg max-h-[60vh]">
                    <table className="w-full text-sm text-left text-slate-500">
                         <thead className="text-xs text-slate-700 uppercase bg-slate-100 sticky top-0">
                            <tr>
                                <th scope="col" className="px-4 py-3">Espèce</th>
                                <th scope="col" className="px-4 py-3 text-right">Besoin Initial</th>
                                <th scope="col" className="px-4 py-3 text-right">Stock Résiduel</th>
                                <th scope="col" className="px-4 py-3 text-right">Besoin Ajusté (Validé SSP)</th>
                                <th scope="col" className="px-4 py-3 text-right">Écart (Plants à produire)</th>
                                <th scope="col" className="px-4 py-3">Statut de Production</th>
                                <th scope="col" className="px-4 py-3">Statut</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {dranefProgram.map((item) => {
                                const ecart = item.besoinAjuste - item.stockResiduel;
                                return (
                                     <tr key={item.espece} className="border-b hover:bg-slate-50">
                                        <td className="px-4 py-3 font-medium text-slate-900">{item.espece}</td>
                                        <td className="px-4 py-3 text-right">{item.besoinInitial.toLocaleString()}</td>
                                        <td className="px-4 py-3 text-right font-semibold text-amber-700">{item.stockResiduel.toLocaleString()}</td>
                                        <td className="px-4 py-3 text-right font-semibold text-blue-700">{item.besoinAjuste.toLocaleString()}</td>
                                        <td className={`px-4 py-3 text-right font-bold ${ecart > 0 ? 'text-red-600' : 'text-green-600'}`}>{ecart.toLocaleString()}</td>
                                        <td className="px-4 py-3">
                                            {ecart > 0 ? (
                                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800 whitespace-nowrap">
                                                    À produire (AO / Marché)
                                                </span>
                                            ) : (
                                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800 whitespace-nowrap">
                                                    Surplus de plants
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(item.statut)}`}>
                                                {item.statut}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {canDranefValidate && (
                    <div className="mt-6 flex justify-end">
                        <button
                            onClick={() => onDranefValidate(currentUser.dranef as string)}
                            className="px-6 py-2 font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
                        >
                            Valider le Programme Régional
                        </button>
                    </div>
                )}
            </div>
        );
    }
    
    return (
        <div className="bg-white p-6 rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold text-slate-700">Programmation et Ajustement du Programme National</h2>
            <div className="flex items-start space-x-2 bg-slate-50 p-4 rounded-lg border my-4 text-sm text-slate-600">
                <InfoIcon className="w-5 h-5 mt-0.5 text-slate-500 flex-shrink-0"/>
                <p>
                    Cet outil permet au SSP de synthétiser les besoins régionaux, d'ajuster le programme national en fonction des taux de performance des marchés et du stock résiduel, puis de valider le programme final qui sera communiqué aux DRANEF pour validation définitive.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
                <div className="lg:col-span-2">
                    <h3 className="text-xl font-semibold text-slate-600 mb-4">Synthèse Nationale</h3>
                    <div className="overflow-x-auto border rounded-lg max-h-[60vh]">
                        <table className="w-full text-sm text-left text-slate-500">
                            <thead className="text-xs text-slate-700 uppercase bg-slate-100 sticky top-0">
                                <tr>
                                    <th scope="col" className="px-4 py-3">DRANEF</th>
                                    <th scope="col" className="px-4 py-3">Espèce</th>
                                    <th scope="col" className="px-4 py-3 text-right">Besoin Initial</th>
                                    <th scope="col" className="px-4 py-3 text-right">Stock Résiduel</th>
                                    <th scope="col" className="px-4 py-3 text-right">Besoin Ajusté</th>
                                    <th scope="col" className="px-4 py-3 text-right">Écart (Plants à produire)</th>
                                    <th scope="col" className="px-4 py-3">Statut</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white">
                                {program.map((item, index) => {
                                    const ecart = item.besoinAjuste - item.stockResiduel;
                                    return (
                                        <tr key={`${item.dranef}-${item.espece}`} className="border-b hover:bg-slate-50">
                                            <td className="px-4 py-3 font-medium text-slate-900">{item.dranef}</td>
                                            <td className="px-4 py-3">{item.espece}</td>
                                            <td className="px-4 py-3 text-right">{item.besoinInitial.toLocaleString()}</td>
                                            <td className="px-4 py-3 text-right font-semibold text-amber-700">{item.stockResiduel.toLocaleString()}</td>
                                            <td className="px-4 py-3 text-right font-semibold text-blue-700">{item.besoinAjuste.toLocaleString()}</td>
                                            <td className={`px-4 py-3 text-right font-bold ${ecart > 0 ? 'text-red-600' : 'text-green-600'}`}>{ecart.toLocaleString()}</td>
                                            <td className="px-4 py-3">
                                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusCellStyle(item.statut)}`}>
                                                    {item.statut}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="lg:col-span-1">
                    <div className="p-4 border rounded-lg bg-slate-50 sticky top-24">
                        <h3 className="text-xl font-semibold text-slate-600 mb-4">Panneau d'Ajustement</h3>
                        
                        <div>
                            <label htmlFor="dranef-select" className="block text-sm font-medium text-slate-700">Sélectionner une DRANEF</label>
                            <select 
                                id="dranef-select"
                                value={selectedDranef}
                                onChange={e => setSelectedDranef(e.target.value)}
                                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md"
                            >
                                <option value="">Choisir une DRANEF...</option>
                                {dranefOptions.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>

                        <div className="space-y-4 mt-4">
                            <RateSlider label="Taux d'attribution (T_a)" hint="Pourcentage des marchés attribués." value={localRates.attribution} onChange={v => handleRateChange('attribution', v)} disabled={!selectedDranef} />
                            <RateSlider label="Taux d'opposition (T_o)" hint="Pourcentage des oppositions aux travaux." value={localRates.opposition} onChange={v => handleRateChange('opposition', v)} disabled={!selectedDranef} />
                            <RateSlider label="Taux de désistement (T_d)" hint="Pourcentage des désistements des titulaires." value={localRates.desistement} onChange={v => handleRateChange('desistement', v)} disabled={!selectedDranef} />
                            <RateSlider label="Taux d'ajournement (T_aj)" hint="Pourcentage des marchés ajournés." value={localRates.ajournement} onChange={v => handleRateChange('ajournement', v)} disabled={!selectedDranef} />
                        </div>
                        <div className="mt-6 p-2 bg-slate-200 rounded text-xs text-center text-slate-600">
                            <p><strong>Formule:</strong> B.Ajusté = B.Initial × T_a × (1 - (T_o + T_d + T_aj))</p>
                        </div>
                        <div className="mt-6 space-y-3">
                             <button
                                onClick={handleApplyAdjustment}
                                disabled={!selectedDranef}
                                className="w-full px-4 py-2 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed"
                            >
                                {selectedDranef ? `Appliquer à ${selectedDranef}` : 'Appliquer l\'Ajustement'}
                            </button>
                             <button
                                onClick={onValidate}
                                disabled={!hasAdjustedItems}
                                className="w-full px-4 py-2 font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:bg-slate-400 disabled:cursor-not-allowed"
                            >
                                Valider et Notifier les DRANEF
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProgrammationTab;
