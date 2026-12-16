/** 목록 API의 size 파라미터. 없거나 잘못되면 null(각 API 기본값), 1~50으로 자른다 */
export function parsePageSize(value: string | null): number | null {
  const n = Number(value);
  if (!value || !Number.isInteger(n) || n < 1) return null;
  return Math.min(n, 50);
}
