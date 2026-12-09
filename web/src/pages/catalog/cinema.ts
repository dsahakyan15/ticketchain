export interface CinemaFilm {
  id: string;
  title: string;
  year: number;
  genre: string;
  director: string;
  poster: string;
  coverSubject?: string;
  description: string;
  source: string;
  trailer?: string;
}

export const cinemaFilms: CinemaFilm[] = [
  {
    id: "dune-part-three",
    title: "Dune: Part Three",
    year: 2026,
    genre: "Ֆանտաստիկա · Արկածային",
    director: "Denis Villeneuve",
    poster: "/images/cinema/dune-three-poster.jpg",
    description:
      "Դենիս Վիլնյովի եռագրության եզրափակիչ մասը՝ Փոլ Ատրեյդեսի ընտրությունների հետևանքների մասին։",
    source: "https://www.dunemovie.com/",
    trailer: "https://www.youtube.com/watch?v=uJqaGLmZpGo",
  },
  {
    id: "interstellar",
    title: "Interstellar",
    year: 2014,
    genre: "Ֆանտաստիկա · Դրամա",
    director: "Christopher Nolan",
    poster: "/images/cinema/interstellar-poster.jpg",
    description:
      "Կուպերն ու հետազոտողների խումբը հեռանում են Երկրից՝ մարդկության համար նոր տուն գտնելու հույսով։",
    source: "https://www.paramount.com/movies/interstellar",
  },
  {
    id: "oppenheimer",
    title: "Oppenheimer",
    year: 2023,
    genre: "Դրամա · Պատմական",
    director: "Christopher Nolan",
    poster: "/images/cinema/oppenheimer-poster.jpg",
    description:
      "Ռոբերտ Օպենհայմերի պատմությունը՝ գիտական հայտնագործությունների և դրանց հետևանքների սահմանագծում։",
    source: "https://www.universalpicturesathome.com/movies/oppenheimer",
  },
  {
    id: "avengers-doomsday",
    title: "Avengers: Doomsday",
    year: 2026,
    genre: "Ֆանտաստիկա · Էքշն",
    director: "Anthony Russo, Joe Russo",
    poster: "/images/cinema/doom-poster.jpg",
    coverSubject: "Doctor Doom — կոսփլեյ լուսանկար",
    description:
      "Տարբեր տիեզերքների հերոսները միավորվում են, երբ Doctor Doom-ը վտանգի տակ է դնում նրանց աշխարհները։",
    source: "https://movies.disney.com/avengers-doomsday",
  },
];
