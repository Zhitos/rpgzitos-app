// Compõe fora da tela principal, para ela não travar enquanto a música é calculada.
import { musica, efeito } from './som.js';
self.onmessage = ({ data: { id, tipo, op } }) => {
  try {
    const a = tipo === 'musica' ? musica(op) : efeito(op.som, op);
    self.postMessage({ id, a }, [a.e.buffer, a.d.buffer]);
  } catch (e) { self.postMessage({ id, err: String(e?.message || e) }); }
};
