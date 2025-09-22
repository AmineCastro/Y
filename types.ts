
export interface User {
  id: string;
  name: string;
  role: 'SSP' | 'DRANEF' | 'SGF' | 'DPANEF' | 'CGF' | 'Responsable Pépinière';
  dranef: string | 'all'; // 'all' for central roles like SSP
  dpanef?: string;
  pepiniere?: string; // For Nursery Manager
}

export type Tab = 'needs' | 'stock' | 'allocation' | 'tdc' | 'stock-evaluation' | 'stock-reception' | 'bons-enlevement' | 'bons-sortie' | 'subvention' | 'programmation';

export interface Notification {
  id: string;
  message: string;
  type: 'info' | 'warning' | 'success';
  timestamp: string;
  isRead: boolean;
  recipientRole?: User['role'];
  recipientDranef?: string;
  linkTo?: Tab;
}

export type EtatMarche = 'Attribué' | 'Non attribué' | 'Résilié' | 'Ajourné';

export interface Need {
  id: string;
  dranef: string;
  cp: string;
  dpanef: string;
  projet: string;
  nomPerimetre: string;
  x: number;
  y: number;
  typeTravaux: string;
  superficie: number;
  nbrePlants: number;
  essence: string;
  pepiniereSysteme: string;
  etatMarche: EtatMarche;
  numMarche: string;
  osPsol: boolean;
  osRbch: boolean; // Order of Service - Rebouchage
  allocationStatus: 'Non affecté' | 'Partiellement affecté' | 'Totalement affecté';
  allocatedQuantity: number;
  titulaireMarchePlantation: string;
  conteneurElevage: string;
}

export enum StockType {
    NOUVEAU = 'Nouveau',
    RESIDUEL = 'Résiduel',
    SUBVENTION = 'Subvention',
}

export enum ReceptionType {
    PROVISOIRE_PARTIELLE_1 = 'Provisoire partielle n°01',
    PROVISOIRE_PARTIELLE_2 = 'Provisoire partielle n°02',
    PROVISOIRE_PARTIELLE_3 = 'Provisoire partielle n°03',
    DEFINITIVE = 'Définitive',
    AUTRE = 'Autre',
}

export enum ReceptionStatus {
    PENDING_VERIFICATION = 'En attente de vérification',
    PENDING_VALIDATION = 'En attente de validation',
    VALIDATED = 'Validé',
    REJECTED = 'Rejeté',
}

export interface Reception {
    id: string;
    numMarcheFourniture: string;
    pepiniere: string;
    typeReception: ReceptionType;
    dateReception: string;
    stockItemsProposed: {
        nom: string;
        quantiteLivree: number;
        generatedStockId: string;
    }[];
    pdf: File | null;
    saisiePar: string;
    verifiePar?: string;
    validePar?: string;
    status: ReceptionStatus;
    dranef: string;
    rejectionReason?: string;
}

export interface StockItem {
  id: string;
  stockId: string;
  espece: string;
  dranef: string;
  pepiniere: string;
  anneeLivraison: number;
  type: StockType;
  quantite: number;
  quantiteInitiale: number;
  quantiteReservee: number;
  numMarcheFourniture?: string;
}

export interface Reservation {
    id: string;
    needId: string;
    dranef: string;
    dpanef: string;
    numMarche: string;
    nomPerimetre: string;
    espece: string;
    besoinReel: number;
    totalReserve: number;
    etat: 'Réservé' | 'Confirmé' | 'Annulé';
    sources: {
        stockItemId: string;
        quantityTaken: number;
    }[];
    dateReservation: string;
    bonEnlevementId?: string;
}

export enum ReservationStrategy {
    RESIDUAL_FIRST = "Résiduel d'abord",
    NEW_FIRST = "Nouveau d'abord",
    RESIDUAL_ONLY = 'Résiduel uniquement',
    NEW_ONLY = 'Nouveau uniquement',
}

export enum StockEvaluationStatus {
    PENDING_VERIFICATION = 'En attente de vérification DRANEF',
    PENDING_VALIDATION = 'En attente de validation SSP',
    VALIDATED = 'Validé',
    REJECTED = 'Rejeté',
}

