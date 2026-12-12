import type { Connection, Cutout, EnclosureParams, Item, Vec3 } from "../cad/types";

export const PROJECT_FORMAT = "dropfit-project";
export const PROJECT_VERSION = 1;

export interface SavedDimension {
  label: string;
  a: Vec3;
  b: Vec3;
  parts: boolean;
}

/** Project-defining state. Generated meshes and viewer preferences are derived. */
export interface ProjectSnapshot {
  name: string;
  dimensions?: SavedDimension[];
  items: Item[];
  params: EnclosureParams;
  cutouts: Cutout[];
  connections: Connection[];
}

export interface ProjectLoadOptions {
  recordHistory?: boolean;
}
