// The painting thread: does the sums for a place's surfaces so the screen stays live (arena-themes.js).
import { recipes } from './arena-themes.js';
import { paintSurface } from './textures.js';

onmessage = ({ data: id }) => {
    const pixels = {}, hand = [];
    for (const [name, [size, paint, options]] of Object.entries(recipes(id))) {
        const p = pixels[name] = paintSurface(size, paint, options);
        hand.push(p.a.buffer, p.n.buffer);
        if (p.e) hand.push(p.e.buffer);
    }
    postMessage({ id, pixels }, hand);
};
