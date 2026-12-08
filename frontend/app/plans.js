'use client';

const number = new Intl.NumberFormat('en-US');

export const homes = [
  { id: 'A', type: '3 Bed Corner', area: 1850, beds: 3, baths: 3, balconies: 2, available: true },
  { id: 'B', type: '2 Bed Signature', area: 1420, beds: 2, baths: 2, balconies: 1, available: true },
  { id: 'C', type: '2 Bed Garden', area: 1510, beds: 2, baths: 2, balconies: 1, available: false },
  { id: 'D', type: '3 Bed Panorama', area: 2100, beds: 3, baths: 3, balconies: 2, available: true },
];

export function FloorPlan({ level, home, select }) {
  return (
    <div className="floor-drawing">
      {homes.map((item) => (
        <button key={item.id} className={'floor-unit unit-' + item.id} aria-pressed={home.id === item.id}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') select(item); }}
          onFocus={() => select(item)} onClick={() => select(item)}>
          <span className="unit-outline" aria-hidden="true" />
          <strong>{String(level).padStart(2, '0')}{item.id}</strong>
          <span>{item.type}</span>
          <small><i className={'availability-dot' + (item.available ? '' : ' reserved')} /> {item.available ? 'Available' : 'Reserved'}</small>
        </button>
      ))}
      <div className="floor-core"><span>Lift</span><span>Lobby</span><span>Stairs</span></div>
    </div>
  );
}

export function HomeDetails({ home, unit }) {
  return (
    <>
      <span className="eyebrow">Residence {unit}</span>
      <h2>{home.type}</h2>
      <p className="availability"><i className={'availability-dot' + (home.available ? '' : ' reserved')} /> {home.available ? 'Available' : 'Reserved'}</p>
      <dl className="metrics">
        <div><dt>Interior area</dt><dd>{number.format(home.area)} <small>sq ft</small></dd></div>
        <div><dt>Bedrooms</dt><dd>{home.beds}</dd></div>
        <div><dt>Bathrooms</dt><dd>{home.baths}</dd></div>
        <div><dt>Balconies</dt><dd>{home.balconies}</dd></div>
      </dl>
    </>
  );
}

const sharedRooms = [
  ['Living / Dining', 'living', '1 / 1 / 6 / 8'],
  ['Kitchen', 'kitchen', '1 / 8 / 4 / 13'],
  ['Entry', 'entry', '4 / 8 / 5 / 13'],
  ['Hall', 'hall', '5 / 8 / 6 / 13'],
  ['Balcony 01', 'balcony', '6 / 1 / 7 / 8'],
];

const layouts = {
  2: [
    ...sharedRooms,
    ['Bathroom', 'bath', '6 / 8 / 8 / 10'],
    ['Ensuite', 'bath', '6 / 10 / 8 / 13'],
    ['Bedroom 02', 'bed', '7 / 1 / 11 / 7'],
    ['Primary suite', 'bed', '8 / 7 / 11 / 13'],
    ['Wardrobe', 'wardrobe', '7 / 7 / 8 / 8'],
  ],
  3: [
    ...sharedRooms,
    ['Bath 02', 'bath', '6 / 8 / 8 / 10'],
    ['Ensuite', 'bath', '6 / 10 / 8 / 13'],
    ['Bedroom 02', 'bed', '7 / 1 / 11 / 5'],
    ['Bath 03', 'bath', '7 / 5 / 8 / 8'],
    ['Bedroom 03', 'bed', '8 / 5 / 11 / 9'],
    ['Primary suite', 'bed', '8 / 9 / 11 / 13'],
    ['Balcony 02', 'balcony', '11 / 9 / 12 / 13'],
  ],
};

export function ApartmentPlan({ home }) {
  return (
    <div className={'apartment-drawing rooms-' + home.beds} aria-label="Apartment floor plan">
      {layouts[home.beds].map(([label, type, gridArea]) => (
        <div key={label} className={'room room-' + type} style={{ gridArea }}>
          <span>{label}</span>
          <i className="fixture" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
