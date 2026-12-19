import { readSource, atomic, inside } from './source.mjs';
import { renderCV, pdfPath } from './pdf.mjs';
const state = readSource();
atomic(inside(state.project, pdfPath), await renderCV(state));
console.log(pdfPath);
