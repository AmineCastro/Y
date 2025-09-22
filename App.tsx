
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Need, StockItem, Reservation, StockType, User, Reception, ReceptionStatus, StockEvaluation, StockEvaluationStatus, Notification, Tab, BonEnlevement, BonEnlevementStatus, BonEnlevementEtat, BonSortie, BonSortieStatus, DemandeSubvention, DemandeurType, DemandeSubventionStatus, NationalProgramItem, AdjustmentRates, Pepiniere } from './types';
import NeedsTab from './components/NeedsTab';
import StockTab from './components/StockTab';
import AllocationTab from './components/AllocationTab';
import TDCTab from './components/TDCTab';
import StockEvaluationTab from './components/StockEvaluationTab';
import ReceptionTab from './components/ReceptionTab';
import BonEnlevementTab from './components/BonEnlevementTab';
import BonSortieTab from './components/BonSortieTab';
import SubventionTab from './components/SubventionTab';
import ProgrammationTab from './components/ProgrammationTab';
import TreeIcon from './components/icons/TreeIcon';
import WarehouseIcon from './components/icons/WarehouseIcon';
import CalculatorIcon from './components/icons/CalculatorIcon';
import TDCIcon from './components/icons/TDCIcon';
import UpdateIcon from './components/icons/UpdateIcon';
import UserIcon from './components/icons/UserIcon';
import TruckIcon from './components/icons/TruckIcon';
import ClipboardCheckIcon from './components/icons/ClipboardCheckIcon';
import BoxArrowOutIcon from './components/icons/BoxArrowOutIcon';
import HandshakeIcon from './components/icons/HandshakeIcon';
import SitemapIcon from './components/icons/SitemapIcon';
import Notifications from './components/Notifications';

const users: User[] = [
    // Central
    { id: 'user-ssp', name: 'Admin Central (SSP)', role: 'SSP', dranef: 'all' },
    
    // Oriental
    { id: 'user-dranef-oriental', name: 'DRANEF Oriental', role: 'DRANEF', dranef: 'Oriental' },
    { id: 'user-sgf-oriental', name: 'SGF Oriental', role: 'SGF', dranef: 'Oriental' },
    { id: 'user-dpanef-berkane', name: 'DPANEF Berkane', role: 'DPANEF', dranef: 'Oriental', dpanef: 'BERKANE' },
    { id: 'user-cgf-berkane', name: 'CGF Berkane', role: 'CGF', dranef: 'Oriental', dpanef: 'BERKANE' },
    { id: 'user-resp-pep-tafoughalt', name: 'Responsable Pépinière Tafoughalt', role: 'Responsable Pépinière', dranef: 'Oriental', pepiniere: 'Tafoughalt' },
    { id: 'user-resp-pep-elhamri', name: 'Responsable Pépinière El Hamri', role: 'Responsable Pépinière', dranef: 'Oriental', pepiniere: 'El Hamri' },
    
    // Fès-Meknès
    { id: 'user-dranef-fes', name: 'DRANEF Fès-Meknès', role: 'DRANEF', dranef: 'Fès-Meknès' },
    { id: 'user-sgf-fes', name: 'SGF Fès-Meknès', role: 'SGF', dranef: 'Fès-Meknès' },
    { id: 'user-dpanef-taza', name: 'DPANEF Taza', role: 'DPANEF', dranef: 'Fès-Meknès', dpanef: 'TAZA' },
    { id: 'user-cgf-taza', name: 'CGF Taza', role: 'CGF', dranef: 'Fès-Meknès', dpanef: 'TAZA' },
    { id: 'user-resp-pep-azrou', name: 'Responsable Pépinière Azrou', role: 'Responsable Pépinière', dranef: 'Fès-Meknès', pepiniere: 'Azrou' },

    // Rabat-Salé-Kénitra
    { id: 'user-dranef-rabat', name: 'DRANEF Rabat-Salé-Kénitra', role: 'DRANEF', dranef: 'Rabat-Salé-Kénitra' },
    { id: 'user-resp-pep-mamora', name: 'Responsable Pépinière Mamora', role: 'Responsable Pépinière', dranef: 'Rabat-Salé-Kénitra', pepiniere: 'Mamora' },
];

