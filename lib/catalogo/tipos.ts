// Lo que la web sabe de la música, venga de donde venga. Ningún proveedor sale de `lib/catalogo`.
// Los `id` de disco y artista son SIEMPRE de Rela: con Deezer coinciden con los suyos (así se guardaron desde el
// principio) y con los demás salen de `catalog_links`. Los nombres de los campos son los que ya usaba la web.

export type ReleaseType = "album" | "single" | "ep" | "compile";

export type Artist = {
  id: number; name: string; picture_medium?: string; picture_big?: string; nb_album?: number;
  /** Fans en Deezer. Con otro proveedor va vacío: nunca se rellena con otra medida, porque no se pueden comparar. */
  nb_fan?: number;
  /** Personas que lo han escuchado en ListenBrainz (datos CC0). */
  oyentes?: number;
};

export type AlbumSummary = {
  id: number; title: string; cover_medium: string; cover_big: string; record_type: ReleaseType; release_date?: string; artist?: Artist;
};

/** `ext` es el identificador de la canción en su proveedor cuando no es un número (MusicBrainz). */
export type Track = { id: number; title: string; duration: number; track_position?: number; preview?: string; ext?: string };

export type Album = AlbumSummary & {
  release_date: string; artist: Artist; genres?: { data: { id: number; name: string }[] };
  /** La edición de la que salen las canciones, cuando el proveedor distingue disco y edición. */
  edicion?: string;
  nb_tracks: number; duration: number; label?: string; tracks: { data: Track[] }; link: string;
};

export type TopTrack = { id: number; title: string; preview?: string; artist: Artist; album: { id: number; title: string; cover_medium: string; cover_big: string } };

/** Encontrar el disco de una escucha de Spotify o Last.fm. */
export type Encontrado = { id: number; cover: string };

/**
 * Lo que tiene que saber hacer un catálogo. Con `estricto`, «no responde» es un error y no un «no existe».
 * Lo que un proveedor no tiene devuelve una lista vacía, y la pantalla enseña su estado vacío.
 */
export interface Proveedor {
  nombre: "deezer" | "musicbrainz";
  /** Qué da y qué no: la web pregunta aquí en vez de adivinar. */
  tiene: { audio: boolean; fans: boolean; relacionados: boolean; portadas: boolean };
  buscaDiscos(q: string, limite: number, estricto?: boolean): Promise<AlbumSummary[]>;
  buscaArtistas(q: string, limite: number): Promise<Artist[]>;
  disco(id: number | string, estricto?: boolean): Promise<Album | null>;
  artista(id: number | string, estricto?: boolean): Promise<Artist | null>;
  discosDe(artista: number | string): Promise<AlbumSummary[]>;
  relacionados(artista: number | string, limite: number): Promise<Artist[]>;
  destacadas(artista: number | string, limite: number): Promise<TopTrack[]>;
  rankingDiscos(limite: number, genero: number): Promise<AlbumSummary[]>;
  rankingArtistas(limite: number, genero: number): Promise<Artist[]>;
  /** Lo último de varios artistas con una sola petición, si el proveedor sabe. */
  novedadesDe?(artistas: number[], porArtista: number): Promise<AlbumSummary[]>;
  encuentraDisco(artista: string, disco: string, cancion?: string): Promise<Encontrado | null>;
  encuentraArtista(nombre: string): Promise<{ id: number; picture: string } | null>;
}

export type Clase = "disco" | "artista";
/** Traduce entre los números de Rela y los identificadores de un proveedor. */
export interface Registro {
  /** Da (y si hace falta crea) el número de Rela de cada identificador externo. */
  aRela(clase: Clase, externos: string[]): Promise<Map<string, number>>;
  aExternos(clase: Clase, ids: number[]): Promise<Map<number, string>>;
  aExterno(clase: Clase, id: number): Promise<{ externo: string; edicion: string | null } | null>;
}

/** El primer número de Rela que no viene de Deezer. Muy por encima de los suyos y dentro de lo que JavaScript cuenta bien. */
export const PRIMER_ID_PROPIO = 9_000_000_000_000;
