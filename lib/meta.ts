/** Meta descripción propia de cada página fija (para buscadores y al compartir). */
const D = {
  es: {
    buscar: "Busca cualquier disco, single o artista y puntúalo canción a canción en Rela Music.",
    amigos: "Encuentra a gente con tu mismo oído, sigue a tus amigos y mira qué están escuchando.",
    pro: "Rela Pro y Artist Pro: insignia, sin anuncios, acceso anticipado y perfil de artista verificado. Rela sigue siendo gratis.",
    entrar: "Entra o crea tu cuenta en Rela Music con Google o con un enlace a tu email, sin contraseñas.",
    quiz: "Clasificación de AUX Battle, el quiz musical de Rela: adivina canciones y sube en el ranking.",
    apuestas: "Apuesta XP a qué discos y artistas van a petarlo. Solo puntos, nunca dinero real.",
    oidos: "Los mejores oídos de Rela: quién descubre a los artistas antes de que despeguen.",
    pasaporte: "Tu pasaporte de conciertos: guarda los directos a los que has ido y colecciona sellos.",
    clubes: "Clubes de Rela: comunidades para comentar discos y géneros con gente que escucha lo mismo.",
    gemelos: "Descubre a tus gemelos musicales: la gente que puntúa los discos igual que tú.",
  },
  en: {
    buscar: "Search any record, single or artist and rate it track by track on Rela Music.",
    amigos: "Find people with your ear, follow your friends and see what they're listening to.",
    pro: "Rela Pro and Artist Pro: a badge, no ads, early access and a verified artist profile. Rela stays free.",
    entrar: "Sign in or create your Rela Music account with Google or an email link, no passwords.",
    quiz: "AUX Battle leaderboard, Rela's music quiz: guess songs and climb the ranking.",
    apuestas: "Bet XP on which records and artists will blow up. Points only, never real money.",
    oidos: "Rela's best ears: who finds artists before they take off.",
    pasaporte: "Your concert passport: log the gigs you've been to and collect stamps.",
    clubes: "Rela clubs: communities to talk about records and genres with people who listen to the same.",
    gemelos: "Find your music twins: people who rate records the way you do.",
  },
} as const;
export type MetaPage = keyof typeof D.es;
export const metaDesc = (lang: string, page: MetaPage) => (lang === "es" ? D.es : D.en)[page];