const initialNeeds: Need[] = [
    {"id":"need-test-1","dranef":"Oriental","cp":"CP-TEST-1","dpanef":"BERKANE","projet":"Projet Test 1","nomPerimetre":"Isran 5","x":34.9,"y":-2.3,"typeTravaux":"Reboisement","superficie":100,"nbrePlants":10500,"essence":"Thuya","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 64/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-2","dranef":"Oriental","cp":"CP-TEST-2","dpanef":"BERKANE","projet":"Projet Test 2","nomPerimetre":"Ouaoulout","x":34.8,"y":-2.4,"typeTravaux":"Reboisement","superficie":30,"nbrePlants":3200,"essence":"Caroubier","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 35/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-3","dranef":"Oriental","cp":"CP-TEST-3","dpanef":"BERKANE","projet":"Projet Test 3","nomPerimetre":"Tbaoust 1","x":34.7,"y":-2.5,"typeTravaux":"Reboisement","superficie":100,"nbrePlants":10500,"essence":"Thuya","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 64/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-4","dranef":"Oriental","cp":"CP-TEST-4","dpanef":"BERKANE","projet":"Projet Test 4","nomPerimetre":"Tagma","x":34.6,"y":-2.6,"typeTravaux":"Reboisement","superficie":100,"nbrePlants":5775,"essence":"Arganier","pepiniereSysteme":"Régie","etatMarche":"Attribué","numMarche":"Marché 36/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-5","dranef":"Oriental","cp":"CP-TEST-5","dpanef":"DRIOUCH","projet":"Projet Test 5","nomPerimetre":"Jbel Kebir 9","x":35.0,"y":-3.5,"typeTravaux":"Reboisement","superficie":192,"nbrePlants":10500,"essence":"Thuya","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 64/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-6","dranef":"Oriental","cp":"CP-TEST-6","dpanef":"DRIOUCH","projet":"Projet Test 6","nomPerimetre":"Jbel Aberkan 1","x":35.1,"y":-3.4,"typeTravaux":"Reboisement","superficie":93,"nbrePlants":126000,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Non attribué","numMarche":"Infructueux","osPsol":false,"osRbch":false,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-7","dranef":"Oriental","cp":"CP-TEST-7","dpanef":"DRIOUCH","projet":"Projet Test 7","nomPerimetre":"Jbel Aberkan 2","x":35.1,"y":-3.3,"typeTravaux":"Reboisement","superficie":98,"nbrePlants":43050,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 23/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-8","dranef":"Oriental","cp":"CP-TEST-8","dpanef":"DRIOUCH","projet":"Projet Test 8","nomPerimetre":"Jbel Aberkan 4","x":35.2,"y":-3.2,"typeTravaux":"Reboisement","superficie":100,"nbrePlants":42000,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 23/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-9","dranef":"Oriental","cp":"CP-TEST-9","dpanef":"DRIOUCH","projet":"Projet Test 9","nomPerimetre":"Tiwririne 1 et 2","x":35.3,"y":-3.1,"typeTravaux":"Reboisement","superficie":109,"nbrePlants":29531,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 23/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-10","dranef":"Oriental","cp":"CP-TEST-10","dpanef":"DRIOUCH","projet":"Projet Test 10","nomPerimetre":"Imhchemen","x":35.4,"y":-3.0,"typeTravaux":"Reboisement","superficie":109,"nbrePlants":32813,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Non attribué","numMarche":"Infructueux","osPsol":false,"osRbch":false,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-11","dranef":"Oriental","cp":"CP-TEST-11","dpanef":"DRIOUCH","projet":"Projet Test 11","nomPerimetre":"Boussefdaouen 6","x":35.5,"y":-2.9,"typeTravaux":"Reboisement","superficie":125,"nbrePlants":91913,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Non attribué","numMarche":"Infructueux","osPsol":false,"osRbch":false,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-12","dranef":"Oriental","cp":"CP-TEST-12","dpanef":"DRIOUCH","projet":"Projet Test 12","nomPerimetre":"Boussefdaouen 11","x":35.6,"y":-2.8,"typeTravaux":"Reboisement","superficie":150,"nbrePlants":49219,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 24/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-13","dranef":"Oriental","cp":"CP-TEST-13","dpanef":"FIGUIG","projet":"Projet Test 13","nomPerimetre":"WAWMAY 2","x":32.1,"y":-1.2,"typeTravaux":"Reboisement","superficie":100,"nbrePlants":40950,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 24/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-14","dranef":"Oriental","cp":"CP-TEST-14","dpanef":"FIGUIG","projet":"Projet Test 14","nomPerimetre":"ROKNA 2","x":32.2,"y":-1.3,"typeTravaux":"Reboisement","superficie":100,"nbrePlants":175050,"essence":"Romarin","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Entreprise","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-15","dranef":"Oriental","cp":"CP-TEST-15","dpanef":"FIGUIG","projet":"Projet Test 15","nomPerimetre":"TADMAYA","x":32.3,"y":-1.4,"typeTravaux":"Reboisement","superficie":200,"nbrePlants":175050,"essence":"Romarin","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Entreprise","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-16","dranef":"Oriental","cp":"CP-TEST-16","dpanef":"FIGUIG","projet":"Projet Test 16","nomPerimetre":"JARF LABIED (El mlaab)","x":32.4,"y":-1.5,"typeTravaux":"Reboisement","superficie":200,"nbrePlants":210000,"essence":"Atriplex sp.","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Entreprise","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-17","dranef":"Oriental","cp":"CP-TEST-17","dpanef":"FIGUIG","projet":"Projet Test 17","nomPerimetre":"BELFRAIS 3","x":32.5,"y":-1.6,"typeTravaux":"Reboisement","superficie":300,"nbrePlants":210000,"essence":"Atriplex sp.","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Entreprise","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-18","dranef":"Oriental","cp":"CP-TEST-18","dpanef":"FIGUIG","projet":"Projet Test 18","nomPerimetre":"DAYET DAHMANE 1","x":32.6,"y":-1.7,"typeTravaux":"Reboisement","superficie":200,"nbrePlants":315000,"essence":"Atriplex sp.","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Entreprise","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-19","dranef":"Oriental","cp":"CP-TEST-19","dpanef":"GUERCIF","projet":"Projet Test 19","nomPerimetre":"Lalla Mimouna I et II","x":34.2,"y":-3.8,"typeTravaux":"Reboisement","superficie":500,"nbrePlants":59100,"essence":"Pin maritime","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 102/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-20","dranef":"Oriental","cp":"CP-TEST-20","dpanef":"JERADA","projet":"Projet Test 20","nomPerimetre":"Sidi Amer 24-25-26-27","x":34.3,"y":-2.1,"typeTravaux":"Reboisement","superficie":420,"nbrePlants":65625,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 26/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-21","dranef":"Oriental","cp":"CP-TEST-21","dpanef":"NADOR","projet":"Projet Test 21","nomPerimetre":"Naam ilot 3","x":35.2,"y":-3.0,"typeTravaux":"Reboisement","superficie":40,"nbrePlants":210000,"essence":"Atriplex sp.","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"marché 82/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-22","dranef":"Oriental","cp":"CP-TEST-22","dpanef":"OUJDA-ANGAD","projet":"Projet Test 22","nomPerimetre":"Sidi Maafa 1","x":34.6,"y":-1.9,"typeTravaux":"Reboisement","superficie":6,"nbrePlants":157500,"essence":"Pin d'Alep","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 30/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"},
    {"id":"need-test-23","dranef":"Oriental","cp":"CP-TEST-23","dpanef":"Taourirt","projet":"Projet Test 23","nomPerimetre":"Chaabat Mensoura","x":34.4,"y":-2.9,"typeTravaux":"Reboisement","superficie":130,"nbrePlants":36000,"essence":"Thuya","pepiniereSysteme":"Pépinière-Test","etatMarche":"Attribué","numMarche":"Marché 66/2024","osPsol":true,"osRbch":true,"allocationStatus":"Non affecté","allocatedQuantity":0,"titulaireMarchePlantation":"ENTREPRISE TEST","conteneurElevage":"Sachet"}
];

// --- START: New Stock Data Processing Logic ---
const MOCK_ESPECES_CODES: { [key: string]: string } = {
    "Acacia Cyanophylla": "AC", "Atriplex sp.": "AS", "Caroubier": "CR", "caroubier": "CR",
    "Pin d'Alep": "PA", "Schinus molle": "SM", "Thuya": "TH", "Cèdre d'Atlas": "CA",
    "Eucalyptus": "EU", "Pin maritime": "PM", "Cyprès de": "CD",
};

const MOCK_PEPINIERES_CODES: { [key: string]: string } = {
    "El Hamri": "EH", "Sghanghen": "SG", "Taourirt": "TR", "Bab Azhar": "BA",
    "Bouhlou": "BL", "Sahal": "SH", "Azrou": "AZ",
};

const generateStockId = (espece: string, pepiniere: string, annee: number, numMarche: string, type: StockType): string => {
    const especeCode = MOCK_ESPECES_CODES[espece] || espece.substring(0, 2).toUpperCase();
    const pepiniereCode = MOCK_PEPINIERES_CODES[pepiniere] || pepiniere.substring(0, 2).toUpperCase();
    const typeCode = type === StockType.RESIDUEL ? 'R' : 'N';
    return `${especeCode}-${pepiniereCode}-${annee}-${numMarche}-${typeCode}`;
};

const rawStockData = [
    { espece: "Acacia Cyanophylla", dranef: "Oriental", pepiniere: "El Hamri", anneeLivraison: 2023, quantite: 3592, quantiteInitiale: 3592, quantiteReservee: 0 },
    { espece: "Atriplex sp.", dranef: "Oriental", pepiniere: "El Hamri", anneeLivraison: 2023, quantite: 206302, quantiteInitiale: 206302, quantiteReservee: 0 },
    { espece: "Caroubier", dranef: "Oriental", pepiniere: "El Hamri", anneeLivraison: 2023, quantite: 5979, quantiteInitiale: 5979, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Oriental", pepiniere: "El Hamri", anneeLivraison: 2023, quantite: 437661, quantiteInitiale: 437661, quantiteReservee: 0 },
    { espece: "Schinus molle", dranef: "Oriental", pepiniere: "El Hamri", anneeLivraison: 2023, quantite: 18250, quantiteInitiale: 18250, quantiteReservee: 0 },
    { espece: "Thuya", dranef: "Oriental", pepiniere: "El Hamri", anneeLivraison: 2023, quantite: 136786, quantiteInitiale: 136786, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Oriental", pepiniere: "El Hamri", anneeLivraison: 2023, quantite: 206663, quantiteInitiale: 206663, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Oriental", pepiniere: "Sghanghen", anneeLivraison: 2023, quantite: 600000, quantiteInitiale: 600000, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Oriental", pepiniere: "Taourirt", anneeLivraison: 2023, quantite: 551000, quantiteInitiale: 551000, quantiteReservee: 0 },
    { espece: "Cèdre d'Atlas", dranef: "Fès-Meknès", pepiniere: "Bab Azhar", anneeLivraison: 2024, quantite: 599235, quantiteInitiale: 599235, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Fès-Meknès", pepiniere: "Bab Azhar", anneeLivraison: 2024, quantite: 333550, quantiteInitiale: 333550, quantiteReservee: 0 },
    { espece: "Thuya", dranef: "Fès-Meknès", pepiniere: "Bab Azhar", anneeLivraison: 2024, quantite: 781013, quantiteInitiale: 781013, quantiteReservee: 0 },
    { espece: "Caroubier", dranef: "Fès-Meknès", pepiniere: "Bouhlou", anneeLivraison: 2024, quantite: 32250, quantiteInitiale: 32250, quantiteReservee: 0 },
    { espece: "Eucalyptus", dranef: "Fès-Meknès", pepiniere: "Bouhlou", anneeLivraison: 2024, quantite: 248574, quantiteInitiale: 248574, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Fès-Meknès", pepiniere: "Bouhlou", anneeLivraison: 2024, quantite: 759944, quantiteInitiale: 759944, quantiteReservee: 0 },
    { espece: "Caroubier", dranef: "Fès-Meknès", pepiniere: "Sahal", anneeLivraison: 2024, quantite: 54000, quantiteInitiale: 54000, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Fès-Meknès", pepiniere: "Sahal", anneeLivraison: 2024, quantite: 282144, quantiteInitiale: 282144, quantiteReservee: 0 },
    { espece: "Pin maritime", dranef: "Fès-Meknès", pepiniere: "Sahal", anneeLivraison: 2024, quantite: 239736, quantiteInitiale: 239736, quantiteReservee: 0 },
    { espece: "Cèdre d'Atlas", dranef: "Fès-Meknès", pepiniere: "Azrou", anneeLivraison: 2023, quantite: 198000, quantiteInitiale: 198000, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Fès-Meknès", pepiniere: "Azrou", anneeLivraison: 2023, quantite: 96313, quantiteInitiale: 96313, quantiteReservee: 0 },
    { espece: "Thuya", dranef: "Fès-Meknès", pepiniere: "Azrou", anneeLivraison: 2023, quantite: 23940, quantiteInitiale: 23940, quantiteReservee: 0 },
    { espece: "Cèdre d'Atlas", dranef: "Fès-Meknès", pepiniere: "Bab Azhar", anneeLivraison: 2023, quantite: 59850, quantiteInitiale: 59850, quantiteReservee: 0 },
    { espece: "Cyprès de", dranef: "Fès-Meknès", pepiniere: "Bab Azhar", anneeLivraison: 2023, quantite: 147000, quantiteInitiale: 147000, quantiteReservee: 0 },
    { espece: "Pin maritime", dranef: "Fès-Meknès", pepiniere: "Bab Azhar", anneeLivraison: 2023, quantite: 274750, quantiteInitiale: 274750, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Fès-Meknès", pepiniere: "Bouhlou", anneeLivraison: 2023, quantite: 549263, quantiteInitiale: 549263, quantiteReservee: 0 },
    { espece: "caroubier", dranef: "Fès-Meknès", pepiniere: "Sahal", anneeLivraison: 2023, quantite: 50975, quantiteInitiale: 50975, quantiteReservee: 0 },
    { espece: "Caroubier", dranef: "Fès-Meknès", pepiniere: "Sahal", anneeLivraison: 2023, quantite: 49342, quantiteInitiale: 49342, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Fès-Meknès", pepiniere: "Sahal", anneeLivraison: 2023, quantite: 651592, quantiteInitiale: 651592, quantiteReservee: 0 },
    { espece: "Pin d'Alep", dranef: "Fès-Meknès", pepiniere: "Bouhlou", anneeLivraison: 2023, quantite: 835438, quantiteInitiale: 835438, quantiteReservee: 0 }
];

const markets2023 = Array.from({ length: 15 }, (_, i) => `${(i + 1).toString().padStart(2, '0')}/ ANEF/ 2023`);
const markets2024 = Array.from({ length: 15 }, (_, i) => `${(i + 1).toString().padStart(2, '0')}/ ANEF/ 2024`);
let market2023Index = 0;
let market2024Index = 0;

const initialStock: StockItem[] = rawStockData.map((item, index) => {
    const anneeLivraison = item.anneeLivraison;
    const type = anneeLivraison < 2024 ? StockType.RESIDUEL : StockType.NOUVEAU;
    
    let numMarcheFourniture = '';
    if (type === StockType.RESIDUEL) {
        numMarcheFourniture = markets2023[market2023Index];
        market2023Index = (market2023Index + 1) % markets2023.length;
    } else {
        numMarcheFourniture = markets2024[market2024Index];
        market2024Index = (market2024Index + 1) % markets2024.length;
    }
    
    const stockId = generateStockId(item.espece, item.pepiniere, anneeLivraison, numMarcheFourniture, type);

    return {
        ...item,
        id: `stock-item-${index + 1}`,
        type,
        numMarcheFourniture,
        stockId
    };
});
// --- END: New Stock Data Processing Logic ---

// --- START: New Pepinieres Data ---
const pepinieresData: Pepiniere[] = [
    { id: 'CS-A', nom: 'Azemmour', dranef: 'Casa-Settat', province: 'El Jadida', latitude: 33.3001359, longitude: -8.3549375 },
    { id: 'CS-MBA', nom: 'Machraâ Ben Abbou', dranef: 'Casa-Settat', province: 'Settat', latitude: 32.6458726, longitude: -7.7988412 },
    { id: 'CS-B', nom: 'Bouskoura', dranef: 'Casa-Settat', province: 'Nouaceur', latitude: null, longitude: null },
    { id: 'CS-M', nom: 'Mediouna', dranef: 'Casa-Settat', province: 'Mediouna', latitude: null, longitude: null },
    { id: 'CS-AT', nom: 'Ain Tizgha', dranef: 'Casa-Settat', province: 'Benslimane', latitude: 33.6573337, longitude: -7.0821446 },
    { id: 'BMK-Az', nom: 'Azilal', dranef: 'Béni Mellal Khénifra', province: 'Azilal', latitude: 31.9637371, longitude: -6.5618999 },
    { id: 'BMK-D', nom: 'Deroua', dranef: 'Béni Mellal Khénifra', province: 'Béni Mellal', latitude: 32.3242574, longitude: -6.5696765 },
    { id: 'BMK-Ks', nom: 'El Ksiba', dranef: 'Béni Mellal Khénifra', province: 'Béni Mellal', latitude: null, longitude: null },
    { id: 'BMK-MB', nom: 'My Bouazza', dranef: 'Béni Mellal Khénifra', province: 'Khenifra', latitude: 33.2299877, longitude: -6.212652 },
    { id: 'BMK-A', nom: 'Aghbal', dranef: 'Béni Mellal Khénifra', province: 'Khenifra', latitude: 33.0296404, longitude: -5.4901692 },
    { id: 'BMK-Kh', nom: 'Khénifra', dranef: 'Béni Mellal Khénifra', province: 'Khenifra', latitude: 32.9416096, longitude: -5.6639091 },
    { id: 'BMK-T', nom: 'Tafechna', dranef: 'Béni Mellal Khénifra', province: 'Khenifra', latitude: 32.9224729, longitude: -5.5135561 },
    { id: 'BMK-OZ', nom: 'Oued Zem', dranef: 'Béni Mellal Khénifra', province: 'khouribga', latitude: 32.8505605, longitude: -6.568629 },
    { id: 'DOD-T', nom: 'Tawerta', dranef: 'Dakhla Oued Dahab', province: 'Oued Dahab', latitude: 23.795822, longitude: -15.910485 },
    { id: 'DOD-BG', nom: 'Bir Guendouz', dranef: 'Dakhla Oued Dahab', province: 'Aouserd', latitude: null, longitude: null },
    { id: 'DT-Tel', nom: 'Telouate', dranef: 'Draâ Tafilalet', province: 'Ouarzazate', latitude: 31.2639975, longitude: -7.3550156 },
    { id: 'DT-Tgh', nom: 'Taghramet', dranef: 'Draâ Tafilalet', province: 'Ouarzazate', latitude: 30.9131274, longitude: -6.9494127 },
    { id: 'DT-E', nom: 'Errachidia', dranef: 'Draâ Tafilalet', province: 'Errachidia', latitude: 31.9438633, longitude: -4.4155336 },
    { id: 'DT-ZSH', nom: 'Zaouiat Sidi Hamza', dranef: 'Draâ Tafilalet', province: 'Midelt', latitude: 32.435861, longitude: -4.7123907 },
    { id: 'DT-M', nom: 'Midelt', dranef: 'Draâ Tafilalet', province: 'Midelt', latitude: 32.6759974, longitude: -4.7493414 },
    { id: 'DT-AO', nom: 'Ait oufella', dranef: 'Draâ Tafilalet', province: 'Midelt', latitude: null, longitude: null },
    { id: 'DT-Z', nom: 'Zagora', dranef: 'Draâ Tafilalet', province: 'Zagora', latitude: 30.323137, longitude: -5.8448104 },
    { id: 'GON-T', nom: 'Tan Tan', dranef: 'Guelmim Oued Noun', province: 'Tantan', latitude: null, longitude: null },
    { id: 'GON-A', nom: 'Assa', dranef: 'Guelmim Oued Noun', province: 'Assa Zag', latitude: 28.599817, longitude: -9.4172779 },
    { id: 'GON-G', nom: 'Guelmim', dranef: 'Guelmim Oued Noun', province: 'Guelmim', latitude: 29.0051941, longitude: -10.0674409 },
    { id: 'GON-FO', nom: 'Foum El Oued', dranef: 'Laayoune Sakia ElHamra', province: 'Laayoune', latitude: 27.1866699, longitude: -13.3402884 },
    { id: 'GON-R', nom: 'Rbieb', dranef: 'Laayoune Sakia ElHamra', province: 'Essmara', latitude: 26.7496665, longitude: -11.6960607 },
    { id: 'GON-B', nom: 'Boujdour', dranef: 'Laayoune Sakia ElHamra', province: 'Boujdour', latitude: 26.0937006, longitude: -14.4120798 },
    { id: 'MS-Ong', nom: 'Ounagha', dranef: 'Marrakech Safi', province: 'Essaouira', latitude: 31.536426, longitude: -9.5453549 },
    { id: 'MS-Ons', nom: 'Ounasda', dranef: 'Marrakech Safi', province: 'El Kelaa des Sraghna', latitude: 32.1129725, longitude: -7.3139475 },
    { id: 'MS-P', nom: 'Palmeraie', dranef: 'Marrakech Safi', province: 'El Kelaa des Sraghna', latitude: 31.667093, longitude: -7.966483 },
    { id: 'MS-Tal', nom: 'Talilite', dranef: 'Marrakech Safi', province: 'El Kelaa des Sraghna', latitude: 31.2247072, longitude: -8.2493648 },
    { id: 'MS-Tad', nom: 'Tadmamt', dranef: 'Marrakech Safi', province: 'Marrakech', latitude: 31.2372124, longitude: -7.8628506 },
    { id: 'MS-Oui', nom: 'Ouirs', dranef: 'Marrakech Safi', province: 'Safi', latitude: 32.542492, longitude: -9.11451 },
    { id: 'O-T', nom: 'Taourirt', dranef: 'Oriental', province: 'Taourirt', latitude: 34.425735, longitude: -2.886866 },
    { id: 'O-H', nom: 'El Hamri', dranef: 'Oriental', province: 'Oujda', latitude: 34.6670962, longitude: -1.90194 },
    { id: 'O-S(Z)', nom: 'Sghanghen', dranef: 'Oriental', province: 'Nador', latitude: 35.1592445, longitude: -3.002569 },
    { id: 'O-Tf', nom: 'Tafoughalt', dranef: 'Oriental', province: 'Berkane', latitude: 34.8113822, longitude: -2.4061497 },
    { id: 'O-B', nom: 'Bouarfa', dranef: 'Oriental', province: 'Figuig', latitude: 32.5643321, longitude: -1.9205794 },
    { id: 'O-A', nom: 'Anoual (Talilit)', dranef: 'Oriental', province: 'Driouch', latitude: 35.1313177, longitude: -3.602482 },
    { id: 'RSK-DZ1', nom: 'Dait Zerzour 1', dranef: 'Rabat-Salé-Kénitra', province: 'Sidi Slimane', latitude: 34.348279, longitude: -5.9208411 },
    { id: 'RSK-DZ2', nom: 'Dait Zerzour 2', dranef: 'Rabat-Salé-Kénitra', province: 'Sidi Slimane', latitude: 34.3474226, longitude: -6.3082304 },
    { id: 'RSK-SA', nom: 'Sidi Amira', dranef: 'Rabat-Salé-Kénitra', province: 'Rabat', latitude: 34.0504461, longitude: -6.6723879 },
    { id: 'RSK-SAM', nom: 'Pépinière Moderne Sidi Amira', dranef: 'Rabat-Salé-Kénitra', province: 'Rabat', latitude: 34.0449874, longitude: -6.6770748 },
    { id: 'RSK-DS', nom: 'Dar Salem', dranef: 'Rabat-Salé-Kénitra', province: 'Kénitra', latitude: 34.2056248, longitude: -6.3306338 },
    { id: 'RSK-OB', nom: 'Oued Beht', dranef: 'Rabat-Salé-Kénitra', province: 'Khémisset', latitude: 33.886668, longitude: -5.921886 },
    { id: 'RSK-C', nom: 'Chatba', dranef: 'Rabat-Salé-Kénitra', province: 'Khémisset', latitude: 33.747501, longitude: -6.6535414 },
    { id: 'FM-A', nom: 'Azrou', dranef: 'Fès-Meknès', province: 'Ifrane', latitude: 33.4283323, longitude: -5.240013 },
    { id: 'FM-AL', nom: 'Ain Leuh', dranef: 'Fès-Meknès', province: 'Ifrane', latitude: 33.3093638, longitude: -5.3420655 },
    { id: 'FM-M', nom: 'Missour', dranef: 'Fès-Meknès', province: 'Boulemane', latitude: 33.041334, longitude: -4.068403 },
    { id: 'FM-T', nom: 'Tadoute', dranef: 'Fès-Meknès', province: 'Boulemane', latitude: 33.512585, longitude: -4.528414 },
    { id: 'FM-Be', nom: 'Bensouda', dranef: 'Fès-Meknès', province: 'Fès', latitude: 34.016186, longitude: -5.063633 },
    { id: 'FM-HK', nom: 'Haj Kadour', dranef: 'Fès-Meknès', province: 'El Hajeb', latitude: 33.8371746, longitude: -5.4163381 },
    { id: 'FM-BS', nom: 'Béni Sohane', dranef: 'Fès-Meknès', province: 'Sefrou', latitude: 33.775903, longitude: -4.258542 },
    { id: 'FM-Ko', nom: 'El Kouf', dranef: 'Fès-Meknès', province: 'Sefrou', latitude: null, longitude: null },
    { id: 'FM-Bo', nom: 'Bouhlou', dranef: 'Fès-Meknès', province: 'Taza', latitude: 34.150229, longitude: -4.4070342 },
    { id: 'FM-BA', nom: 'Bab Azhar', dranef: 'Fès-Meknès', province: 'Taza', latitude: 34.0727261, longitude: -4.2713407 },
    { id: 'FM-Ki', nom: 'El kifane', dranef: 'Fès-Meknès', province: 'Taza', latitude: 34.511244, longitude: -3.8647269 },
    { id: 'FM-SB', nom: 'Sahal', dranef: 'Fès-Meknès', province: 'Taounate', latitude: 34.505374, longitude: -4.8084175 },
    { id: 'FM-O', nom: 'Oudka', dranef: 'Fès-Meknès', province: 'Taounate', latitude: 34.7295195, longitude: -4.8195714 },
    { id: 'SM-YBT', nom: 'Barrage Youssef Ben Tachfine', dranef: 'Souss Massa', province: 'Tiznit', latitude: 29.8553918, longitude: -9.5008891 },
    { id: 'SM-AH', nom: 'Ait Hammadi', dranef: 'Souss Massa', province: 'Taroudant', latitude: 30.4196076, longitude: -9.1945422 },
    { id: 'SM-T', nom: 'TATA', dranef: 'Souss Massa', province: 'TATA', latitude: 29.7408158, longitude: -7.9681771 },
    { id: 'TTH-AR', nom: 'Ain Rami', dranef: 'Tanger Tétouan Al Houceima', province: 'Chefchaouen', latitude: 35.1323188, longitude: -5.2722353 },
    { id: 'TTH-L', nom: 'Larache', dranef: 'Tanger Tétouan Al Houceima', province: 'Larache', latitude: 35.1876947, longitude: -6.1607666 },
    { id: 'TTH-M', nom: 'M\'DA', dranef: 'Tanger Tétouan Al Houceima', province: 'Ouezzane', latitude: 34.7975367, longitude: -5.7730166 },
    { id: 'TTH-CL', nom: 'Charf Laakab', dranef: 'Tanger Tétouan Al Houceima', province: 'Tanger Assilah', latitude: 35.6601683, longitude: -5.9155133 },
    { id: 'TTH-T', nom: 'Torreta', dranef: 'Tanger Tétouan Al Houceima', province: 'Tétouan', latitude: 35.5545539, longitude: -5.361487 },
    { id: 'TTH-Trg', nom: 'Targuiste', dranef: 'Tanger Tétouan Al Houceima', province: 'Al Hoceima', latitude: 34.931198, longitude: -4.312519 }
];
// --- END: New Pepinieres Data ---


const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('programmation');
    const [currentUser, setCurrentUser] = useState<User>(users[0]);

    const [needs, setNeeds] = useState<Need[]>(initialNeeds);
    const [stock, setStock] = useState<StockItem[]>(initialStock);

    const [reservations, setReservations] = useState<Reservation[]>([]);
    const [receptions, setReceptions] = useState<Reception[]>([]);
    const [stockEvaluations, setStockEvaluations] = useState<StockEvaluation[]>([]);
    const [bonsEnlevement, setBonsEnlevement] = useState<BonEnlevement[]>([]);
    const [bonsSortie, setBonsSortie] = useState<BonSortie[]>([]);
    const [demandesSubvention, setDemandesSubvention] = useState<DemandeSubvention[]>([]);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    
    // --- START: State for Programmation Feature ---
    const [nationalProgram, setNationalProgram] = useState<NationalProgramItem[]>([]);
    const [defaultAdjustmentRates, setDefaultAdjustmentRates] = useState<AdjustmentRates>({
        attribution: 95, opposition: 2, desistement: 1, ajournement: 3
    });
    const [dranefAdjustmentRates, setDranefAdjustmentRates] = useState<{ [dranef: string]: AdjustmentRates }>({});

    // FIX: Moved 'addNotification' before all handlers that use it to fix 'used before declaration' error.
    const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'isRead'>) => {
        const newNotification: Notification = {
            ...notification,
            id: `notif-${Date.now()}-${Math.random()}`,
            timestamp: new Date().toISOString(),
            isRead: false,
        };
        setNotifications(prev => [newNotification, ...prev.filter(n => n.message !== newNotification.message)]); // Avoid duplicates
    }, []);

    const synthesizedProgram = useMemo<NationalProgramItem[]>(() => {
        const needsMap = new Map<string, number>();
        for (const need of needs) {
            const key = `${need.dranef}||${need.essence}`;
            needsMap.set(key, (needsMap.get(key) || 0) + need.nbrePlants);
        }

        const stockMap = new Map<string, number>();
        for (const s of stock) {
            if (s.type === StockType.RESIDUEL) {
                const key = `${s.dranef}||${s.espece}`;
                stockMap.set(key, (stockMap.get(key) || 0) + s.quantite);
            }
        }
        
        const allKeys = new Set([...needsMap.keys(), ...stockMap.keys()]);

        return Array.from(allKeys).map(key => {
            const [dranef, espece] = key.split('||');
            const besoinInitial = needsMap.get(key) || 0;
            const existingItem = nationalProgram.find(p => p.dranef === dranef && p.espece === espece);

            return {
                dranef,
                espece,
                besoinInitial,
                stockResiduel: stockMap.get(key) || 0,
                besoinAjuste: existingItem?.besoinAjuste ?? besoinInitial,
                statut: existingItem?.statut ?? 'Non ajusté',
            };
        }).sort((a, b) => a.dranef.localeCompare(b.dranef) || a.espece.localeCompare(b.espece));
    }, [needs, stock, nationalProgram]);

    useEffect(() => {
        // This effect syncs the synthesized program with the state,
        // but preserves adjustments already made.
        // FIX: Explicitly type the Map to ensure correct type inference for programMap.get().
        const programMap = new Map<string, NationalProgramItem>(nationalProgram.map(p => [`${p.dranef}||${p.espece}`, p]));
        const newSynthesized = synthesizedProgram.map(sp => {
            const existing = programMap.get(`${sp.dranef}||${sp.espece}`);
            return existing ? { ...sp, besoinAjuste: existing.besoinAjuste, statut: existing.statut } : sp;
        });
        setNationalProgram(newSynthesized);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [needs, stock]);

    const handleAdjustProgram = useCallback((dranef: string, rates: AdjustmentRates) => {
        setDranefAdjustmentRates(prev => ({ ...prev, [dranef]: rates }));

        const { attribution, opposition, desistement, ajournement } = rates;
        const lossRate = (opposition + desistement + ajournement) / 100;
        const attributionRate = attribution / 100;
        const netRate = attributionRate * (1 - lossRate);

        setNationalProgram(prev => prev.map(item => {
            if (item.dranef === dranef) {
                return {
                    ...item,
                    besoinAjuste: Math.round(item.besoinInitial * netRate),
                    statut: 'Ajusté',
                };
            }
            return item;
        }));
    }, []);
    
    const handleValidateProgram = useCallback(() => {
        setNationalProgram(prev => prev.map(item => item.statut === 'Ajusté' ? {...item, statut: 'Validé par SSP'} : item));
        
        const notifiedDranefs = new Set<string>();
        nationalProgram.forEach(item => {
            if (item.statut === 'Ajusté') {
                notifiedDranefs.add(item.dranef);
            }
        });
        
        notifiedDranefs.forEach(dranef => {
            addNotification({
                message: `Le programme national ajusté pour votre région est validé. Veuillez le consulter et le valider.`,
                type: 'info',
                recipientRole: 'DRANEF',
                recipientDranef: dranef,
                linkTo: 'programmation',
            });
        });

    }, [nationalProgram, addNotification]);

    const handleDranefValidateProgram = useCallback((dranef: string) => {
        setNationalProgram(prev => prev.map(item => 
            (item.dranef === dranef && item.statut === 'Validé par SSP') 
            ? {...item, statut: 'Validé par DRANEF'} 
            : item
        ));
        addNotification({
            message: `Le programme pour la DRANEF ${dranef} a été validé.`,
            type: 'success',
            recipientRole: 'SSP',
        });
    }, [addNotification]);
    // --- END: State for Programmation Feature ---

    // Add initial subvention BE for consistency with the satisfied sub-3
    useEffect(() => {
        if (!bonsEnlevement.find(be => be.id === 'be-sub-initial')) {
            const initialSubBE: BonEnlevement = {
                id: 'be-sub-initial',
                numBonEnlevement: `BE-SUB-2024-0000`,
                type: 'Subvention',
                demandeSubventionId: 'sub-3',
                subventionDemandeur: 'Commune Oulmès',
                dranefPerimetre: 'Rabat-Salé-Kénitra',
                status: BonEnlevementStatus.VALIDATED,
                etat: BonEnlevementEtat.NOT_SATISFIED,
                besoinPrevu: 500,
                besoinReelDemande: 500,
                dateCreation: new Date(Date.now() - 3600 * 1000 * 24 * 20).toISOString(),
                dateValidation: new Date(Date.now() - 3600 * 1000 * 24 * 19).toISOString(),
                quantiteSortie: 0,
                sources: [{
                    stockItemId: 'stock-8',
                    quantiteAllouee: 500,
                    pepiniere: 'Mamora',
                    numMarcheFourniture: '07/ANEF/2024',
                    stockId: 'T.RSK-MA.07/ANEF/2024(24).N',
                }],
            };
            //setBonsEnlevement(prev => [...prev, initialSubBE]);
        }
    }, [bonsEnlevement]); // Run only once

    const visibleNeeds = useMemo(() => {
        if (currentUser.dranef === 'all') return needs;
        return needs.filter(n => n.dranef === currentUser.dranef && (currentUser.dpanef ? n.dpanef === currentUser.dpanef : true));
    }, [needs, currentUser]);

    const visibleStock = useMemo(() => {
        if (currentUser.dranef === 'all') return stock;
        if (currentUser.role === 'Responsable Pépinière') return stock.filter(s => s.pepiniere === currentUser.pepiniere);
        return stock.filter(s => s.dranef === currentUser.dranef);
    }, [stock, currentUser]);
    
    const visibleReceptions = useMemo(() => {
        if (currentUser.dranef === 'all') return receptions;
        return receptions.filter(r => r.dranef === currentUser.dranef);
    }, [receptions, currentUser]);

    const visibleReservations = useMemo(() => {
        if (currentUser.dranef === 'all') return reservations;
        return reservations.filter(r => r.dranef === currentUser.dranef);
    }, [reservations, currentUser]);

    const visibleStockEvaluations = useMemo(() => {
        if (currentUser.dranef === 'all') return stockEvaluations;
        return stockEvaluations.filter(e => e.dranef === currentUser.dranef);
    }, [stockEvaluations, currentUser]);
    
    const visibleBonsEnlevement = useMemo(() => {
        if (currentUser.role === 'Responsable Pépinière') {
            return bonsEnlevement.filter(be => 
                be.status === BonEnlevementStatus.VALIDATED && 
                be.sources.some(s => {
                    const stockItem = stock.find(si => si.id === s.stockItemId);
                    return stockItem?.pepiniere === currentUser.pepiniere;
                })
            );
        }
        if (currentUser.dranef === 'all') return bonsEnlevement;
        return bonsEnlevement.filter(b => b.dranefPerimetre === currentUser.dranef);
    }, [bonsEnlevement, currentUser, stock]);
    
    const visibleBonsSortie = useMemo(() => {
        if (currentUser.role === 'Responsable Pépinière') {
            return bonsSortie.filter(bs => bs.pepiniere === currentUser.pepiniere);
        }
        // Return all bons sortie for central roles to enable calculation in StockTab
        if (currentUser.dranef === 'all') return bonsSortie;
        
        // For DRANEF, find associated bons de sortie via bons d'enlevement
        const dranefBeIds = new Set(bonsEnlevement.filter(be => be.dranefPerimetre === currentUser.dranef).map(be => be.id));
        return bonsSortie.filter(bs => dranefBeIds.has(bs.bonEnlevementId));
    }, [bonsSortie, currentUser, bonsEnlevement]);

    const visibleDemandesSubvention = useMemo(() => {
        if (currentUser.role === 'SSP') return demandesSubvention;
        if (currentUser.role === 'Responsable Pépinière') { // Pépinière should not see demands
             return [];
        }
        return demandesSubvention.filter(d => 
            d.dranef === currentUser.dranef && 
            (currentUser.dpanef ? d.dpanef === currentUser.dpanef : true)
        );
    }, [demandesSubvention, currentUser]);

    const visibleNotifications = useMemo(() => {
        return notifications.filter(n => {
            if (!n.recipientRole && !n.recipientDranef) return true;
            if (currentUser.role === 'SSP' && n.recipientRole === 'SSP') return true;
            if (currentUser.dranef !== 'all' && n.recipientDranef === currentUser.dranef && n.recipientRole === currentUser.role) {
                return true;
            }
            return false;
        });
    }, [notifications, currentUser]);
    
    const updateNeedStatus = (need: Need, newAllocatedQty: number): Need => {
        const updatedNeed = { ...need, allocatedQuantity: newAllocatedQty };
        if (newAllocatedQty >= updatedNeed.nbrePlants) {
            updatedNeed.allocationStatus = 'Totalement affecté';
        } else if (newAllocatedQty > 0) {
            updatedNeed.allocationStatus = 'Partiellement affecté';
        } else {
            updatedNeed.allocationStatus = 'Non affecté';
        }
        return updatedNeed;
    }

    const handleManualReserve = useCallback((allocations: { [stockItemId: string]: number }, needToReserve: Need) => {
        let totalTaken = 0;
        const sources: Reservation['sources'] = [];

        const updatedStock = stock.map(s => {
            const amount = allocations[s.id];
            if (amount > 0) {
                totalTaken += amount;
                sources.push({ stockItemId: s.id, quantityTaken: amount });
                return { ...s, quantiteReservee: s.quantiteReservee + amount };
            }
            return s;
        });

        if (totalTaken > 0) {
            const newReservation: Reservation = {
                id: `res-${needToReserve.id}-${Date.now()}`,
                needId: needToReserve.id,
                dranef: needToReserve.dranef,
                dpanef: needToReserve.dpanef,
                numMarche: needToReserve.numMarche,
                nomPerimetre: needToReserve.nomPerimetre,
                espece: needToReserve.essence,
                besoinReel: needToReserve.nbrePlants,
                totalReserve: totalTaken,
                etat: 'Réservé',
                sources: sources,
                dateReservation: new Date().toISOString(),
            };
            setReservations(prev => [...prev, newReservation]);
            
            setNeeds(prevNeeds => prevNeeds.map(n => 
                n.id === needToReserve.id ? updateNeedStatus(n, n.allocatedQuantity + totalTaken) : n
            ));

            setStock(updatedStock);
        }
    }, [stock]);
    
    const handleCancelReservation = useCallback((reservationId: string, isAutomatic: boolean = false) => {
        const reservationToReverse = reservations.find(r => r.id === reservationId);
        if (!reservationToReverse) return;
    
        if (!isAutomatic && !window.confirm(`Êtes-vous sûr de vouloir annuler cette réservation pour "${reservationToReverse.nomPerimetre}" ?`)) return;
    
        setStock(currentStock => currentStock.map(stockItem => {
            const source = reservationToReverse.sources.find(src => src.stockItemId === stockItem.id);
            if (source) {
                return { ...stockItem, quantiteReservee: stockItem.quantiteReservee - source.quantityTaken };
            }
            return stockItem;
        }));
    
        setNeeds(currentNeeds => currentNeeds.map(n =>
            n.id === reservationToReverse.needId 
            ? updateNeedStatus(n, n.allocatedQuantity - reservationToReverse.totalReserve) 
            : n
        ));
    
        setReservations(currentReservations =>
            currentReservations.map(r => r.id === reservationId ? { ...r, etat: 'Annulé' } : r)
        );
    }, [reservations]);

    useEffect(() => {
        const checkReservations = () => {
            const now = new Date();
            const oneMonthInMillis = 30 * 24 * 60 * 60 * 1000;
            const sevenDaysInMillis = 7 * 24 * 60 * 60 * 1000;

            reservations.forEach(res => {
                if (res.etat === 'Réservé') {
                    const reservationDate = new Date(res.dateReservation);
                    const expiryDate = new Date(reservationDate.getTime() + oneMonthInMillis);
                    const timeDiff = expiryDate.getTime() - now.getTime();

                    if (timeDiff < 0) { // Expired
                        handleCancelReservation(res.id, true);
                        addNotification({
                            message: `La réservation pour ${res.nomPerimetre} a expiré et a été automatiquement annulée.`,
                            type: 'warning',
                            recipientRole: 'SSP',
                        });
                    } else if (timeDiff < sevenDaysInMillis) { // Expiring soon
                        const daysRemaining = Math.ceil(timeDiff / (1000 * 3600 * 24));
                        addNotification({
                            message: `La réservation pour ${res.nomPerimetre} expire dans ${daysRemaining} jour(s).`,
                            type: 'info',
                            recipientRole: 'SSP',
                            linkTo: 'allocation',
                        });
                    }
                }
            });
        };

        const intervalId = setInterval(checkReservations, 60000); // Check every minute
        return () => clearInterval(intervalId);
    }, [reservations, addNotification, handleCancelReservation]);


    const handleMarkAsRead = (notificationId: string) => {
        setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n));
    };

    const handleMarkAllAsRead = () => {
        const visibleIds = new Set(visibleNotifications.map(n => n.id));
        setNotifications(prev => prev.map(n => visibleIds.has(n.id) ? { ...n, isRead: true } : n));
    };

    const handleNotificationClick = (notification: Notification) => {
        if (notification.linkTo) {
            setActiveTab(notification.linkTo);
        }
        handleMarkAsRead(notification.id);
    };

    const handleCreateReception = useCallback((receptionData: Omit<Reception, 'id' | 'status' | 'saisiePar'>) => {
        const newReception: Reception = {
            ...receptionData,
            id: `rec-${Date.now()}`,
            status: ReceptionStatus.PENDING_VERIFICATION,
            saisiePar: currentUser.name,
        };
        setReceptions(prev => [newReception, ...prev].sort((a,b) => new Date(b.dateReception).getTime() - new Date(a.dateReception).getTime()));

        addNotification({
            message: `Nouvelle réception (${receptionData.numMarcheFourniture}) attend votre vérification.`,
            type: 'warning',
            recipientRole: 'SGF',
            recipientDranef: receptionData.dranef,
            linkTo: 'stock-reception',
        });
    }, [currentUser, addNotification]);
    
    const handleUpdateReception = useCallback((updatedReception: Reception) => {
        setReceptions(prev => prev.map(r => r.id === updatedReception.id ? updatedReception : r));
    }, []);

    const handleVerifyReception = useCallback((receptionId: string) => {
        const reception = receptions.find(r => r.id === receptionId);
        if (!reception) return;

        setReceptions(prev => prev.map(r => r.id === receptionId ? {
            ...r,
            status: ReceptionStatus.PENDING_VALIDATION,
            verifiePar: currentUser.name,
        } : r));

        addNotification({
            message: `La réception (${reception.numMarcheFourniture}) attend votre validation.`,
            type: 'warning',
            recipientRole: 'DRANEF',
            recipientDranef: reception.dranef,
            linkTo: 'stock-reception',
        });
    }, [currentUser, receptions, addNotification]);

    const handleRejectReception = useCallback((receptionId: string, reason: string) => {
        setReceptions(prev => prev.map(r => r.id === receptionId ? {
            ...r,
            status: ReceptionStatus.REJECTED,
            rejectionReason: reason,
            verifiePar: r.status === ReceptionStatus.PENDING_VERIFICATION ? currentUser.name : r.verifiePar,
            validePar: r.status === ReceptionStatus.PENDING_VALIDATION ? currentUser.name : r.validePar,
        } : r));
    }, [currentUser]);

    const handleValidateReception = useCallback((receptionId: string) => {
        const reception = receptions.find(r => r.id === receptionId);
        if (!reception) return;

        setReceptions(prev => prev.map(r => r.id === receptionId ? {
            ...r,
            status: ReceptionStatus.VALIDATED,
            validePar: currentUser.name,
        } : r));

        const newStockItems: Omit<StockItem, 'id'>[] = reception.stockItemsProposed.map(item => {
            const anneeLivraison = parseInt(reception.dateReception.split('-')[0], 10);
            return {
                espece: item.nom,
                quantite: item.quantiteLivree,
                quantiteInitiale: item.quantiteLivree,
                type: StockType.NOUVEAU,
                stockId: item.generatedStockId,
                dranef: reception.dranef,
                pepiniere: reception.pepiniere,
                anneeLivraison,
                quantiteReservee: 0,
                numMarcheFourniture: reception.numMarcheFourniture,
            };
        });

        const itemsWithIds = newStockItems.map(item => ({
            ...item,
            id: `stock-${Date.now()}-${Math.random()}`
        }));
        setStock(prev => [...prev, ...itemsWithIds]);
    }, [receptions, currentUser]);

    // Stock Evaluation Handlers
    const handleCreateStockEvaluation = useCallback((evalData: Omit<StockEvaluation, 'id' | 'status' | 'saisiePar'>) => {
        const newEvaluation: StockEvaluation = {
            ...evalData,
            id: `eval-${Date.now()}`,
            status: StockEvaluationStatus.PENDING_VERIFICATION,
            saisiePar: currentUser.name,
        };
        setStockEvaluations(prev => [newEvaluation, ...prev]);

        addNotification({
            message: `Nouvelle évaluation de stock (${evalData.stockItemStockId}) attend votre vérification.`,
            type: 'warning',
            recipientRole: 'DRANEF',
            recipientDranef: evalData.dranef,
            linkTo: 'stock-evaluation',
        });
    }, [currentUser, addNotification]);

    const handleVerifyStockEvaluation = useCallback((evaluationId: string) => {
        const evaluation = stockEvaluations.find(e => e.id === evaluationId);
        if (!evaluation) return;

        setStockEvaluations(prev => prev.map(e => e.id === evaluationId ? {
            ...e,
            status: StockEvaluationStatus.PENDING_VALIDATION,
            verifiePar: currentUser.name,
        } : e));
        
        addNotification({
            message: `L'évaluation (${evaluation.stockItemStockId}) attend votre validation.`,
            type: 'warning',
            recipientRole: 'SSP',
            linkTo: 'stock-evaluation',
        });
    }, [currentUser, stockEvaluations, addNotification]);
    
    const handleRejectStockEvaluation = useCallback((evaluationId: string, reason: string) => {
        setStockEvaluations(prev => prev.map(e => e.id === evaluationId ? {
            ...e,
            status: StockEvaluationStatus.REJECTED,
            rejectionReason: reason,
            verifiePar: e.status === StockEvaluationStatus.PENDING_VERIFICATION ? currentUser.name : e.verifiePar,
            validePar: e.status === StockEvaluationStatus.PENDING_VALIDATION ? currentUser.name : e.validePar,
        } : e));
    }, [currentUser]);

    const handleValidateStockEvaluation = useCallback((evaluationId: string) => {
        const evaluation = stockEvaluations.find(e => e.id === evaluationId);
        if (!evaluation) return;

        setStockEvaluations(prev => prev.map(e => e.id === evaluationId ? {
            ...e,
            status: StockEvaluationStatus.VALIDATED,
            validePar: currentUser.name,
        } : e));
        
        setStock(currentStock =>
            currentStock.map(item => {
                if (item.id === evaluation.stockItemId) {
                    const newQuantity = evaluation.updateType === 'Ajout'
                        ? item.quantite + evaluation.quantity
                        : item.quantite - evaluation.quantity;
                    return { ...item, quantite: newQuantity };
                }
                return item;
            })
        );
    }, [stockEvaluations, currentUser]);

    // Bon d'Enlèvement Handlers
    const handleCreateBonEnlevement = useCallback((reservationId: string, besoinReelDemande: number) => {
        const reservation = reservations.find(r => r.id === reservationId);
        if (!reservation || reservation.etat !== 'Réservé') return;
        
        const need = needs.find(n => n.id === reservation.needId);
        if (!need) return;

        // 1. Update stock reserved quantity
        setStock(currentStock => currentStock.map(stockItem => {
            const source = reservation.sources.find(src => src.stockItemId === stockItem.id);
            if (source) {
                return {
                    ...stockItem,
                    quantiteReservee: stockItem.quantiteReservee - source.quantityTaken,
                };
            }
            return stockItem;
        }));

        // 2. Create the Bon d'Enlèvement
        const sourcesWithDetails = reservation.sources.map(source => {
            const stockItem = stock.find(s => s.id === source.stockItemId);
            return {
                stockItemId: source.stockItemId,
                quantiteAllouee: source.quantityTaken,
                pepiniere: stockItem?.pepiniere || 'N/A',
                numMarcheFourniture: stockItem?.numMarcheFourniture || 'N/A',
                stockId: stockItem?.stockId || 'N/A',
            };
        });

        const newBon: BonEnlevement = {
            id: `be-${Date.now()}`,
            numBonEnlevement: `BE-${new Date().getFullYear()}-${(bonsEnlevement.length + 1).toString().padStart(4, '0')}`,
            type: 'Reboisement',
            reservationId,
            needId: reservation.needId,
            dranefPerimetre: need.dranef,
            status: BonEnlevementStatus.PENDING_VALIDATION,
            etat: BonEnlevementEtat.NOT_SATISFIED,
            besoinPrevu: reservation.totalReserve,
            besoinReelDemande,
            dateCreation: new Date().toISOString(),
            quantiteSortie: 0,
            sources: sourcesWithDetails,
        };
        
        setBonsEnlevement(prev => [newBon, ...prev]);

        // 3. Update reservation status to 'Confirmé' and link the Bon
        setReservations(prev => prev.map(r => r.id === reservationId ? {
            ...r, 
            etat: 'Confirmé', // 'Confirmé' now means a BE has been created for it.
            bonEnlevementId: newBon.id
        } : r));
        
        // 4. Add notification
        addNotification({
            message: `Nouveau bon d'enlèvement (${newBon.numBonEnlevement}) pour ${need.nomPerimetre} attend votre validation.`,
            type: 'warning',
            recipientRole: 'DRANEF',
            recipientDranef: need.dranef,
            linkTo: 'bons-enlevement',
        });
    }, [reservations, needs, stock, bonsEnlevement, addNotification]);

    const handleValidateBonEnlevement = useCallback((bonId: string) => {
        setBonsEnlevement(prev => prev.map(bon => 
            bon.id === bonId ? { ...bon, status: BonEnlevementStatus.VALIDATED, dateValidation: new Date().toISOString() } : bon
        ));
    }, []);
    
    const handleRejectBonEnlevement = useCallback((bonId: string) => {
        setBonsEnlevement(prev => prev.map(bon => 
            bon.id === bonId ? { ...bon, status: BonEnlevementStatus.REJECTED } : bon
        ));
    }, []);
    
    const handleCreateBonSortie = useCallback((bonEnlevementId: string, itemsToSortie: { stockItemId: string; quantite: number; provenance?: string }[], observations: string) => {
        const bonEnlevement = bonsEnlevement.find(be => be.id === bonEnlevementId);
        if (!bonEnlevement || !currentUser.pepiniere) return;

        const totalQuantite = itemsToSortie.reduce((sum, item) => sum + item.quantite, 0);
        if (totalQuantite <= 0) return;

        const itemsWithDetails = itemsToSortie.map(item => {
            const stockItem = stock.find(s => s.id === item.stockItemId);
            return {
                stockItemId: item.stockItemId,
                espece: stockItem?.espece || 'Inconnue',
                quantiteSortie: item.quantite,
                provenance: item.provenance,
            };
        });

        const newBonSortie: BonSortie = {
            id: `bs-${Date.now()}`,
            bonEnlevementId,
            numBonSortie: `BS-${new Date().getFullYear()}-${(bonsSortie.length + 1).toString().padStart(5, '0')}`,
            pepiniere: currentUser.pepiniere,
            dateSortie: new Date().toISOString(),
            items: itemsWithDetails,
            totalQuantiteSortie: totalQuantite,
            observationsPepiniere: observations,
            creePar: currentUser.name,
            status: BonSortieStatus.CREATED,
        };
        setBonsSortie(prev => [newBonSortie, ...prev]);

        setBonsEnlevement(prev => prev.map(be => {
            if (be.id === bonEnlevementId) {
                const newQuantiteSortie = be.quantiteSortie + totalQuantite;
                let newEtat = BonEnlevementEtat.PARTIALLY_SATISFIED;
                if (newQuantiteSortie >= be.besoinReelDemande) {
                    newEtat = BonEnlevementEtat.SATISFIED;
                }
                return { ...be, quantiteSortie: newQuantiteSortie, etat: newEtat };
            }
            return be;
        }));

        setStock(currentStock => {
            const stockCopy = [...currentStock];
            itemsToSortie.forEach(item => {
                const stockIndex = stockCopy.findIndex(s => s.id === item.stockItemId);
                if (stockIndex !== -1) {
                    stockCopy[stockIndex] = {
                        ...stockCopy[stockIndex],
                        quantite: stockCopy[stockIndex].quantite - item.quantite,
                    };
                }
            });
            return stockCopy;
        });
    }, [bonsEnlevement, bonsSortie, currentUser, stock]);
    
    // Subvention Handlers
    const handleCreateDemandeSubvention = useCallback((demandeData: Omit<DemandeSubvention, 'id' | 'status' | 'dateDemande' | 'saisiPar'>) => {
        const newDemande: DemandeSubvention = {
            ...demandeData,
            id: `sub-${Date.now()}`,
            status: DemandeSubventionStatus.EN_COURS,
            dateDemande: new Date().toISOString(),
            saisiPar: currentUser.name,
        };
        setDemandesSubvention(prev => [newDemande, ...prev]);
        addNotification({
            message: `Nouvelle demande de subvention de ${demandeData.demandeur.nomRaisonSociale} reçue.`,
            type: 'info',
            recipientRole: 'DRANEF',
            recipientDranef: demandeData.dranef,
            linkTo: 'subvention',
        });
    }, [currentUser, addNotification]);

    const handleSatisfyDemandeSubvention = useCallback((demandeId: string, allocations: {stockItemId: string, quantite: number, nomEspece: string}[]) => {
        const demande = demandesSubvention.find(d => d.id === demandeId);
        if (!demande) return;

        const totalSatisfait = allocations.reduce((sum, alloc) => sum + alloc.quantite, 0);
        if (totalSatisfait <= 0) return;

        const sourcesWithDetails = allocations.map(alloc => {
            const stockItem = stock.find(s => s.id === alloc.stockItemId);
            return {
                stockItemId: alloc.stockItemId,
                quantiteAllouee: alloc.quantite,
                pepiniere: stockItem?.pepiniere || 'N/A',
                numMarcheFourniture: stockItem?.numMarcheFourniture || 'N/A',
                stockId: stockItem?.stockId || 'N/A',
            };
        });

        const newBon: BonEnlevement = {
            id: `be-sub-${Date.now()}`,
            numBonEnlevement: `BE-SUB-${new Date().getFullYear()}-${(bonsEnlevement.length + 1).toString().padStart(4, '0')}`,
            type: 'Subvention',
            demandeSubventionId: demande.id,
            subventionDemandeur: demande.demandeur.nomRaisonSociale,
            dranefPerimetre: demande.dranef,
            status: BonEnlevementStatus.PENDING_VALIDATION,
            etat: BonEnlevementEtat.NOT_SATISFIED,
            besoinPrevu: totalSatisfait,
            besoinReelDemande: totalSatisfait,
            dateCreation: new Date().toISOString(),
            quantiteSortie: 0,
            sources: sourcesWithDetails,
        };

        setBonsEnlevement(prev => [newBon, ...prev]);

        setDemandesSubvention(prev => prev.map(d => {
            if (d.id === demandeId) {
                return {
                    ...d,
                    status: DemandeSubventionStatus.SATISFAITE,
                    dateTraitement: new Date().toISOString(),
                    traitePar: currentUser.name,
                    totalSatisfait,
                    bonEnlevementId: newBon.id,
                    essencesSatisfaites: allocations.map(alloc => {
                        const stockItem = stock.find(s => s.id === alloc.stockItemId);
                        return {
                            nom: alloc.nomEspece,
                            nombre: alloc.quantite,
                            sourceStockItemId: alloc.stockItemId,
                            sourceStockId: stockItem?.stockId || 'N/A',
                        };
                    })
                };
            }
            return d;
        }));

        addNotification({
            message: `Bon d'enlèvement (Subvention) ${newBon.numBonEnlevement} pour ${demande.demandeur.nomRaisonSociale} attend votre validation.`,
            type: 'warning',
            recipientRole: 'DRANEF',
            recipientDranef: demande.dranef,
            linkTo: 'subvention',
        });
    }, [demandesSubvention, stock, bonsEnlevement, currentUser, addNotification]);

    const handleRejectDemandeSubvention = useCallback((demandeId: string, reason: string) => {
        setDemandesSubvention(prev => prev.map(d => 
            d.id === demandeId ? {
                ...d,
                status: DemandeSubventionStatus.REJETEE,
                rejectionReason: reason,
                dateTraitement: new Date().toISOString(),
                traitePar: currentUser.name,
            } : d
        ));
    }, [currentUser]);

    const handleCancelDemandeSubvention = useCallback((demandeId: string) => {
        setDemandesSubvention(prev => prev.map(d => 
            d.id === demandeId ? {
                ...d,
                status: DemandeSubventionStatus.ANNULEE,
                dateTraitement: new Date().toISOString(),
                traitePar: currentUser.name,
            } : d
        ));
    }, [currentUser]);
    
    const reboisementBonsEnlevement = useMemo(() => visibleBonsEnlevement.filter(be => be.type === 'Reboisement'), [visibleBonsEnlevement]);
    const reboisementReservations = useMemo(() => visibleReservations.filter(res => {
        const bon = bonsEnlevement.find(be => be.id === res.bonEnlevementId);
        return !bon || bon.type === 'Reboisement';
    }), [visibleReservations, bonsEnlevement]);


    const TABS_CONFIG = [
        { key: 'programmation', label: 'Programmation', icon: <SitemapIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF'] },
        { key: 'allocation', label: 'Péréquation', icon: <CalculatorIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF'] },
        { key: 'subvention', label: 'Subvention', icon: <HandshakeIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF'] },
        { key: 'bons-enlevement', label: "Bons d'Enlèvement", icon: <ClipboardCheckIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF'] },
        { key: 'bons-sortie', label: "Bons de Sortie", icon: <BoxArrowOutIcon className="h-5 w-5"/>, roles: ['Responsable Pépinière'] },
        { key: 'stock-reception', label: 'Réception Stock', icon: <TruckIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF'] },
        { key: 'stock-evaluation', label: 'Évaluation Stock', icon: <UpdateIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF'] },
        { key: 'needs', label: 'Besoins', icon: <TreeIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF'] },
        { key: 'stock', label: 'Stock', icon: <WarehouseIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF', 'Responsable Pépinière'] },
        { key: 'tdc', label: 'TDC', icon: <TDCIcon className="h-5 w-5"/>, roles: ['SSP', 'DRANEF', 'SGF', 'DPANEF', 'CGF'] },
    ];
    const availableTabs = TABS_CONFIG.filter(tab => tab.roles.includes(currentUser.role));

    useEffect(() => {
        const availableTabKeys = availableTabs.map(t => t.key);
        if (!availableTabKeys.includes(activeTab)) {
            setActiveTab(availableTabKeys[0] as Tab);
        }
    }, [currentUser, activeTab, availableTabs]);

    // FIX: Use React.FC to correctly type the function component, which helps TypeScript understand that 'key' is a special React prop and not part of the component's own props.
    const TabButton: React.FC<{ tab: Tab; label: string; icon: React.ReactNode }> = ({ tab, label, icon }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-md transition-all duration-300 ease-in-out transform hover:-translate-y-0.5 ${
                activeTab === tab 
                ? 'bg-emerald-600 text-white shadow-lg' 
                : 'text-slate-600 hover:bg-slate-200'
            }`}
        >
            {icon}
            <span>{label}</span>
        </button>
    );

    return (
        <div className="min-h-screen bg-slate-100 text-slate-800">
            <header className="bg-white shadow-md sticky top-0 z-40">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center space-x-3">
                            <div className="bg-emerald-600 p-2 rounded-full">
                                <TreeIcon className="h-6 w-6 text-white" />
                            </div>
                            <h1 className="text-xl font-bold text-slate-800">Gestion de Reboisement</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <nav className="flex space-x-2 bg-slate-100 p-1 rounded-lg">
                                {availableTabs.map(tab => (
                                    <TabButton key={tab.key} tab={tab.key as Tab} label={tab.label} icon={tab.icon} />
                                ))}
                            </nav>
                            <Notifications
                                notifications={visibleNotifications}
                                onNotificationClick={handleNotificationClick}
                                onMarkAsRead={handleMarkAsRead}
                                onMarkAllAsRead={handleMarkAllAsRead}
                            />
                             <div className="flex items-center space-x-2">
                                <UserIcon className="h-5 w-5 text-slate-500" />
                                <select 
                                    value={currentUser.id} 
                                    onChange={e => setCurrentUser(users.find(u => u.id === e.target.value)!)}
                                    className="text-sm border-slate-300 rounded-md py-1 pl-2 pr-8 focus:ring-emerald-500 focus:border-emerald-500"
                                >
                                    {users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div key={activeTab} className="animate-fadeIn">
                    {activeTab === 'programmation' && <ProgrammationTab currentUser={currentUser} program={nationalProgram} defaultRates={defaultAdjustmentRates} dranefRates={dranefAdjustmentRates} onAdjust={handleAdjustProgram} onValidate={handleValidateProgram} onDranefValidate={handleDranefValidateProgram} />}
                    {activeTab === 'needs' && <NeedsTab needs={visibleNeeds} setNeeds={setNeeds} />}
                    {activeTab === 'stock' && <StockTab stock={visibleStock} setStock={setStock} bonsSortie={bonsSortie} bonsEnlevement={bonsEnlevement} pepinieres={pepinieresData} />}
                    {activeTab === 'allocation' && <AllocationTab needs={visibleNeeds} stock={stock} reservations={reboisementReservations} onManualReserve={handleManualReserve} onCancelReservation={handleCancelReservation} onCreateBonEnlevement={handleCreateBonEnlevement} currentUser={currentUser} pepinieres={pepinieresData} />}
                    {activeTab === 'subvention' && <SubventionTab currentUser={currentUser} demandes={visibleDemandesSubvention} stock={stock.filter(s => s.type === StockType.RESIDUEL)} allStock={stock} bonsEnlevement={visibleBonsEnlevement} bonsSortie={visibleBonsSortie} onCreateDemande={handleCreateDemandeSubvention} onSatisfyDemande={handleSatisfyDemandeSubvention} onRejectDemande={handleRejectDemandeSubvention} onCancelDemande={handleCancelDemandeSubvention} onValidateBonEnlevement={handleValidateBonEnlevement} onRejectBonEnlevement={handleRejectBonEnlevement} onCreateBonSortie={handleCreateBonSortie} pepinieres={pepinieresData} />}
                    {activeTab === 'bons-enlevement' && <BonEnlevementTab currentUser={currentUser} reservations={reboisementReservations} needs={needs} stock={stock} bonsEnlevement={reboisementBonsEnlevement} onCreateBonEnlevement={handleCreateBonEnlevement} onValidateBonEnlevement={handleValidateBonEnlevement} onRejectBonEnlevement={handleRejectBonEnlevement} />}
                    {activeTab === 'bons-sortie' && <BonSortieTab currentUser={currentUser} bonsEnlevement={visibleBonsEnlevement} bonsSortie={visibleBonsSortie} onCreateBonSortie={handleCreateBonSortie} needs={needs} stock={stock} pepinieres={pepinieresData} />}
                    {activeTab === 'stock-reception' && <ReceptionTab currentUser={currentUser} receptions={visibleReceptions} onCreateReception={handleCreateReception} onUpdateReception={handleUpdateReception} onVerifyReception={handleVerifyReception} onRejectReception={handleRejectReception} onValidateReception={handleValidateReception} />}
                    {activeTab === 'stock-evaluation' && <StockEvaluationTab currentUser={currentUser} stock={visibleStock} evaluations={visibleStockEvaluations} onCreateEvaluation={handleCreateStockEvaluation} onVerifyEvaluation={handleVerifyStockEvaluation} onRejectEvaluation={handleRejectStockEvaluation} onValidateEvaluation={handleValidateStockEvaluation} />}
                    {activeTab === 'tdc' && <TDCTab needs={needs} stock={stock} reservations={reservations} />}
                </div>
            </main>
        </div>
    );
};

export default App;
