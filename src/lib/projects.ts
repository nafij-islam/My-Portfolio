export interface ProjectItem {
  id: number | string;
  title: string;
  subtitle: string;
  problem: string;
  solution: string;
  result: string;
  description: string;
  tags: string[];
  image: string;
  liveUrl: string;
  githubUrl: string;
  category: string;
}

export interface DbProjectRow {
  id: number | string;
  title: string;
  category?: string;
  problem?: string;
  solution?: string;
  result?: string;
  description: string;
  tags?: string[];
  image: string;
  live_url?: string;
  github_url?: string;
}

/**
 * Normalizes a Supabase project row into the frontend ProjectItem shape.
 */
export function formatDbProject(
  item: DbProjectRow,
  defaultCategory = "Full Stack"
): ProjectItem {
  return {
    id: item.id,
    title: item.title,
    subtitle: item.category || "Full-Stack Project",
    problem:
      item.problem ||
      "Custom client requirements and modern digital architecture.",
    solution: item.solution || item.description,
    result:
      item.result ||
      "Enhanced performance, high engagement, and client satisfaction.",
    description: item.description,
    tags: item.tags || [],
    image: item.image,
    liveUrl: item.live_url || "#",
    githubUrl: item.github_url || "#",
    category: item.category || defaultCategory,
  };
}
