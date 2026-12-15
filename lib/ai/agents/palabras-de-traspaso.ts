/**
 * Las palabras que, por defecto, pasan la conversación a una persona al instante.
 *
 * HYPECORE atiende solo en español (migration 9518): el valor heredado del
 * producto original venía en portugués ("falar com humano", "atendente",
 * "pessoa real") y un cliente que escribe en español nunca lo dispara. Una sola
 * fuente para el formulario, la validación de la API y la sugerencia de la
 * pantalla; la columna del banco recibe el mismo valor en la migration 9519.
 */
export const PALABRAS_DE_TRASPASO_PADRAO: readonly string[] = [
  "hablar con una persona",
  "hablar con un humano",
  "persona real",
  "asesor",
];
