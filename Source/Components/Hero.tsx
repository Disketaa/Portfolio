import { HeadingText } from './HeadingText.tsx';
import { Profile } from '../Content/Portfolio.ts';
import { Wordmark } from './Wordmark.tsx';
import { HeroPortrait } from './HeroPortrait.tsx';
import { HeroFloppy } from './HeroFloppy.tsx';
import { SectionBookend } from './SectionBookend.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import { FontToggle } from './FontToggle.tsx';
import { ContactChannels } from '../Content/Contact.ts';
import { getIconMaskStyle } from './IconAssets.ts';

const resume = ContactChannels.find((channel) => channel.id === 'resume');

export function Hero() {
  return (
    <section className="hero" data-timeline-label="Начало">
      <h1 aria-label={Profile.name}>
        <Wordmark />
      </h1>
      <div className="hero-introduction">
        <SectionBookend label="01 / Введение" />
        <div className="hero-study-grid">
          <h2 className="hero-study-title">
            <span className="hero-study-muted">Продуктовый</span> дизайнер
            <br />
            <span className="hero-study-muted">и</span> разработчик
            <HeadingText>.</HeadingText>
          </h2>
          <figure className="hero-study-art">
            <div className="hero-study-images">
              <HeroFloppy />
              <HeroPortrait />
            </div>
            <figcaption className="artnote">Я</figcaption>
          </figure>
          <div className="hero-study-copy">
            <p>Проектирую интерфейсы и довожу их до работающих продуктов.</p>
            <SectionDivider />
            <div className="hero-study-actions">
              <a
                className="hero-study-action hero-study-action-primary pixel-corner-mask-1 motion-color"
                href="#work"
              >
                <span className="pixel-icon" aria-hidden="true" style={getIconMaskStyle('Index')} />
                Работы
              </a>
              {resume && (
                <a
                  className="hero-study-action pixel-corner-mask-1 motion-color"
                  href={resume.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-analytics-contact="resume"
                >
                  Резюме
                  <span
                    className="pixel-icon"
                    aria-hidden="true"
                    style={getIconMaskStyle('LinkArrow')}
                  />
                </a>
              )}
              <a className="hero-study-action pixel-corner-mask-1 motion-color" href="#contact">
                <span
                  className="pixel-icon"
                  aria-hidden="true"
                  style={getIconMaskStyle('Contact')}
                />
                Написать
              </a>
              <FontToggle />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
