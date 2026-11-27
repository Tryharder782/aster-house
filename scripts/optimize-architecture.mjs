import { createRequire } from 'node:module';
import { readFileSync,writeFileSync,readdirSync,unlinkSync } from 'node:fs';
const require=createRequire(import.meta.url);
const sharp=require(process.argv[2]||'sharp');
const root='public/assets/architecture';
for(const file of ['grass-color.jpg','grass-normal.jpg']){
  await sharp(`${root}/${file}`).resize(768).webp({quality:85}).toFile(`${root}/${file.replace('.jpg','.webp')}`);
  unlinkSync(`${root}/${file}`);
}
const folder=`${root}/shrub`;
let gltf=readFileSync(`${folder}/shrub.gltf`,'utf8');
for(const name of readdirSync(`${folder}/textures`)){
  if(!name.endsWith('.jpg'))continue;
  const next=name.replace('.jpg','.webp');
  await sharp(`${folder}/textures/${name}`).resize(512).webp({quality:86}).toFile(`${folder}/textures/${next}`);
  gltf=gltf.replaceAll(name,next);unlinkSync(`${folder}/textures/${name}`);
}
writeFileSync(`${folder}/shrub.gltf`,gltf);
