import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const lock=JSON.parse(readFileSync('package-lock.json','utf8'));
const sections=['PROPERTY EXPLORER — THIRD-PARTY RUNTIME NOTICES\nGenerated from installed, non-dev npm packages. Original application assets are separately documented in ASSET_LICENSES.md.'];
for(const [folder,pkg] of Object.entries(lock.packages)){
  if(!folder||pkg.dev)continue;
  const manifestPath=join(folder,'package.json');if(!existsSync(manifestPath))continue;
  const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
  const names=['LICENSE','LICENSE.md','LICENSE.txt','license','license.md','license.txt','LICENCE','LICENCE.md'];
  const file=names.map(name=>join(folder,name)).find(existsSync);
  sections.push(`${manifest.name} ${manifest.version}\nLicense: ${manifest.license??pkg.license??'See upstream distribution'}\n${file?readFileSync(file,'utf8'):'Refer to the license declared above and the upstream npm distribution.'}`);
}
writeFileSync('public/THIRD_PARTY_NOTICES.txt',sections.join('\n\n------------------------------------------------------------\n\n'));
