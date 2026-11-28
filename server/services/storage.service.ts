import fs from 'node:fs';
import path from 'node:path';

export interface StorageUploadOptions {
  category: 'business-logo' | 'brand-logo' | 'product-image' | 'misc';
  maxSizeBytes?: number; // default: 10MB (2MB for logos)
  allowedMimes?: string[];
}

export interface StoredFile {
  url: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  filePath: string;
}

export interface IStorageProvider {
  save(file: Express.Multer.File, options: StorageUploadOptions): Promise<StoredFile>;
  delete(fileUrl: string): Promise<boolean>;
  exists(fileUrl: string): Promise<boolean>;
}

export class LocalStorageProvider implements IStorageProvider {
  private baseDir: string;

  constructor() {
    this.baseDir = path.resolve(process.cwd(), 'server', 'uploads');
    if (!fs.existsSync(this.baseDir)) {
      fs.mkdirSync(this.baseDir, { recursive: true });
    }
  }

  async save(file: Express.Multer.File, options: StorageUploadOptions): Promise<StoredFile> {
    const category = options.category || 'misc';
    const targetDir = path.join(this.baseDir, category);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    // 1. Validate file size
    const maxSize = options.maxSizeBytes || 10 * 1024 * 1024;
    if (file.size > maxSize) {
      const maxMb = Math.round(maxSize / (1024 * 1024));
      throw new Error(`Ukuran file melebihi batas maksimal ${maxMb} MB.`);
    }

    // 2. Validate MIME type
    const allowed = options.allowedMimes || ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.mimetype)) {
      throw new Error(`Tipe file ${file.mimetype} tidak diizinkan. Gunakan JPG, PNG, WebP, atau SVG.`);
    }

    // 3. Generate safe unique filename, prevent directory traversal
    const safeExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.png';
    const cleanBasename = path.basename(file.originalname, safeExt).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const finalFilename = `${cleanBasename}-${uniqueSuffix}${safeExt}`;

    const destinationPath = path.join(targetDir, finalFilename);

    // If file is already on disk (e.g. from multer diskStorage), move/copy it; otherwise write buffer
    if (file.path && fs.existsSync(file.path)) {
      fs.copyFileSync(file.path, destinationPath);
      try {
        fs.unlinkSync(file.path);
      } catch {}
    } else if (file.buffer) {
      fs.writeFileSync(destinationPath, file.buffer);
    } else {
      throw new Error('Data file tidak valid.');
    }

    const publicUrl = `/uploads/${category}/${finalFilename}`;
    return {
      url: publicUrl,
      filename: finalFilename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      filePath: destinationPath,
    };
  }

  async delete(fileUrl: string): Promise<boolean> {
    if (!fileUrl || !fileUrl.startsWith('/uploads/')) return false;

    // Prevent path traversal
    const relativePath = fileUrl.replace(/^\/uploads\//, '');
    const safeRelativePath = path.normalize(relativePath).replace(/^(\.\.[\/\\])+/, '');
    const absolutePath = path.join(this.baseDir, safeRelativePath);

    // Ensure target path is inside baseDir
    if (!absolutePath.startsWith(this.baseDir)) {
      return false;
    }

    try {
      if (fs.existsSync(absolutePath)) {
        fs.unlinkSync(absolutePath);
        return true;
      }
    } catch (err) {
      console.error(`[StorageService] Failed to delete ${fileUrl}:`, err);
    }
    return false;
  }

  async exists(fileUrl: string): Promise<boolean> {
    if (!fileUrl || !fileUrl.startsWith('/uploads/')) return false;
    const relativePath = fileUrl.replace(/^\/uploads\//, '');
    const absolutePath = path.join(this.baseDir, path.normalize(relativePath));
    return fs.existsSync(absolutePath);
  }
}

export class CloudStorageProvider implements IStorageProvider {
  async save(_file: Express.Multer.File, _options: StorageUploadOptions): Promise<StoredFile> {
    throw new Error('Cloud storage provider belum diaktifkan. Gunakan local storage untuk mode development.');
  }
  async delete(_fileUrl: string): Promise<boolean> {
    return false;
  }
  async exists(_fileUrl: string): Promise<boolean> {
    return false;
  }
}

export class StorageService {
  private static instance: IStorageProvider | null = null;

  static getProvider(): IStorageProvider {
    if (!this.instance) {
      const driver = process.env.STORAGE_DRIVER || 'local';
      if (driver === 's3' || driver === 'cloud') {
        this.instance = new CloudStorageProvider();
      } else {
        this.instance = new LocalStorageProvider();
      }
    }
    return this.instance;
  }

  static async saveFile(
    file: Express.Multer.File | Buffer,
    optionsOrMime: StorageUploadOptions | string = 'product-image',
    originalName?: string,
    category: 'business-logo' | 'brand-logo' | 'product-image' | 'misc' = 'product-image'
  ): Promise<StoredFile> {
    if (Buffer.isBuffer(file)) {
      const mime = typeof optionsOrMime === 'string' ? optionsOrMime : 'image/png';
      const cat = typeof optionsOrMime === 'object' ? optionsOrMime.category : category;
      const fakeFile: any = {
        buffer: file,
        mimetype: mime,
        originalname: originalName || `file-${Date.now()}.png`,
        size: file.length,
      };
      return this.getProvider().save(fakeFile, { category: cat });
    }
    const options = typeof optionsOrMime === 'object' ? optionsOrMime : { category: optionsOrMime as any };
    return this.getProvider().save(file, options);
  }

  static async deleteFile(fileUrl: string): Promise<boolean> {
    return this.getProvider().delete(fileUrl);
  }
}