export interface StockEvaluation {
    id: string;
    stockItemId: string;
    stockItemStockId: string; // For display purposes
    dranef: string;
    pepiniere: string;
    espece: string;
    evaluationDate: string;
    updateType: 'Ajout' | 'Déduction';
    quantity: number;
    motif: string;
    saisiePar: string;
    verifiePar?: string;
    validePar?: string;
    status: StockEvaluationStatus;
    rejectionReason?: string;
}

export enum BonEnlevementStatus {
    PENDING_VALIDATION = 'En attente de validation',
    VALIDATED = 'Validé',
    REJECTED = 'Rejeté',
}

export enum BonEnlevementEtat {
    NOT_SATISFIED = 'Non encore satisfait',
    PARTIALLY_SATISFIED = 'Partiellement satisfait',
    SATISFIED = 'Satisfait',
}

export interface BonEnlevement {
    id: string;
    numBonEnlevement: string;
    type: 'Reboisement' | 'Subvention';
    reservationId?: string;
    needId?: string;
    demandeSubventionId?: string;
    subventionDemandeur?: string;
    dranefPerimetre: string;
    status: BonEnlevementStatus;
    etat: BonEnlevementEtat;
    besoinPrevu: number;
    besoinReelDemande: number;
    dateCreation: string;
    dateValidation?: string;
    dateEnlevement?: string;
    observations?: string;
    numBonSortie?: string;
    quantiteSortie: number;
    sources: {
        stockItemId: string;
        pepiniere: string;
        numMarcheFourniture: string;
        stockId: string;
        quantiteAllouee: number;
    }[];
}

export enum BonSortieStatus {
    CREATED = 'Créé',
    IN_TRANSIT = 'En transit',
    RECEIVED = 'Reçu',
}

export interface BonSortie {
    id: string;
    numBonSortie: string;
    bonEnlevementId: string;
    pepiniere: string;
    dateSortie: string;
    items: {
        stockItemId: string;
        espece: string;
        quantiteSortie: number;
        provenance?: string;
    }[];
    totalQuantiteSortie: number;
    observationsPepiniere?: string;
    creePar: string;
    status: BonSortieStatus;
    // Reception fields for future use
    dateReception?: string;
    quantiteRecue?: number;
    observationsReception?: string;
    receptionnePar?: string;
}

// --- START: New types for Subvention feature ---

export enum DemandeurType {
    PARTICULIER = 'Particulier',
    SOCIETE = 'Société',
    ONG = 'ONG',
    ADMINISTRATION_PUB = 'Administration Pub',
}

export enum DemandeSubventionStatus {
    EN_COURS = 'Traitement en cours',
    SATISFAITE = 'Satisfaite',
    REJETEE = 'Rejetée',
    ANNULEE = 'Annulée',
}

export interface DemandeSubvention {
    id: string;
    dranef: string;
    dpanef: string;
    demandeur: {
        type: DemandeurType;
        nomRaisonSociale: string;
        cin?: string;
        ice?: string;
        motif?: string;
        document?: File | null;
    };
    essencesDemandees: {
        nom: string;
        nombre: number;
    }[];
    status: DemandeSubventionStatus;
    dateDemande: string;
    saisiPar: string;
    // For tracking fulfillment
    essencesSatisfaites?: {
        nom: string;
        nombre: number;
        sourceStockItemId: string;
        sourceStockId: string;
    }[];
    totalSatisfait?: number;
    dateTraitement?: string;
    traitePar?: string;
    rejectionReason?: string;
    bonEnlevementId?: string;
}
// --- END: New types for Subvention feature ---

// --- START: New types for Programmation feature ---
export interface NationalProgramItem {
    dranef: string;
    espece: string;
    besoinInitial: number;
    stockResiduel: number;
    besoinAjuste: number;
    statut: 'Non ajusté' | 'Ajusté' | 'Validé par SSP' | 'Validé par DRANEF';
}

export interface AdjustmentRates {
    attribution: number; // T_a, percentage
    opposition: number; // T_o, percentage
    desistement: number; // T_d, percentage
    ajournement: number; // T_aj, percentage
}
// --- END: New types for Programmation feature ---

export interface Pepiniere {
  id: string;
  nom: string;
  dranef: string;
  province: string;
  latitude: number | null;
  longitude: number | null;
}
