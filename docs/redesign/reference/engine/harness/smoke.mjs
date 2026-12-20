import { computeTreeLayout } from "./src/tree-layout.ts";
const people = [1,2,3].map((id) => ({ id, name: "P" + id, gender: id === 1 ? "male" : "female", birth_date: null, is_living: true }));
const rels = [
  { id: 1, type: "spouse", person_a: 1, person_b: 2, start_date: null, end_date: null, is_biological: true },
  { id: 2, type: "parent_child", person_a: 1, person_b: 3, start_date: null, end_date: null, is_biological: true },
  { id: 3, type: "parent_child", person_a: 2, person_b: 3, start_date: null, end_date: null, is_biological: true },
];
const L = computeTreeLayout(people, rels);
console.log(JSON.stringify({ nodes: L.nodes.map(n => [n.id, n.x, n.y]), families: L.families, w: L.width, h: L.height }, null, 1));
