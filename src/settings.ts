export type CleanBehaviour =
  | "keep-text" // [[Meeting notes]] → Meeting notes
  | "remove-entirely" // [[Meeting notes]] → (nothing)
  | "remove-line"; // removes the entire line if link is the only content

export interface CleanDeleteSettings {
  behaviour: CleanBehaviour;
  showConfirmation: boolean;
  affectedFilesThreshold: number;
  dryRun: boolean;
}

export const DEFAULT_SETTINGS: CleanDeleteSettings = {
  behaviour: "keep-text",
  showConfirmation: true,
  affectedFilesThreshold: 3,
  dryRun: false,
};
