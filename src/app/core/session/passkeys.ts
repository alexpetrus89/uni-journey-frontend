/**
 * The browser's half of WebAuthn. Options and answers travel as JSON (WebAuthn Level 3), so the
 * bytes are the browser's business. A refusal or a timeout rejects with a DOMException.
 */

/** Whether this browser can use passkeys; false also on a page without HTTPS (localhost is fine). */
export function passkeysSupported(): boolean {
  return typeof PublicKeyCredential !== 'undefined' && typeof PublicKeyCredential.parseRequestOptionsFromJSON === 'function';
}

export async function createPasskey(options: PublicKeyCredentialCreationOptionsJSON): Promise<unknown> {
  const credential = await navigator.credentials.create({ publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options) });
  return (credential as PublicKeyCredential).toJSON();
}

export async function signWithPasskey(options: PublicKeyCredentialRequestOptionsJSON): Promise<unknown> {
  const credential = await navigator.credentials.get({ publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options) });
  return (credential as PublicKeyCredential).toJSON();
}
