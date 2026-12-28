const CARD_DATABASE = [
  // ═══════════ MONSTROS NORMAIS (AMARELO OFICIAL) ═══════════
  { id: 'c1', name: 'Guardião Celta', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1200, attr: 'EARTH', desc: 'Espadachim élfico que confunde inimigos com ataques rápidos.' },
  { id: 'c2', name: 'Soldado de Pedra', type: 'monster', subType: 'normal', level: 3, atk: 1300, def: 2000, attr: 'EARTH', desc: 'Gigante esculpido em rocha capaz de estremecer a terra.' },
  { id: 'c3', name: 'Elfa Mística', type: 'monster', subType: 'normal', level: 4, atk: 800, def: 2000, attr: 'LIGHT', desc: 'Elfa delicada que protege aliados com bênçãos sagradas.' },
  { id: 'c4', name: 'Dragão Bebê', type: 'monster', subType: 'normal', level: 3, atk: 1200, def: 700, attr: 'WIND', desc: 'Pequeno dragão que esconde um poder ancestral adormecido.' },
  { id: 'c5', name: 'Caveira Invocada', type: 'monster', subType: 'normal', level: 6, atk: 2500, def: 1200, attr: 'DARK', desc: 'Demônio com poderes elétricos que amplia forças das trevas (1 Tributo).' },
  { id: 'c6', name: 'Mago Negro', type: 'monster', subType: 'normal', level: 7, atk: 2500, def: 2100, attr: 'DARK', desc: 'O mago supremo em termos de ataque e defesa (2 Tributos).' },
  { id: 'c7', name: 'Dragão Branco de Olhos Azuis', type: 'monster', subType: 'normal', level: 8, atk: 3000, def: 2500, attr: 'LIGHT', desc: 'Este dragão lendário é uma poderosa máquina de destruição (2 Tributos).' },

  // ═══════════ MONSTROS DE EFEITO (LARANJA OFICIAL) ═══════════
  { id: 'c8', name: 'Kuriboh', type: 'monster', subType: 'effect', level: 1, atk: 300, def: 200, attr: 'DARK', desc: '[Efeito] Pequena criatura peluda com poder oculto de proteção.' },
  { id: 'c9', name: 'Mago do Tempo', type: 'monster', subType: 'effect', level: 2, atk: 500, def: 400, attr: 'LIGHT', desc: '[Efeito] Manipulador das engrenagens do tempo e da fusão.' },
  { id: 'c10', name: 'Pequena Maga Negra', type: 'monster', subType: 'effect', level: 6, atk: 2000, def: 1700, attr: 'DARK', desc: '[Efeito] Ganha +300 ATK para cada Mago Negro no Cemitério (1 Tributo).' },
  { id: 'c11', name: 'Buster Blader', type: 'monster', subType: 'effect', level: 7, atk: 2600, def: 2300, attr: 'EARTH', desc: '[Efeito] Caçador implacável de dragões (2 Tributos).' },

  // ═══════════ CARTAS DE MAGIA (VERDE-TURQUESA OFICIAL) ═══════════
  { id: 's1', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Magia de Fusão: Funde 2 monstros da sua mão ou campo para invocar um Monstro de Fusão!' },
  { id: 's2', name: 'Buraco Negro', type: 'spell', subType: 'normal', effect: 'destroy_all', desc: 'Destrói todos os monstros no campo.' },
  { id: 's3', name: 'Pote da Ganância', type: 'spell', subType: 'normal', effect: 'draw_2', desc: 'Compre 2 cartas do seu Deck.' },
  { id: 's4', name: 'Espadas da Luz Reveladora', type: 'spell', subType: 'normal', effect: 'heal_1000', desc: 'Recupera 1000 Pontos de Vida.' },
  { id: 's5', name: 'Yami (Trevas)', type: 'spell', subType: 'field', fieldTheme: 'yami', effect: 'field_yami', desc: 'Campo: Monstros DARK ganham +300 ATK/DEF.' },
  { id: 's6', name: 'Floresta Mística', type: 'spell', subType: 'field', fieldTheme: 'forest', effect: 'field_forest', desc: 'Campo: Monstros EARTH ganham +300 ATK/DEF.' },

  // ═══════════ CARTAS DE ARMADILHA (MAGENTA/ROSA OFICIAL) ═══════════
  { id: 't1', name: 'Força Espelho', type: 'trap', subType: 'normal', effect: 'mirror_force', desc: 'Quando um monstro oponente atacar, destrói todos os monstros dele em Ataque.' },
  { id: 't2', name: 'Cilindro Mágico', type: 'trap', subType: 'normal', effect: 'magic_cylinder', desc: 'Nega o ataque do oponente e causa dano igual ao ATK do atacante.' }
];

// ═══════════ MONSTROS DE FUSÃO NO EXTRA DECK (ROXO OFICIAL) ═══════════
const FUSION_MONSTERS = [
  { id: 'f1', name: 'Dragão Milenar', type: 'monster', subType: 'fusion', level: 7, atk: 2400, def: 2000, attr: 'WIND', desc: '[Fusão] Dragão Bebê + Mago do Tempo (ou quaisquer 2 monstros).' },
  { id: 'f2', name: 'Cavaleiro Negro do Caos', type: 'monster', subType: 'fusion', level: 8, atk: 2800, def: 2100, attr: 'DARK', desc: '[Fusão] Guerreiro supremo nascido da Polimerização de 2 monstros.' }
];

function createDeck() {
  const deck = [];
  CARD_DATABASE.forEach(card => {
    deck.push({ ...card, uid: card.id + '_' + Math.random().toString(36).substr(2, 5) });
  });
  return deck.sort(() => Math.random() - 0.5);
}
