import { Link } from "react-router-dom";
import Brand from "@/shared/ui/Brand";
import { cinemaFilms } from "@/entities/event/model/cinema";
import { useSession } from "@/store/react";
import ThemeToggle from "@/features/theme-toggle/ui/ThemeToggle";
import "@/shared/styles/system-ui.css";

export default function Footer() {
  const { data: user } = useSession();
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <Brand />
        <nav aria-label="Լրացուցիչ նավիգացիա">
          <Link to="/#all-events">Աֆիշա</Link>
          <Link to="/tickets">Իմ տոմսերը</Link>
          <Link to="/market">Վերավաճառք</Link>
          <Link to="/organizer">Կազմակերպիչներին</Link>
        </nav>
      </div>
      <div className="footer-meta">
        <span>© {new Date().getFullYear()} TicketChain</span>
        <div className="footer-utility">
          {!user && <ThemeToggle />}
          <PhotoCredits />
        </div>
      </div>
    </footer>
  );
}

export function PhotoCredits() {
  return (
    <details className="photo-credits">
      <summary>Լուսանկարներ</summary>
      <div>
        <p>Աֆիշայում օգտագործված են TicketChain-ի նկարազարդումներ (այդ թվում՝ Dune: Part Three, Swan Lake և Hans Zimmer Live) և այստեղ նշված լուսանկարները։ Միջոցառումների օրինակային ամսաթվերը ցուցադրվում են դեմոյի համար։</p>
        {cinemaFilms.map((film) => (
          <a href={film.source} key={film.id} target="_blank" rel="noreferrer">
            {film.title} · Ֆիլմի պաշտոնական էջը
          </a>
        ))}
        <a
          href="https://commons.wikimedia.org/wiki/File:Cosplay_of_Doctor_Doom_at_GalaxyCon_Richmond_2020_(49667269166).jpg"
          target="_blank"
          rel="noreferrer"
        >
          Doctor Doom · Super Festivals · CC BY 2.0 · կադրավորված լուսանկար
        </a>
        <a
          href="https://commons.wikimedia.org/wiki/File:Great_Amber_Concert_Hall,_Liep%C4%81ja_Symphony_Orchestra,_Matthias_Manasi.jpg"
          target="_blank"
          rel="noreferrer"
        >
          Great Amber Concert Hall · SintaBerzins · CC0
        </a>
        <a
          href="https://commons.wikimedia.org/wiki/File:Live_rock_concert_featuring_musicians_playing_electric_guitars_on_stage_at_night_with_vibrant_lights_and_an_enthusiastic_crowd_present.jpg"
          target="_blank"
          rel="noreferrer"
        >
          Ռոք համերգ · Shixart1985 · CC BY 2.0
        </a>
        <a
          href="https://commons.wikimedia.org/wiki/File:American_Jazz_Music_concert_featuring_the_Ari_Roland_Jazz_Quartet.jpg"
          target="_blank"
          rel="noreferrer"
        >
          Ari Roland Jazz Quartet · Հանրային սեփականություն
        </a>
        <a
          href="https://commons.wikimedia.org/wiki/File:Orchestra_Hall_Interior.jpg"
          target="_blank"
          rel="noreferrer"
        >
          Orchestra Hall Interior · Beast 0110 · CC BY-SA 3.0
        </a>
        <a
          href="https://commons.wikimedia.org/wiki/File:20240107_Night_view_of_Hongkou_Football_Stadium.jpg"
          target="_blank"
          rel="noreferrer"
        >
          Hongkou Football Stadium · Windmemories · CC BY-SA 4.0
        </a>
        <a href="/licenses/react-bits.txt" target="_blank" rel="noreferrer">
          React Bits · Magic Rings լիցենզիա
        </a>
        <p>
          Լիցենզիաներ՝{" "}
          <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>,{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/">
            CC BY-SA 3.0
          </a>
          ,{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/">
            CC BY-SA 4.0
          </a>
          ։ Ցուցադրման համար նկարները կադրավորված են։
        </p>
      </div>
    </details>
  );
}
