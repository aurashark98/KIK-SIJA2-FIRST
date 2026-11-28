/**
 * Shared Type Definitions for UMKM Creative Studio AI Engine
 */

export type SocialPlatform = 'Instagram' | 'TikTok' | 'WhatsApp' | 'Facebook' | 'Marketplace';

export type CopywritingContentType =
  | 'caption'
  | 'description'
  | 'headline'
  | 'whatsapp'
  | 'cta'
  | 'hashtags'
  | 'script'
  | 'storytelling'
  | 'announcement';

export type ToneOfVoice =
  | 'Friendly'
  | 'Professional'
  | 'Casual'
  | 'Persuasive'
  | 'Premium'
  | 'Informative'
  | 'Playful';

export interface CopywritingGenerateRequest {
  userId: string;
  productName: string;
  productCategory?: string;
  productDescription: string;
  productAdvantages?: string;
  targetAudience?: string;
  marketingObjective?: string;
  price?: number | string;
  platform?: SocialPlatform | string;
  tone?: ToneOfVoice | string;
  contentType?: CopywritingContentType | string;
  businessName?: string;
}

export interface CopywritingStructuredResult {
  headline: string;
  caption: string;
  description: string;
  callToAction: string;
  hashtags: string[];
  platform: string;
  tone: string;
  variations: {
    title: string;
    text: string;
  }[];
}

export interface CopywritingServiceResponse {
  success: boolean;
  provider: string;
  model: string;
  isFallback: boolean;
  creditsUsed: number;
  data: CopywritingStructuredResult;
  generationId: string;
}

export interface VisionAnalyzeRequest {
  userId: string;
  imageUrl: string;
  imageBuffer?: Buffer;
  mimeType?: string;
}

export interface VisionStructuredResult {
  likelyCategory: string | null;
  visibleProductType: string | null;
  dominantColors: string[];
  visualCharacteristics: string[];
  suggestedMarketingAngles: string[];
  suggestedAudience: string | null;
  suggestedPhotographyStyle: string | null;
  confidence: number;
  notes?: string;
}

export interface VisionServiceResponse {
  success: boolean;
  provider: string;
  model: string;
  isFallback: boolean;
  creditsUsed: number;
  data: VisionStructuredResult;
  generationId: string;
}

export type ImageStudioAction =
  | 'remove_background'
  | 'replace_background'
  | 'enhance'
  | 'all';

export type StudioPreset =
  | 'Minimalist studio'
  | 'Natural environment'
  | 'Premium product studio'
  | 'Food photography'
  | 'Fashion photography'
  | 'Beauty and skincare'
  | 'Solid color background'
  | string;

export interface ImageProcessRequest {
  userId: string;
  imageUrl: string;
  action: ImageStudioAction;
  preset?: StudioPreset;
  customColor?: string;
  lighting?: number; // 50 - 150
  sharpness?: number; // 0 - 100
  saturation?: number; // 50 - 150
}

export interface ImageProcessResult {
  originalUrl: string;
  processedUrl: string;
  transparentUrl?: string;
  appliedAction: ImageStudioAction;
  appliedPreset: string;
  lighting: number;
  enhancementDetails?: {
    sharpness: number;
    brightness: number;
    saturation: number;
    format: string;
    width: number;
    height: number;
  };
  provider: string;
  model: string;
  creditsUsed: number;
  generationId: string;
}

export interface DesignRecommendRequest {
  userId: string;
  businessCategory?: string;
  productCategory?: string;
  productImage?: string;
  marketingObjective?: string;
  promotionalMessage?: string;
  brandIdentity?: {
    primaryColor?: string;
    secondaryColor?: string;
    accentColor?: string;
    tone?: string;
    fontFamily?: string;
  };
  targetPlatform?: SocialPlatform | string;
}

export interface DesignRecommendResult {
  recommendedDesignStyle: string;
  suggestedColorPalette: string[];
  suggestedTypography: string;
  recommendedLayout: 'centered_hero' | 'split_showcase' | 'bold_headline' | 'lifestyle_framing' | string;
  suggestedHeadline: string;
  suggestedCta: string;
  recommendedTemplateCategory: 'promo_diskon' | 'product_launch' | 'storytelling' | 'testimoni' | 'minimalist' | string;
  tips: string[];
}

export interface MarketingRecommendRequest {
  userId: string;
  businessName?: string;
  businessCategory?: string;
  targetAudience?: string;
  currentProducts?: string[];
}

export interface MarketingRecommendResult {
  weeklyContentIdeas: {
    day: string;
    theme: string;
    format: 'Reels/TikTok' | 'Carousel Instagram' | 'Single Post' | 'WhatsApp Broadcast' | 'Story';
    hook: string;
    captionAngle: string;
  }[];
  promotionalCampaigns: {
    name: string;
    objective: string;
    angle: string;
    estimatedTiming: string;
  }[];
  productStorytellingAngles: string[];
  seasonalSuggestions: string[];
}
