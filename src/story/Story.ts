import type { LevelId } from '../levels/Level';
import type { Line, SpeakerId } from './speakers';

export interface StoryState {
  level: LevelId;
  walked: number;
  jumps: number;
  snow: number;
  keys: number;
  flag(name: string): boolean;
  near(point: string, radius: number): boolean;
}

export type Lesson = [key: string, action: string][];

export interface Step {
  level: LevelId;
  goal: string | ((s: StoryState) => string);
  hint?: string;
  marie?: string;
  lesson?: Lesson;
  talk?: Line[];
  done(s: StoryState): boolean;
}

export interface StoryView {
  goal(text: string | null, hint?: string): void;
  lesson(lines: Lesson | null): void;
  say(line: Line): void;
  talk(lines: Line[]): void;
}

export class Story {
  private index = -1;
  private shownGoal = '';

  constructor(
    private readonly steps: readonly Step[],
    private readonly view: StoryView,
  ) {}

  get step(): Step | undefined {
    return this.steps[this.index];
  }

  update(s: StoryState): void {
    if (this.index < 0) this.show(Math.max(0, this.steps.findIndex((x) => x.level === s.level)), s);
    const step = this.step;
    if (!step) return;

    if (step.level !== s.level) {
      const ahead = this.steps.findIndex((x, i) => i > this.index && x.level === s.level);
      if (ahead > 0) this.show(ahead, s);
      return;
    }
    if (step.done(s)) this.show(this.index + 1, s);
    else if (typeof step.goal === 'function' && step.goal(s) !== this.shownGoal) this.showGoal(step, s);
  }

  talk(who: SpeakerId): Line[] {
    const step = this.step;
    if (who !== 'marie') return [];
    if (step?.talk) return step.talk;
    const lines: Line[] = [];
    if (step?.marie) lines.push({ who, text: step.marie });
    if (step?.hint) lines.push({ who, text: step.hint });
    return lines.length ? lines : [{ who, text: 'Я в тебя верю, Щелкунчик!' }];
  }

  private showGoal(step: Step, s: StoryState): void {
    this.shownGoal = typeof step.goal === 'function' ? step.goal(s) : step.goal;
    this.view.goal(this.shownGoal, step.hint);
  }

  private show(i: number, s: StoryState): void {
    this.index = i;
    const step = this.steps[i];
    if (step) this.showGoal(step, s);
    else this.view.goal(null);
    this.view.lesson(step?.lesson ?? null);
    if (step?.talk) this.view.talk(step.talk);
    else if (step?.marie) this.view.say({ who: 'marie', text: step.marie });
  }
}
