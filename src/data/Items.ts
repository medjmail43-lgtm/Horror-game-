export type ItemType = 'key' | 'battery' | 'fuse' | 'card' | 'document' | 'recording' | 'quest';

export interface GameItem {
  id: string;
  name: string;
  description: string;
  type: ItemType;
  iconKey: string;
  documentTitle?: string;
  documentBody?: string[];
  audioTranscript?: string[];
  usable?: boolean;
}

export const ITEMS_CATALOG: Record<string, GameItem> = {
  key_maintenance: {
    id: 'key_maintenance',
    name: 'Tech Access Key',
    description: 'Heavy brass maintenance key stamped "ELEC / SECTOR-B". Opens the Electrical Room.',
    type: 'key',
    iconKey: 'key',
  },
  item_fuse_04b: {
    id: 'item_fuse_04b',
    name: 'High-Voltage Fuse 04-B',
    description: '60A ceramic industrial fuse required for the Electrical Room main breaker panel.',
    type: 'fuse',
    iconKey: 'fuse',
  },
  battery_cell: {
    id: 'battery_cell',
    name: 'Lithium Battery Cell',
    description: 'Industrial flashlight battery (+45% charge). Tap Use or Reload when battery runs low.',
    type: 'battery',
    iconKey: 'battery',
    usable: true,
  },
  card_lab_access: {
    id: 'card_lab_access',
    name: 'Dr. Vance Lab Keycard',
    description: 'Level-3 Research Lab magnetic clearance badge left beside the surveillance console.',
    type: 'card',
    iconKey: 'card',
  },
  key_containment: {
    id: 'key_containment',
    name: 'Containment Bulkhead Key',
    description: 'Red-anodized override key unlocking the Restricted Experimental Area in Sector North.',
    type: 'key',
    iconKey: 'key-red',
  },
  doc_shift_memo: {
    id: 'doc_shift_memo',
    name: 'Night-Shift Assignment',
    description: 'Reception intake clipboard dated three days after official shutdown.',
    type: 'document',
    iconKey: 'doc',
    documentTitle: 'FACILITY 09 — EMERGENCY WORK ORDER',
    documentBody: [
      'TO: Night Maintenance Technician #412',
      'SUBJECT: Grid Drop in Sub-Level 2',
      'Facility 09 remains sealed under corporate quarantine, but auxiliary cooling must stay online.',
      'Check the Maintenance Office east of Reception for the Tech Access Key. A spare High-Voltage Fuse (04-B) was moved to Underground Storage earlier tonight.',
      'NOTE FROM SUPERVISOR R. KLINE: Do not linger in dark corridors. If you hear scraping inside the vents, cut your flashlight and step inside a steel locker.',
    ],
  },
  doc_security_roster: {
    id: 'doc_security_roster',
    name: 'Security Door Ledger',
    description: 'Torn maintenance log with handwritten keypad digits.',
    type: 'document',
    iconKey: 'doc',
    documentTitle: 'SECURITY CONTROL ACCESS LEDGER',
    documentBody: [
      'Authorized night-shift code for the Security Control Room (West Corridor):',
      'KEYPAD CODE: 0942',
      'Reminder: Power must be restored at the Electrical Room before the Security keypad or CCTV monitors will boot.',
      'We kept hearing footsteps on Camera 03 even when the hallway was empty. Nobody else clocked in tonight.',
    ],
  },
  doc_gen_schematic: {
    id: 'doc_gen_schematic',
    name: 'Generator Routing Sheet',
    description: 'Laminated startup sequence chart from the Electrical Room wall.',
    type: 'document',
    iconKey: 'doc',
    documentTitle: 'AUXILIARY GENERATOR STARTUP SEQUENCE',
    documentBody: [
      'WARNING: Starting units out of order trips the breaker.',
      '1. Insert Fuse 04-B into the Main Breaker Panel.',
      '2. Engage Generator ALPHA first.',
      '3. Engage Generator GAMMA second.',
      '4. Engage Generator BETA third to stabilize Sub-Level 2.',
    ],
  },
  doc_experiment_09: {
    id: 'doc_experiment_09',
    name: 'Project Observer Dossier',
    description: 'Classified incident report recovered from the Research Laboratory.',
    type: 'document',
    iconKey: 'doc',
    documentTitle: 'INCIDENT REPORT — EXPERIMENT 09',
    documentBody: [
      'SUBJECT: "THE OBSERVER" (Specimen 09-H)',
      'Prolonged exposure to low-frequency containment resonance caused rapid skeletal elongation and optic atrophy.',
      'The specimen hunts primarily by sound and direct directional light beams. It loses visual lock if a target crouches behind steel containment lockers out of sight.',
      'To seal the lower wing and activate the Emergency Escape Lift in the Restricted Area, all three Containment Relays must be aligned.',
    ],
  },
  rec_dr_vance: {
    id: 'rec_dr_vance',
    name: 'Audio Tape: Dr. Vance',
    description: 'Magnetic micro-cassette recovered from Research Lab desk.',
    type: 'recording',
    iconKey: 'audio',
    documentTitle: 'TAPE LOG 09-14 — DR. ELENA VANCE',
    audioTranscript: [
      '"If anyone from maintenance actually came down here... get out before the containment relays drop."',
      '"We didn\'t shut down because of an electrical leak. It was standing in the observation room for six hours before anyone noticed it wasn\'t part of the staff."',
      '"I locked the Restricted Bulkhead key inside the lab tray. Align the three chamber relays in the north vault and take the emergency lift. Don\'t look back if it hears the elevator bell."',
    ],
  },
};
