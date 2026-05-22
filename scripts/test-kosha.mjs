import { getChemDetail } from '../lib/ai/kosha-api.ts';

const id = process.argv[2] || '001067';
const r = await getChemDetail(id);
console.log(
  JSON.stringify(
    {
      signal: r.signal_word,
      ghs: r.ghs_pictograms,
      h_count: r.h_codes.length,
      h_sample: r.h_codes.slice(0, 8),
      p_count: r.p_codes.length,
      p_sample: r.p_codes.slice(0, 8),
    },
    null,
    2
  )
);
