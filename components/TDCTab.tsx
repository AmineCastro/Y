import React, { useState, useMemo, DragEvent, useEffect } from 'react';
import { Need, StockItem, Reservation } from '../types';
import TrashIcon from './icons/TrashIcon';

interface TDCTabProps {
    needs: Need[];
    stock: StockItem[];
    reservations: Reservation[];
}

type DataSourceKey = 'reservations' | 'needs' | 'stock';
type FieldType = 'string' | 'number' | 'boolean';
type Field = { name: string; type: FieldType; };

const DATA_SOURCES_CONFIG: { [key in DataSourceKey]: { name: string; fields: Field[] } } = {
    reservations: { name: 'Réservations', fields: [
        { name: 'dranef', type: 'string' }, { name: 'dpanef', type: 'string' },
        { name: 'nomPerimetre', type: 'string' }, { name: 'espece', type: 'string' },
        { name: 'etat', type: 'string' }, { name: 'besoinReel', type: 'number' },
        { name: 'totalReserve', type: 'number' }
    ]},
    needs: { name: 'Besoins', fields: [
        { name: 'dranef', type: 'string' }, { name: 'dpanef', type: 'string' },
        { name: 'projet', type: 'string' }, { name: 'nomPerimetre', type: 'string' },
        { name: 'typeTravaux', type: 'string' }, { name: 'essence', type: 'string' },
        { name: 'pepiniereSysteme', type: 'string' }, { name: 'etatMarche', type: 'string' },
        { name: 'osPsol', type: 'boolean' }, { name: 'osRbch', type: 'boolean' },
        { name: 'superficie', type: 'number' }, { name: 'nbrePlants', type: 'number' },
        { name: 'allocationStatus', type: 'string'}, { name: 'allocatedQuantity', type: 'number' }
    ]},
    stock: { name: 'Stock', fields: [
        { name: 'espece', type: 'string' }, { name: 'dranef', type: 'string' },
        { name: 'pepiniere', type: 'string' }, { name: 'anneeLivraison', type: 'string' },
        { name: 'type', type: 'string' }, { name: 'quantite', type: 'number' },
        { name: 'quantiteReservee', type: 'number' }
    ]},
};

