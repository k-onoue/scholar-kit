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
  if (!state.profile.yaml) throw Error('CV は任意です。examples/Profile-with-CV.yaml を参照してください。');
  const cwd = mkdtempSync(join(tmpdir(), 'website-cv-'));
  const options = { cwd, timeout: 60000, maxBuffer: 4 * 1024 * 1024 };
  let step = 'Hanken Grotesk と FontTools の設定';
  try {
    const dir = inside(state.project, 'cv');
    await run('sh', ['scripts/prepare-fonts.sh'], { ...options, cwd: dir });
    symlinkSync(inside(dir, 'fonts'), join(cwd, 'fonts'), 'dir');
    step = 'CV のデータと Python 環境';
    for (const path of inputs) copyFileSync(inside(state.project, path), join(cwd, basename(path)));
    const photo = inside(state.project, 'cv/profile.pdf');
    if (existsSync(photo)) copyFileSync(photo, join(cwd, 'profile.pdf'));
    writeFileSync(join(cwd, 'cv.yaml'), state.profile.yaml);
    writeFileSync(join(cwd, 'publications.bib'), state.bib);
    const python = join(state.project, '.venv/bin/python');
    if (existsSync(python)) await run(python, ['render_cv.py'], options);
    else await run('uv', ['run', '--project', state.project, 'python', 'render_cv.py'], options);
    step = 'CV の記入内容と XeLaTeX・latexmk の設定';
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
    step = 'プレビュー用の pdftoppm（Poppler）';
    await run('pdftoppm', ['-r', '120', '-png', pdf, 'page'], options);
    const pages = readdirSync(cwd)
      .filter((p) => /^page-\d+\.png$/.test(p))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (!pages.length) throw Error();
    return pages.map((p) => readFileSync(join(cwd, p), 'base64'));
  } catch {
    throw Error('CV を生成できませんでした。' + step + 'を確認してください。');
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
