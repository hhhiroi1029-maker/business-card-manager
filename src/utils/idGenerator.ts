export function generateCardId(indexOffset: number = 0): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '');
  const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `BC-${dateStr}-${timeStr}${indexOffset ? '-' + indexOffset : ''}-${randomStr}`;
}

export function generateResearchId(indexOffset: number = 0): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '');
  const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RES-${dateStr}-${timeStr}${indexOffset ? '-' + indexOffset : ''}-${randomStr}`;
}