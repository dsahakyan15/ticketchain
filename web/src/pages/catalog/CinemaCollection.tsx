import { useState } from "react";
import { Dialog } from "@/components/ui";
import { cinemaFilms, type CinemaFilm } from "./cinema";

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
                alt={`${film.title} — պաշտոնական աֆիշա`}
                width="400"
                height="600"
                loading="lazy"
                decoding="async"
              />
              <span className="cinema-film-open" aria-hidden="true">
                ↗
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
              alt={`${selected.title} — պաշտոնական աֆիշա`}
              width="400"
              height="600"
            />
            <div>
              <p className="muted">
                {selected.year} · {selected.genre}
              </p>
              <p>{selected.description}</p>
              <p className="muted">Ռեժիսոր՝ {selected.director}</p>
              <a
                className="ui-button ui-button--primary"
                href={selected.source}
                target="_blank"
                rel="noreferrer"
              >
                Ֆիլմի պաշտոնական էջը ↗
              </a>
              <small>{selected.credit}</small>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
