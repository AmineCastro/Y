
import React, { useMemo, useState } from 'react';
import { StockItem, StockType, BonSortie, BonEnlevement, BonEnlevementStatus, Pepiniere } from '../types';
import EditIcon from './icons/EditIcon';
import TrashIcon from './icons/TrashIcon';
import WarehouseIcon from './icons/WarehouseIcon';
import MapIcon from './icons/MapIcon';
import PepinieresMap from './PepinieresMap';

interface StockTabProps {
    stock: StockItem[];
    setStock: React.Dispatch<React.SetStateAction<StockItem[]>>;
    bonsSortie: BonSortie[];
    bonsEnlevement: BonEnlevement[];
    pepinieres: Pepiniere[];
}

const StatCard: React.FC<{ title: string; data: { [key: string]: number }; color: string; delay: number }> = ({ title, data, color, delay }) => {
    // FIX: Explicitly type `sortedData` to ensure correct type inference for `sort` and `map` callbacks, resolving arithmetic errors.
    const sortedData: [string, number][] = Object.entries(data).sort((a, b) => b[1] - a[1]);
    const maxValue = sortedData.length > 0 ? sortedData[0][1] : 0;

    return (
        <div 
            className="border rounded-lg p-4 bg-slate-50 h-full animate-fadeInUp"
            style={{ animationDelay: `${delay}ms` }}
        >
            <h3 className="font-semibold text-slate-600 mb-3">{title}</h3>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-2">
                {sortedData.map(([label, value]) => (
                    <div key={label}>
                        <div className="flex justify-between text-sm mb-1">
                            <span className="font-medium text-slate-700 truncate" title={label}>{label}</span>
                            <span className="font-semibold text-slate-800 flex-shrink-0 ml-2">{value.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-2.5">
                            <div className={`${color} h-2.5 rounded-full transition-all duration-500 ease-out`} style={{ width: `${maxValue > 0 ? (value / maxValue) * 100 : 0}%` }}></div>
                        </div>
                    </div>
                ))}
                 {sortedData.length === 0 && (
                    <p className="text-sm text-slate-500 text-center pt-8">Aucune donnée disponible.</p>
                )}
            </div>
        </div>
    );
};


const StockTab: React.FC<StockTabProps> = ({ stock, setStock, bonsSortie, bonsEnlevement, pepinieres }) => {
    const [view, setView] = useState<'table' | 'map'>('table');
    const handleEdit = (id: string) => alert(`Editing stock ${id}`);
    const handleDelete = (id: string) => {
        if (window.confirm('Are you sure you want to delete this stock item?')) {
            setStock(currentStock => currentStock.filter(item => item.id !== id));
        }
    };

    const quantiteEnleveeMap = useMemo(() => {
        const map = new Map<string, number>();
        bonsSortie.forEach(bs => {
            bs.items.forEach(item => {
                map.set(item.stockItemId, (map.get(item.stockItemId) || 0) + item.quantiteSortie);
            });
        });
        return map;
    }, [bonsSortie]);

    const quantiteReserveeConfirmeeMap = useMemo(() => {
        const map = new Map<string, number>();
        bonsEnlevement.forEach(be => {
            if (be.status !== BonEnlevementStatus.REJECTED) {
                be.sources.forEach(source => {
                    map.set(source.stockItemId, (map.get(source.stockItemId) || 0) + source.quantiteAllouee);
                });
            }
        });
        return map;
    }, [bonsEnlevement]);

    const statsBySpecies = useMemo(() => {
        // FIX: Explicitly type the accumulator to ensure the resulting object has the correct type.
        return stock.reduce((acc: { [key: string]: number }, item) => {
            acc[item.espece] = (acc[item.espece] || 0) + item.quantiteInitiale;
            return acc;
        }, {});
    }, [stock]);

    const statsByNursery = useMemo(() => {
        // FIX: Explicitly type the accumulator to ensure the resulting object has the correct type.
        return stock.reduce((acc: { [key: string]: number }, item) => {
            acc[item.pepiniere] = (acc[item.pepiniere] || 0) + item.quantiteInitiale;
            return acc;
        }, {});
    }, [stock]);

    const statsByType = useMemo(() => {
        // FIX: Explicitly type the accumulator to ensure the resulting object has the correct type.
        return stock.reduce((acc: { [key: string]: number }, item) => {
            acc[item.type] = (acc[item.type] || 0) + item.quantiteInitiale;
            return acc;
        }, {});
    }, [stock]);


    return (
        <div className="space-y-8">
            <div className="bg-white p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-bold text-slate-700 mb-4">Statistiques du Stock Global</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <StatCard title="Par Espèce" data={statsBySpecies} color="bg-emerald-500" delay={0} />
                    <StatCard title="Par Pépinière" data={statsByNursery} color="bg-sky-500" delay={100} />
                    <StatCard title="Par Type" data={statsByType} color="bg-amber-500" delay={200} />
                </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-lg">
                <div className="flex justify-between items-center mb-6 border-b pb-4">
                    <h2 className="text-2xl font-bold text-slate-700">Gestion du Stock</h2>
                    <div className="flex space-x-1 bg-slate-100 p-1 rounded-lg">
                        <button 
                            onClick={() => setView('table')} 
                            className={`flex items-center space-x-2 px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${view === 'table' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}>
                                <WarehouseIcon className="w-5 h-5" />
                                <span>Tableau</span>
                        </button>
                        <button 
                            onClick={() => setView('map')}
                            className={`flex items-center space-x-2 px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${view === 'map' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:bg-slate-200'}`}>
                                <MapIcon className="w-5 h-5" />
                                <span>Carte</span>
                        </button>
                    </div>
                </div>
                {view === 'table' ? (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-slate-500">
                        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                            <tr>
                                <th scope="col" className="px-4 py-3">Identifiant Stock</th>
                                <th scope="col" className="px-4 py-3">Espèce</th>
                                <th scope="col" className="px-4 py-3">Pépinière</th>
                                <th scope="col" className="px-4 py-3">Type</th>
                                <th scope="col" className="px-4 py-3 text-right" title="Quantité Totale (1)">Qté. Totale</th>
                                <th scope="col" className="px-4 py-3 text-right" title="Quantité Réservée via BE (2)">Qté. Réservée</th>
                                <th scope="col" className="px-4 py-3 text-right" title="Quantité Physiquement Enlevée (3)">Qté. Enlevée</th>
                                <th scope="col" className="px-4 py-3 text-right" title="Quantité Disponible (1 - 2)">Qté. Disponible</th>
                                <th scope="col" className="px-4 py-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stock.map((item, index) => {
                                const quantiteEnlevee = quantiteEnleveeMap.get(item.id) || 0;
                                const quantiteReservee = quantiteReserveeConfirmeeMap.get(item.id) || 0;
                                
                                const percentageEnleveeSurReservee = quantiteReservee > 0
                                    ? ((quantiteEnlevee / quantiteReservee) * 100).toFixed(0)
                                    : 0;
                                
                                const quantiteDisponible = item.quantiteInitiale - quantiteReservee;
                                
                                return (
                                    <tr 
                                        key={item.id} 
                                        className="bg-white border-b hover:bg-emerald-50 transition-colors duration-200 animate-fadeInUp"
                                        style={{ animationDelay: `${index * 30}ms` }}
                                    >
                                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{item.stockId}</td>
                                        <td className="px-4 py-3 font-medium text-slate-900">{item.espece}</td>
                                        <td className="px-4 py-3">{item.pepiniere}</td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                item.type === StockType.NOUVEAU ? 'bg-sky-100 text-sky-800' : 
                                                item.type === StockType.RESIDUEL ? 'bg-amber-100 text-amber-800' :
                                                'bg-violet-100 text-violet-800'
                                            }`}>
                                                {item.type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-semibold text-right">{item.quantiteInitiale.toLocaleString()}</td>
                                        <td className="px-4 py-3 text-right text-amber-700">{quantiteReservee.toLocaleString()}</td>
                                        <td className="px-4 py-3 text-right text-red-700">
                                            {quantiteEnlevee.toLocaleString()}
                                            {quantiteReservee > 0 && (
                                                <span className="ml-2 text-xs text-slate-500" title="Pourcentage de la Qté. Enlevée (3) sur la Qté. Réservée (2)">
                                                    ({percentageEnleveeSurReservee}%)
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-bold text-emerald-700 text-right" title="Qté. Totale - Qté. Réservée">
                                            {quantiteDisponible.toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center space-x-2">
                                                <button onClick={() => handleEdit(item.id)} className="text-blue-500 hover:text-blue-700"><EditIcon className="w-4 h-4" /></button>
                                                <button onClick={() => handleDelete(item.id)} className="text-red-500 hover:text-red-700"><TrashIcon className="w-4 h-4" /></button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                 ) : (
                    <PepinieresMap pepinieres={pepinieres} stock={stock} />
                )}
            </div>
        </div>
    );
};

export default StockTab;
