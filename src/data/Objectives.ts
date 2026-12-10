export interface ChapterInfo {
  chapter: number;
  title: string;
  subtitle: string;
}

export const CHAPTERS: ChapterInfo[] = [
  { chapter: 1, title: 'CHAPTER 1: THE ARRIVAL', subtitle: 'Reception & Maintenance Wing' },
  { chapter: 2, title: 'CHAPTER 2: POWER FAILURE', subtitle: 'Storage & Electrical Sector' },
  { chapter: 3, title: 'CHAPTER 3: THE OBSERVER', subtitle: 'Survive the Patrol' },
  { chapter: 4, title: 'CHAPTER 4: EXPERIMENT 09', subtitle: 'Security & Research Lab' },
  { chapter: 5, title: 'CHAPTER 5: THE LAST SHIFT', subtitle: 'Restricted Containment & Escape' },
];

export type ObjectiveId =
  | 'obj_explore_reception'
  | 'obj_find_maint_key'
  | 'obj_find_fuse'
  | 'obj_install_fuse'
  | 'obj_start_generators'
  | 'obj_unlock_security'
  | 'obj_inspect_cctv'
  | 'obj_unlock_lab'
  | 'obj_search_lab'
  | 'obj_enter_restricted'
  | 'obj_align_relays'
  | 'obj_escape_lift';

export const OBJECTIVE_TEXT: Record<ObjectiveId, string> = {
  obj_explore_reception: 'Inspect the Reception desk and locate the Maintenance Office',
  obj_find_maint_key: 'Collect the Tech Access Key inside the Maintenance Office',
  obj_find_fuse: 'Search Underground Storage (East Corridor) for Fuse 04-B',
  obj_install_fuse: 'Unlock the Electrical Room (West Corridor) and install Fuse 04-B',
  obj_start_generators: 'Engage generators in sequence: ALPHA -> GAMMA -> BETA',
  obj_unlock_security: 'Find the Security Room code and unlock the Security Control Room',
  obj_inspect_cctv: 'Use the CCTV terminal to review feeds and restore Lab Auxiliary Power',
  obj_unlock_lab: 'Unlock the Research Laboratory (East Corridor) using code 7315 & keycard',
  obj_search_lab: 'Recover Dr. Vance\'s audio log and the Containment Bulkhead Key',
  obj_enter_restricted: 'Unlock the North Bulkhead into the Restricted Experimental Area',
  obj_align_relays: 'Align all 3 Containment Relays around the Experimental Chamber',
  obj_escape_lift: 'Reach the Emergency Escape Lift at the north end and evacuate',
};
