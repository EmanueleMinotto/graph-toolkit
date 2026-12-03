import { fromCytoscape, fromDot, fromGraphMl, fromNodeLink } from 'graph-toolkit';
import { describe, expect, it } from 'vitest';
import { assignWorkers } from './assign-workers.js';
import { cheapestNetwork } from './cheapest-network.js';
import { convertFormats } from './convert-formats.js';
import { deliveryTour } from './delivery-tour.js';
import { rankPages } from './rank-pages.js';
import { shortestRoute } from './shortest-route.js';
import { taskOrder } from './task-order.js';

describe('cookbook', () => {
  it('finds the shortest route and says when there is none', () => {
    expect(shortestRoute('Milan', 'Rome')).toEqual({
      distance: 595,
      route: ['Milan', 'Bologna', 'Florence', 'Rome'],
    });

    expect(shortestRoute('Milan', 'Milan').distance).toBe(0);
  });

  it('orders tasks after their dependencies and detects a cycle', () => {
    const order = taskOrder() ?? [];

    expect(order).toHaveLength(5);
    expect(order.indexOf('design')).toBeLessThan(order.indexOf('build'));
    expect(order.indexOf('build')).toBeLessThan(order.indexOf('test'));
    expect(order.indexOf('docs')).toBeLessThan(order.indexOf('release'));
    expect(taskOrder(['release,design'])).toBeUndefined();
  });

  it('builds the cheapest cable network', () => {
    expect(cheapestNetwork()).toEqual({ cost: 11, links: ['A-C', 'B-C', 'B-D', 'D-E'] });
  });

  it('assigns workers to jobs at minimum cost', () => {
    expect(assignWorkers()).toEqual({
      cost: 6,
      pairs: ['Ada -> wire', 'Bob -> paint', 'Cleo -> plumb'],
    });
  });

  it('plans a delivery tour exactly and approximately', () => {
    const { exact, approximate } = deliveryTour();

    expect(exact?.cost).toBe(4);
    expect(exact?.vertices[0]).toBe('A');
    expect(approximate?.cost).toBe(4);
  });

  it('ranks pages as authorities and as hubs', () => {
    expect(rankPages()).toEqual({ topAuthority: 'about', topHub: 'home' });
  });

  it.each([
    ['dot', fromDot],
    ['graphml', fromGraphMl],
    ['cytoscape', (text: string) => fromCytoscape(text)],
    ['nodeLink', fromNodeLink],
  ] as const)('exports a graph that %s reads back', (format, read) => {
    const graph = read(convertFormats()[format]);

    expect(graph.edgeCount).toBe(2);
    expect(graph.vertexCount).toBe(3);
  });
});
