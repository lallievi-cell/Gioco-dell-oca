// Implemented subset of docs/02-content-catalog.md. IDs stable.
export const FEATHERS = [
  {
    "id": "F001",
    "name": "Sentinella dello Stormo",
    "rarity": "C",
    "price": 4,
    "description": "Ogni Oca effettivamente attivata: +20 P."
  },
  {
    "id": "F002",
    "name": "Piuma del Richiamo",
    "rarity": "C",
    "price": 4,
    "description": "Se almeno una Oca attivata: +4 F."
  },
  {
    "id": "F004",
    "name": "Piuma del Migratore",
    "rarity": "U",
    "price": 6,
    "description": "Per ogni Oca effettiva oltre la prima: +3 F."
  },
  {
    "id": "F005",
    "name": "Piuma della Rotta",
    "rarity": "U",
    "price": 6,
    "description": "Se movimento iniziale 9 e almeno una Oca: ×1.6 F."
  },
  {
    "id": "F006",
    "name": "Piuma della Compagna",
    "rarity": "U",
    "price": 6,
    "description": "Se Mira e Oca: ×1.7 F."
  },
  {
    "id": "F011",
    "name": "Piuma del Sentiero",
    "rarity": "C",
    "price": 4,
    "description": "Ogni LAND Acqua: +35 P."
  },
  {
    "id": "F012",
    "name": "Piuma del Mirino",
    "rarity": "C",
    "price": 4,
    "description": "Mira: +30 P."
  },
  {
    "id": "F013",
    "name": "Piuma della Misura",
    "rarity": "C",
    "price": 4,
    "description": "Movimento iniziale 1..3: +5 F."
  },
  {
    "id": "F014",
    "name": "Piuma del Passo Breve",
    "rarity": "U",
    "price": 6,
    "description": "Mira: V finale ×2."
  },
  {
    "id": "F015",
    "name": "Piuma del Compasso",
    "rarity": "U",
    "price": 6,
    "description": "Mira con LAND finale standard: ×1.6 F."
  },
  {
    "id": "F021",
    "name": "Piuma del Gemello",
    "rarity": "C",
    "price": 4,
    "description": "Doppio: +8 F, recupera primo dado selezionato al commit se vivo."
  },
  {
    "id": "F022",
    "name": "Piuma delle Due Monete",
    "rarity": "C",
    "price": 4,
    "description": "Doppio: +45 P."
  },
  {
    "id": "F023",
    "name": "Piuma Ardente",
    "rarity": "C",
    "price": 4,
    "description": "Ogni LAND Fuoco: +5 F."
  },
  {
    "id": "F028",
    "name": "Piuma del Dado Gemello",
    "rarity": "R",
    "price": 8,
    "description": "Doppio: ×2.3 F."
  },
  {
    "id": "F031",
    "name": "Piuma del Timbratore",
    "rarity": "C",
    "price": 4,
    "description": "Ogni LAND con sigillo attivo: +25 P."
  },
  {
    "id": "F034",
    "name": "Piuma del Cartografo",
    "rarity": "U",
    "price": 6,
    "description": "Per sigillo installato e attivo: +15 P e +1 F."
  },
  {
    "id": "F035",
    "name": "Piuma del Tracciatore",
    "rarity": "U",
    "price": 6,
    "description": "Per sigillo distinto visitato nel turno: ×1.25 F."
  },
  {
    "id": "F041",
    "name": "Piuma del Custode",
    "rarity": "C",
    "price": 4,
    "description": "Ogni LAND Pozzo, Labirinto, Prigione, Scheletro: +40 P."
  },
  {
    "id": "F042",
    "name": "Piuma del Fuggiasco",
    "rarity": "C",
    "price": 4,
    "description": "Contratto riuscito: +6 F."
  },
  {
    "id": "F045",
    "name": "Piuma della Chiave",
    "rarity": "U",
    "price": 6,
    "description": "Contratto riuscito: ×1.75 F."
  },
  {
    "id": "F054",
    "name": "Piuma d'Elastico",
    "rarity": "U",
    "price": 6,
    "description": "Ogni evento bounce: ×1.75 F."
  },
  {
    "id": "F061",
    "name": "Piuma della Scintilla",
    "rarity": "C",
    "price": 4,
    "description": "Per dado Vetro lanciato: +40 P."
  },
  {
    "id": "F064",
    "name": "Piuma del Cristallo",
    "rarity": "U",
    "price": 6,
    "description": "Con almeno un Vetro: ×1.5 F."
  },
  {
    "id": "F071",
    "name": "Piuma del Pedaggio",
    "rarity": "C",
    "price": 4,
    "description": "Per PASS su multiplo di 10: +2 Ducati."
  },
  {
    "id": "F074",
    "name": "Piuma dell'Esattore",
    "rarity": "U",
    "price": 6,
    "description": "+floor(saldo al roll/3) F."
  },
  {
    "id": "F076",
    "name": "Piuma del Mercante",
    "rarity": "U",
    "price": 6,
    "description": "Se saldo al roll >=25: ×1.7 F."
  },
  {
    "id": "F080",
    "name": "Piuma del Re Mida",
    "rarity": "L",
    "price": 10,
    "description": "×(1+0.2*min(floor(saldo al roll/5),20)) F; nessuna spesa automatica."
  }
] as const;
export const SEALS = [
  {
    "id": "S03",
    "name": "Zecca",
    "price": 5,
    "description": "PASS +2 Ducati, LAND +4, una sola ricompensa per evento."
  },
  {
    "id": "S07",
    "name": "Velo",
    "price": 6,
    "description": "PASS/LAND: tutti 4 Segni contemporaneamente, senza duplicare stesso trigger."
  },
  {
    "id": "S08",
    "name": "Fonte",
    "price": 3,
    "description": "LAND +70 P; PASS +15 P."
  },
  {
    "id": "S09",
    "name": "Braciere",
    "price": 4,
    "description": "LAND +6 F; PASS +1 F."
  },
  {
    "id": "S12",
    "name": "Incisione",
    "price": 5,
    "description": "LAND: ×1.5 F se Mira, altrimenti +25 P."
  }
] as const;
export type FeatherId=typeof FEATHERS[number]['id'];
export type SealId=typeof SEALS[number]['id'];
export type Seals=Readonly<Partial<Record<number,SealId>>>;
export function feather(id:string){const x=FEATHERS.find(f=>f.id===id);if(!x)throw Error('unknown feather');return x;}
export function seal(id:string){const x=SEALS.find(f=>f.id===id);if(!x)throw Error('unknown seal');return x;}
