declare module 'wordpos' {
  export type WordNetSense = { pos: string; lemma: string; def: string; exp?: string[]; synonyms: string[] };
  export default class WordPOS {
    constructor(options?: { stopwords?: boolean });
    lookup(word: string): Promise<WordNetSense[]>;
  }
}
