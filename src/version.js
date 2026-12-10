// The footer line naming the release the API runs. version is the body of GET /api/version, or null
// when it could not be read.
export function versionLine(version) {
  if (!version || typeof version !== 'object') return '';
  const sha = typeof version.sha === 'string' && /^[0-9a-f]{7,40}$/.test(version.sha) ? version.sha.slice(0, 7) : null;
  return sha ? `Version ${sha}` : 'Development build';
}
