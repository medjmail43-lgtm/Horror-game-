import { EventManager } from '../core/EventManager';
import { CHAPTERS, OBJECTIVE_TEXT, ObjectiveId } from '../data/Objectives';

export class ObjectiveManager {
  chapter = 1;
  objectiveId: ObjectiveId = 'obj_explore_reception';
  private events: EventManager;

  constructor(events: EventManager) {
    this.events = events;
  }

  setProgress(chapter: number, objectiveId: ObjectiveId, announce = true): void {
    const chChanged = this.chapter !== chapter;
    this.chapter = chapter;
    this.objectiveId = objectiveId;

    if (chChanged && announce) {
      const info = CHAPTERS.find((c) => c.chapter === chapter);
      if (info) {
        this.events.emit('chapterChanged', info);
      }
    }

    this.events.emit('objectiveChanged', {
      chapter: this.chapter,
      objectiveId: this.objectiveId,
      text: OBJECTIVE_TEXT[this.objectiveId],
    });
  }

  getCurrentText(): string {
    return OBJECTIVE_TEXT[this.objectiveId];
  }
}
