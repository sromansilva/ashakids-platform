export type AsistenteRole = 'PADRE' | 'TERAPEUTA';
export const temas = ['agenda', 'citas', 'reportes', 'actividades', 'especialistas', 'mensajes', 'plan', 'pagos', 'cuenta', 'general'] as const;
export type Tema = typeof temas[number];
