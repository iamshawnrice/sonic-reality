/** @param {number} a @param {number} b */
export const rand = (a, b) => a + Math.random() * (b - a);
/** @param {unknown[]} arr */
export const choose = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
export const aabb = (a, b) =>
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
