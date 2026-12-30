// Rechnet den unschärfefesten Decoder neben der Oberfläche, damit das Kamerabild flüssig bleibt.
import { tracker } from './blur.js';
const read = tracker();
onmessage = ({ data }) => { let r = [null, 0]; try { r = read(data); } catch (e) { console.warn('Decoder', e); } postMessage(r); };
postMessage('bereit');
