// Datos que la bodega todavía no mandó. Lo vacío no se muestra.
// Con ?borrador=1 en la dirección aparecen marcados los lugares pendientes.
export const CONFIG = {
  // 'corto': el recorrido presenta solo los DESTACADOS, el Single Vineyard y los Fresco; el catálogo muestra todos.
  // 'completo': pasa por los 8 varietales y Altura. Se compara con ?recorrido=completo
  RECORRIDO: 'corto',
  DESTACADOS: ['quara-malbec', 'quara-torrontes', 'quara-rosado'],
  ENTRADA: '3d',       // portada: '3d' (el viñedo) o 'etiqueta' (abre directo en el paisaje). Se prueba con ?entrada=etiqueta
  WHATSAPP: '',        // solo números con código de país
  EMAIL: '',
  DIRECCION: '',
  INSTAGRAM: '',       // URL completa
  FRASE_HERO: { es: '', en: '' },
  HISTORIA: null,      // [{ titulo: {es,en}, texto: {es,en} }] x 3 o 4
  FORM_ENDPOINT: '',   // URL que recibe el formulario por POST (JSON)
  MAPA: 'https://www.openstreetmap.org/#map=12/-34.6177/-68.3301', // centro de San Rafael hasta tener la dirección
};
