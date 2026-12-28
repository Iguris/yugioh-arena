/* ============================================================
   YU-GI-OH! FORBIDDEN DUEL ARENA 1999 — CARTAS & DECKS
   ============================================================ */

const MAX_COPIES_PER_CARD = 3;   // Regra oficial: máx 3 cópias por carta
const DECK_SIZE            = 40;  // Regra oficial: exatamente 40 cartas

const CHARACTER_PROFILES = {
  YUGI:  { title: '👑 YUGI MUTO (1999)' },
  KAIBA: { title: '🐉 SETO KAIBA (1999)' },
  JOEY:  { title: '🔥 JOEY WHEELER (1999)' },
  MAI:   { title: '🪶 MAI VALENTINE (1999)' }
};

const DECK_RECIPES = {
  YUGI: [
    { id: 'y1', icon: '🧙‍♂️', name: 'Mago Negro', type: 'monster', subType: 'normal', level: 7, atk: 2500, def: 2100, attr: 'DARK', desc: 'O mago definitivo em termos de ataque e defesa (2 Tributos).' },
    { id: 'y1', icon: '🧙‍♂️', name: 'Mago Negro', type: 'monster', subType: 'normal', level: 7, atk: 2500, def: 2100, attr: 'DARK', desc: 'O mago definitivo em termos de ataque e defesa (2 Tributos).' },
    { id: 'y2', icon: '😈', name: 'Caveira Invocada', type: 'monster', subType: 'normal', level: 6, atk: 2500, def: 1200, attr: 'DARK', desc: 'Demônio com poderes elétricos que amplia forças das trevas (1 Tributo).' },
    { id: 'y2', icon: '😈', name: 'Caveira Invocada', type: 'monster', subType: 'normal', level: 6, atk: 2500, def: 1200, attr: 'DARK', desc: 'Demônio com poderes elétricos que amplia forças das trevas (1 Tributo).' },
    { id: 'y3', icon: '🐉', name: 'Maldição do Dragão', type: 'monster', subType: 'normal', level: 5, atk: 2000, def: 1500, attr: 'DARK', desc: 'Dragão maligno que ataca com chamas sombrias (1 Tributo).' },
    { id: 'y3', icon: '🐉', name: 'Maldição do Dragão', type: 'monster', subType: 'normal', level: 5, atk: 2000, def: 1500, attr: 'DARK', desc: 'Dragão maligno que ataca com chamas sombrias (1 Tributo).' },
    { id: 'y4', icon: '🐎', name: 'Gaia, o Cavaleiro Feroz', type: 'monster', subType: 'normal', level: 7, atk: 2300, def: 2100, attr: 'EARTH', desc: 'Cavaleiro montado em um corcel mais rápido que o vento (2 Tributos).' },
    { id: 'y5', icon: '⚔️', name: 'Guardião Celta', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1200, attr: 'EARTH', desc: 'Elfo que aprendeu a lutar com espada e confunde inimigos.' },
    { id: 'y5', icon: '⚔️', name: 'Guardião Celta', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1200, attr: 'EARTH', desc: 'Elfo que aprendeu a lutar com espada e confunde inimigos.' },
    { id: 'y6', icon: '🗿', name: 'Soldado de Pedra', type: 'monster', subType: 'normal', level: 3, atk: 1300, def: 2000, attr: 'EARTH', desc: 'Gigante guerreiro de rocha capaz de estremecer a terra.' },
    { id: 'y6', icon: '🗿', name: 'Soldado de Pedra', type: 'monster', subType: 'normal', level: 3, atk: 1300, def: 2000, attr: 'EARTH', desc: 'Gigante guerreiro de rocha capaz de estremecer a terra.' },
    { id: 'y7', icon: '🧝‍♀️', name: 'Elfa Mística', type: 'monster', subType: 'normal', level: 4, atk: 800, def: 2000, attr: 'LIGHT', desc: 'Elfa delicada que protege aliados com bênçãos sagradas.' },
    { id: 'y7', icon: '🧝‍♀️', name: 'Elfa Mística', type: 'monster', subType: 'normal', level: 4, atk: 800, def: 2000, attr: 'LIGHT', desc: 'Elfa delicada que protege aliados com bênçãos sagradas.' },
    { id: 'y8', icon: '🦊', name: 'Presa de Prata', type: 'monster', subType: 'normal', level: 3, atk: 1200, def: 800, attr: 'EARTH', desc: 'Lobo das neves belo à vista, mas feroz em batalha.' },
    { id: 'y8', icon: '🦊', name: 'Presa de Prata', type: 'monster', subType: 'normal', level: 3, atk: 1200, def: 800, attr: 'EARTH', desc: 'Lobo das neves belo à vista, mas feroz em batalha.' },
    { id: 'y9', icon: '🧚', name: 'Dragão Alado Guardião', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1200, attr: 'WIND', desc: 'Dragão guardião dos céus e das fortalezas antigas.' },
    { id: 'y9', icon: '🧚', name: 'Dragão Alado Guardião', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1200, attr: 'WIND', desc: 'Dragão guardião dos céus e das fortalezas antigas.' },
    { id: 'y10', icon: '🦇', name: 'Diabrete Selvagem', type: 'monster', subType: 'normal', level: 4, atk: 1300, def: 1400, attr: 'DARK', desc: 'Demônio travesso que surge das sombras para atacar.' },
    { id: 'y10', icon: '🦇', name: 'Diabrete Selvagem', type: 'monster', subType: 'normal', level: 4, atk: 1300, def: 1400, attr: 'DARK', desc: 'Demônio travesso que surge das sombras para atacar.' },
    { id: 'y11', icon: '🦫', name: 'Guerreiro Castor', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1500, attr: 'EARTH', desc: 'Guerreiro das pradarias com defesa surpreendente.' },
    { id: 'y11', icon: '🦫', name: 'Guerreiro Castor', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1500, attr: 'EARTH', desc: 'Guerreiro das pradarias com defesa surpreendente.' },
    { id: 'y15', icon: '🔮', name: 'Feiticeiro do Olho Ilusório', type: 'monster', subType: 'normal', level: 3, atk: 800, def: 1200, attr: 'DARK', desc: 'Mago que paralisa inimigos com um olhar hipnótico.' },
    { id: 'y16', icon: '💀', name: 'Servo Caveira', type: 'monster', subType: 'normal', level: 1, atk: 300, def: 200, attr: 'DARK', desc: 'Esqueleto clássico dos primeiros boosters de 1999.' },
    { id: 'y17', icon: '🕯️', name: 'Vela do Destino', type: 'monster', subType: 'normal', level: 2, atk: 600, def: 600, attr: 'DARK', desc: 'Chama espectral que decide a sorte de um duelista.' },
    { id: 'y18', icon: '🛡️', name: 'Cavaleiro das Trevas', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1200, attr: 'DARK', desc: 'Espadachim sombrio leal ao reino antigo.' },
    { id: 'y19', icon: '🐲', name: 'Serpente Marinha Kairyu', type: 'monster', subType: 'normal', level: 5, atk: 1800, def: 1500, attr: 'WATER', desc: 'Dragão marinho temido nos mares antigos (1 Tributo).' },
    { id: 'y12', icon: '🦔', name: 'Kuriboh', type: 'monster', subType: 'effect', level: 1, atk: 300, def: 200, attr: 'DARK', desc: '[Efeito] Pequena criatura peluda das trevas.' },
    { id: 'y12', icon: '🦔', name: 'Kuriboh', type: 'monster', subType: 'effect', level: 1, atk: 300, def: 200, attr: 'DARK', desc: '[Efeito] Pequena criatura peluda das trevas.' },
    { id: 'y13', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    { id: 'y13', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    { id: 's1', icon: '🌀', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Funde 2 monstros (mão ou campo) para invocar um Monstro de Fusão!' },
    { id: 's1', icon: '🌀', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Funde 2 monstros (mão ou campo) para invocar um Monstro de Fusão!' },
    { id: 's2', icon: '🕳️', name: 'Buraco Negro', type: 'spell', subType: 'normal', effect: 'destroy_all', desc: 'Destrói todos os monstros no campo.' },
    { id: 's3', icon: '🏺', name: 'Pote da Ganância', type: 'spell', subType: 'normal', effect: 'draw_2', desc: 'Compre 2 cartas do seu Deck.' },
    { id: 's4', icon: '💥', name: 'Fissura', type: 'spell', subType: 'normal', effect: 'destroy_lowest', desc: 'Destrói o monstro virado para cima do oponente com o menor ATK.' },
    { id: 's5', icon: '🌑', name: 'Yami (Trevas)', type: 'spell', subType: 'field', fieldTheme: 'yami', effect: 'field_yami', desc: 'Campo 1999: Monstros DARK ganham +300 ATK/DEF.' },
    { id: 's5', icon: '🌑', name: 'Yami (Trevas)', type: 'spell', subType: 'field', fieldTheme: 'yami', effect: 'field_yami', desc: 'Campo 1999: Monstros DARK ganham +300 ATK/DEF.' },
    { id: 't1', icon: '🪞', name: 'Força Espelho', type: 'trap', subType: 'normal', effect: 'mirror_force', desc: 'Quando o oponente atacar, destrói todos os monstros dele em ATK.' },
    { id: 't2', icon: '🕳️', name: 'Buraco Armadilha', type: 'trap', subType: 'normal', effect: 'trap_hole', desc: 'Quando o oponente invocar um monstro com 1000+ ATK, destrói-o.' },
    { id: 't2', icon: '🕳️', name: 'Buraco Armadilha', type: 'trap', subType: 'normal', effect: 'trap_hole', desc: 'Quando o oponente invocar um monstro com 1000+ ATK, destrói-o.' }
  ],

  KAIBA: [
    /* === CORRIGIDO: 3× Dragão Branco (respeita limite de 3 cópias) === */
    { id: 'k1', icon: '🐉', name: 'Dragão Branco de Olhos Azuis', type: 'monster', subType: 'normal', level: 8, atk: 3000, def: 2500, attr: 'LIGHT', desc: 'Este dragão lendário é uma poderosa máquina de destruição (2 Tributos).' },
    { id: 'k1', icon: '🐉', name: 'Dragão Branco de Olhos Azuis', type: 'monster', subType: 'normal', level: 8, atk: 3000, def: 2500, attr: 'LIGHT', desc: 'Este dragão lendário é uma poderosa máquina de destruição (2 Tributos).' },
    { id: 'k1', icon: '🐉', name: 'Dragão Branco de Olhos Azuis', type: 'monster', subType: 'normal', level: 8, atk: 3000, def: 2500, attr: 'LIGHT', desc: 'Este dragão lendário é uma poderosa máquina de destruição (2 Tributos).' },
    { id: 'k3', icon: '⚖️', name: 'Juiz Imperador', type: 'monster', subType: 'normal', level: 6, atk: 2200, def: 1500, attr: 'EARTH', desc: 'Guerreiro blindado que julga os fracos no campo (1 Tributo).' },
    { id: 'k3', icon: '⚖️', name: 'Juiz Imperador', type: 'monster', subType: 'normal', level: 6, atk: 2200, def: 1500, attr: 'EARTH', desc: 'Guerreiro blindado que julga os fracos no campo (1 Tributo).' },
    { id: 'k4', icon: '🐍', name: 'Dragão de Duas Cabeças', type: 'monster', subType: 'normal', level: 6, atk: 2200, def: 1700, attr: 'WIND', desc: 'Dragão feroz que ataca com duas mandíbulas simultâneas (1 Tributo).' },
    { id: 'k5', icon: '🧞', name: 'La Jinn Místico da Lâmpada', type: 'monster', subType: 'normal', level: 4, atk: 1800, def: 1000, attr: 'DARK', desc: 'Gênio poderoso que obedece às ordens do mestre.' },
    { id: 'k5', icon: '🧞', name: 'La Jinn Místico da Lâmpada', type: 'monster', subType: 'normal', level: 4, atk: 1800, def: 1000, attr: 'DARK', desc: 'Gênio poderoso que obedece às ordens do mestre.' },
    { id: 'k6', icon: '🐂', name: 'Boi de Batalha', type: 'monster', subType: 'normal', level: 4, atk: 1700, def: 1000, attr: 'EARTH', desc: 'Monstro de força tremenda que destrói inimigos com um golpe.' },
    { id: 'k6', icon: '🐂', name: 'Boi de Batalha', type: 'monster', subType: 'normal', level: 4, atk: 1700, def: 1000, attr: 'EARTH', desc: 'Monstro de força tremenda que destrói inimigos com um golpe.' },
    { id: 'k7', icon: '👁️', name: 'Gigante Hitotsu-Me', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1000, attr: 'EARTH', desc: 'Ciclope brutal do Starter Box original de 1999.' },
    { id: 'k7', icon: '👁️', name: 'Gigante Hitotsu-Me', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1000, attr: 'EARTH', desc: 'Ciclope brutal do Starter Box original de 1999.' },
    { id: 'k8', icon: '👿', name: 'Ryu-Kishin', type: 'monster', subType: 'normal', level: 3, atk: 1000, def: 500, attr: 'DARK', desc: 'Gárgula esquiva que ataca das alturas.' },
    { id: 'k8', icon: '👿', name: 'Ryu-Kishin', type: 'monster', subType: 'normal', level: 3, atk: 1000, def: 500, attr: 'DARK', desc: 'Gárgula esquiva que ataca das alturas.' },
    { id: 'k9', icon: '🤡', name: 'Saggi, o Palhaço Sombrio', type: 'monster', subType: 'normal', level: 3, atk: 600, def: 1500, attr: 'DARK', desc: 'Palhaço misterioso que evita ataques com movimentos estranhos.' },
    { id: 'k9', icon: '🤡', name: 'Saggi, o Palhaço Sombrio', type: 'monster', subType: 'normal', level: 3, atk: 600, def: 1500, attr: 'DARK', desc: 'Palhaço misterioso que evita ataques com movimentos estranhos.' },
    { id: 'k10', icon: '🤺', name: 'Espadachim Vingador', type: 'monster', subType: 'normal', level: 3, atk: 1000, def: 800, attr: 'DARK', desc: 'Guerreiro implacável que empunha uma lâmina amaldiçoada.' },
    { id: 'k10', icon: '🤺', name: 'Espadachim Vingador', type: 'monster', subType: 'normal', level: 3, atk: 1000, def: 800, attr: 'DARK', desc: 'Guerreiro implacável que empunha uma lâmina amaldiçoada.' },
    { id: 'k11', icon: '🦎', name: 'Lagarto Blindado', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1200, attr: 'EARTH', desc: 'Réptil coberto por escamas tão duras quanto aço.' },
    { id: 'k11', icon: '🦎', name: 'Lagarto Blindado', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1200, attr: 'EARTH', desc: 'Réptil coberto por escamas tão duras quanto aço.' },
    /* === +1 Dragão Rastejante (compensa remoção) === */
    { id: 'k14', icon: '🦖', name: 'Dragão Rastejante', type: 'monster', subType: 'normal', level: 5, atk: 1600, def: 1400, attr: 'EARTH', desc: 'Dragão terrestre de escamas impenetráveis (1 Tributo).' },
    { id: 'k14', icon: '🦖', name: 'Dragão Rastejante', type: 'monster', subType: 'normal', level: 5, atk: 1600, def: 1400, attr: 'EARTH', desc: 'Dragão terrestre de escamas impenetráveis (1 Tributo).' },
    /* === +1 Soldado Mecânico (compensa remoção) === */
    { id: 'k15', icon: '🤖', name: 'Soldado Mecânico', type: 'monster', subType: 'normal', level: 4, atk: 1650, def: 1200, attr: 'EARTH', desc: 'Autômato de combate desenvolvido pela KaibaCorp.' },
    { id: 'k15', icon: '🤖', name: 'Soldado Mecânico', type: 'monster', subType: 'normal', level: 4, atk: 1650, def: 1200, attr: 'EARTH', desc: 'Autômato de combate desenvolvido pela KaibaCorp.' },
    { id: 'k16', icon: '🦇', name: 'Gárgula das Trevas', type: 'monster', subType: 'normal', level: 4, atk: 1600, def: 1200, attr: 'DARK', desc: 'Estátua viva que protege castelos sombrios.' },
    { id: 'k17', icon: '🐕', name: 'Cão Infernal', type: 'monster', subType: 'normal', level: 4, atk: 1700, def: 1400, attr: 'DARK', desc: 'Fera de três cabeças guardiã do submundo.' },
    { id: 'k18', icon: '🦅', name: 'Águia Caçadora', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1100, attr: 'WIND', desc: 'Ave gigante dos picos montanhosos.' },
    { id: 'k12', icon: '🧙', name: 'Senhor dos Dragões', type: 'monster', subType: 'effect', level: 4, atk: 1200, def: 1100, attr: 'DARK', desc: '[Efeito] Dragões que você controla ganham +300 ATK/DEF.' },
    { id: 'k12', icon: '🧙', name: 'Senhor dos Dragões', type: 'monster', subType: 'effect', level: 4, atk: 1200, def: 1100, attr: 'DARK', desc: '[Efeito] Dragões que você controla ganham +300 ATK/DEF.' },
    { id: 'k13', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    { id: 'k13', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    /* === CORRIGIDO: 1× Polimerização (só 1 fusão possível com 3 Blue-Eyes) === */
    { id: 's1', icon: '🌀', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Funde 2 monstros (mão ou campo) para invocar um Monstro de Fusão!' },
    { id: 's6', icon: '⚡', name: 'Raigeki', type: 'spell', subType: 'normal', effect: 'destroy_opp_monsters', desc: 'Destrói todos os monstros controlados pelo seu oponente.' },
    { id: 's3', icon: '🏺', name: 'Pote da Ganância', type: 'spell', subType: 'normal', effect: 'draw_2', desc: 'Compre 2 cartas do seu Deck.' },
    { id: 's7', icon: '✨', name: 'Espadas da Luz Reveladora', type: 'spell', subType: 'normal', effect: 'heal_1000', desc: 'Recupera 1000 Pontos de Vida.' },
    { id: 's8', icon: '⛰️', name: 'Montanha', type: 'spell', subType: 'field', fieldTheme: 'mountain', effect: 'field_mountain', desc: 'Campo 1999: Monstros LIGHT e WIND ganham +300 ATK/DEF.' },
    { id: 's8', icon: '⛰️', name: 'Montanha', type: 'spell', subType: 'field', fieldTheme: 'mountain', effect: 'field_mountain', desc: 'Campo 1999: Monstros LIGHT e WIND ganham +300 ATK/DEF.' },
    { id: 't1', icon: '🪞', name: 'Força Espelho', type: 'trap', subType: 'normal', effect: 'mirror_force', desc: 'Quando o oponente atacar, destrói todos os monstros dele em ATK.' },
    { id: 't3', icon: '🛢️', name: 'Cilindro Mágico', type: 'trap', subType: 'normal', effect: 'magic_cylinder', desc: 'Nega o ataque e causa dano igual ao ATK do atacante.' },
    { id: 't2', icon: '🕳️', name: 'Buraco Armadilha', type: 'trap', subType: 'normal', effect: 'trap_hole', desc: 'Quando o oponente invocar um monstro com 1000+ ATK, destrói-o.' }
  ],

  JOEY: [
    { id: 'j1', icon: '🔥', name: 'Dragão Negro de Olhos Vermelhos', type: 'monster', subType: 'normal', level: 7, atk: 2400, def: 2000, attr: 'DARK', desc: 'Dragão feroz com um ataque mortal (2 Tributos).' },
    { id: 'j1', icon: '🔥', name: 'Dragão Negro de Olhos Vermelhos', type: 'monster', subType: 'normal', level: 7, atk: 2400, def: 2000, attr: 'DARK', desc: 'Dragão feroz com um ataque mortal (2 Tributos).' },
    { id: 'j7', icon: '👹', name: 'Garoozis', type: 'monster', subType: 'normal', level: 5, atk: 1800, def: 1500, attr: 'FIRE', desc: 'Guerreiro com cabeça de dragão que brande um machado pesado (1 Tributo).' },
    { id: 'j7', icon: '👹', name: 'Garoozis', type: 'monster', subType: 'normal', level: 5, atk: 1800, def: 1500, attr: 'FIRE', desc: 'Guerreiro com cabeça de dragão que brande um machado pesado (1 Tributo).' },
    { id: 'j11', icon: '🐢', name: 'Tartaruga Catapulta', type: 'monster', subType: 'normal', level: 5, atk: 1000, def: 2000, attr: 'WATER', desc: 'Tartaruga blindada com catapulta nas costas (1 Tributo).' },
    { id: 'j2', icon: '🪓', name: 'Machado Tigre', type: 'monster', subType: 'normal', level: 4, atk: 1300, def: 1100, attr: 'EARTH', desc: 'Besta guerreira que empunha um machado gigante.' },
    { id: 'j2', icon: '🪓', name: 'Machado Tigre', type: 'monster', subType: 'normal', level: 4, atk: 1300, def: 1100, attr: 'EARTH', desc: 'Besta guerreira que empunha um machado gigante.' },
    { id: 'j3', icon: '🐊', name: 'Jacaré Espadachim', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1200, attr: 'EARTH', desc: 'Guerreiro réptil mestre no manejo da espada.' },
    { id: 'j3', icon: '🐊', name: 'Jacaré Espadachim', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1200, attr: 'EARTH', desc: 'Guerreiro réptil mestre no manejo da espada.' },
    { id: 'j4', icon: '🐲', name: 'Dragão Bebê', type: 'monster', subType: 'normal', level: 3, atk: 1200, def: 700, attr: 'WIND', desc: 'Muito mais do que apenas uma criança, guarda poder oculto.' },
    { id: 'j4', icon: '🐲', name: 'Dragão Bebê', type: 'monster', subType: 'normal', level: 3, atk: 1200, def: 700, attr: 'WIND', desc: 'Muito mais do que apenas uma criança, guarda poder oculto.' },
    { id: 'j5', icon: '🗡️', name: 'Espadachim de Landstar', type: 'monster', subType: 'normal', level: 3, atk: 500, def: 1200, attr: 'EARTH', desc: 'Pequeno guerreiro corajoso de habilidades misteriosas.' },
    { id: 'j5', icon: '🗡️', name: 'Espadachim de Landstar', type: 'monster', subType: 'normal', level: 3, atk: 500, def: 1200, attr: 'EARTH', desc: 'Pequeno guerreiro corajoso de habilidades misteriosas.' },
    { id: 'j6', icon: '⚔️', name: 'Kojikocy', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1200, attr: 'EARTH', desc: 'Caçador humano com força capaz de esmagar pedras.' },
    { id: 'j6', icon: '⚔️', name: 'Kojikocy', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1200, attr: 'EARTH', desc: 'Caçador humano com força capaz de esmagar pedras.' },
    { id: 'j8', icon: '🛡️', name: 'Guerreiro Masaki', type: 'monster', subType: 'normal', level: 4, atk: 1100, def: 1100, attr: 'EARTH', desc: 'Espadachim lendário que derrotou cem inimigos.' },
    { id: 'j8', icon: '🛡️', name: 'Guerreiro Masaki', type: 'monster', subType: 'normal', level: 4, atk: 1100, def: 1100, attr: 'EARTH', desc: 'Espadachim lendário que derrotou cem inimigos.' },
    { id: 'j9', icon: '🐺', name: 'Lobisomem Feroz', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1200, attr: 'EARTH', desc: 'Fera da floresta que caça sob a lua cheia.' },
    { id: 'j9', icon: '🐺', name: 'Lobisomem Feroz', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1200, attr: 'EARTH', desc: 'Fera da floresta que caça sob a lua cheia.' },
    { id: 'j10', icon: '🦖', name: 'Uraby', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 800, attr: 'EARTH', desc: 'Dinossauro veloz que dilacera presas com garras afiadas.' },
    { id: 'j10', icon: '🦖', name: 'Uraby', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 800, attr: 'EARTH', desc: 'Dinossauro veloz que dilacera presas com garras afiadas.' },
    { id: 'j14', icon: '🔥', name: 'Manipulador de Chamas', type: 'monster', subType: 'normal', level: 3, atk: 900, def: 1000, attr: 'FIRE', desc: 'Mago pirotécnico usado para fundir o Espadachim das Chamas.' },
    { id: 'j14', icon: '🔥', name: 'Manipulador de Chamas', type: 'monster', subType: 'normal', level: 3, atk: 900, def: 1000, attr: 'FIRE', desc: 'Mago pirotécnico usado para fundir o Espadachim das Chamas.' },
    { id: 'j15', icon: '🦏', name: 'Rinoceronte Blindado', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1300, attr: 'EARTH', desc: 'Fera da savana que derruba qualquer defesa.' },
    { id: 'j16', icon: '🐆', name: 'Leopardo Caçador', type: 'monster', subType: 'normal', level: 4, atk: 1600, def: 1200, attr: 'EARTH', desc: 'Predador ágil das florestas densas.' },
    { id: 'j17', icon: '🦍', name: 'Gorila Gigante', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1400, attr: 'EARTH', desc: 'Besta primata de força descomunal.' },
    { id: 'j12', icon: '⏰', name: 'Mago do Tempo', type: 'monster', subType: 'effect', level: 2, atk: 500, def: 400, attr: 'LIGHT', desc: '[Efeito FLIP] Quando virado, destrói 1 monstro do oponente.' },
    { id: 'j12', icon: '⏰', name: 'Mago do Tempo', type: 'monster', subType: 'effect', level: 2, atk: 500, def: 400, attr: 'LIGHT', desc: '[Efeito FLIP] Quando virado, destrói 1 monstro do oponente.' },
    { id: 'j13', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    { id: 'j13', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    { id: 's1', icon: '🌀', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Funde 2 monstros (mão ou campo) para invocar um Monstro de Fusão!' },
    { id: 's1', icon: '🌀', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Funde 2 monstros (mão ou campo) para invocar um Monstro de Fusão!' },
    { id: 's2', icon: '🕳️', name: 'Buraco Negro', type: 'spell', subType: 'normal', effect: 'destroy_all', desc: 'Destrói todos os monstros no campo.' },
    { id: 's3', icon: '🏺', name: 'Pote da Ganância', type: 'spell', subType: 'normal', effect: 'draw_2', desc: 'Compre 2 cartas do seu Deck.' },
    { id: 's4', icon: '💥', name: 'Fissura', type: 'spell', subType: 'normal', effect: 'destroy_lowest', desc: 'Destrói o monstro virado para cima do oponente com o menor ATK.' },
    { id: 's9', icon: '🌲', name: 'Floresta', type: 'spell', subType: 'field', fieldTheme: 'forest', effect: 'field_forest', desc: 'Campo 1999: Monstros EARTH ganham +300 ATK/DEF.' },
    { id: 's9', icon: '🌲', name: 'Floresta', type: 'spell', subType: 'field', fieldTheme: 'forest', effect: 'field_forest', desc: 'Campo 1999: Monstros EARTH ganham +300 ATK/DEF.' },
    { id: 't1', icon: '🪞', name: 'Força Espelho', type: 'trap', subType: 'normal', effect: 'mirror_force', desc: 'Quando o oponente atacar, destrói todos os monstros dele em ATK.' },
    { id: 't2', icon: '🕳️', name: 'Buraco Armadilha', type: 'trap', subType: 'normal', effect: 'trap_hole', desc: 'Quando o oponente invocar um monstro com 1000+ ATK, destrói-o.' },
    { id: 't2', icon: '🕳️', name: 'Buraco Armadilha', type: 'trap', subType: 'normal', effect: 'trap_hole', desc: 'Quando o oponente invocar um monstro com 1000+ ATK, destrói-o.' }
  ],

  MAI: [
    { id: 'm1', icon: '🪶', name: 'Lady Harpia', type: 'monster', subType: 'normal', level: 4, atk: 1300, def: 1400, attr: 'WIND', desc: 'Guerreira alada veloz como o vento do Reino dos Duelistas.' },
    { id: 'm1', icon: '🪶', name: 'Lady Harpia', type: 'monster', subType: 'normal', level: 4, atk: 1300, def: 1400, attr: 'WIND', desc: 'Guerreira alada veloz como o vento do Reino dos Duelistas.' },
    { id: 'm1', icon: '🪶', name: 'Lady Harpia', type: 'monster', subType: 'normal', level: 4, atk: 1300, def: 1400, attr: 'WIND', desc: 'Guerreira alada veloz como o vento do Reino dos Duelistas.' },
    { id: 'm4', icon: '🦚', name: 'Pássaro Carmesim', type: 'monster', subType: 'normal', level: 6, atk: 2300, def: 1800, attr: 'FIRE', desc: 'Ave gigante envolta em chamas cortantes (1 Tributo).' },
    { id: 'm4', icon: '🦚', name: 'Pássaro Carmesim', type: 'monster', subType: 'normal', level: 6, atk: 2300, def: 1800, attr: 'FIRE', desc: 'Ave gigante envolta em chamas cortantes (1 Tributo).' },
    { id: 'm10', icon: '🐍', name: 'Dragão de Duas Cabeças', type: 'monster', subType: 'normal', level: 6, atk: 2200, def: 1700, attr: 'WIND', desc: 'Dragão feroz que ataca com duas mandíbulas (1 Tributo).' },
    { id: 'm5', icon: '🦢', name: 'Pássaro Caveira Vermelho', type: 'monster', subType: 'normal', level: 4, atk: 1550, def: 1200, attr: 'WIND', desc: 'Ave predadora que mergulha dos céus sobre suas presas.' },
    { id: 'm5', icon: '🦢', name: 'Pássaro Caveira Vermelho', type: 'monster', subType: 'normal', level: 4, atk: 1550, def: 1200, attr: 'WIND', desc: 'Ave predadora que mergulha dos céus sobre suas presas.' },
    { id: 'm6', icon: '🧚', name: 'Dragão Alado Guardião', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1200, attr: 'WIND', desc: 'Dragão guardião dos céus e das fortalezas antigas.' },
    { id: 'm6', icon: '🧚', name: 'Dragão Alado Guardião', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1200, attr: 'WIND', desc: 'Dragão guardião dos céus e das fortalezas antigas.' },
    { id: 'm7', icon: '🗡️', name: 'Guerreira Amazona', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1300, attr: 'EARTH', desc: 'Lutadora destemida treinada nas selvas antigas.' },
    { id: 'm7', icon: '🗡️', name: 'Guerreira Amazona', type: 'monster', subType: 'normal', level: 4, atk: 1500, def: 1300, attr: 'EARTH', desc: 'Lutadora destemida treinada nas selvas antigas.' },
    { id: 'm8', icon: '🦉', name: 'Coruja Mística', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1400, attr: 'WIND', desc: 'Ave sábia que enxerga através das ilusões.' },
    { id: 'm8', icon: '🦉', name: 'Coruja Mística', type: 'monster', subType: 'normal', level: 4, atk: 1200, def: 1400, attr: 'WIND', desc: 'Ave sábia que enxerga através das ilusões.' },
    { id: 'm9', icon: '🧝‍♀️', name: 'Elfa Mística', type: 'monster', subType: 'normal', level: 4, atk: 800, def: 2000, attr: 'LIGHT', desc: 'Elfa delicada que protege aliados com bênçãos sagradas.' },
    { id: 'm9', icon: '🧝‍♀️', name: 'Elfa Mística', type: 'monster', subType: 'normal', level: 4, atk: 800, def: 2000, attr: 'LIGHT', desc: 'Elfa delicada que protege aliados com bênçãos sagradas.' },
    { id: 'm11', icon: '🐆', name: 'Tigre Alado', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1000, attr: 'WIND', desc: 'Fera alada que golpeia com garras supersônicas.' },
    { id: 'm11', icon: '🐆', name: 'Tigre Alado', type: 'monster', subType: 'normal', level: 4, atk: 1400, def: 1000, attr: 'WIND', desc: 'Fera alada que golpeia com garras supersônicas.' },
    { id: 'm13', icon: '🦅', name: 'Falcão do Vento', type: 'monster', subType: 'normal', level: 4, atk: 1600, def: 1100, attr: 'WIND', desc: 'Ave de rapina que cria furacões com suas asas.' },
    { id: 'm13', icon: '🦅', name: 'Falcão do Vento', type: 'monster', subType: 'normal', level: 4, atk: 1600, def: 1100, attr: 'WIND', desc: 'Ave de rapina que cria furacões com suas asas.' },
    { id: 'm14', icon: '🦋', name: 'Borboleta Mística', type: 'monster', subType: 'normal', level: 3, atk: 900, def: 1200, attr: 'WIND', desc: 'Criatura encantada que espalha pólen sonífero.' },
    { id: 'm14', icon: '🦋', name: 'Borboleta Mística', type: 'monster', subType: 'normal', level: 3, atk: 900, def: 1200, attr: 'WIND', desc: 'Criatura encantada que espalha pólen sonífero.' },
    { id: 'm15', icon: '🕊️', name: 'Pombo Celestial', type: 'monster', subType: 'normal', level: 3, atk: 1000, def: 1000, attr: 'LIGHT', desc: 'Mensageiro alado dos templos elevados.' },
    { id: 'm15', icon: '🕊️', name: 'Pombo Celestial', type: 'monster', subType: 'normal', level: 3, atk: 1000, def: 1000, attr: 'LIGHT', desc: 'Mensageiro alado dos templos elevados.' },
    { id: 'm16', icon: '🪽', name: 'Valquíria Alada', type: 'monster', subType: 'normal', level: 4, atk: 1450, def: 1350, attr: 'LIGHT', desc: 'Guerreira celestial que domina os ventos.' },
    { id: 'm17', icon: '🐲', name: 'Serpente Alada', type: 'monster', subType: 'normal', level: 5, atk: 1900, def: 1600, attr: 'WIND', desc: 'Dragão serpentino dos céus tempestuosos (1 Tributo).' },
    { id: 'm2', icon: '🦅', name: 'Irmãs de Lady Harpia', type: 'monster', subType: 'effect', level: 6, atk: 1950, def: 2100, attr: 'WIND', desc: '[Efeito] Ganha +500 ATK/DEF por cada Lady Harpia no seu campo (1 Tributo).' },
    { id: 'm3', icon: '🐲', name: 'Dragão de Estimação da Harpia', type: 'monster', subType: 'effect', level: 7, atk: 2000, def: 2500, attr: 'WIND', desc: '[Efeito] Ganha +300 ATK/DEF por cada Lady Harpia no seu campo (2 Tributos).' },
    { id: 'm12', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    { id: 'm12', icon: '🪲', name: 'Inseto Devorador de Homens', type: 'monster', subType: 'effect', level: 2, atk: 450, def: 600, attr: 'EARTH', desc: '[Efeito FLIP] Quando virado, ganha +500 ATK/DEF.' },
    { id: 's1', icon: '🌀', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Funde 2 monstros (mão ou campo) para invocar um Monstro de Fusão!' },
    { id: 's1', icon: '🌀', name: 'Polimerização', type: 'spell', subType: 'fusion_spell', effect: 'fusion_summon', desc: 'Funde 2 monstros (mão ou campo) para invocar um Monstro de Fusão!' },
    { id: 's6', icon: '⚡', name: 'Raigeki', type: 'spell', subType: 'normal', effect: 'destroy_opp_monsters', desc: 'Destrói todos os monstros controlados pelo seu oponente.' },
    { id: 's3', icon: '🏺', name: 'Pote da Ganância', type: 'spell', subType: 'normal', effect: 'draw_2', desc: 'Compre 2 cartas do seu Deck.' },
    { id: 's4', icon: '💥', name: 'Fissura', type: 'spell', subType: 'normal', effect: 'destroy_lowest', desc: 'Destrói o monstro virado para cima do oponente com o menor ATK.' },
    { id: 's8', icon: '⛰️', name: 'Montanha', type: 'spell', subType: 'field', fieldTheme: 'mountain', effect: 'field_mountain', desc: 'Campo 1999: Monstros LIGHT e WIND ganham +300 ATK/DEF.' },
    { id: 's8', icon: '⛰️', name: 'Montanha', type: 'spell', subType: 'field', fieldTheme: 'mountain', effect: 'field_mountain', desc: 'Campo 1999: Monstros LIGHT e WIND ganham +300 ATK/DEF.' },
    { id: 't1', icon: '🪞', name: 'Força Espelho', type: 'trap', subType: 'normal', effect: 'mirror_force', desc: 'Quando o oponente atacar, destrói todos os monstros dele em ATK.' },
    { id: 't3', icon: '🛢️', name: 'Cilindro Mágico', type: 'trap', subType: 'normal', effect: 'magic_cylinder', desc: 'Nega o ataque e causa dano igual ao ATK do atacante.' },
    { id: 't2', icon: '🕳️', name: 'Buraco Armadilha', type: 'trap', subType: 'normal', effect: 'trap_hole', desc: 'Quando o oponente invocar um monstro com 1000+ ATK, destrói-o.' }
  ]
};

const FUSION_MONSTERS = [
  { id: 'f1', icon: '🐲', name: 'Dragão Milenar',               type: 'monster', subType: 'fusion', level: 7,  atk: 2400, def: 2000, attr: 'WIND',  desc: '[Fusão 1999] Dragão Bebê + Mago do Tempo.' },
  { id: 'f2', icon: '👑', name: 'Dragão Supremo de Olhos Azuis', type: 'monster', subType: 'fusion', level: 12, atk: 4500, def: 3800, attr: 'LIGHT', desc: '[Fusão 1999] 2x Dragão Branco de Olhos Azuis.' },
  { id: 'f3', icon: '⚡', name: 'Dragão Caveira Negro',          type: 'monster', subType: 'fusion', level: 9,  atk: 3200, def: 2500, attr: 'DARK',  desc: '[Fusão 1999] Caveira Invocada + Maldição do Dragão.' },
  { id: 'f4', icon: '🗡️', name: 'Espadachim das Chamas',        type: 'monster', subType: 'fusion', level: 5,  atk: 1800, def: 1600, attr: 'FIRE',  desc: '[Fusão 1999] Guerreiro Masaki + Manipulador de Chamas.' },
  { id: 'f5', icon: '🐉', name: 'Gaia, o Campeão Dragão',        type: 'monster', subType: 'fusion', level: 7,  atk: 2600, def: 2100, attr: 'WIND',  desc: '[Fusão 1999] Gaia, o Cavaleiro Feroz + Maldição do Dragão.' },
  { id: 'f6', icon: '🦅', name: 'Cyber-Harpia',                 type: 'monster', subType: 'fusion', level: 6,  atk: 2300, def: 1800, attr: 'WIND',  desc: '[Fusão 1999] Lady Harpia + Pássaro Caveira Vermelho.' }
];

/* ============================================================
   RECEITAS DE FUSÃO — regras 1999 (determinístico).
   ============================================================ */
const FUSION_RECIPES = [
  { result: 'f1', materials: ['Dragão Bebê', 'Mago do Tempo'] },
  { result: 'f2', materials: ['Dragão Branco de Olhos Azuis', 'Dragão Branco de Olhos Azuis'] },
  { result: 'f3', materials: ['Caveira Invocada', 'Maldição do Dragão'] },
  { result: 'f4', materials: ['Guerreiro Masaki', 'Manipulador de Chamas'] },
  { result: 'f5', materials: ['Gaia, o Cavaleiro Feroz', 'Maldição do Dragão'] },
  { result: 'f6', materials: ['Lady Harpia', 'Pássaro Caveira Vermelho'] }
];

/* ============================================================
   VALIDAÇÃO DE REGRAS — roda uma vez ao carregar o script.
   Emite console.warn se algum deck violar limite de 3 cópias
   por carta ou não tiver exatamente 40 cartas.
   ============================================================ */
(function validateDecks() {
  for (const [deckKey, cards] of Object.entries(DECK_RECIPES)) {
    if (cards.length !== DECK_SIZE) {
      console.warn(`[cards] ❌ Deck "${deckKey}" tem ${cards.length} cartas (esperado ${DECK_SIZE}).`);
    }
    const counts = {};
    for (const c of cards) counts[c.id] = (counts[c.id] || 0) + 1;
    for (const [id, count] of Object.entries(counts)) {
      if (count > MAX_COPIES_PER_CARD) {
        console.warn(`[cards] ❌ Deck "${deckKey}" tem ${count}× "${id}" (máx: ${MAX_COPIES_PER_CARD}).`);
      }
    }
  }
})();

function matchesRecipe(availableNames, requiredNames) {
  if (availableNames.length !== requiredNames.length) return false;
  const copy = availableNames.map(n => n.toLowerCase());
  for (const req of requiredNames) {
    const idx = copy.indexOf(req.toLowerCase());
    if (idx === -1) return false;
    copy.splice(idx, 1);
  }
  return true;
}

/* pool: array de { src:'field'|'hand', idx, name } */
function findFusionCombo(pool) {
  if (!pool || pool.length < 2) return null;
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const names = [pool[i].name, pool[j].name];
      for (const r of FUSION_RECIPES) {
        if (matchesRecipe(names, r.materials)) {
          const result = FUSION_MONSTERS.find(f => f.id === r.result);
          if (result) return { materials: [pool[i], pool[j]], result };
        }
      }
    }
  }
  return null;
}

let _uidCounter = 0;
function _makeUid(cardId) {
  _uidCounter++;
  return cardId + '_' + _uidCounter + '_' + Math.random().toString(36).substring(2, 6);
}

function _shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function createDeck(deckKey = 'YUGI') {
  const list = DECK_RECIPES[deckKey];
  if (!list) console.warn('[cards] Deck desconhecido:', deckKey, '— usando YUGI.');
  const source = list || DECK_RECIPES.YUGI;
  const deck = source.map(card => ({ ...card, uid: _makeUid(card.id) }));
  return _shuffle(deck);
}

function createExtraDeck() {
  return FUSION_MONSTERS.map(card => ({ ...card, uid: _makeUid(card.id) }));
}

const ALL_CARDS_BY_ID = (() => {
  const map = {};
  for (const key of Object.keys(DECK_RECIPES)) {
    for (const card of DECK_RECIPES[key]) {
      if (!map[card.id]) map[card.id] = card;
    }
  }
  for (const card of FUSION_MONSTERS) map[card.id] = card;
  return map;
})();

window.CHARACTER_PROFILES = CHARACTER_PROFILES;
window.MAX_COPIES_PER_CARD = MAX_COPIES_PER_CARD;
window.DECK_SIZE            = DECK_SIZE;
window.DECK_RECIPES        = DECK_RECIPES;
window.FUSION_MONSTERS     = FUSION_MONSTERS;
window.FUSION_RECIPES      = FUSION_RECIPES;
window.ALL_CARDS_BY_ID     = ALL_CARDS_BY_ID;
window.createDeck          = createDeck;
window.createExtraDeck     = createExtraDeck;
window.findFusionCombo     = findFusionCombo;