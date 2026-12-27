import { getStore } from '@netlify/blobs';
import { PREMIUM_ASSET_KEY, type PremiumAssetStore, type PremiumMeta } from './premium.ts';
export class NetlifyPremiumAssetStore implements PremiumAssetStore {
  private store() { return getStore({ name: 'private-premium-assets', consistency: 'strong' }); }
  async metadata() {
    const result = await this.store().getMetadata(PREMIUM_ASSET_KEY);
    if (!result) return null;
    const meta = result.metadata as Record<string, unknown>;
    return { sha256: String(meta.sha256 ?? ''), size: Number(meta.size ?? 0) };
  }
  async read() {
    const result = await this.store().get(PREMIUM_ASSET_KEY, { type: 'arrayBuffer' });
    return result ? new Uint8Array(result) : null;
  }
  async write(data: Uint8Array, metadata: PremiumMeta, replace = false) {
    const store = this.store();
    const result = await store.set(PREMIUM_ASSET_KEY, new Blob([new Uint8Array(data)], { type: 'application/zip' }), {
      metadata: { sha256: metadata.sha256, size: metadata.size },
      ...(replace ? {} : { onlyIfNew: true }),
    });
    if (!result.modified) throw new Error('Asset was not changed; refresh admin asset status before replacing.');
  }
}
