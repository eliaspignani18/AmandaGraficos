/* Orden y búsqueda del catálogo. Lo usan app.js (en la página) y build.js (al generar catalogo.html).
   Para que una palabra encuentre stickers relacionados, sumarla en RELACIONADOS:
   si el sticker tiene alguna palabra de "si", también se lo encuentra por las de "suma". */
(function (raiz) {
  'use strict';

  const POR_PAGINA = 24;      // stickers que se ven de entrada y que suma cada "Ver más"
  const DIAS_NUEVO = 45;      // cuánto dura la etiqueta "Nuevo" desde la fecha "alta" de productos.json

  const RELACIONADOS = [
    // Clubes
    { si: ['newells', 'nob'], suma: 'newells old boys nob lepra leproso leprosa rojinegro ñuls' },
    { si: ['carc'], suma: 'rosario central carc canalla canallas guerrero' },
    { si: ['boca', 'cabj'], suma: 'boca juniors cabj xeneize bostero bosteros bombonera' },
    { si: ['river', 'carp'], suma: 'river plate carp millonario millonarios gallina gallinas monumental' },
    { si: ['independiente'], suma: 'independiente cai rojo avellaneda diablos' },
    { si: ['talleres'], suma: 'talleres cordoba matador' },
    // Jugadores y selección
    { si: ['diego'], suma: 'maradona diego armando d10s 10 diez pelusa' },
    { si: ['messi', 'leo'], suma: 'messi leo lionel pulga 10 diez' },
    { si: ['dibu'], suma: 'dibu emiliano martinez arquero' },
    { si: ['enzo'], suma: 'enzo fernandez' },
    { si: ['arana'], suma: 'arana julian alvarez' },
    { si: ['seleccion', 'afa', 'mundial', 'messi', 'dibu', 'leo'], suma: 'seleccion argentina afa scaloneta mundial qatar campeones albiceleste' },
    // Series, películas y dibujos
    { si: ['simpsons', 'homero', 'bart', 'lisa'], suma: 'simpsons simpson springfield' },
    { si: ['harry', 'hogwarts', 'slytherin'], suma: 'harry potter hp hogwarts magia' },
    { si: ['star', 'grogu', 'stormtrooper'], suma: 'star wars guerra galaxias starwars mandalorian' },
    { si: ['delorean', 'marty', 'doc'], suma: 'volver al futuro back to the future marty doc delorean' },
    { si: ['friends'], suma: 'friends central perk serie' },
    { si: ['disney', 'pixar', 'minnie', 'stitch'], suma: 'disney pixar' },
    { si: ['ghibli'], suma: 'ghibli miyazaki anime japon' },
    { si: ['patricio', 'esponja'], suma: 'bob esponja patricio' },
    { si: ['breaking'], suma: 'breaking bad heisenberg walter' },
    { si: ['academia'], suma: 'racing club avellaneda academia' },
    { si: ['casla'], suma: 'san lorenzo almagro cuervo ciclon boedo azulgrana' },
    { si: ['edlp'], suma: 'estudiantes plata pincha pincharrata' },
    { si: ['gelp'], suma: 'gimnasia esgrima plata lobo tripero' },
    { si: ['bicho'], suma: 'argentinos juniors paternal bichito' },
    { si: ['barca'], suma: 'barcelona fcb cule messi' },
    { si: ['rupaul'], suma: 'rupaul drag race lgbt queen' },
    { si: ['coca'], suma: 'coca cola gaseosa lata' },
    { si: ['circus'], suma: 'the amazing digital circus circo digital pomni jax caine kinger gangle' },
    { si: ['godzilla'], suma: 'godzilla kaiju monstruo dinosaurio japon kong' },
    { si: ['spider'], suma: 'spiderman hombre arana marvel superheroe' },
    { si: ['dragon'], suma: 'dragon ball dbz goku saiyan' },
    { si: ['pokemon'], suma: 'pokemon' },
    // Música
    { si: ['bunny'], suma: 'bad bunny benito conejo malo reggaeton trap dtmf' },
    { si: ['musica', 'rock', 'banda', 'pop'], cat: 'musica', suma: 'musica banda cantante' },
    // Temas
    { si: ['colapinto'], suma: 'franco colapinto f1 formula 1 alpine auto' },
    { si: ['gato'], suma: 'gato gata gatito michi mascota animal' },
    { si: ['perro'], suma: 'perro perrito mascota animal' },
    { si: ['koala', 'ardilla', 'mariposa', 'sapo'], suma: 'animal' },
    { si: ['empanada', 'milanesa', 'tortilla', 'pizza', 'sushi', 'helado', 'huevos', 'banana', 'aji', 'galleta', 'comida'], suma: 'comida rico' },
    { si: ['fernet', 'cafe'], suma: 'bebida bar' },
    { si: ['verano', 'playa', 'surf', 'mar'], suma: 'verano playa mar vacaciones' },
    { si: ['amor', 'corazon', 'enamorado'], suma: 'amor corazon enamorados pareja' },
    { si: ['arte', 'vermeer', 'botticelli', 'gogh'], suma: 'arte cuadro pintura museo' },
    { si: ['hoja', 'planta', 'flores', 'naturaleza'], suma: 'planta plantas flor flores naturaleza' },
    { si: ['meme', 'viral'], suma: 'meme gracioso humor' },
    { si: ['gimnasio'], suma: 'gym gimnasio entrenar fitness pesas crossfit' },
    { si: ['facultad', 'estudio'], suma: 'facu facultad universidad estudiante examen parcial' },
    { si: ['profe', 'maestra'], suma: 'profe profesor profesora docente maestra seño escuela' },
    { si: ['enfermera', 'medico'], suma: 'enfermera enfermero medico medica doctor hospital salud guardia' },
    { si: ['sistemas', 'programador'], suma: 'sistemas informatica programador soporte it compu notebook' },
    { si: ['moto'], suma: 'moto auto casco' },
  ];
  // Palabras que valen para toda la categoría
  const DE_CATEGORIA = {
    futbol: 'futbol futbolero deporte pelota cancha', simpsons: 'simpsons serie dibujitos', 'cine-series': 'cine serie pelicula',
    autos: 'auto autos motor', argentina: 'argentina argentino patria', decorativo: 'decorativo deco', frases: 'frase frases texto',
    humor: 'humor gracioso', musica: 'musica', anime: 'anime manga dibujitos',
  };
  const VACIAS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'con', 'un', 'una', 'en', 'para', 'sticker', 'stickers']);

  // "Newell's" -> "newells", "N.O.B." -> "nob", "Fútbol" -> "futbol"
  function palabras(texto) {
    return String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/['’´`.]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  }

  function indice(item) {
    const titulo = palabras(item.title), propias = palabras([item.meta, item.badge, ...(item.tags || [])].join(' '));
    const base = new Set([...titulo, ...propias]), extra = new Set(palabras(DE_CATEGORIA[item.category]));
    RELACIONADOS.forEach(r => {
      if (r.cat && r.cat !== item.category) return;
      if (r.si.some(p => base.has(p))) palabras(r.suma).forEach(p => extra.add(p));
    });
    return { titulo, propias, extra: [...extra], desc: palabras(item.desc) };
  }

  const formas = p => p.length > 4 && p.endsWith('es') ? [p, p.slice(0, -1), p.slice(0, -2)] : p.length > 3 && p.endsWith('s') ? [p, p.slice(0, -1)] : [p];
  const esta = (lista, p) => formas(p).some(f => lista.some(w => f.length < 3 ? w === f : w.startsWith(f)));

  // Tienen que estar todas las palabras buscadas. Primero lo que coincide en el nombre, después lo relacionado.
  function buscar(items, consulta) {
    let q = palabras(consulta);
    const utiles = q.filter(p => !VACIAS.has(p));
    if (utiles.length) q = utiles;
    if (!q.length) return items;
    const con = [];
    items.forEach((item, n) => {
      const ix = item._ix || (item._ix = indice(item));
      let puntos = 0;
      for (const p of q) {
        let v = esta(ix.titulo, p) ? 4 : esta(ix.propias, p) ? 3 : esta(ix.extra, p) ? 2 : esta(ix.desc, p) ? 1 : 0;
        if (v && (ix.titulo.includes(p) || ix.propias.includes(p))) v += 4;   // palabra entera antes que un pedazo ("mar" antes que "Marty")
        if (!v) return;
        puntos += v;
      }
      con.push({ item, n, puntos });
    });
    return con.sort((a, b) => b.puntos - a.puntos || a.n - b.n).map(c => c.item);
  }

  function esNuevo(item, hoy) {
    if (!item.alta) return false;
    const dias = ((hoy || new Date()) - new Date(item.alta + 'T00:00:00')) / 864e5;
    return dias < DIAS_NUEVO;
  }

  // Lo último que se sumó va primero; dentro de cada fecha, una categoría por vez para que quede variado
  function ordenar(items) {
    const fechas = {};
    items.forEach(i => (fechas[i.alta || ''] = fechas[i.alta || ''] || []).push(i));
    const out = [];
    Object.keys(fechas).sort().reverse().forEach(f => {
      const porCat = {};
      fechas[f].forEach(i => (porCat[i.category] = porCat[i.category] || []).push(i));
      const listas = Object.values(porCat).sort((a, b) => b.length - a.length);
      for (let k = 0; listas.some(l => k < l.length); k++) listas.forEach(l => { if (k < l.length) out.push(l[k]); });
    });
    return out;
  }

  const api = { POR_PAGINA, palabras, buscar, ordenar, esNuevo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Catalogo = api;
})(this);
