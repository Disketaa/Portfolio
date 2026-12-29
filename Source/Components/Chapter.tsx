import Bezdna from './Bezdna.tsx';
import { UnorthodoxCase, UnorthodoxLogo } from './Unorthodox/Case.tsx';
import { casePalette } from './Unorthodox/Palette.ts';
import { HeadingText } from './HeadingText.tsx';
import { SectionDivider } from './SectionDivider.tsx';
import type { Project } from '../Content/Portfolio.ts';
import { caseStudies } from '../Content/CaseStudies.ts';
import { CaseBlockView, CaseSections } from './CaseBlocks.tsx';
export function Chapter({ project }: { project: Project }) {
  const isUnorthodox = project.id === 'unorthodox';
  const sections = caseStudies.find((study) => study.slug === project.id)?.sections;
  if (project.id === 'bezdna') return <Bezdna project={project} />;
  return (
    <section
      className={['chapter', project.variant, isUnorthodox && 'uq-static uq-light chapter-paper']
        .filter(Boolean)
        .join(' ')}
      id={project.id}
      style={isUnorthodox ? casePalette : undefined}
    >
      <span className="serial mono">DK / РАЗДЕЛ {project.number}</span>
      <SectionDivider label={project.category} />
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
      {project.blocks.map((block, index) => (
        <CaseBlockView key={block.kind + String(index)} block={block} />
      ))}
      {sections && <CaseSections sections={sections} />}
      {isUnorthodox && <UnorthodoxCase />}
    </section>
  );
}
