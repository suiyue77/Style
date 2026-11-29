const posters = import.meta.glob('./leehom-avant/Poster.astro', { eager: true, import: 'default' });

export const avantPoster = posters['./leehom-avant/Poster.astro'];
