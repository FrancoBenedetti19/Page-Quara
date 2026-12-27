// Datos que la bodega todavía no mandó. Lo vacío no se muestra.
// Con ?borrador=1 en la dirección aparecen marcados los lugares pendientes.
export const CONFIG = {
  ENTRADA: '3d',       // portada: '3d' (el viñedo) o 'vinos' (abre directo en los vinos). Se prueba con ?entrada=vinos
  // Prioridad comercial: en este orden aparecen las líneas en todo el sitio. PESO es cuánto lugar ocupa cada parada (en pantallas)
  // y DE_A_UNO, si sus vinos se presentan de a uno; las demás líneas se muestran juntas en una sola parada.
  PRIORIDAD: ['Quara Fresco', 'Quara', 'Quara Altura', 'Quara Single Vineyard', 'Cuesta del Solar', 'Pecado'],
  PESO: { 'Quara Fresco': .92, Quara: .66, 'Quara Altura': .85, 'Quara Single Vineyard': .95, 'Cuesta del Solar': .9, Pecado: .7 },
  PRIMERO: ['quara-fresco-frutos-rojos'],      // vinos que abren su línea
  DE_A_UNO: ['Quara Fresco', 'Quara'],
  WHATSAPP: '',        // solo números con código de país
  EMAIL: 'info@fincaquara.com',      // ícono de Gmail del menú y contacto
  DIRECCION: '',
  INSTAGRAM: 'https://www.instagram.com/bodegaquara?jplx=ZDNlZDc0MzIxNw==',
  FRASE_HERO: { es: '', en: '' },
  HISTORIA: null,      // [{ titulo: {es,en}, texto: {es,en} }] x 3 o 4
  FORM_ENDPOINT: '',   // URL que recibe el formulario por POST (JSON)
  MAPA: 'https://www.openstreetmap.org/#map=12/-34.6177/-68.3301', // centro de San Rafael hasta tener la dirección
};
