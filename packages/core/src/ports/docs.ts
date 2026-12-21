export interface DocsProvider {
  renderDoc(docId: string, data: Record<string, unknown>): Promise<Buffer>;
  listPlaceholders(docId: string): Promise<string[]>;
}
