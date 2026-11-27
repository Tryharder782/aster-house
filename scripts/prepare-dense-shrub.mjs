import{createRequire}from'node:module';import{readFileSync,writeFileSync,readdirSync,unlinkSync}from'node:fs';
const require=createRequire(import.meta.url),sharp=require(process.argv[2]||'sharp');
const folder='public/assets/architecture/shrub-full';let gltf=readFileSync(`${folder}/shrub.gltf`,'utf8');
for(const name of readdirSync(`${folder}/textures`)){if(!name.endsWith('.jpg'))continue;const next=name.replace('.jpg','.webp');await sharp(`${folder}/textures/${name}`).resize(512).webp({quality:85}).toFile(`${folder}/textures/${next}`);gltf=gltf.replaceAll(name,next);unlinkSync(`${folder}/textures/${name}`)}writeFileSync(`${folder}/shrub.gltf`,gltf);
