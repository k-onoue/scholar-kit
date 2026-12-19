import { execFile } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { promisify } from 'node:util';
import { bibliographyPath } from './catalog.mjs';
import { hash, inside } from './source.mjs';
import { cvPath } from './profile.mjs';

const run = promisify(execFile);
const job = 'resume';
export const pdfPath = 'cv/' + job + '.pdf';
const inputs = [
  'cv/templates/cv-template.tex.tpl',
  'cv/scripts/render_cv.py',
];

export function pdfPlan(project, diff) {
  const output = inside(project, pdfPath);
  const modified = statSync(output, { throwIfNoEntry: false })?.mtimeMs;
  const sources = [...inputs, 'cv/scripts/prepare-fonts.sh'].map((path) => inside(project, path));
  const photo = inside(project, 'cv/profile.pdf');
  if (existsSync(photo)) sources.push(photo);
  const needed =
    diff.write.some((path) => path === cvPath || path === bibliographyPath) ||
    !modified ||
    [...sources, inside(project, cvPath), inside(project, bibliographyPath)].some(
      (path) => statSync(path).mtimeMs > modified,
    );
  // The source revision already includes the entire BibTeX file.
  const stamp =
    sources.map((file) => hash(readFileSync(file))).join('') +
    (modified ? hash(readFileSync(output)) : '');
  return { needed, stamp };
}

// Keep private fields, logs and intermediate files outside the web build.
export async function renderCV(state, preview = false) {
  if (!state.profile.yaml) throw Error('CV generation is optional. See examples/Profile-with-CV.yaml to set it up.');
  const cwd = mkdtempSync(join(tmpdir(), 'website-cv-'));
  const options = { cwd, timeout: 60000, maxBuffer: 4 * 1024 * 1024 };
  let step = 'the Hanken Grotesk and FontTools setup';
  try {
    const dir = inside(state.project, 'cv');
    await run('sh', ['scripts/prepare-fonts.sh'], { ...options, cwd: dir });
    symlinkSync(inside(dir, 'fonts'), join(cwd, 'fonts'), 'dir');
    step = 'the CV data and Python environment';
    for (const path of inputs) copyFileSync(inside(state.project, path), join(cwd, basename(path)));
    const photo = inside(state.project, 'cv/profile.pdf');
    if (existsSync(photo)) copyFileSync(photo, join(cwd, 'profile.pdf'));
    writeFileSync(join(cwd, 'cv.yaml'), state.profile.yaml);
    writeFileSync(join(cwd, 'publications.bib'), state.bib);
    const python = join(state.project, '.venv/bin/python');
    if (existsSync(python)) await run(python, ['render_cv.py'], options);
    else await run('uv', ['run', '--project', state.project, 'python', 'render_cv.py'], options);
    step = 'the CV entries and the XeLaTeX and latexmk setup';
    await run(
      'latexmk',
      [
        '-pdfxe',
        '-interaction=nonstopmode',
        '-halt-on-error',
        '-file-line-error',
        '-jobname=' + job,
        'cv-template.tex',
      ],
      options,
    );
    const pdf = join(cwd, basename(pdfPath));
    if (!preview) return readFileSync(pdf);
    step = 'the pdftoppm command from Poppler for CV previews';
    await run('pdftoppm', ['-r', '120', '-png', pdf, 'page'], options);
    const pages = readdirSync(cwd)
      .filter((p) => /^page-\d+\.png$/.test(p))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (!pages.length) throw Error();
    return pages.map((p) => readFileSync(join(cwd, p), 'base64'));
  } catch {
    throw Error('Could not generate the CV. Check ' + step + '.');
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
