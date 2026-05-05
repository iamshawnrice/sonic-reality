export class AssetLoader {
    constructor() { this.images = {}; this.ready = false; }
    load(map) {
        const keys = Object.keys(map);
        if (keys.length === 0) { this.ready = true; return Promise.resolve(); }
        let pending = keys.length;
        return new Promise((resolve) => {
            keys.forEach((k) => {
                const img = new Image();
                const done = () => { if (--pending === 0) { this.ready = true; resolve(); } };
                img.onload = done;
                img.onerror = () => { console.warn(`asset failed: ${k}`); done(); };
                img.src = map[k];
                this.images[k] = img;
            });
        });
    }
    get(k) { return this.images[k]; }
    has(k) { const i = this.images[k]; return i && i.complete && i.naturalWidth > 0; }
}
