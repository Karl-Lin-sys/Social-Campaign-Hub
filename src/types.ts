export interface GeneratedPosts {
  linkedin: {
    content: string;
    imagePrompt: string;
  };
  twitter: {
    content: string;
    imagePrompt: string;
  };
  instagram: {
    content: string;
    imagePrompt: string;
  };
}

export interface GeneratedImages {
  linkedin: string | null;
  twitter: string | null;
  instagram: string | null;
}
