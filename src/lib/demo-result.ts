import type { Gender, RegionId } from './data';

const demoFiles: Record<RegionId, Record<Gender, string>> = {
  bac: { Nam: 'bac-nam', Nữ: 'bac-nu' },
  trung: { Nam: 'trung-nam', Nữ: 'trung-nu' },
  nam: { Nam: 'nam-nam', Nữ: 'nam-nu' },
};

export function getDemoResult(region: RegionId, gender: Gender) {
  const base = `/assets/demo/${demoFiles[region][gender]}`;
  return { image: `${base}.png`, video: `${base}.mp4` };
}
