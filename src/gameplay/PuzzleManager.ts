import {
  GENERATOR_TARGET_ORDER,
  INITIAL_PUZZLE_STATE,
  PuzzleState,
} from '../data/Puzzles';

export class PuzzleManager {
  state: PuzzleState = {
    ...INITIAL_PUZZLE_STATE,
    generatorSequence: [],
    relaysAligned: [false, false, false],
  };

  loadState(saved: PuzzleState): void {
    this.state = {
      ...INITIAL_PUZZLE_STATE,
      ...saved,
      generatorSequence: [...(saved.generatorSequence ?? [])],
      relaysAligned: [...(saved.relaysAligned ?? [false, false, false])] as [boolean, boolean, boolean],
    };
  }

  reset(): void {
    this.state = {
      ...INITIAL_PUZZLE_STATE,
      generatorSequence: [],
      relaysAligned: [false, false, false],
    };
  }

  installFuse(): boolean {
    if (this.state.fuseInstalled) return false;
    this.state.fuseInstalled = true;
    return true;
  }

  pressGenerator(id: 'ALPHA' | 'GAMMA' | 'BETA'): 'already' | 'no_fuse' | 'step' | 'wrong' | 'solved' {
    if (!this.state.fuseInstalled) return 'no_fuse';
    if (this.state.generatorsSolved) return 'already';
    if (this.state.generatorSequence.includes(id)) return 'already';

    const expected = GENERATOR_TARGET_ORDER[this.state.generatorSequence.length];
    if (id !== expected) {
      this.state.generatorSequence = [];
      return 'wrong';
    }

    this.state.generatorSequence.push(id);
    if (this.state.generatorSequence.length === GENERATOR_TARGET_ORDER.length) {
      this.state.generatorsSolved = true;
      return 'solved';
    }
    return 'step';
  }

  markSecurityCodeEntered(): void {
    this.state.securityCodeEntered = true;
  }

  markCctvInspected(): void {
    this.state.cctvInspected = true;
  }

  restoreLabPower(): boolean {
    if (this.state.labPowerRestored) return false;
    this.state.labPowerRestored = true;
    return true;
  }

  markLabCodeEntered(): void {
    this.state.labCodeEntered = true;
  }

  alignRelay(index: number): 'already' | 'step' | 'solved' {
    if (this.state.relaysAligned[index]) return 'already';
    this.state.relaysAligned[index] = true;
    if (this.state.relaysAligned.every(Boolean)) {
      this.state.chamberSolved = true;
      return 'solved';
    }
    return 'step';
  }
}
