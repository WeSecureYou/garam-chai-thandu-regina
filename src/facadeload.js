// The wall pictures ready made, so that a laptop does not paint them for a second at every start. Gives null when anything
// goes wrong (or the file is very slow to arrive), and citytex.js then paints them as before.
import url from './facades.bin?url';
import workUrl from './facadework.js?worker&url';

export function facadePics() {
  return new Promise(ok => {
    let w, t; const done = v => { clearTimeout(t); w?.terminate(); ok(v); }, no = why => { console.warn('wall pictures: painting them instead,', why); done(null); };
    try {
      w = new Worker(workUrl, { type: 'module' }); w.onerror = e => no(e.message); w.onmessage = ({ data }) => data.bad ? no(data.bad) : done(data);
      t = setTimeout(() => no('too slow'), 5000); w.postMessage(new URL(url, location.href).href);
    } catch (e) { no(e.message); }
  });
}
