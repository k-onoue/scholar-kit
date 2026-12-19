import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

export function siteSettings(project) {
  const settings = parse(readFileSync(join(project, 'config/site.yaml'), 'utf8'));
  const { url = '', clockOffsetHours = null, goatcounter = '', searchConsole = false } = settings;
  const copyrightYear = settings.copyrightYear ?? new Date().getFullYear();
  if (typeof url !== 'string' || (url && (!url.startsWith('https://') || !URL.canParse(url) || new URL(url).origin !== url)) ||
      (clockOffsetHours !== null && (!Number.isFinite(clockOffsetHours) || clockOffsetHours < -12 || clockOffsetHours > 14)) ||
      !Number.isInteger(copyrightYear) || typeof goatcounter !== 'string' || typeof searchConsole !== 'boolean' ||
      (goatcounter && !/^[a-z0-9][a-z0-9-]{0,49}$/.test(goatcounter)))
    throw Error('Check the URL, year, clock and analytics settings in config/site.yaml.');
  return { url, clockOffsetHours, copyrightYear, goatcounter, searchConsole };
}
