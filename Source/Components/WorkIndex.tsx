import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import { Projects } from '../Content/Portfolio.ts';
import { getIconMaskStyle } from './IconAssets.ts';
import { hoverBlurEvents } from './HoverMotion.ts';
import { PixelTagList, PixelTagIcon } from './PixelTags.tsx';
import apricotLogo from '../Assets/Apricot/Logo.png';
import bezdnaLogo from '../Assets/Bezdna/Logo.png';
import unorthodoxLogo from '../Assets/Unorthodox/AppIcon.svg';

const appLogos: Partial<Record<string, string>> = {
  Apricot: apricotLogo,
  Bezdna: bezdnaLogo,
  Unorthodox: unorthodoxLogo,
};

const tagIcons: Partial<Record<string, string>> = {
  Automation: 'Gear',
  'Party Game': 'Gamepad',
};

export function WorkIndex() {
  return (
    <section className="index section-start" id="work" aria-label="Работы">
      <SectionDivider label="Личные проекты" />
      {Projects.map((entry) => {
        const fullDate = entry.overview.createdAt.split('-').reverse().join('.');
        const appLogo = appLogos[entry.overview.icon];
        return (
          <a
            className="motion-color"
            key={entry.id}
            data-project={entry.id}
            href={'#' + entry.id}
            {...hoverBlurEvents}
          >
            {appLogo ? (
              <img
                className="index-icon"
                src={appLogo}
                alt=""
                width="56"
                height="56"
                decoding="async"
              />
            ) : (
              <span
                aria-hidden="true"
                className="index-icon pixel-icon"
                style={getIconMaskStyle(entry.overview.icon)}
              />
            )}
            <span className="index-copy" data-hover-blur>
              <span className="index-title pixel-text">
                <HeadingText>{entry.title}</HeadingText>
              </span>
              <span className="index-description motion-color">{entry.overview.description}</span>
            </span>
            <span className="index-meta mono motion-color" data-hover-blur>
              <PixelTagList
                className="index-tags"
                items={entry.overview.tags.map((label) => ({
                  label,
                  icon: tagIcons[label] ?? label,
                }))}
              />
              <time dateTime={entry.overview.createdAt} aria-label={fullDate}>
                <PixelTagIcon icon="Clock" />
                <span className="index-date-full" aria-hidden="true">
                  {fullDate}
                </span>
                <span className="index-date-year" aria-hidden="true">
                  {entry.overview.createdAt.slice(0, 4)}
                </span>
              </time>
            </span>
            <span
              className="index-arrow pixel-icon"
              aria-hidden="true"
              style={getIconMaskStyle('LinkArrow')}
            />
          </a>
        );
      })}
      <div className="index-commercial">
        <SectionDivider label="Коммерческие проекты" />
        <div className="index-commercial-row">
          <div>
            <h3>ФосАгро-Сервис</h3>
            <p>UX/UI · промышленные интерфейсы в MasterSCADA 4D</p>
          </div>
          <div className="index-commercial-links">
            <time>2023–2024</time>
            <a
              href="https://www.behance.net/gallery/230099207/fosagro-MasterSCADA-4D"
              target="_blank"
              rel="noopener noreferrer"
            >
              Кейс{' '}
              <span
                aria-hidden="true"
                className="pixel-icon"
                style={getIconMaskStyle('LinkArrow')}
              />
            </a>
          </div>
        </div>
        <div className="index-commercial-row">
          <div>
            <h3>PrimeHill</h3>
            <p>Проектный веб-дизайн · адаптивные прототипы, компоненты и иконки</p>
          </div>
          <div className="index-commercial-links">
            <time>2025</time>
            <a
              href="https://www.behance.net/gallery/230098823/Prime-Hill-Website"
              target="_blank"
              rel="noopener noreferrer"
            >
              PrimeHill{' '}
              <span
                aria-hidden="true"
                className="pixel-icon"
                style={getIconMaskStyle('LinkArrow')}
              />
            </a>
            <a
              href="https://www.behance.net/gallery/230098605/ruteh-Landing"
              target="_blank"
              rel="noopener noreferrer"
            >
              RuTech{' '}
              <span
                aria-hidden="true"
                className="pixel-icon"
                style={getIconMaskStyle('LinkArrow')}
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
