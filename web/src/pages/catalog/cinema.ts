export interface CinemaFilm {
  id: string;
  title: string;
  year: number;
  genre: string;
  director: string;
  poster: string;
  description: string;
  source: string;
}

export const cinemaFilms: CinemaFilm[] = [
  {
    id: "dune-part-two",
    title: "Dune: Part Two",
    year: 2024,
    genre: "Ֆանտաստիկա · Արկածային",
    director: "Denis Villeneuve",
    poster: "/images/cinema/dune-poster.jpg",
    description:
      "Փոլ Ատրեյդեսի ճանապարհը շարունակվում է Արրակիսի ավազների մեջ՝ Չանիի և ֆրեմենների կողքին։",
    source: "https://www.warnerbros.com/movies/dune-part-two",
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
    id: "the-batman",
    title: "The Batman",
    year: 2022,
    genre: "Դետեկտիվ · Էքշն",
    director: "Matt Reeves",
    poster: "/images/cinema/batman-poster.jpg",
    description:
      "Գոթեմի մութ փողոցներում Բեթմենը հետևում է առեղծվածային հանցագործի թողած հուշումներին։",
    source: "https://www.warnerbros.com/movies/the-batman",
  },
];
