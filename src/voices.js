// Who sounds like whom. Recorded lines and lines spoken live use the same voice for the same person.
const CAST = { gym: 'Fenrir', brother: 'Achird', planner: 'Iapetus', coder: 'Zubenelgenubi', hr: 'Kore', champakmasi: 'Gacrux', hetal: 'Leda', crew: 'Orus', constable: 'Alnilam', bhupatkaka: 'Algenib', kirtiseth: 'Charon', dhruvil: 'Sadachbia', counter: 'Sadaltager' };
const YOUNG = ['Umbriel', 'Achird', 'Zubenelgenubi', 'Sadachbia', 'Iapetus'], MAN = ['Schedar', 'Orus', 'Alnilam', 'Enceladus', 'Sadaltager', 'Charon'], OLD = ['Algieba', 'Rasalgethi', 'Algenib'];
const GIRL = ['Zephyr', 'Laomedeia', 'Leda', 'Aoede', 'Achernar'], WOMAN = ['Sulafat', 'Autonoe', 'Callirrhoe', 'Erinome', 'Kore'], BA = ['Gacrux', 'Vindemiatrix'];
// w: a named character, 'jigo' for the player, or 'ped' for someone on the street
export function voiceOf(w, by, her) {
  if (w === 'jigo') return her ? 'Despina' : 'Puck'; if (CAST[w]) return CAST[w]; if (by?.id && CAST[by.id]) return CAST[by.id]; if (by?.voice3) return by.voice3;
  const l = by?.c?.look || {}, L = l.gender === 'f' ? l.age > 55 ? BA : l.age > 32 ? WOMAN : GIRL : l.age > 55 ? OLD : l.age > 32 || !l.age ? MAN : YOUNG, v = L[Math.floor(Math.random() * L.length)]; if (by && typeof by === 'object') by.voice3 = v; return v;
}
