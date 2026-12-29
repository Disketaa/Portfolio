import { useId, useLayoutEffect, useRef } from 'react';
import { bezdna } from '../Content/Bezdna.ts';
import play from '../Assets/Icons/Play.svg';

type Point = [number, number];
type Box = { x: number; y: number; w: number; h: number };

// Use the rendered card edges so the paths follow wrapping text and font changes.
function measure(element: Element, bounds: DOMRect): Box {
  const { left, top, width: w, height: h } = element.getBoundingClientRect();
  return { x: left - bounds.left + w / 2, y: top - bounds.top + h / 2, w, h };
}

function connect(from: Box, to: Box, vertical: boolean, start = 0, end = 0) {
  const point = (forward: number, across: number): Point =>
    vertical ? [across, forward] : [forward, across];
  const a = vertical ? from.y + from.h / 2 : from.x + from.w / 2;
  const b = vertical ? to.y - to.h / 2 : to.x - to.w / 2;
  const u = (vertical ? from.x : from.y) + start;
  const v = (vertical ? to.x : to.y) + end;
  const mid = (a + b) / 2;
  return [
    'M',
    ...point(a + 4, u),
    'C',
    ...point(mid, u),
    ...point(mid, v),
    ...point(b - 12, v),
    'L',
    ...point(b - 4, v),
  ].join(' ');
}

function draw(svg: SVGSVGElement, graph: HTMLElement) {
  const bounds = graph.getBoundingClientRect();
  const box = (name: string) => {
    const node = graph.querySelector('[data-step="' + name + '"]');
    return node && measure(node, bounds);
  };
  const seed = box('seed');
  const filter = box('filter');
  const queue = box('queue');
  const feedback = box('feedback');
  if (!seed || !filter || !queue || !feedback) return;
  const vertical = queue.y > filter.y + filter.h / 2;
  const routes = Array.from(graph.querySelectorAll('[data-step="route"]'), (node) =>
    measure(node, bounds),
  );
  const offset = (index: number) => (index - (routes.length - 1) / 2) * (vertical ? 24 : 32);
  const paths = [
    ...routes.map((route, i) => connect(seed, route, vertical, offset(i))),
    ...routes.map((route, i) => connect(route, filter, vertical, 0, offset(i))),
    connect(filter, queue, vertical),
  ];
  const right = feedback.x + feedback.w / 2 + 5;
  const left = feedback.x - feedback.w / 2 - 5;
  if (vertical) {
    const x = bounds.width - 6;
    paths.push(
      connect(queue, feedback, true),
      [
        'M',
        right,
        feedback.y,
        'H',
        x - 12,
        'q',
        12,
        0,
        12,
        -12,
        'V',
        filter.y + 12,
        'q',
        0,
        -12,
        -12,
        -12,
        'H',
        filter.x + filter.w / 2 + 4,
      ].join(' '),
    );
  } else {
    paths.push(
      [
        'M',
        queue.x,
        queue.y + queue.h / 2 + 4,
        'V',
        feedback.y - 16,
        'q',
        0,
        16,
        -16,
        16,
        'H',
        right,
      ].join(' '),
      [
        'M',
        left,
        feedback.y,
        'H',
        filter.x + 16,
        'q',
        -16,
        0,
        -16,
        -16,
        'V',
        filter.y + filter.h / 2 + 4,
      ].join(' '),
    );
  }
  svg.querySelectorAll('g').forEach((group, i) => {
    for (const path of group.children) path.setAttribute('d', paths[i] ?? '');
  });
}

const phases = [...bezdna.directions.map(() => 0), ...bezdna.directions.map(() => 1), 2, 3, 4];

export function DiveArrows() {
  const id = useId();
  const maskId = id + '-play';
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current;
    const graph = svg?.parentElement;
    if (!svg || !graph) return;
    const observer = new ResizeObserver(() => {
      draw(svg, graph);
    });
    observer.observe(graph);
    graph.querySelectorAll('[data-step]').forEach((node) => {
      observer.observe(node);
    });
    return () => {
      observer.disconnect();
    };
  }, []);
  return (
    <svg ref={ref} className="bz-arrows" aria-hidden="true">
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="14" height="14">
          <image href={play} width="14" height="14" />
        </mask>
        <marker
          id={id}
          markerWidth="14"
          markerHeight="14"
          refX="12"
          refY="7"
          orient="auto"
          markerUnits="userSpaceOnUse"
        >
          <rect
            width="14"
            height="14"
            fill="currentColor"
            stroke="none"
            mask={'url(#' + maskId + ')'}
          />
        </marker>
      </defs>
      {phases.map((phase, i) => (
        <g key={i} data-phase={phase}>
          <path markerEnd={'url(#' + id + ')'} />
          <path pathLength="100" />
        </g>
      ))}
    </svg>
  );
}
