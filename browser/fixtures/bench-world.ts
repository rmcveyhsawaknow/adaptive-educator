// What is on the test bench, without three.js.
import { World } from '../../src/env/interaction/world'

export const createBenchWorld = () =>
  new World({
    stations: [
      { id: 'bench', name: 'workbench' },
      { id: 'panel', name: 'wall panel' },
    ],
    things: [
      {
        id: 'glasses',
        name: 'safety glasses',
        station: 'bench',
        about: 'They keep chips and sparks out of your eyes.',
        wearable: true,
      },
      {
        id: 'screwdriver',
        name: 'screwdriver',
        station: 'bench',
        about: 'A flat blade for slotted screws.',
        movable: true,
      },
      {
        id: 'tray',
        name: 'parts tray',
        station: 'bench',
        about: 'A place for tools you are not using.',
        holds: { action: 'place' },
      },
      {
        id: 'outlet',
        name: 'outlet',
        station: 'panel',
        about: 'A wall outlet. The cover screw is loose.',
        accepts: [{ with: 'screwdriver', action: 'use', label: 'Tighten the cover screw' }],
      },
      {
        id: 'supply',
        name: 'power supply',
        station: 'panel',
        about: 'It gives a safe, low voltage for tests.',
        controls: [
          { type: 'switch', property: 'power', on: false },
          {
            type: 'number',
            property: 'voltage',
            name: 'voltage',
            min: 0,
            max: 12,
            step: 1,
            value: 0,
            unit: 'V',
          },
        ],
      },
    ],
  })
