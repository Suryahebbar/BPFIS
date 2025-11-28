import { config } from '../config/config.js';

export async function pinFileToIPFS(fileBuffer, filename) {
  if (!config.ipfs.enabled) return { skipped: true };
  if (config.ipfs.provider !== 'pinata') throw new Error('Only pinata supported in this stub');
  const res = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.ipfs.pinataJwt}` },
    body: (() => {
      const form = new FormData();
      form.append('file', new Blob([fileBuffer]), filename);
      return form;
    })()
  });
  if (!res.ok) throw new Error('IPFS pin failed');
  return res.json();
}
