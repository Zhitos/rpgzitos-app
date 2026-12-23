// Compõe fora da tela principal, para ela não travar enquanto a música é calculada.
import { musica } from './som.js';
self.onmessage = ({ data: { id, op } }) => {
  try {
    const a = musica(op);
    self.postMessage({ id, a }, [a.e.buffer, a.d.buffer]);
  } catch (e) { self.postMessage({ id, err: String(e?.message || e) }); }
};
