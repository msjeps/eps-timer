/** iPhone ou iPad (les iPad récents se présentent comme des Mac, mais ils sont tactiles). */
export function isAppleTouch(): boolean {
  if (/iPad|iPhone|iPod/.test(navigator.userAgent)) return true;
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}
