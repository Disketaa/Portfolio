import { ApricotCase } from './Apricot/Case.tsx';
import Bezdna from './Bezdna.tsx';
import { UnorthodoxCase, UnorthodoxLogo } from './Unorthodox/Case.tsx';
import { casePalette } from './Unorthodox/Palette.ts';
import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import type { Project } from '../Content/Portfolio.ts';
import { caseStudies } from '../Content/CaseStudies.ts';
import { unorthodox } from '../Content/Unorthodox.ts';
import { PixelTagList } from './PixelTags.tsx';
import { CaseBlockView, CaseSections } from './CaseBlocks.tsx';
export function Chapter({ project }: { project: Project }) {
  const isUnorthodox = project.id === 'unorthodox';
  const isApricot = project.id === 'apricot';
  const sections = caseStudies.find((study) => study.slug === project.id)?.sections;
  if (project.id === 'bezdna') return <Bezdna project={project} />;
  return (
    <section
      className={[
        'chapter',
        project.variant,
        isUnorthodox && 'uq-static uq-light chapter-paper',
        isApricot && 'chapter-paper bz ap-case ap-timeline',
      ]
        .filter(Boolean)
        .join(' ')}
      id={project.id}
      style={isUnorthodox ? casePalette : undefined}
    >
      <span className="serial mono">DK / РАЗДЕЛ {project.number}</span>
      <SectionDivider label={project.category} />
      {isApricot ? (
        <ApricotCase />
      ) : (
        <>
          <h2 className="name pixel-text">
            {isUnorthodox ? (
              <>
                {project.title.slice(0, 2)}
                <UnorthodoxLogo />
                {project.title.slice(3)}
              </>
            ) : (
              <HeadingText>{project.title}</HeadingText>
            )}
          </h2>
          {isUnorthodox && (
            <PixelTagList items={unorthodox.stack} className="uq-stack" tone="yellow" />
          )}
          {project.blocks.map((block, index) => (
            <CaseBlockView key={block.kind + String(index)} block={block} />
          ))}
          {sections && <CaseSections sections={sections} />}
          {isUnorthodox && <UnorthodoxCase />}
        </>
      )}
    </section>
  );
}
