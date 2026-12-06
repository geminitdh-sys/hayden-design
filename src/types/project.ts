export type ProjectCategory = "ui" | "product" | "motion" | "ai";
export type ProjectTier = "flagship" | "archive";

export interface ProjectMetadata {
  tier: ProjectTier;
  categories: ProjectCategory[];
  /** Optional image or short video; omitted for the live, code-rendered covers. */
  previewMedia?: string;
  hasDetailPage: boolean;
}

/** Shared by the archive gallery, grid, preview, and procedural cover. */
export interface ShowcaseProject extends ProjectMetadata {
  id: string;
  slug: string;
  number: string;
  titleEn: string;
  titleZh: string;
  descriptionEn: string;
  descriptionZh: string;
  methods: string[];
  methodsZh?: string[];
  hidden?: boolean;
}
