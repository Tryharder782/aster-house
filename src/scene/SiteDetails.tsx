import { site } from '../data/site';
import { ImportedResident } from './ImportedModels';

export function Residents() {
  return site.residents.map(({ x, z, model, angle }) => (
    <ImportedResident key={x + ',' + z} model={model} position={[x, 0.096, z]} angle={angle} />
  ));
}
