export interface ImageEnhancementOptions {
  imageBuffer: Buffer;
  lighting?: number; // 50 to 150
  sharpness?: number; // 0 to 100
  saturation?: number; // 50 to 150
  preset?: string;
  customColor?: string;
}

export interface ImageEnhancementResult {
  enhancedBuffer: Buffer;
  width: number;
  height: number;
  appliedDetails: {
    brightness: number;
    saturation: number;
    sharpness: number;
    preset: string;
    format: string;
  };
}

export interface ImageEnhancementProvider {
  readonly name: string;
  readonly model: string;
  enhance(options: ImageEnhancementOptions): Promise<ImageEnhancementResult>;
  compositeBackground(foregroundPng: Buffer, backgroundCanvas: Buffer | { color: string; width: number; height: number }): Promise<Buffer>;
}
