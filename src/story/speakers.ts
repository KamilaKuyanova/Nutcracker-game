export const SPEAKERS = {
  marie: 'Мари',
  nutcracker: 'Щелкунчик',
  king: 'Мышиный король',
  drosselmeyer: 'Дроссельмейер',
} as const;

export type SpeakerId = keyof typeof SPEAKERS;

export interface Line {
  who: SpeakerId;
  text: string;
}
