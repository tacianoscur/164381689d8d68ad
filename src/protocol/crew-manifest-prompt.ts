/**
 * NEON crew manifest messages always start with this prefix.
 * Use it to reliably detect crew manifest prompts for handling and recording.
 */
const CREW_MANIFEST_PREFIX = /^Crew\s+manifest\s+(?:continued|required)\./i;

export function isCrewManifestPrompt(sentence: string): boolean {
  return CREW_MANIFEST_PREFIX.test(sentence.trim());
}
