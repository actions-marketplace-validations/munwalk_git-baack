/** FNV-1a. 이 식이 바뀌면 이미 만난 양도 바뀐다 */
export function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text.toLowerCase())) hash = Math.imul(hash ^ byte, 0x01000193);
  return hash >>> 0;
}
