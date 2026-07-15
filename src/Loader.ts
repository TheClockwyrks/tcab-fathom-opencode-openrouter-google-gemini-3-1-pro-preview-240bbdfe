export class Loader {
  images: Record<string, HTMLImageElement> = {};

  async loadAll(): Promise<void> {
    const paths: string[] = [];
    
    // glimmerfin 0..7
    for(let i=0; i<8; i++) paths.push(`./assets/glimmerfin/${i}.png`);
    // lanternjaw 0..15
    for(let i=0; i<16; i++) paths.push(`./assets/lanternjaw/${i}.png`);
    // gloamfin 0..7
    for(let i=0; i<8; i++) paths.push(`./assets/gloamfin/${i}.png`);
    // flarefish 0..7
    for(let i=0; i<8; i++) paths.push(`./assets/flarefish/${i}.png`);
    // flare-bloom 0..7
    for(let i=0; i<8; i++) paths.push(`./assets/flare-bloom/${i}.png`);
    // trench-walls 0..18
    for(let i=0; i<19; i++) paths.push(`./assets/trench-walls/${i}.png`);

    const promises = paths.map(path => {
      return new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.src = path;
        img.onload = () => {
          this.images[path] = img;
          resolve();
        };
        img.onerror = () => {
          console.error('Failed to load', path);
          resolve(); // don't fail the whole promise, or maybe do
        };
      });
    });

    await Promise.all(promises);
  }

  get(path: string): HTMLImageElement {
    return this.images[path];
  }
}
