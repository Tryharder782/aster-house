// Run after the architecture screenshot test. Pass a Sharp module path, or install Sharp as an authoring tool.
import{createRequire}from'node:module';import{mkdirSync}from'node:fs';
const require=createRequire(import.meta.url),sharp=require(process.argv[2]||'sharp');
mkdirSync('public/assets/views',{recursive:true});
for(const id of ['terrace','fitness','courtyard'])await sharp(`artifacts/screenshots/amenity-${id}.png`).resize(720,360,{fit:'cover',position:'centre'}).webp({quality:88}).toFile(`public/assets/views/${id}.webp`);
