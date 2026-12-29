/** "2 3/8 in", as on a ruler or a tape marked in sixteenths. Other lengths are given in decimals. */
export function inches(length: number): string {
  const sixteenths = Math.round(length * 16)
  if (Math.abs(sixteenths / 16 - length) > 0.002) return `${Number(length.toFixed(2))} in`
  let [top, bottom] = [sixteenths % 16, 16]
  while (top && top % 2 === 0) [top, bottom] = [top / 2, bottom / 2]
  const whole = Math.floor(sixteenths / 16)
  if (!top) return `${whole} in`
  return `${whole || ''} ${top}/${bottom} in`.trimStart()
}