const TDCTab: React.FC<TDCTabProps> = ({ needs, stock, reservations }) => {
    const [dataSourceKey, setDataSourceKey] = useState<DataSourceKey>('reservations');
    const [rowFields, setRowFields] = useState<string[]>([]);
    const [colFields, setColFields] = useState<string[]>([]);
    const [valueField, setValueField] = useState<string | null>(null);
    const [draggedField, setDraggedField] = useState<string | null>(null);
    const [dragOverArea, setDragOverArea] = useState<'rows' | 'cols' | 'values' | null>(null);

    const fullDataSources = useMemo(() => ({
        reservations: { ...DATA_SOURCES_CONFIG.reservations, data: reservations },
        needs: { ...DATA_SOURCES_CONFIG.needs, data: needs },
        stock: { ...DATA_SOURCES_CONFIG.stock, data: stock },
    }), [needs, stock, reservations]);

    const { data, availableFields, numericFields, categoricalFields } = useMemo(() => {
        const source = fullDataSources[dataSourceKey];
        const allFieldNames = source.fields.map(f => f.name);
        const usedFields = new Set([...rowFields, ...colFields, valueField]);
        return {
            data: source.data,
            availableFields: allFieldNames.filter(f => !usedFields.has(f)),
            numericFields: source.fields.filter(f => f.type === 'number').map(f => f.name),
            categoricalFields: source.fields.filter(f => f.type !== 'number').map(f => f.name),
        };
    }, [dataSourceKey, fullDataSources, rowFields, colFields, valueField]);

    const resetConfig = () => {
        setRowFields([]);
        setColFields([]);
        setValueField(null);
    };

    useEffect(resetConfig, [dataSourceKey]);

    const pivotData = useMemo(() => {
        if (rowFields.length === 0 || !valueField) return null;

        const dataMap = new Map<string, any>();
        const uniqueColValues = new Set<string>();

        data.forEach(item => {
            const rowKey = rowFields.map(field => item[field]).join('||');
            let colKey = 'Total';
            if (colFields.length > 0) {
                colKey = colFields.map(field => item[field]).join('||');
            }
            uniqueColValues.add(colKey);

            if (!dataMap.has(rowKey)) {
                dataMap.set(rowKey, { rowKeyValues: rowFields.map(field => item[field]) });
            }

            const rowData = dataMap.get(rowKey);
            const currentValue = rowData[colKey] || 0;
            const itemValue = item[valueField];
            rowData[colKey] = currentValue + (typeof itemValue === 'number' ? itemValue : 0);
        });
        
        const sortedColHeaders = Array.from(uniqueColValues).sort((a,b) => String(a).localeCompare(String(b)));
        const tableRows = Array.from(dataMap.values()).sort((a, b) => {
             for (let i = 0; i < a.rowKeyValues.length; i++) {
                const comparison = String(a.rowKeyValues[i]).localeCompare(String(b.rowKeyValues[i]));
                if (comparison !== 0) return comparison;
            }
            return 0;
        });

        const colTotals: { [key: string]: number } = {};
        sortedColHeaders.forEach(col => colTotals[col] = 0);
        let grandTotal = 0;

        tableRows.forEach(row => {
            let rowTotal = 0;
            sortedColHeaders.forEach(col => {
                const val = row[col] || 0;
                rowTotal += val;
                colTotals[col] += val;
            });
            row['Total'] = rowTotal;
            grandTotal += rowTotal;
        });
        
        const finalColHeaders = [...sortedColHeaders];
        if (colFields.length > 0) {
             finalColHeaders.push('Total');
             colTotals['Total'] = grandTotal;
        }

        return { rowHeaderNames: rowFields, colHeaders: finalColHeaders, rows: tableRows, colTotals };
    }, [data, rowFields, colFields, valueField]);

    const handleDragStart = (e: DragEvent, field: string) => {
        e.dataTransfer.effectAllowed = 'move';
        setDraggedField(field);
    };

    const handleDrop = (targetArea: 'rows' | 'cols' | 'values') => {
        if (!draggedField) return;

        setRowFields(prev => prev.filter(f => f !== draggedField));
        setColFields(prev => prev.filter(f => f !== draggedField));
        if (valueField === draggedField) setValueField(null);

        if (targetArea === 'rows' && categoricalFields.includes(draggedField)) setRowFields(prev => [...prev, draggedField]);
        else if (targetArea === 'cols' && categoricalFields.includes(draggedField)) setColFields(prev => [...prev, draggedField]);
        else if (targetArea === 'values' && numericFields.includes(draggedField)) setValueField(draggedField);
        
        setDraggedField(null);
        setDragOverArea(null);
    };

    const removeField = (fieldToRemove: string, area: 'rows' | 'cols' | 'values') => {
        if (area === 'rows') setRowFields(prev => prev.filter(f => f !== fieldToRemove));
        else if (area === 'cols') setColFields(prev => prev.filter(f => f !== fieldToRemove));
        else if (area === 'values' && valueField === fieldToRemove) setValueField(null);
    };

    const FieldItem: React.FC<{field: string, area: 'rows' | 'cols' | 'values'}> = ({ field, area }) => (
        <div className="flex items-center justify-between bg-white text-sm p-2 rounded-md border cursor-grab active:cursor-grabbing">
            <span>{field}</span>
            <button onClick={() => removeField(field, area)} className="text-slate-400 hover:text-red-500">
                <TrashIcon className="w-4 h-4" />
            </button>
        </div>
    );
    
    const DropZone: React.FC<{title: string, fields: string[] | (string|null), area: 'rows' | 'cols' | 'values', hint: string, droppable: boolean}> = ({ title, fields, area, hint, droppable }) => (
        <div 
            onDragOver={e => {e.preventDefault(); e.dataTransfer.dropEffect = droppable ? 'move' : 'none';}}
            onDragEnter={() => droppable && setDragOverArea(area)}
            onDragLeave={() => setDragOverArea(null)}
            onDrop={() => droppable && handleDrop(area)}
            className={`bg-slate-100 p-3 rounded-lg min-h-[8rem] flex flex-col transition-colors ${dragOverArea === area ? 'bg-emerald-100' : ''}`}
        >
            <h4 className="font-semibold text-slate-600 text-sm mb-2">{title}</h4>
            <div className="space-y-2 flex-grow">
                {Array.isArray(fields) ? (
                    fields.map(f => <FieldItem key={f} field={f} area={area} />)
                ) : (
                    fields && <FieldItem key={fields} field={fields} area={area} />
                )}
                 {!fields || fields.length === 0 && (
                    <div className="flex items-center justify-center h-full text-center text-xs text-slate-400 p-2">
                        {hint}
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="bg-white p-6 rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold text-slate-700">Tableau Croisé Dynamique</h2>
            
            <div className="flex items-center justify-between my-4 flex-wrap gap-4">
                <div>
                    <label htmlFor="dataSource" className="block text-sm font-medium text-slate-700">Source de données</label>
                    <select id="dataSource" value={dataSourceKey} onChange={e => setDataSourceKey(e.target.value as DataSourceKey)} className="mt-1 block pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md">
                        {Object.entries(DATA_SOURCES_CONFIG).map(([key, {name}]) => <option key={key} value={key}>{name}</option>)}
                    </select>
                </div>
                <button onClick={resetConfig} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300 text-sm font-medium">Réinitialiser</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Controls Panel */}
                <div className="md:col-span-1 space-y-4">
                    <div>
                        <h3 className="font-semibold text-slate-600 mb-2">Champs disponibles</h3>
                        <div className="bg-slate-50 p-3 rounded-lg border h-48 overflow-y-auto space-y-2">
                            {availableFields.map(field => (
                                <div key={field} draggable onDragStart={e => handleDragStart(e, field)} className="bg-white text-sm p-2 rounded-md border cursor-grab active:cursor-grabbing">
                                    {field}
                                </div>
                            ))}
                        </div>
                    </div>
                    <DropZone title="Lignes" fields={rowFields} area="rows" hint="Champs catégoriels" droppable={categoricalFields.includes(draggedField || '')}/>
                    <DropZone title="Colonnes" fields={colFields} area="cols" hint="Champs catégoriels" droppable={categoricalFields.includes(draggedField || '')} />
                    <DropZone title="Valeurs" fields={valueField} area="values" hint="Champs numériques (Somme)" droppable={numericFields.includes(draggedField || '')} />
                </div>

                {/* Pivot Table Display */}
                <div className="md:col-span-3">
                    {pivotData ? (
                        <div className="overflow-x-auto border rounded-lg">
                            <table className="w-full text-sm text-left text-slate-500">
                                <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                                    <tr>
                                        {pivotData.rowHeaderNames.map(name => <th key={name} scope="col" className="px-4 py-3 border-r">{name}</th>)}
                                        {pivotData.colHeaders.map(header => <th key={header} scope="col" className="px-4 py-3 text-right">{header}</th>)}
                                    </tr>
                                </thead>
                                <tbody>
                                    {pivotData.rows.map(row => (
                                        <tr key={row.rowKeyValues.join('-')} className="bg-white border-b hover:bg-slate-50">
                                            {row.rowKeyValues.map((val: any, index: number) => 
                                                <td key={index} className="px-4 py-3 font-medium text-slate-900 border-r">{String(val)}</td>
                                            )}
                                            {pivotData.colHeaders.map(col => 
                                                <td key={col} className="px-4 py-3 text-right">{row[col] ? row[col].toLocaleString() : '0'}</td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot className="font-bold bg-slate-100 text-slate-800">
                                    <tr>
                                        <td colSpan={pivotData.rowHeaderNames.length} className="px-4 py-3 border-r">Total Général</td>
                                        {pivotData.colHeaders.map(col => (
                                            <td key={col} className="px-4 py-3 text-right">{pivotData.colTotals[col].toLocaleString()}</td>
                                        ))}
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-full border-2 border-dashed border-slate-300 rounded-lg">
                            <p className="text-slate-500 text-center p-4">
                                Glissez et déposez les champs depuis la liste à gauche dans les zones "Lignes", "Colonnes" et "Valeurs" pour construire votre tableau.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TDCTab;
