import crypto from 'crypto';
import { getEnv } from './env.ts';
import type { OrderStore } from './types.ts';

export const PREMIUM_ASSET_SHA256 = '6b1de3a4fe7a3c8cc9e28d2a2a1a8b80b330cb4b535b3ff68d4908b30591fd1c';
export const PREMIUM_ASSET_SIZE = 1559127;
export const PREMIUM_ASSET_MAX = 5 * 1024 * 1024;
export const PREMIUM_ASSET_KEY = 'revision-library-' + PREMIUM_ASSET_SHA256;
const PREMIUM_FILENAME = 'Science_Made_Visual_Complete_Revision_Library.zip';
export type PremiumMeta = { sha256: string; size: number };
export interface PremiumAssetStore {
  metadata(): Promise<PremiumMeta | null>;
  read(): Promise<Uint8Array | null>;
  write(data: Uint8Array, metadata: PremiumMeta, replace?: boolean): Promise<void>;
}

export class MemoryPremiumAssetStore implements PremiumAssetStore {
  private asset?: { data: Uint8Array; meta: PremiumMeta };
  async metadata() { return this.asset?.meta ?? null; }
  async read() { return this.asset?.data ?? null; }
  async write(data: Uint8Array, meta: PremiumMeta, replace = false) {
    if (this.asset && !replace) throw new Error('Asset already exists');
    this.asset = { data: new Uint8Array(data), meta: { ...meta } };
  }
}

export function signingConfigured(): boolean {
  const secret=getEnv('PREMIUM_DOWNLOAD_SIGNING_SECRET');
  return Boolean(secret && secret.length >= 32 && secret !== getEnv('ADMIN_SESSION_SECRET'));
}
function validMetadata(meta: PremiumMeta | null) {
  return meta?.sha256 === PREMIUM_ASSET_SHA256 && meta.size === PREMIUM_ASSET_SIZE;
}
export async function isPremiumAssetReady(store?: PremiumAssetStore, deep = false): Promise<boolean> {
  if (!store || !signingConfigured()) return false;
  try {
    if (!validMetadata(await store.metadata())) return false;
    // Public availability is a metadata check; checkout always re-reads and hashes actual bytes.
    if (!deep) return true;
    const bytes=await store.read();
    return Boolean(bytes && !verifyPremiumZip(bytes));
  } catch { return false; }
}
export function verifyPremiumZip(data: Uint8Array, expectedSha = PREMIUM_ASSET_SHA256, expectedSize = PREMIUM_ASSET_SIZE): string | null {
  if (data.byteLength > PREMIUM_ASSET_MAX) return 'ZIP exceeds the 5 MB limit.';
  if (data.byteLength !== expectedSize) return 'This ZIP does not match the approved file size.';
  if (data.length < 4 || data[0] !== 0x50 || data[1] !== 0x4b || data[2] !== 0x03 || data[3] !== 0x04)
    return 'The file is not a valid ZIP archive.';
  if (crypto.createHash('sha256').update(data).digest('hex') !== expectedSha)
    return 'This ZIP does not match the approved SHA-256 checksum.';
  return null;
}
export async function getPremiumAdminInfo(store: PremiumAssetStore) {
  const meta = await store.metadata();
  const bytes = validMetadata(meta) ? await store.read() : null;
  return { stored: Boolean(meta), verified: Boolean(bytes && !verifyPremiumZip(bytes)), signingConfigured: signingConfigured(),
    expectedSize: PREMIUM_ASSET_SIZE, expectedSha256: PREMIUM_ASSET_SHA256, maxSize: PREMIUM_ASSET_MAX };
}
export async function uploadPremiumAsset(store: PremiumAssetStore, data: Uint8Array, replace = false) {
  const error = verifyPremiumZip(data);
  if (error) return { status: 400, body: { error } };
  const current = await store.metadata();
  if (validMetadata(current) && !replace) {
    const bytes=await store.read();
    if(bytes && !verifyPremiumZip(bytes)) return { status: 200, body: { ok: true, unchanged: true, message: 'Approved asset already stored. Nothing was overwritten.' } };
    return { status: 409, body: { error: 'Stored ZIP could not be verified; explicit replacement is required.' } };
  }
  if (current && !replace) return { status: 409, body: { error: 'An asset already exists. Explicit replacement confirmation is required.' } };
  await store.write(data, { sha256: PREMIUM_ASSET_SHA256, size: PREMIUM_ASSET_SIZE }, replace);
  // Re-read and cryptographically verify the private stored file before confirming save.
  const saved = await store.read();
  if (!saved || verifyPremiumZip(saved)) return { status: 500, body: { error: 'Saved asset could not be verified. Ultimate checkout must stay disabled.' } };
  return { status: 200, body: { ok: true, message: 'Approved revision ZIP saved and verified in private storage.' } };
}
function signedToken(orderId: string): string | null {
  const secret = getEnv('PREMIUM_DOWNLOAD_SIGNING_SECRET');
  if (!secret || !signingConfigured()) return null;
  return crypto.createHmac('sha256', secret).update('smv-premium:v1:'+PREMIUM_ASSET_SHA256+':'+orderId).digest('base64url');
}
export function getPremiumDownloadUrl(orderId: string, siteUrl: string): string | null {
  const token = signedToken(orderId);
  if (!token || !orderId) return null;
  return siteUrl.replace(/\/+$/,'')+'/api/premium-download?order_id='+encodeURIComponent(orderId)+'&token='+encodeURIComponent(token);
}
function validToken(orderId: string, token: string): boolean {
  const expected = signedToken(orderId);
  if (!expected || !/^[A-Za-z0-9_-]{43}$/.test(token) || token.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token),Buffer.from(expected));
}
export async function servePremiumDownload(store: PremiumAssetStore, orders: OrderStore, orderId: string, token: string) {
  const denied = () => ({ status: 404, body: 'Download not found.', contentType: 'text/plain; charset=utf-8' } as const);
  if (!orderId || orderId.length>256 || !validToken(orderId,token)) return denied();
  const order = await orders.get(orderId);
  if (!order || order.pack !== 'ultimate' || order.status !== 'paid' || order.method !== 'stripe' || order.currency !== 'usd' || !Number.isSafeInteger(order.amount) || order.amount<=0) return denied();
  if (!(await isPremiumAssetReady(store))) return {status:503,body:'Download temporarily unavailable. Contact support with your order number.',contentType:'text/plain; charset=utf-8'} as const;
  const bytes = await store.read();
  if (!bytes || verifyPremiumZip(bytes)) return {status:503,body:'Download temporarily unavailable. Contact support with your order number.',contentType:'text/plain; charset=utf-8'} as const;
  return {status:200,body:bytes,contentType:'application/zip',filename:PREMIUM_FILENAME} as const;
}
