// Données des personnages PROVISOIRES (rendu PS2, créés dans le code).
// Source des couleurs et coiffures : planches de design du Drive (personnage 3D).
// Les tenues marquées « proposition » ne viennent pas d'une planche : à valider.

export type Slot = 'Casual' | 'Professionnelle' | 'Voyage';
export type Layer = { color: string; sleeves: boolean };
export type OutfitDef = { top: string; layer?: Layer; pants: string; shoes: string; source: 'planche' | 'proposition' };
export type AccessoryName = 'Acc_Earrings' | 'Acc_Necklace' | 'Acc_Bag' | 'Acc_Watch' | 'Acc_Bracelet' | 'Acc_Tie';
export type CharacterDef = {
  id: string;
  label: string;
  skin: string;
  hair: string;
  hairStyle: 'updo' | 'twists' | 'slick';
  beard: boolean;
  outfits: Record<Slot, OutfitDef>;
  accessories: { name: AccessoryName; color: string }[];
};

export const SLOTS: Slot[] = ['Casual', 'Professionnelle', 'Voyage'];
export const SLOT_LABEL: Record<Slot, string> = { Casual: 'Casual', Professionnelle: 'Professionnelle', Voyage: 'Voyage' };

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'amara', label: 'Amara', skin: '#8a5a3c', hair: '#2a1a12', hairStyle: 'updo', beard: false,
    outfits: {
      Casual: { top: '#e8dcc8', pants: '#2f4a6b', shoes: '#f2f2f2', source: 'proposition' },
      Professionnelle: { top: '#f4f1ea', layer: { color: '#3b2a20', sleeves: true }, pants: '#1e1e1e', shoes: '#111111', source: 'proposition' },
      Voyage: { top: '#6b4a33', layer: { color: '#b5562c', sleeves: false }, pants: '#4b5636', shoes: '#6b3f22', source: 'planche' },
    },
    accessories: [{ name: 'Acc_Earrings', color: '#c9a24a' }, { name: 'Acc_Bracelet', color: '#a0522d' }],
  },
  {
    id: 'malik', label: 'Malik', skin: '#4a2c1c', hair: '#15110f', hairStyle: 'twists', beard: true,
    outfits: {
      Casual: { top: '#f5f5f5', layer: { color: '#222222', sleeves: true }, pants: '#2c3a4d', shoes: '#151515', source: 'planche' },
      Professionnelle: { top: '#c9ccd2', layer: { color: '#1a1a1a', sleeves: true }, pants: '#222222', shoes: '#111111', source: 'proposition' },
      Voyage: { top: '#5d6b4c', layer: { color: '#7a6a4f', sleeves: true }, pants: '#4b4a3c', shoes: '#3a2a1a', source: 'proposition' },
    },
    accessories: [{ name: 'Acc_Necklace', color: '#c0c0c0' }, { name: 'Acc_Earrings', color: '#c0c0c0' }, { name: 'Acc_Watch', color: '#111111' }, { name: 'Acc_Bag', color: '#111111' }],
  },
  {
    id: 'noah', label: 'Noah', skin: '#a06a48', hair: '#120e0c', hairStyle: 'slick', beard: false,
    outfits: {
      Casual: { top: '#f2f2f2', pants: '#2a3a55', shoes: '#eeeeee', source: 'proposition' },
      Professionnelle: { top: '#c8d6ea', layer: { color: '#f2f1ec', sleeves: true }, pants: '#1f1f22', shoes: '#111111', source: 'planche' },
      Voyage: { top: '#2f3a4a', layer: { color: '#8a7456', sleeves: true }, pants: '#3a3a3a', shoes: '#2a2a2a', source: 'proposition' },
    },
    accessories: [{ name: 'Acc_Tie', color: '#2b3350' }, { name: 'Acc_Watch', color: '#1a1a1a' }],
  },
];
