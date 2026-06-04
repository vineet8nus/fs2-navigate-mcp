/**
 * config/flp.ts
 *
 * Loads and validates the Fiori Launchpad base configuration from environment.
 * The base URL MUST end with '#' — the intent hash fragment is appended directly to it.
 */

const DEFAULT_FLP_BASE =
  'https://finsys-dev.hec.nus.edu.sg/sap/bc/ui5_ui5/ui2/ushell/shells/abap/FioriLaunchpad.html?sap-client=250#';

export interface FlpConfig {
  baseHash: string; // full base ending with '#'
  sapClient: string;
}

let cached: FlpConfig | null = null;

export function getFlpConfig(): FlpConfig {
  if (cached) return cached;

  const baseHash = (process.env.FLP_BASE_URL || DEFAULT_FLP_BASE).trim();
  const sapClient = (process.env.SAP_CLIENT || '250').trim();

  if (!baseHash) {
    throw new Error(
      'FLP_BASE_URL is not set and no default available. ' +
        'Set FLP_BASE_URL to your Fiori Launchpad URL ending with "#".'
    );
  }
  if (!baseHash.includes('#')) {
    throw new Error(
      `FLP_BASE_URL must contain the launchpad hash anchor "#". Got: ${baseHash}`
    );
  }

  cached = { baseHash, sapClient };
  return cached;
}

/** Returns the base string up to and including '#'. */
export function buildBaseHash(): string {
  const { baseHash } = getFlpConfig();
  // Normalise: ensure exactly one trailing '#'
  if (baseHash.endsWith('#')) return baseHash;
  // If someone provided extra hash content, keep only up to first '#'
  const idx = baseHash.indexOf('#');
  return baseHash.slice(0, idx + 1);
}

/** test helper — reset memoised config (used by the test harness) */
export function _resetFlpConfigCache(): void {
  cached = null;
}
