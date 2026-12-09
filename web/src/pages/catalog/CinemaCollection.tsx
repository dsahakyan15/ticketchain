import { useState } from "react";
import { Dialog } from "@/shared/ui";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cinemaFilms, type CinemaFilm } from "@/entities/event/model/cinema";

export default function CinemaCollection() {
  const [selected, setSelected] = useState<CinemaFilm>();
  return (
    <section
      className="cinema-collection"
      id="cinema"
      aria-labelledby="cinema-title"
    >
      <div className="r03-heading">
        <h2 id="cinema-title">Կինոյի ընտրանի</h2>
      </div>
      <div className="cinema-posters">
        {cinemaFilms.map((film) => (
          <button
            key={film.id}
            className="cinema-film"
            onClick={() => setSelected(film)}
            aria-label={`${film.title} · Ֆիլմի մասին`}
          >
            <span className="cinema-film-art">
              <img
                src={film.poster}
                alt={film.coverSubject ?? `${film.title} — նկարազարդում`}
                width="400"
                height="600"
                loading="lazy"
                decoding="async"
              />
              <span className="cinema-film-open" aria-hidden="true">
                <ArrowUpRight size={19} />
              </span>
            </span>
            <span className="cinema-film-heading">
              <strong>{film.title}</strong>
              <span>{film.year}</span>
            </span>
            <span className="cinema-film-genre">{film.genre}</span>
          </button>
        ))}
      </div>
      {selected && (
        <Dialog
          open
          onClose={() => setSelected(undefined)}
          title={selected.title}
          className="cinema-dialog"
        >
          <div className="cinema-dialog-content">
            <img
              src={selected.poster}
              alt={selected.coverSubject ?? `${selected.title} — նկարազարդում`}
              width="400"
              height="600"
            />
            <div>
              <p className="muted">
                {selected.year} · {selected.genre}
              </p>
              <p className="muted">Ռեժիսոր՝ {selected.director}</p>
              <p>{selected.description}</p>
              <div className="cinema-dialog-actions">
                <Link className="ui-button ui-button--primary" to={"/events/" + selected.id}>
                  Դիտել ցուցադրությունը <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
                <a
                  className="ui-button ui-button--secondary"
                  href={selected.trailer ?? selected.source}
                  target="_blank"
                  rel="noreferrer"
                >
                  {selected.trailer ? "Դիտել թրեյլերը" : "Ֆիլմի պաշտոնական էջը"}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
