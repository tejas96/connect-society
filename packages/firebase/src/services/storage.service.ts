// Simple logger interface for Firebase package
interface LoggerService {
  info(message: string, metadata?: any): void;
  logError(error: any, metadata?: any): void;
}
import { Inject, Injectable } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FIREBASE_ADMIN_TOKEN } from '../firebase.module';
import { FileMetadata, UploadFileOptions } from '../interfaces';

@Injectable()
export class StorageService {
  private readonly storage: admin.storage.Storage;
  private readonly bucket: any;

  constructor(
    @Inject(FIREBASE_ADMIN_TOKEN) private readonly firebaseApp: admin.app.App,
    @Inject('LoggerService') private readonly logger: LoggerService
  ) {
    this.storage = firebaseApp.storage();
    this.bucket = this.storage.bucket();
  }

  // File upload operations
  async uploadFile(
    fileBuffer: Buffer,
    destination: string,
    options?: UploadFileOptions
  ): Promise<FileMetadata> {
    const startTime = Date.now();

    try {
      const file = this.bucket.file(options?.destination || destination);

      const uploadOptions: any = {
        metadata: {
          contentType: this.getContentType(destination),
          ...options?.metadata,
        },
        public: options?.public || false,
        resumable: options?.resumable || false,
        validation: options?.validation !== false,
      };

      await file.save(fileBuffer, uploadOptions);

      // Get file metadata
      const [metadata] = await file.getMetadata();

      let downloadURL: string | undefined;
      if (options?.public) {
        await file.makePublic();
        downloadURL = `https://storage.googleapis.com/${this.bucket.name}/${file.name}`;
      } else {
        // Generate a signed URL for private files
        const [url] = await file.getSignedUrl({
          action: 'read',
          expires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
        });
        downloadURL = url;
      }

      const duration = Date.now() - startTime;
      this.logger.info('File uploaded', {
        action: 'storage_upload',
        duration,
        metadata: {
          fileName: file.name,
          size: metadata.size,
          contentType: metadata.contentType,
          public: options?.public,
        },
      });

      return {
        name: metadata.name,
        bucket: metadata.bucket,
        generation: metadata.generation,
        contentType: metadata.contentType,
        size: parseInt(metadata.size),
        md5Hash: metadata.md5Hash,
        crc32c: metadata.crc32c,
        etag: metadata.etag,
        timeCreated: new Date(metadata.timeCreated),
        updated: new Date(metadata.updated),
        downloadURL,
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_upload_failed',
        metadata: { destination },
      });
      throw error;
    }
  }

  async uploadFromStream(
    stream: NodeJS.ReadableStream,
    destination: string,
    options?: UploadFileOptions
  ): Promise<FileMetadata> {
    const startTime = Date.now();

    try {
      const file = this.bucket.file(options?.destination || destination);

      const uploadOptions: any = {
        metadata: {
          contentType: this.getContentType(destination),
          ...options?.metadata,
        },
        public: options?.public || false,
        resumable: options?.resumable || true,
        validation: options?.validation !== false,
      };

      const writeStream = file.createWriteStream(uploadOptions);

      return new Promise((resolve, reject) => {
        stream
          .pipe(writeStream)
          .on('error', reject)
          .on('finish', async () => {
            try {
              const [metadata] = await file.getMetadata();

              let downloadURL: string | undefined;
              if (options?.public) {
                await file.makePublic();
                downloadURL = `https://storage.googleapis.com/${this.bucket.name}/${file.name}`;
              } else {
                const [url] = await file.getSignedUrl({
                  action: 'read',
                  expires: Date.now() + 24 * 60 * 60 * 1000,
                });
                downloadURL = url;
              }

              const duration = Date.now() - startTime;
              this.logger.info('File uploaded from stream', {
                action: 'storage_upload_stream',
                duration,
                metadata: {
                  fileName: file.name,
                  size: metadata.size,
                  contentType: metadata.contentType,
                },
              });

              resolve({
                name: metadata.name,
                bucket: metadata.bucket,
                generation: metadata.generation,
                contentType: metadata.contentType,
                size: parseInt(metadata.size),
                md5Hash: metadata.md5Hash,
                crc32c: metadata.crc32c,
                etag: metadata.etag,
                timeCreated: new Date(metadata.timeCreated),
                updated: new Date(metadata.updated),
                downloadURL,
              });
            } catch (error) {
              reject(error);
            }
          });
      });
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_upload_stream_failed',
        metadata: { destination },
      });
      throw error;
    }
  }

  // File download operations
  async downloadFile(fileName: string): Promise<Buffer> {
    const startTime = Date.now();

    try {
      const file = this.bucket.file(fileName);
      const [buffer] = await file.download();

      const duration = Date.now() - startTime;
      this.logger.info('File downloaded', {
        action: 'storage_download',
        duration,
        metadata: {
          fileName,
          size: buffer.length,
        },
      });

      return buffer;
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_download_failed',
        metadata: { fileName },
      });
      throw error;
    }
  }

  async getDownloadStream(fileName: string): Promise<NodeJS.ReadableStream> {
    try {
      const file = this.bucket.file(fileName);
      const stream = file.createReadStream();

      this.logger.info('Download stream created', {
        action: 'storage_download_stream',
        metadata: { fileName },
      });

      return stream;
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_download_stream_failed',
        metadata: { fileName },
      });
      throw error;
    }
  }

  // File management operations
  async deleteFile(fileName: string): Promise<void> {
    const startTime = Date.now();

    try {
      const file = this.bucket.file(fileName);
      await file.delete();

      const duration = Date.now() - startTime;
      this.logger.info('File deleted', {
        action: 'storage_delete',
        duration,
        metadata: { fileName },
      });
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_delete_failed',
        metadata: { fileName },
      });
      throw error;
    }
  }

  async fileExists(fileName: string): Promise<boolean> {
    try {
      const file = this.bucket.file(fileName);
      const [exists] = await file.exists();
      return exists;
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_file_exists_check_failed',
        metadata: { fileName },
      });
      return false;
    }
  }

  async getFileMetadata(fileName: string): Promise<FileMetadata> {
    try {
      const file = this.bucket.file(fileName);
      const [metadata] = await file.getMetadata();

      return {
        name: metadata.name,
        bucket: metadata.bucket,
        generation: metadata.generation,
        contentType: metadata.contentType,
        size: parseInt(metadata.size),
        md5Hash: metadata.md5Hash,
        crc32c: metadata.crc32c,
        etag: metadata.etag,
        timeCreated: new Date(metadata.timeCreated),
        updated: new Date(metadata.updated),
      };
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_get_metadata_failed',
        metadata: { fileName },
      });
      throw error;
    }
  }

  async listFiles(prefix?: string, maxResults?: number): Promise<FileMetadata[]> {
    try {
      const [files] = await this.bucket.getFiles({
        prefix,
        maxResults,
      });

      const fileMetadata = await Promise.all(
        files.map(async file => {
          const [metadata] = await file.getMetadata();
          return {
            name: metadata.name,
            bucket: metadata.bucket,
            generation: metadata.generation,
            contentType: metadata.contentType,
            size: parseInt(metadata.size),
            md5Hash: metadata.md5Hash,
            crc32c: metadata.crc32c,
            etag: metadata.etag,
            timeCreated: new Date(metadata.timeCreated),
            updated: new Date(metadata.updated),
          };
        })
      );

      this.logger.info('Files listed', {
        action: 'storage_list',
        metadata: {
          count: fileMetadata.length,
          prefix,
          maxResults,
        },
      });

      return fileMetadata;
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_list_failed',
        metadata: { prefix, maxResults },
      });
      throw error;
    }
  }

  // URL operations
  async getSignedUrl(
    fileName: string,
    action: 'read' | 'write' | 'delete' = 'read',
    expiresInMs: number = 24 * 60 * 60 * 1000 // 24 hours
  ): Promise<string> {
    try {
      const file = this.bucket.file(fileName);
      const [url] = await file.getSignedUrl({
        action,
        expires: Date.now() + expiresInMs,
      });

      this.logger.info('Signed URL generated', {
        action: 'storage_signed_url',
        metadata: {
          fileName,
          action,
          expiresInMs,
        },
      });

      return url;
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_signed_url_failed',
        metadata: { fileName, action },
      });
      throw error;
    }
  }

  async makeFilePublic(fileName: string): Promise<void> {
    try {
      const file = this.bucket.file(fileName);
      await file.makePublic();

      this.logger.info('File made public', {
        action: 'storage_make_public',
        metadata: { fileName },
      });
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_make_public_failed',
        metadata: { fileName },
      });
      throw error;
    }
  }

  async makeFilePrivate(fileName: string): Promise<void> {
    try {
      const file = this.bucket.file(fileName);
      await file.makePrivate();

      this.logger.info('File made private', {
        action: 'storage_make_private',
        metadata: { fileName },
      });
    } catch (error) {
      this.logger.logError(error, {
        action: 'storage_make_private_failed',
        metadata: { fileName },
      });
      throw error;
    }
  }

  // Utility methods
  private getContentType(fileName: string): string {
    const extension = fileName.split('.').pop()?.toLowerCase();

    const contentTypes: { [key: string]: string } = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      bmp: 'image/bmp',
      webp: 'image/webp',
      svg: 'image/svg+xml',
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ppt: 'application/vnd.ms-powerpoint',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      txt: 'text/plain',
      csv: 'text/csv',
      json: 'application/json',
      xml: 'application/xml',
      zip: 'application/zip',
      rar: 'application/x-rar-compressed',
      '7z': 'application/x-7z-compressed',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      mp4: 'video/mp4',
      avi: 'video/x-msvideo',
      mov: 'video/quicktime',
    };

    return contentTypes[extension || ''] || 'application/octet-stream';
  }

  // Get bucket reference
  getBucket(): any {
    return this.bucket;
  }

  // Get storage instance
  getStorage(): admin.storage.Storage {
    return this.storage;
  }
}
