// Véhicules CC0 (dépôt Drive « veiculos », licence CC0 1.0). Échelle : longueur réelle cible, en mètres.
// Généré à partir des GLB bruts ; voir public/assets/city/vehicles/LICENCE.md.
export type VehicleDef = { id: string; label: string; url: string; s: number; offset: [number, number, number]; hx: number; hz: number; h: number };

export const VEHICLES: VehicleDef[] = [
  { id: 'ambulancia', label: 'ambulance', url: '/assets/city/vehicles/ambulancia.glb', s: 4.8889, offset: [-0.0000, -0.0205, -0.0024], hx: 1.271, hz: 2.75, h: 2.99 },
  { id: 'bicicleta', label: 'bicyclette', url: '/assets/city/vehicles/bicicleta.glb', s: 2.9032, offset: [-0.0000, -0.0000, -0.0000], hx: 0.232, hz: 0.9, h: 1.04 },
  { id: 'caminhao', label: 'camion', url: '/assets/city/vehicles/caminhao.glb', s: 5.5827, offset: [-0.0000, -0.0246, 0.0475], hx: 1.563, hz: 4.0, h: 3.49 },
  { id: 'caminhao_bombeiros', label: 'camion_pompiers', url: '/assets/city/vehicles/caminhao_bombeiros.glb', s: 6.0241, offset: [-0.0000, -0.0265, 0.0994], hx: 1.687, hz: 4.75, h: 3.56 },
  { id: 'caminhao_lixo', label: 'camion_poubelle', url: '/assets/city/vehicles/caminhao_lixo.glb', s: 5.9801, offset: [-0.0000, -0.0263, -0.1645], hx: 1.674, hz: 4.5, h: 4.28 },
  { id: 'caminhao_pipa', label: 'camion_citerne', url: '/assets/city/vehicles/caminhao_pipa.glb', s: 5.3872, offset: [-0.0000, -0.0237, -0.0943], hx: 1.508, hz: 4.0, h: 3.1 },
  { id: 'carro', label: 'voiture', url: '/assets/city/vehicles/carro.glb', s: 4.5455, offset: [-0.0000, -0.0191, -0.0000], hx: 1.091, hz: 2.1, h: 1.71 },
  { id: 'carro_eletrico', label: 'voiture_electrique', url: '/assets/city/vehicles/carro_eletrico.glb', s: 4.3121, offset: [-0.0000, -0.0181, -0.0000], hx: 1.035, hz: 2.1, h: 1.62 },
  { id: 'onibus', label: 'bus', url: '/assets/city/vehicles/onibus.glb', s: 6.5753, offset: [-0.0000, -0.0322, 0.0033], hx: 1.841, hz: 6.0, h: 4.31 },
  { id: 'taxi', label: 'taxi', url: '/assets/city/vehicles/taxi.glb', s: 4.5175, offset: [-0.0000, -0.0190, -0.0000], hx: 1.084, hz: 2.2, h: 1.92 },
];
