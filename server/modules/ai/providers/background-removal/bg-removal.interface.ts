export interface BackgroundRemovalResult {
  transparentPngBuffer: Buffer;
  width: number;
  height: number;
}

export interface BackgroundRemovalProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  removeBackground(imageBuffer: Buffer, mimeType: string): Promise<BackgroundRemovalResult>;
}
