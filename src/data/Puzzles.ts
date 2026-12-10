export interface PuzzleState {
  fuseInstalled: boolean;
  generatorSequence: string[];
  generatorsSolved: boolean;
  securityCodeEntered: boolean;
  cctvInspected: boolean;
  labPowerRestored: boolean;
  labCodeEntered: boolean;
  relaysAligned: [boolean, boolean, boolean];
  chamberSolved: boolean;
}

export const INITIAL_PUZZLE_STATE: PuzzleState = {
  fuseInstalled: false,
  generatorSequence: [],
  generatorsSolved: false,
  securityCodeEntered: false,
  cctvInspected: false,
  labPowerRestored: false,
  labCodeEntered: false,
  relaysAligned: [false, false, false],
  chamberSolved: false,
};

export const GENERATOR_TARGET_ORDER = ['ALPHA', 'GAMMA', 'BETA'];
export const SECURITY_DOOR_CODE = '0942';
export const LAB_DOOR_CODE = '7315';

export interface PuzzleDefinition {
  id: string;
  title: string;
  hint: string;
}

export const PUZZLE_DEFINITIONS: PuzzleDefinition[] = [
  {
    id: 'puzzle_fuse',
    title: 'Restore Main Breaker',
    hint: 'Locate High-Voltage Fuse 04-B in Underground Storage and install it in the Electrical Room breaker.',
  },
  {
    id: 'puzzle_generators',
    title: 'Generator Startup Sequence',
    hint: 'Activate the three generators in order: ALPHA -> GAMMA -> BETA.',
  },
  {
    id: 'puzzle_security_code',
    title: 'Security Control Keypad',
    hint: 'Find the 4-digit security code inside facility documents (0942).',
  },
  {
    id: 'puzzle_cctv',
    title: 'Surveillance Anomaly Check',
    hint: 'Cycle through all CCTV feeds in the Security Control Room to reveal the Lab override code.',
  },
  {
    id: 'puzzle_lab_lock',
    title: 'Research Lab Access',
    hint: 'Toggle Lab Auxiliary Power in the Security Room, then enter code 7315 with Dr. Vance\'s keycard.',
  },
  {
    id: 'puzzle_chamber',
    title: 'Experimental Chamber Relays',
    hint: 'Align all 3 Containment Relays in the Restricted Underground Area to unlock the Escape Lift.',
  },
];
