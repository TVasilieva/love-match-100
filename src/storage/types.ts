export type SavedPerson = {
  id: string;
  name: string;
  age: number;
  /** @deprecated Legacy field; fortune date belongs to a reading, not a partner card. */
  birthDate?: string;
  createdAt: string;
};

export type FortuneRecord = {
  id: string;
  personName: string;
  /** Age at the time of the reading. */
  personAge?: number;
  remainingCount: number;
  label: string;
  /** ISO date the reading was for (future fortune date). */
  fortuneDate?: string;
  /** Full meaning text saved at the time of the reading. */
  meaningText?: string;
  createdAt: string;
};
