// The seeded list for the details rows and the hand-off screenshots (AC10): a book with a cover,
// one whose details have no coverId, and one without details. Cover ids match the SVGs next to this file.
export const DUNE = { key: '/works/OL893414W', authors: ['Frank Herbert'], year: 1965, coverId: 11481354 };

export const seededBooks = [
  { id: 'dune', title: 'Dune', read: false, rating: 4, details: DUNE },
  { id: 'dispossessed', title: 'The Dispossessed', read: true, rating: 5, details: { key: '/works/OL59800W', authors: ['Ursula K. Le Guin'], year: 1974 } },
  { id: 'gilead', title: 'Gilead', read: false },
];
