export type WordFragment = {
  word: string;
  timestamp: number;
};

export type EnterDigitsResponse = {
  type: "enter_digits";
  digits: string;
};

export type SpeakTextResponse = {
  type: "speak_text";
  text: string;
};

export type NeonResponse = EnterDigitsResponse | SpeakTextResponse;

export type ChallengePayload = {
  type: "challenge";
  message: WordFragment[];
};

export type CrewManifest = {
  education?: string;
  workExperience?: string;
  skills?: string;
  notableProjects?: string;
  recentDeployment?: string;
};

export type VesselConfig = {
  authorizationCode: string;
  crewManifest: CrewManifest;
};

export type TransmissionHistory = {
  record(topic: string, text: string): void;
  get(topic: string): string | undefined;
};
