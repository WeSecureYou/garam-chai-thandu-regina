// Read the existing invitation state. A delivered invitation isn't an acceptance.
export function groupStatus(G, now) {
  const M = G.multi, race = M.lobby;
  const en = G.hud.lang() === 'en', waiting = G.inv.waitForGrid;
  if (waiting) {
    const host = M.others.get(waiting.by);
    if (!M.on || !host || G.race.on || !M.raceSaid?.v || now > waiting.until) G.inv.waitForGrid = null;
    else return en ? `Race · Accepted\nWaiting for ${host.d.n} to start` : `રેસ · તૈયાર\n${host.d.n} શરૂ કરે તેની રાહ છે`;
  }
  if (!M.on || G.race.on || (!race && !M.sentInv?.size)) return '';
  const groups = new Map();
  let pending = false;
  for (const [id, o] of M.others) {
    let status;
    if (race) {
      if (race.in.has(id)) status = en ? 'In' : 'તૈયાર';
      else if (!race.wait.has(id)) status = en ? 'Out' : 'બહાર';
      else if (race.got.has(id)) status = en ? 'Deciding' : 'જવાબ બાકી';
      else status = en ? 'Sending' : 'મોકલીએ છીએ';
    } else if (M.crew.has(id)) status = en ? 'In' : 'તૈયાર';
    else if (now - M.sentInv.get(id) < 22000) {
      status = en ? 'Invited' : 'આમંત્રણ મોકલ્યું';
      pending = true;
    } else continue;
    if (!groups.has(status)) groups.set(status, []);
    groups.get(status).push(o.d.n);
  }
  if (!race && !pending) return '';
  const title = race ? (en ? 'Race' : 'રેસ') : (en ? 'Heist' : 'લૂંટ');
  return [title, ...[...groups].map(([k, names]) => k + ' · ' + names.join(', '))].join('\n');
}
