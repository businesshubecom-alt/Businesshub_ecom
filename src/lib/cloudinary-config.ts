export function normalizeCloudinaryCloudName(value: string | undefined): string | null {
  const cloudName = value?.trim().toLowerCase();
  return cloudName || null;
}
