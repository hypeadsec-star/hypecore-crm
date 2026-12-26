/**
 * ¿CÓMO SE LE DICE A ESTA PERSONA? — el nombre de pila, solo si es un nombre.
 *
 * El nombre del contacto suele venir del perfil de WhatsApp o Instagram, y ahí
 * la gente escribe de todo: "Pizzería Don Luis", "quito_style", "🌸Ventas🌸".
 * Saludar con "¡Hola, Pizzería!" delata al asistente en la primera línea.
 *
 * Tres respuestas y no dos, porque equivocarse para cada lado cuesta distinto:
 *  - `persona`: empieza con un nombre conocido y nada huele a negocio.
 *  - `dudoso`: puede ser un nombre poco común o un apodo. El asistente no lo usa
 *    hasta que la persona se presente; las plantillas sí, porque borrar el nombre
 *    de alguien real es peor.
 *  - `no`: negocio, usuario de red social o texto técnico. No se usa nunca.
 */
export type CertezaDelNombre = "persona" | "dudoso" | "no";

export interface NombreDePila {
  nombre: string | null;
  certeza: CertezaDelNombre;
}

const NOMBRES = new Set(
  `aaron abel abigail abraham ada adela adolfo adrian adriana agustin agustina aida aitana alan alba alberto aldo alejandra alejandro alex alexander alexandra alexis alfonso alfredo alicia alina alison allison alma alonso alvaro amalia amanda amelia america amparo ana anabel anahi andrea andres angel angela angeles angelica angelina angelo anita anthony antonella antonia antonio ariana ariel armando arturo astrid augusto aurora axel barbara beatriz belen benjamin bernarda bernardo bertha bianca blanca bolivar boris brayan brenda bruno bryan byron camila camilo carla carlos carlota carmen carolina caro catalina cecilia celeste celia cesar christian christopher cinthya clara claudia claudio clemencia consuelo constanza cristian cristina cristobal cynthia dafne daisy damian daniel daniela danilo danna dario david dayana debora delia denis denise dennis diana dayanna diego dolores domenica domingo dora doris eddy edgar edison eduardo edwin efrain elena eli elian eliana elias elisa elizabeth elsa elvira emanuel emilia emiliano emilio emily emma enrique erick erika ernesto esperanza estefania estefany esteban estela ester esther estuardo eugenia eugenio eva evelin evelyn ezequiel fabian fabiana fabiola fabricio fanny fatima federico felipe felix fer fernanda fernando fidel flor francesca francisco franco franklin freddy frida gabriel gabriela gabi gaby galo genesis geovanna geovanny gerardo german gilda gina giovanna giovanni gisela gissela gladys gloria gonzalo graciela gregorio grace guadalupe guido guillermo gustavo hannah hector helen helena henry hernan hilda homero hugo humberto ian ignacio ines ingrid irene iris irma isaac isabel isabela isabella isaias ismael israel ivan ivanna ivonne jacqueline jaime jair jairo janeth javier jazmin jeferson jefferson jenniffer jennifer jenny jeremy jessica jessy jesus jhon jhonny jimena jimmy joan joaquin joel johana johanna john johnny jonathan jorge jose joselyn josue joyce juan juana juanita judith julia julian juliana julieta julio justin karen karina karla karol katherine kathy katy keila kelly kerly kevin kleber lady laura leandro leidy leo leon leonardo leonel leonor leopoldo leslie leticia lia lidia ligia liliana lilian lina linda lisbeth lisseth lizbeth lola lorena lorenzo lourdes lucas lucia luciana luciano lucy luis luisa lupe luz mabel magaly maite manuel manuela marcela marcelo marcia marco marcos margarita maria mariana marianela mariano maribel maricela marina mario marisol marjorie marlene marta martha martin martina mary mateo matias mauricio maximiliano mayra melanie melany melisa melissa mercedes mia micaela michael michelle miguel milagros milena mireya miriam mirian moises monica monserrath nancy naomi narcisa natalia nataly nathaly nayeli nelly nelson nestor nicolas nicole noe noelia noemi nora norma octavio olga oliver olivia omar orlando oscar pablo pamela paola patricia patricio paul paula paulina pedro pepe pilar priscila rafael rafaela ramiro ramon raquel raul rebeca renata renato rene ricardo richard rita robert roberto rocio rodolfo rodrigo roger rolando romina ronald ronny rosa rosario roxana ruben ruth salome salomon samantha samuel sandra santiago sara sarah saul sebastian selena sergio sheyla shirley silvana silvia simon sofia sol soledad sonia stalin stefania stefany stephanie steven susana tamara tania tatiana teodoro teresa thalia thiago tomas valentin valentina valeria vanessa veronica vicente victor victoria viviana vladimir walter washington wendy wilmer wilson william xavier ximena yadira yajaira yamile yesenia yolanda yuliana zoila zoe`
    .split(/\s+/),
);

/** Palabras que dicen "esto es un negocio", sin tildes. */
const NEGOCIO =
  /\b(academia|accesorios|agencia|almacen|art|asociacion|bar|barber\w*|beauty|boutique|bodega|cafe\w*|cafeteria|catering|centro|clinica|club|colegio|comercial|compania|constructora|consultor\w*|consultorio|corp|corporacion|delivery|dental|design|diseno|distribuidora|ecuador|empresa|escuela|estetica|estudio|express|farmacia|ferreteria|fitness|floristeria|foods?|fundacion|gourmet|group|grupo|gym|home|hostal|hotel|importadora|inmobiliaria|joyeria|laboratorio|lavanderia|libreria|ltda|market\w*|media|medica|minimarket|moda|motors|nails?|negocios?|office|oficial|oficina|optica|panaderia|papeleria|pasteleria|peluqueria|pet|pets|pizz\w*|productora|publicidad|repuestos|restaurante?|sa|salon|servicios?|shop|sas|soluciones|spa|sport\w*|store|studio|taller|tech|tienda|tours|travel|turismo|ventas|veterinaria|viajes)\b/;

const TITULOS = /^(dr|dra|lic|licda|ing|arq|abg|econ|psic|sr|sra|srta|don|dona|mr|mrs|ms|msc|phd)$/;

function sinTildes(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** "MARÍA" y "maría" → "María". Solo para nombres ya reconocidos. */
function comoNombre(palabra: string): string {
  return palabra.charAt(0).toLocaleUpperCase("es") + palabra.slice(1).toLocaleLowerCase("es");
}

export function nombreDePila(bruto: string | null | undefined): NombreDePila {
  // Un @, un guion bajo o un número pertenecen a un usuario o a un teléfono.
  const texto = (bruto ?? "").trim();
  if (texto === "" || /[@_\d]|www|\.(com|ec|net)\b/i.test(texto)) return { nombre: null, certeza: "no" };

  const palabras = texto
    .replace(/[^\p{L}\p{M}'’\s-]+/gu, " ")
    .split(/\s+/)
    .filter((p) => /\p{L}/u.test(p));
  while (palabras.length > 1 && TITULOS.test(sinTildes(palabras[0]!))) palabras.shift();
  const primera = palabras[0];
  if (!primera) return { nombre: null, certeza: "no" };

  const conocida = NOMBRES.has(sinTildes(primera));
  const negocio = NEGOCIO.test(sinTildes(palabras.join(" "))) || /&|\+/.test(texto);
  if (conocida) return { nombre: comoNombre(primera), certeza: negocio ? "dudoso" : "persona" };
  return negocio ? { nombre: null, certeza: "no" } : { nombre: primera, certeza: "dudoso" };
}
